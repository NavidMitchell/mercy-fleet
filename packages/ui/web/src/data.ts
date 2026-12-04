import { Pageable } from '@kinotic-ai/core'
import {
    StaffMemberRepository,
    VehicleRepository,
    type StaffMember,
    type Vehicle
} from '@mercy-fleet/domain'

const vehicles = new VehicleRepository()
const staff = new StaffMemberRepository()

/** A vehicle as the portal's screens use it: the stored entity with its dates as Date objects. */
export type PortalVehicle = Record<string, any>
/** A Users-page row: the stored staff member. */
export type PortalUser = StaffMember

const toDate = (iso: string | undefined | null): Date | null => (iso ? new Date(iso) : null)
const toIso = (d: Date | null | undefined): string | undefined => (d ? d.toISOString() : undefined)

/** Turns a stored vehicle into the shape the screens use, with Date objects for every date. */
function hydrate(v: Vehicle): PortalVehicle {
    return {
        ...v,
        lastService: toDate(v.lastService),
        nextService: toDate(v.nextService),
        airFilterDue: toDate(v.airFilterDue),
        cabinFilterDue: toDate(v.cabinFilterDue),
        hist: (v.hist ?? []).map(h => ({ ...h, date: toDate(h.date), decal: toDate(h.decal), note: h.note ?? null })),
        invoices: (v.invoices ?? []).map(i => ({ ...i, date: toDate(i.date) })),
        inspections: (v.inspections ?? []).map(i => ({ ...i, date: toDate(i.date) })),
        notes: v.notes ?? []
    }
}

/** Turns a vehicle of the screens' shape back into the stored entity. */
export function dehydrate(v: PortalVehicle): Vehicle {
    const out: Vehicle = {
        id: v.id,
        unit: v.unit,
        chassis: v.chassis,
        engine: v.engine,
        body: v.body,
        parts: v.parts,
        cls: v.cls,
        year: v.year,
        miles: v.miles,
        vin: v.vin,
        loc: v.loc,
        status: v.status,
        lastService: toIso(v.lastService) ?? '',
        nextService: toIso(v.nextService) ?? '',
        lastDays: v.lastDays,
        driver: v.driver,
        slack: v.slack,
        airFilterDue: toIso(v.airFilterDue) ?? '',
        hist: (v.hist ?? []).map((h: any) => {
            const visit: any = { date: toIso(h.date) ?? '', miles: h.miles, tech: h.tech, items: h.items, decal: toIso(h.decal) ?? '' }
            if (h.note) visit.note = h.note
            return visit
        }),
        invoices: (v.invoices ?? []).map((i: any) => ({ ...i, date: toIso(i.date) ?? '' })),
        inspections: (v.inspections ?? []).map((i: any) => ({ ...i, date: toIso(i.date) ?? '' })),
        notes: v.notes ?? []
    }
    const cabin = toIso(v.cabinFilterDue)
    if (cabin) out.cabinFilterDue = cabin
    return out
}

export const staffId = (email: string) => email.trim().toLowerCase()

/**
 * Loads the fleet and the staff list. The first time anyone opens the portal the database is
 * empty, so it is filled with the sample fleet and users. Every row has a fixed id, so two
 * people opening it at once write the same rows.
 */
export async function loadPortal(sampleFleet: () => PortalVehicle[], sampleUsers: Omit<PortalUser, 'id'>[]) {
    let [vehiclePage, staffPage] = await Promise.all([
        vehicles.findAll(Pageable.create(0, 200)),
        staff.findAll(Pageable.create(0, 200))
    ])

    if (vehiclePage.totalElements === 0) {
        await vehicles.bulkSave(sampleFleet().map(dehydrate))
        await vehicles.syncIndex()
        vehiclePage = await vehicles.findAll(Pageable.create(0, 200))
    }
    if (staffPage.totalElements === 0) {
        await staff.bulkSave(sampleUsers.map(u => ({ ...u, id: staffId(u.email) })))
        await staff.syncIndex()
        staffPage = await staff.findAll(Pageable.create(0, 200))
    }

    const fleet = [...(vehiclePage.content ?? [])].map(hydrate)
    // Keep the sample fleet's order; any unit added later goes after it, by unit number
    const order = new Map(sampleFleet().map((v, i) => [v.id, i]))
    const rank = (v: PortalVehicle) => order.get(v.id) ?? Number.MAX_SAFE_INTEGER
    fleet.sort((a, b) => rank(a) - rank(b) || a.unit.localeCompare(b.unit, 'en', { numeric: true }))
    const users = [...(staffPage.content ?? [])].sort((a, b) => a.name.localeCompare(b.name))
    return { fleet, users }
}

/** Saves the fields of a vehicle that changed. */
export async function updateVehicle(id: string, changes: Partial<Vehicle>): Promise<void> {
    await vehicles.update({ id, ...changes } as Vehicle)
}

/** Saves a staff member; when the email changed, the row under the old email is removed. */
export async function saveStaff(user: PortalUser, previousId?: string): Promise<PortalUser> {
    const next = { ...user, id: staffId(user.email) }
    const saved = await staff.save(next)
    if (previousId && previousId !== next.id) await staff.deleteById(previousId)
    return saved
}
