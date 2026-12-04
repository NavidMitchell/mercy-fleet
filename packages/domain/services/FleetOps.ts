// The contract of the fleet-ops microservice's FleetOpsService, shared by the service and the portal.
// Dates are ISO-8601 strings: arguments and results travel as JSON.

/** Where the service is published: `<zone>~<namespace>.<name>`. */
export const FLEET_OPS_NAMESPACE = 'mercy.fleet'
export const FLEET_OPS_NAME = 'FleetOpsService'

/** Error messages the service sends start with one of these, so the portal can tell them apart. */
export const ErrorTag = {
    /** Chaos mode made this operation fail on purpose. */
    CHAOS: '[chaos]',
    /** The operation failed and could not be fully undone. */
    PARTIAL: '[partial]',
    /** Another staff member already uses the email. */
    DUPLICATE: '[duplicate]',
    /** The vehicle or record named does not exist. */
    NOT_FOUND: '[not-found]'
} as const

export interface ChaosSettings {
    enabled: boolean
    /** Percent of operations that fail, 0 to 100. */
    failurePercent: number
    /** Percent of operations that are delayed, 0 to 100. */
    slowPercent: number
    maxDelayMs: number
    updatedBy: string
    updatedAt: string
}

export interface ChaosChange {
    enabled: boolean
    failurePercent: number
    slowPercent: number
    maxDelayMs: number
}

export interface VisitInput {
    vehicleId: string
    miles: number
    technician: string
    items: string[]
    airFilterChanged: boolean
    cabinFilterChanged: boolean
    techNote: string
    /** The open requests the visit completes. */
    openRequestIds: string[]
}

export interface LoggedVisit {
    serviceRecordId: string
    invoiceNumber: string
}

/** The vehicle fields the portal edits. */
export interface VehicleChanges {
    driver?: string
    slack?: string
    driverContactIssue?: boolean
    outOfService?: boolean
    outOfServiceReason?: string
}

export interface StaffInput {
    name: string
    email: string
    role: string
    org: string
    active: boolean
}

export interface ProbeResult {
    ok: boolean
    durationMs: number
}

/** The one service contract the portal serves. */
export const CONTRACT_ID = 'mercy-regional-ems'
