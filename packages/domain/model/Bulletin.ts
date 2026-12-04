import { Entity, Id, MultiTenancyType, Text } from '@kinotic-ai/persistence'

/** A technical service bulletin (TSB or SSM) for one or more chassis. */
@Entity(MultiTenancyType.NONE)
export class Bulletin {
    @Id
    id: string = ''

    @Text
    title: string = ''
    action: string = ''
    /** Year and month issued, such as 2024-06. */
    issued: string = ''
    /** Chassis names it applies to, such as Ford Transit 250. */
    appliesTo: string[] = []
}
