import { DateTime, Entity, Id, MultiTenancyType } from '@kinotic-ai/persistence'

/** A used oil and filter haul to the recycler, kept for DEQ compliance. */
@Entity(MultiTenancyType.NONE)
export class DisposalRecord {
    @Id
    id: string = ''

    @DateTime
    hauledAt: string = ''

    oilGallons: number = 0
    filterCount: number = 0
    filterNote: string = ''
    hauler: string = ''
    manifest: string = ''
    status: string = 'Complete'
}
