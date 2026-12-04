import { DateTime, Entity, Id, MultiTenancyType } from '@kinotic-ai/persistence'

/**
 * Chaos mode for the fleet-ops microservice: while it is on, a share of the portal's operations
 * fail on purpose and another share run slowly, so the failures show in the traces. One row, id `global`.
 */
@Entity(MultiTenancyType.NONE)
export class ChaosSetting {
    @Id
    id: string = 'global'

    enabled: boolean = false

    /** Percent of operations that fail, 0 to 100. */
    failurePercent: number = 30

    /** Percent of operations that are delayed, 0 to 100. */
    slowPercent: number = 30

    /** The longest added delay, in milliseconds. */
    maxDelayMs: number = 3000

    updatedBy: string = ''

    @DateTime
    updatedAt: string = new Date().toISOString()
}
