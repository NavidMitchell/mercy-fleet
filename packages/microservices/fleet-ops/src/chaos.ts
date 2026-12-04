import { metrics, SpanStatusCode, trace, type Attributes } from '@opentelemetry/api'
import { ChaosSettingRepository, ErrorTag, type ChaosChange, type ChaosSettings } from '@mercy-fleet/domain'

// Kinotic opens a span for every call this service answers, and makes it the active span while the
// method runs. The helpers here add to that trace: a child span per step, the injected fault recorded
// on both, and counters for faults, delays and outcomes. Without an OpenTelemetry SDK in the process
// (running locally) these are all no-ops.

export const tracer = trace.getTracer('mercy-fleet.fleet-ops', '0.1.0')
const meter = metrics.getMeter('mercy-fleet.fleet-ops', '0.1.0')

const operations = meter.createCounter('mercy_fleet.operations', { description: 'Portal operations handled, by operation and outcome' })
const operationTime = meter.createHistogram('mercy_fleet.operation.duration', { description: 'Time to handle a portal operation', unit: 'ms' })
const faults = meter.createCounter('mercy_fleet.chaos.faults', { description: 'Faults chaos mode injected, by kind' })
const delays = meter.createHistogram('mercy_fleet.chaos.delay', { description: 'Delays chaos mode injected', unit: 'ms' })

const SETTING_ID = 'global'
const CACHE_MS = 5_000
const settingRepo = new ChaosSettingRepository()

const DEFAULTS: ChaosSettings = { enabled: false, failurePercent: 30, slowPercent: 30, maxDelayMs: 3000, updatedBy: '', updatedAt: '' }

let cached: { value: ChaosSettings, at: number } | null = null

const clamp = (n: unknown, lo: number, hi: number, fallback: number) =>
    typeof n === 'number' && Number.isFinite(n) ? Math.min(hi, Math.max(lo, n)) : fallback

function toSettings(row: Partial<ChaosSettings> | null): ChaosSettings {
    if (!row) return { ...DEFAULTS }
    return {
        enabled: !!row.enabled,
        failurePercent: Math.round(clamp(row.failurePercent, 0, 100, DEFAULTS.failurePercent)),
        slowPercent: Math.round(clamp(row.slowPercent, 0, 100, DEFAULTS.slowPercent)),
        maxDelayMs: Math.round(clamp(row.maxDelayMs, 0, 10_000, DEFAULTS.maxDelayMs)),
        updatedBy: row.updatedBy ?? '',
        updatedAt: row.updatedAt ?? ''
    }
}

/** The current chaos settings, read from storage at most every few seconds. */
export async function currentChaos(): Promise<ChaosSettings> {
    if (cached && Date.now() - cached.at < CACHE_MS) return cached.value
    const value = toSettings(await settingRepo.findById(SETTING_ID))
    cached = { value, at: Date.now() }
    return value
}

export async function saveChaos(change: ChaosChange, changedBy: string): Promise<ChaosSettings> {
    const value = toSettings({ ...change, updatedBy: changedBy, updatedAt: new Date().toISOString() })
    await settingRepo.save({ id: SETTING_ID, ...value })
    cached = { value, at: Date.now() }
    console.log(JSON.stringify({ level: 'info', event: 'chaos.changed', ...value }))
    return value
}

const sleep = (ms: number) => new Promise(resolve => setTimeout(resolve, ms))

/** A failure chaos mode made on purpose. The name is what a trace shows as the exception type. */
export class ChaosFault extends Error {
    constructor(name: string, message: string) {
        super(`${ErrorTag.CHAOS} ${message}`)
        this.name = name
    }
}

type FaultKind = 'timeout' | 'conflict' | 'unavailable' | 'bug'
const FAULT_KINDS: FaultKind[] = ['timeout', 'conflict', 'unavailable', 'bug']

/** Raises the fault: each kind fails the way a real outage of that kind would. */
async function raise(kind: FaultKind, op: string, settings: ChaosSettings): Promise<never> {
    switch (kind) {
        case 'timeout': {
            const waited = Math.max(500, settings.maxDelayMs)
            await sleep(waited)
            throw new ChaosFault('UpstreamTimeoutError', `${op}: the parts catalog did not answer within ${waited} ms`)
        }
        case 'conflict':
            throw new ChaosFault('WriteConflictError', `${op}: the record was changed by someone else while saving`)
        case 'unavailable':
            throw new ChaosFault('DependencyUnavailableError', `${op}: storage answered 503 Service Unavailable`)
        case 'bug': {
            // A real programming error, with a real stack: reading a field of a station that was never loaded
            const station: { name: string } | undefined = (globalThis as any).__mercyStationNeverLoaded
            try {
                return station!.name as never
            } catch (e) {
                ;(e as Error).message = `${ErrorTag.CHAOS} ${(e as Error).message}`
                throw e
            }
        }
    }
}

/**
 * Where chaos mode acts. Call at each point an operation could fail: while chaos mode is on, it
 * delays the operation for a share of calls and fails it for another, recording what it did on the
 * operation's span and on a span of its own.
 */
export async function chaosPoint(op: string, stage: string): Promise<void> {
    const settings = await currentChaos()
    if (!settings.enabled) return
    const active = trace.getActiveSpan()

    if (Math.random() * 100 < settings.slowPercent) {
        const ms = Math.round(200 + Math.random() * Math.max(0, settings.maxDelayMs - 200))
        await tracer.startActiveSpan('chaos delay', { attributes: { 'chaos.stage': stage, 'chaos.delay_ms': ms } }, async span => {
            await sleep(ms)
            span.end()
        })
        active?.setAttribute('chaos.delay_ms', ms)
        delays.record(ms, { op, stage })
    }

    if (Math.random() * 100 < settings.failurePercent) {
        const kind = FAULT_KINDS[Math.floor(Math.random() * FAULT_KINDS.length)]!
        const attrs: Attributes = { 'chaos.injected': true, 'chaos.fault': kind, 'chaos.stage': stage }
        active?.setAttributes(attrs)
        faults.add(1, { op, stage, fault: kind })
        await tracer.startActiveSpan(`chaos fault ${kind}`, { attributes: attrs }, async span => {
            try {
                await raise(kind, op, settings)
            } catch (e) {
                span.recordException(e as Error)
                span.setStatus({ code: SpanStatusCode.ERROR, message: (e as Error).message })
                throw e
            } finally {
                span.end()
            }
        })
    }
}

/** Runs one step of an operation in a span of its own, so a trace shows which step failed. */
export function step<T>(name: string, work: () => Promise<T>, attributes: Attributes = {}): Promise<T> {
    return tracer.startActiveSpan(name, { attributes }, async span => {
        try {
            return await work()
        } catch (e) {
            span.recordException(e as Error)
            span.setStatus({ code: SpanStatusCode.ERROR, message: (e as Error).message })
            throw e
        } finally {
            span.end()
        }
    })
}

/**
 * Runs a whole operation: tags the call's span, counts the outcome, and logs a failure as one
 * JSON line. The error is rethrown, so the caller and Kinotic's span both see it.
 */
export async function operation<T>(op: string, attributes: Attributes, work: () => Promise<T>): Promise<T> {
    const started = performance.now()
    const span = trace.getActiveSpan()
    span?.setAttributes({ 'fleet.op': op, ...attributes })
    try {
        const result = await work()
        operations.add(1, { op, outcome: 'ok' })
        return result
    } catch (e) {
        const err = e as Error
        const injected = err.message?.includes(ErrorTag.CHAOS) ?? false
        operations.add(1, { op, outcome: injected ? 'chaos' : 'error' })
        console.error(JSON.stringify({
            level: 'error', event: 'operation.failed', op, ...attributes, injected,
            error: err.name, message: err.message,
            traceId: span?.spanContext().traceId
        }))
        throw e
    } finally {
        operationTime.record(performance.now() - started, { op })
    }
}
