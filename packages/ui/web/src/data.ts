import { Pageable } from '@kinotic-ai/core'
import {
    BulletinRepository,
    DisposalRecordRepository,
    FleetNoteRepository,
    InspectionReportRepository,
    InvoiceRepository,
    PartsSpecRepository,
    ScheduleDayRepository,
    ServiceContractRepository,
    ServiceRecordRepository,
    ServiceRequestRepository,
    StaffMemberRepository,
    StationRepository,
    VehicleRepository,
    type FleetNote,
    type Invoice,
    type ServiceContract,
    type ServiceRecord,
    type ServiceRequest,
    type StaffMember,
    type Vehicle
} from '@mercy-fleet/domain'

const repos = {
    bulletins: new BulletinRepository(),
    disposals: new DisposalRecordRepository(),
    notes: new FleetNoteRepository(),
    inspections: new InspectionReportRepository(),
    invoices: new InvoiceRepository(),
    parts: new PartsSpecRepository(),
    schedule: new ScheduleDayRepository(),
    contracts: new ServiceContractRepository(),
    records: new ServiceRecordRepository(),
    requests: new ServiceRequestRepository(),
    staff: new StaffMemberRepository(),
    stations: new StationRepository(),
    vehicles: new VehicleRepository()
}

/** The one contract the portal serves. */
export const CONTRACT_ID = 'mercy-regional-ems'

const DAY = 86_400_000
const toDate = (iso?: string | null) => (iso ? new Date(iso) : null)
const startOfDay = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate())
const daysBetween = (from: Date, to: Date) => Math.round((startOfDay(to).getTime() - startOfDay(from).getTime()) / DAY)
const addDays = (d: Date, n: number) => new Date(d.getTime() + n * DAY)

/**
 * Every row of an entity, a page at a time. The server may answer with fewer rows than asked for,
 * so a short page does not mean the last one: only the total, or an empty page, ends the reading.
 */
async function all<T>(repo: { findAll(p: Pageable): Promise<{ content?: T[] | null, totalElements?: number | null }> }): Promise<T[]> {
    const rows: T[] = []
    for (let page = 0; page < 1000; page++) {
        const result = await repo.findAll(Pageable.create(page, 500))
        const content = result.content ?? []
        rows.push(...content)
        if (content.length === 0 || (result.totalElements != null && rows.length >= result.totalElements)) break
    }
    return rows
}

const groupBy = <T>(rows: T[], key: (row: T) => string) => {
    const map = new Map<string, T[]>()
    rows.forEach(row => { const k = key(row); map.set(k, [...(map.get(k) ?? []), row]) })
    return map
}

/** Reference data the screens read: stations, the contract, parts specs, bulletins, the route cycle and the disposal log. */
export type ReferenceData = ReturnType<typeof toReference>

function toReference(contract: ServiceContract, stations: any[], parts: any[], bulletins: any[], days: any[], disposals: any[], today: Date) {
    const cycleStart = toDate(contract.cycleStart) ?? today
    const cycleDays = contract.cycleDays || 28
    const sinceStart = daysBetween(cycleStart, today)
    const cycleDay = ((sinceStart % cycleDays) + cycleDays) % cycleDays + 1
    const sortedDays = [...days].sort((a, b) => a.cycleDay - b.cycleDay)
    const weeks: any[][] = []
    sortedDays.forEach(d => {
        const w = Math.floor((d.cycleDay - 1) / 7)
        ;(weeks[w] ??= []).push({ day: d.cycleDay, kind: d.kind, chip: d.label, locId: d.stationId || null, loc: d.title, win: d.timeWindow || null, det: d.detail || null })
    })
    return {
        today,
        cycleDay,
        cycleDays,
        currentWeek: Math.floor((cycleDay - 1) / 7),
        locations: [...stations].sort((a, b) => a.sortOrder - b.sortOrder)
            .map(s => ({ id: s.id, name: s.name, color: s.color, hub: !!s.hub, cadence: s.cadence, address: s.address, miles: s.roundTripMiles ?? 0 })),
        rfp: {
            customer: contract.customerName,
            provider: { name: contract.providerName, phone: contract.providerPhone, address: contract.providerAddress },
            oil: { grade: contract.oilGrade, brand: contract.oilBrand, spec: contract.oilSpec, note: contract.oilNote },
            services: contract.services ?? [],
            decal: contract.decalNote,
            marker: contract.markerNote,
            airFilterCharge: contract.airFilterCharge ?? 0,
            intervals: { service: contract.serviceIntervalDays || 30, air: contract.airFilterIntervalDays || 90, cabin: contract.cabinFilterIntervalDays || 180 },
            fleetMgr: { name: contract.fleetManagerName, title: contract.fleetManagerTitle, phone: contract.fleetManagerPhone, email: contract.fleetManagerEmail },
            scheduleNotes: contract.scheduleNotes ?? [],
            perUnitTimeNote: contract.perUnitTimeNote
        },
        parts: Object.fromEntries(parts.map(p => [p.id, { oilFilter: p.oilFilter, airFilter: p.airFilter, cabinFilter: p.cabinFilter || null, oilQts: p.oilQuarts ?? 0, rate: p.serviceRate ?? 0 }])),
        tsbs: bulletins.map(b => ({ id: b.id, applies: b.appliesTo ?? [], title: b.title, action: b.action, date: b.issued })),
        schedule: weeks,
        deqLog: [...disposals].sort((a, b) => b.hauledAt.localeCompare(a.hauledAt))
            .map(d => ({ date: toDate(d.hauledAt), oil: `${d.oilGallons} gal`, filters: d.filterNote ? `${d.filterCount} (${d.filterNote})` : String(d.filterCount), hauler: d.manifest ? `${d.hauler} — manifest #${d.manifest}` : d.hauler, status: d.status }))
    }
}

/**
 * Builds the vehicle the screens use: the stored unit with its history, invoices, inspections,
 * notes and open requests attached, and its status and due dates worked out from them.
 */
function toPortalVehicle(v: Vehicle, ref: ReferenceData, records: ServiceRecord[], invoices: Invoice[], inspections: any[], notes: FleetNote[], requests: ServiceRequest[]) {
    const stationName = (id: string) => ref.locations.find(l => l.id === id)?.name ?? id
    const hist = [...records].sort((a, b) => b.servicedAt.localeCompare(a.servicedAt)).map(h => ({
        id: h.id, date: toDate(h.servicedAt)!, miles: h.miles, tech: h.technician, items: h.items ?? [],
        air: !!h.airFilterChanged, cabin: !!h.cabinFilterChanged,
        decal: addDays(toDate(h.servicedAt)!, ref.rfp.intervals.service), note: h.techNote || null
    }))
    const lastService = hist[0]?.date ?? null
    const nextService = lastService ? addDays(lastService, ref.rfp.intervals.service) : ref.today
    const lastDays = lastService ? daysBetween(lastService, ref.today) : 999
    const lastAir = hist.find(h => h.air)?.date
    const lastCabin = hist.find(h => h.cabin)?.date
    // Only the Transit ambulances get the semiannual cabin filter under the contract
    const hasCabin = v.partsSpecId.startsWith('transit')
    const openRequests = requests.filter(q => q.status === 'Open')
        .map(q => ({ ...q, date: toDate(q.requestedAt) }))

    // Out of service and driver contact come first; otherwise the time since the last visit decides
    const status = v.outOfService ? 'oos'
        : v.driverContactIssue ? 'contact'
        : lastDays > ref.rfp.intervals.service ? 'overdue'
        : lastDays >= ref.rfp.intervals.service - 8 || openRequests.length ? 'due'
        : 'ok'

    return {
        ...v,
        cls: v.vehicleClass,
        loc: v.stationId,
        parts: v.partsSpecId,
        status,
        lastDays,
        neverServiced: !lastService,
        /** Days past the service interval, or null when the unit was never serviced. */
        overdueDays: lastService ? lastDays - ref.rfp.intervals.service : null,
        lastService,
        nextService,
        airFilterDue: addDays(lastAir ?? lastService ?? ref.today, ref.rfp.intervals.air),
        cabinFilterDue: hasCabin ? addDays(lastCabin ?? lastService ?? ref.today, ref.rfp.intervals.cabin) : null,
        hist,
        invoices: [...invoices].sort((a, b) => b.issuedAt.localeCompare(a.issuedAt)).map(i => ({
            id: i.invoiceNumber, rowId: i.id, date: toDate(i.issuedAt), desc: i.description, amount: i.amount, status: i.status, batch: `${stationName(i.stationId || v.stationId)} batch`
        })),
        inspections: [...inspections].sort((a, b) => b.inspectedAt.localeCompare(a.inspectedAt)).map(i => ({
            date: toDate(i.inspectedAt), type: i.inspectionType, result: i.result, brakes: i.brakes, tires: i.tires
        })),
        notes: [...notes].sort((a, b) => b.createdAt.localeCompare(a.createdAt)).map(n => ({ text: n.message, who: n.author, when: toDate(n.createdAt) })),
        openRequests
    }
}

export type PortalVehicle = ReturnType<typeof toPortalVehicle>

/** Loads everything the portal shows. Returns null for `ref` when the test data has not been loaded yet. */
export async function loadPortal() {
    const [contract, stations, parts, bulletins, days, disposals, staff, vehicles, records, invoices, inspections, notes, requests] = await Promise.all([
        repos.contracts.findById(CONTRACT_ID),
        all(repos.stations), all(repos.parts), all(repos.bulletins), all(repos.schedule), all(repos.disposals),
        all(repos.staff), all(repos.vehicles), all(repos.records), all(repos.invoices), all(repos.inspections), all(repos.notes), all(repos.requests)
    ])
    if (!contract) return { ref: null, fleet: [], users: staff }

    const ref = toReference(contract, stations, parts, bulletins, days, disposals, new Date())
    const by = {
        records: groupBy(records, r => r.vehicleId), invoices: groupBy(invoices, r => r.vehicleId),
        inspections: groupBy(inspections, r => r.vehicleId), notes: groupBy(notes, r => r.vehicleId), requests: groupBy(requests, r => r.vehicleId)
    }
    const fleet = vehicles
        .map(v => toPortalVehicle(v, ref, by.records.get(v.id) ?? [], by.invoices.get(v.id) ?? [], by.inspections.get(v.id) ?? [], by.notes.get(v.id) ?? [], by.requests.get(v.id) ?? []))
        .sort((a, b) => a.unit.localeCompare(b.unit, 'en', { numeric: true }))
    const users = [...staff].sort((a, b) => a.name.localeCompare(b.name))
    return { ref, fleet, users }
}

export const staffId = (email: string) => email.trim().toLowerCase()

/** A change the person can fix, with a message to show them as it is. */
export class InputError extends Error {}

/** What to tell the person when a change failed. `failed` says what did not happen, such as "The note didn't save." */
export const failureMessage = (e: unknown, failed: string) =>
    e instanceof InputError ? e.message : `${failed} Try again.`

export type StaffInput = Omit<StaffMember, 'id'>

/**
 * Saves a staff member, whose id is their email. `previousId` is their row before an email
 * change, removed once the new one is saved, or null for someone new.
 */
export async function saveStaff(user: StaffInput, previousId: string | null): Promise<StaffMember> {
    const email = user.email.trim()
    const id = staffId(email)
    if (id !== previousId && await repos.staff.findById(id)) throw new InputError(`${email} is already on the Users list. Use a different email.`)
    const saved = await repos.staff.save({ ...user, email, id })
    if (previousId && previousId !== id) await repos.staff.deleteById(previousId)
    return saved
}

/** The vehicle fields the portal edits. */
export type VehicleChanges = Partial<Pick<Vehicle, 'driver' | 'slack' | 'driverContactIssue' | 'outOfService' | 'outOfServiceReason'>>

export async function updateVehicle(id: string, changes: VehicleChanges): Promise<void> {
    await repos.vehicles.update({ id, ...changes } as Vehicle)
}

export async function addNote(vehicleId: string, message: string, author: string): Promise<void> {
    await repos.notes.save({ id: null, vehicleId, message, author, createdAt: new Date().toISOString() })
}

export async function requestService(vehicleId: string, reason: string, requestedBy: string): Promise<void> {
    await repos.requests.save({ id: null, vehicleId, reason, requestedBy, requestedAt: new Date().toISOString(), status: 'Open' })
}

export interface VisitInput {
    miles: number
    technician: string
    items: string[]
    airFilterChanged: boolean
    cabinFilterChanged: boolean
    techNote: string
}

/**
 * Logs a completed visit: the service record, its invoice, the new odometer reading, and the
 * vehicle's open requests marked completed.
 */
export async function logService(v: PortalVehicle, ref: ReferenceData, visit: VisitInput): Promise<void> {
    const now = new Date().toISOString()
    const record = await repos.records.save({ id: null, vehicleId: v.id, servicedAt: now, ...visit })
    const rate = ref.parts[v.partsSpecId]?.rate ?? 0
    await repos.invoices.save({
        id: null,
        invoiceNumber: `INV-${new Date().getFullYear()}-${Date.now().toString(36).slice(-5).toUpperCase()}`,
        vehicleId: v.id, stationId: v.stationId, serviceRecordId: record.id ?? '', issuedAt: now,
        description: visit.airFilterChanged ? 'Monthly service + engine air filter' : 'Monthly mobile service',
        amount: rate + (visit.airFilterChanged ? ref.rfp.airFilterCharge : 0),
        status: 'Submitted'
    })
    await repos.vehicles.update({ id: v.id, miles: Math.max(v.miles, visit.miles) } as Vehicle)
    // Only stored fields go back: the mapping rejects fields it does not know
    for (const q of v.openRequests) await repos.requests.update({ id: q.id, status: 'Completed' } as ServiceRequest)
}
