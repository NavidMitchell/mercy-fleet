import { Entity, Id, MultiTenancyType, NotNull } from '@kinotic-ai/persistence'

/** A Mercy Regional EMS station the mobile unit visits. */
@Entity(MultiTenancyType.NONE)
export class Station {
    @Id
    id: string = ''

    @NotNull
    name: string = ''
    address: string = ''
    /** Color the station is drawn in on the calendar and charts. */
    color: string = ''
    /** A hub station is serviced twice a cycle. */
    hub: boolean = false
    /** When service runs there, in words. */
    cadence: string = ''
    /** Round trip from the shop, in miles. */
    roundTripMiles: number = 0
    sortOrder: number = 0
}
