import { Entity, Id, MultiTenancyType } from '@kinotic-ai/persistence'

/** One day of the repeating route cycle. */
@Entity(MultiTenancyType.NONE)
export class ScheduleDay {
    @Id
    id: string = ''

    /** 1 to the contract's cycleDays; day 1 is a Monday. */
    cycleDay: number = 0
    /** run, shop, flex or off. */
    kind: string = ''
    /** Short label on the calendar chip. */
    label: string = ''
    /** The Station a run visits; empty on other days. */
    stationId: string = ''
    title: string = ''
    timeWindow: string = ''
    detail: string = ''
}
