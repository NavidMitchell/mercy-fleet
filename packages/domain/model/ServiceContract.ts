import { DateTime, Entity, Id, MultiTenancyType, NotNull, Precision, PrecisionType } from '@kinotic-ai/persistence'

/** The service contract with a fleet customer: what each visit includes and who to call. */
@Entity(MultiTenancyType.NONE)
export class ServiceContract {
    @Id
    id: string = ''

    @NotNull
    customerName: string = ''
    providerName: string = ''
    providerPhone: string = ''
    providerAddress: string = ''

    /** First day of the current route cycle; the cycle repeats every cycleDays days. */
    @DateTime
    cycleStart: string = ''
    cycleDays: number = 28
    serviceIntervalDays: number = 30
    airFilterIntervalDays: number = 90
    cabinFilterIntervalDays: number = 180

    oilGrade: string = ''
    oilBrand: string = ''
    oilSpec: string = ''
    oilNote: string = ''
    /** The checklist every monthly visit covers. */
    services: string[] = []
    decalNote: string = ''
    markerNote: string = ''

    @Precision(PrecisionType.DOUBLE)
    airFilterCharge: number = 0

    fleetManagerName: string = ''
    fleetManagerTitle: string = ''
    fleetManagerPhone: string = ''
    fleetManagerEmail: string = ''

    /** How the route schedule runs, one point per line. */
    scheduleNotes: string[] = []
    perUnitTimeNote: string = ''
}
