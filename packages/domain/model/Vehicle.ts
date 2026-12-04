import { Entity, Id, MultiTenancyType, NotNull, Text } from '@kinotic-ai/persistence'

/**
 * A unit of the Mercy Regional EMS fleet. The id is the unit number (M-101, S-201, …).
 * Its service status and due dates are worked out from its ServiceRecords, not stored.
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
    /** Vehicle class, such as Type III Ambulance. */
    vehicleClass: string = ''
    year: number = 0
    /** Last odometer reading. */
    miles: number = 0
    vin: string = ''
    /** Id of the Station the unit is based at. */
    stationId: string = ''
    /** Id of the PartsSpec the unit takes. */
    partsSpecId: string = ''

    @Text
    driver: string = ''
    slack: string = ''
    /** The driver could not be reached to schedule service. */
    driverContactIssue: boolean = false

    outOfService: boolean = false
    outOfServiceReason: string = ''
}
