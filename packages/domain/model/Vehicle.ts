import { DateTime, Entity, Id, MultiTenancyType, NotNull, Text } from '@kinotic-ai/persistence'

/** One monthly visit in a vehicle's service history. Dates are ISO-8601 strings. */
export class ServiceVisit {
    date: string = ''
    miles: number = 0
    tech: string = ''
    items: string[] = []
    decal: string = ''
    note?: string
}

/** An invoice for a vehicle's service, batched by station. */
export class VehicleInvoice {
    id: string = ''
    date: string = ''
    desc: string = ''
    amount: number = 0
    status: string = ''
    batch: string = ''
}

/** An annual safety inspection report. */
export class Inspection {
    date: string = ''
    type: string = ''
    result: string = ''
    brakes: string = ''
    tires: string = ''
}

/** A note a technician or customer added to a vehicle. */
export class VehicleNote {
    text: string = ''
    who: string = ''
    when: string = ''
}

/**
 * A unit of the Mercy Regional EMS fleet. Every signed-in user sees the same fleet,
 * so the entity is not tenant-scoped. The id is the unit number (M-101, S-201, …).
 */
@Entity(MultiTenancyType.NONE)
export class Vehicle {
    @Id
    id: string = ''

    @NotNull
    unit: string = ''

    @Text
    chassis: string = ''

    engine: string = ''
    /** Silhouette drawn for the unit: van, box, suv or pickup. */
    body: string = ''
    /** Key of the parts spec the unit takes. */
    parts: string = ''
    /** Vehicle class, such as Type III Ambulance. */
    cls: string = ''
    year: number = 0
    miles: number = 0
    vin: string = ''
    /** Station id the unit is based at. */
    loc: string = ''
    /** ok, due, overdue, oos or contact. */
    status: string = 'ok'

    @DateTime
    lastService: string = ''

    @DateTime
    nextService: string = ''

    lastDays: number = 0

    @Text
    driver: string = ''

    slack: string = ''

    @DateTime
    airFilterDue: string = ''

    @DateTime
    cabinFilterDue?: string

    hist: ServiceVisit[] = []
    invoices: VehicleInvoice[] = []
    inspections: Inspection[] = []
    notes: VehicleNote[] = []
}
