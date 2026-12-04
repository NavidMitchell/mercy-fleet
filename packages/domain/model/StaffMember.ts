import { Entity, Id, MultiTenancyType, NotNull } from '@kinotic-ai/persistence'

/** A person listed on the portal's Users page, with their role. The id is the email in lower case. */
@Entity(MultiTenancyType.NONE)
export class StaffMember {
    @Id
    id: string = ''

    @NotNull
    name: string = ''

    @NotNull
    email: string = ''

    /** Admin, Technician or Customer (Mercy). */
    role: string = 'Technician'

    org: string = ''

    active: boolean = true
}
