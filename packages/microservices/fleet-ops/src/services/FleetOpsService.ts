import { Publish, Version } from '@kinotic-ai/core'
import {
    CONTRACT_ID,
    ErrorTag,
    FleetNoteRepository,
    InvoiceRepository,
    PartsSpecRepository,
    ServiceContractRepository,
    ServiceRecordRepository,
    ServiceRequestRepository,
    StaffMemberRepository,
    VehicleRepository,
    type ChaosChange,
    type ChaosSettings,
    type LoggedVisit,
    type ProbeResult,
    type ServiceRequest,
    type StaffInput,
    type StaffMember,
    type Vehicle,
    type VehicleChanges,
    type VisitInput
} from '@mercy-fleet/domain'
import { chaosPoint, currentChaos, operation, saveChaos, step } from '../chaos.ts'

const vehicles = new VehicleRepository()
const records = new ServiceRecordRepository()
const invoices = new InvoiceRepository()
const requests = new ServiceRequestRepository()
const notes = new FleetNoteRepository()
const staff = new StaffMemberRepository()
const parts = new PartsSpecRepository()
const contracts = new ServiceContractRepository()

const EDITABLE_VEHICLE_FIELDS = ['driver', 'slack', 'driverContactIssue', 'outOfService', 'outOfServiceReason'] as const

const staffId = (email: string) => email.trim().toLowerCase()

function required(value: unknown, what: string): string {
    if (typeof value !== 'string' || !value.trim()) throw new Error(`${what} is required`)
    return value.trim()
}

async function findVehicle(id: string): Promise<Vehicle> {
    const vehicle = await step('load vehicle', () => vehicles.findById(id), { 'vehicle.id': id })
    if (!vehicle) throw new Error(`${ErrorTag.NOT_FOUND} Unit ${id} no longer exists`)
    return vehicle
}

/** Undoes the steps that ran, newest first, and returns the ones that could not be undone. */
async function rollback(undo: Array<[string, () => Promise<unknown>]>): Promise<string[]> {
    const failed: string[] = []
    for (const [name, work] of [...undo].reverse()) {
        try {
            await step(`rollback: ${name}`, work)
        } catch {
            failed.push(name)
        }
    }
    return failed
}

/**
 * The portal's writes. Each one runs here rather than in the browser so it shows in the traces,
 * and chaos mode can make it fail or slow down.
 */
@Publish('mercy.fleet')
@Version('1.0.0')
export class FleetOpsService {

    /**
     * Logs a completed visit: the service record, its invoice, the new odometer reading, and the
     * open requests it completes. When a step fails, the steps before it are undone; the error
     * starts with [partial] when one of them could not be.
     */
    async logService(visit: VisitInput): Promise<LoggedVisit> {
        return operation('logService', { 'vehicle.id': visit.vehicleId }, async () => {
            const technician = required(visit.technician, 'The technician')
            if (!Number.isFinite(visit.miles) || visit.miles < 0) throw new Error('The odometer reading must be a number of miles')
            const vehicle = await findVehicle(visit.vehicleId)
            const [spec, contract] = await step('load rates', () => Promise.all([parts.findById(vehicle.partsSpecId), contracts.findById(CONTRACT_ID)]))
            await chaosPoint('logService', 'before-save')

            const now = new Date().toISOString()
            const amount = (spec?.serviceRate ?? 0) + (visit.airFilterChanged ? contract?.airFilterCharge ?? 0 : 0)
            const invoiceNumber = `INV-${new Date().getFullYear()}-${Date.now().toString(36).slice(-5).toUpperCase()}`
            const undo: Array<[string, () => Promise<unknown>]> = []
            try {
                const record = await step('save service record', () => records.save({
                    id: null, vehicleId: vehicle.id, servicedAt: now, miles: visit.miles, technician,
                    items: visit.items ?? [], airFilterChanged: !!visit.airFilterChanged, cabinFilterChanged: !!visit.cabinFilterChanged,
                    techNote: visit.techNote ?? ''
                }))
                undo.push(['delete service record', () => records.deleteById(record.id!)])
                await chaosPoint('logService', 'after-service-record')

                const invoice = await step('save invoice', () => invoices.save({
                    id: null, invoiceNumber, vehicleId: vehicle.id, stationId: vehicle.stationId, serviceRecordId: record.id ?? '',
                    issuedAt: now, description: visit.airFilterChanged ? 'Monthly service + engine air filter' : 'Monthly mobile service',
                    amount, status: 'Submitted'
                }), { 'invoice.number': invoiceNumber })
                undo.push(['delete invoice', () => invoices.deleteById(invoice.id!)])

                if (visit.miles > vehicle.miles) {
                    await step('update odometer', () => vehicles.update({ id: vehicle.id, miles: visit.miles } as Vehicle))
                    undo.push(['restore odometer', () => vehicles.update({ id: vehicle.id, miles: vehicle.miles } as Vehicle)])
                }
                await chaosPoint('logService', 'before-requests')

                for (const id of visit.openRequestIds ?? []) {
                    // Only stored fields go back: the mapping rejects fields it does not know
                    await step('complete request', () => requests.update({ id, status: 'Completed' } as ServiceRequest), { 'request.id': id })
                    undo.push(['reopen request', () => requests.update({ id, status: 'Open' } as ServiceRequest)])
                }
                return { serviceRecordId: record.id ?? '', invoiceNumber }
            } catch (e) {
                const notUndone = await rollback(undo)
                if (notUndone.length) {
                    throw new Error(`${ErrorTag.PARTIAL} The visit failed and these steps could not be undone: ${notUndone.join(', ')}. Cause: ${(e as Error).message}`)
                }
                throw e
            }
        })
    }

    async requestService(vehicleId: string, reason: string, requestedBy: string): Promise<void> {
        return operation('requestService', { 'vehicle.id': vehicleId }, async () => {
            await findVehicle(vehicleId)
            await chaosPoint('requestService', 'before-save')
            await step('save request', () => requests.save({
                id: null, vehicleId, reason: required(reason, 'A reason'), requestedBy: requestedBy ?? '',
                requestedAt: new Date().toISOString(), status: 'Open'
            }))
        })
    }

    async addNote(vehicleId: string, message: string, author: string): Promise<void> {
        return operation('addNote', { 'vehicle.id': vehicleId }, async () => {
            await chaosPoint('addNote', 'before-save')
            await step('save note', () => notes.save({
                id: null, vehicleId, message: required(message, 'The note'), author: author ?? '', createdAt: new Date().toISOString()
            }))
        })
    }

    /** Saves the fields of a vehicle the portal edits; any other field is ignored. */
    async updateVehicle(vehicleId: string, changes: VehicleChanges): Promise<void> {
        return operation('updateVehicle', { 'vehicle.id': vehicleId, 'vehicle.fields': Object.keys(changes ?? {}).join(',') }, async () => {
            await findVehicle(vehicleId)
            const update: Record<string, unknown> = { id: vehicleId }
            for (const field of EDITABLE_VEHICLE_FIELDS) {
                if (changes?.[field] !== undefined) update[field] = changes[field]
            }
            await chaosPoint('updateVehicle', 'before-save')
            await step('update vehicle', () => vehicles.update(update as unknown as Vehicle))
        })
    }

    /**
     * Adds a staff member, or edits the one stored under previousId. Refuses an email another staff
     * member already uses, with an error starting [duplicate].
     */
    async saveStaff(user: StaffInput, previousId: string | null): Promise<StaffMember> {
        return operation('saveStaff', {}, async () => {
            const email = required(user.email, 'An email')
            const id = staffId(email)
            if (id !== previousId) {
                const existing = await step('check email', () => staff.findById(id))
                if (existing) throw new Error(`${ErrorTag.DUPLICATE} ${existing.name} already uses ${email}`)
            }
            await chaosPoint('saveStaff', 'before-save')
            const saved = await step('save staff member', () => staff.save({
                id, email, name: required(user.name, 'A name'), role: user.role || 'Technician', org: user.org ?? '', active: user.active !== false
            }))
            if (previousId && previousId !== id) await step('remove old email', () => staff.deleteById(previousId))
            return saved
        })
    }

    /** Adds the person who signed in to the Users list when they are not on it yet. Chaos mode leaves sign-in alone. */
    async ensureStaff(user: StaffInput): Promise<StaffMember> {
        return operation('ensureStaff', {}, async () => {
            const id = staffId(required(user.email, 'An email'))
            const existing = await step('find staff member', () => staff.findById(id))
            if (existing) return existing
            return step('save staff member', () => staff.save({
                id, email: user.email.trim(), name: user.name || id, role: user.role || 'Admin', org: user.org ?? '', active: true
            }))
        })
    }

    async getChaos(): Promise<ChaosSettings> {
        return operation('getChaos', {}, () => currentChaos())
    }

    async setChaos(change: ChaosChange, changedBy: string): Promise<ChaosSettings> {
        return operation('setChaos', { 'chaos.enabled': !!change?.enabled }, () => saveChaos(change, changedBy ?? ''))
    }

    /** One light read through chaos mode, for sending test traffic from the portal. */
    async probe(): Promise<ProbeResult> {
        const started = performance.now()
        return operation('probe', {}, async () => {
            await chaosPoint('probe', 'read')
            await step('count vehicles', () => vehicles.count())
            return { ok: true, durationMs: Math.round(performance.now() - started) }
        })
    }
}
