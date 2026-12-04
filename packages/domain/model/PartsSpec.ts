import { Entity, Id, MultiTenancyType, Precision, PrecisionType } from '@kinotic-ai/persistence'

/** Filters, oil capacity and the monthly service rate for one engine family. */
@Entity(MultiTenancyType.NONE)
export class PartsSpec {
    @Id
    id: string = ''

    label: string = ''
    oilFilter: string = ''
    airFilter: string = ''
    /** Empty for chassis without a cabin filter. */
    cabinFilter: string = ''

    @Precision(PrecisionType.DOUBLE)
    oilQuarts: number = 0

    @Precision(PrecisionType.DOUBLE)
    serviceRate: number = 0
}
