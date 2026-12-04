import { appZone } from '@kinotic-ai/app-api'
import { Kinotic, type IServiceProxy } from '@kinotic-ai/core'
import {
    ErrorTag,
    FLEET_OPS_NAME,
    FLEET_OPS_NAMESPACE,
    type ChaosChange,
    type ChaosSettings,
    type LoggedVisit,
    type ProbeResult,
    type StaffInput,
    type StaffMember,
    type VehicleChanges,
    type VisitInput
} from '@mercy-fleet/domain'

// The fleet-ops microservice's FleetOpsService, which makes every change the portal saves.
const ADDRESS = `${appZone('navid-test', 'mercy-fleet')}~${FLEET_OPS_NAMESPACE}.${FLEET_OPS_NAME}`

let proxy: IServiceProxy | null = null
const call = <T>(method: string, args: unknown[]): Promise<T> => {
    proxy ??= Kinotic.serviceProxy(ADDRESS)
    return proxy.invoke(method, args)
}

export const fleetOps = {
    logService: (visit: VisitInput) => call<LoggedVisit>('logService', [visit]),
    requestService: (vehicleId: string, reason: string, requestedBy: string) => call<void>('requestService', [vehicleId, reason, requestedBy]),
    addNote: (vehicleId: string, message: string, author: string) => call<void>('addNote', [vehicleId, message, author]),
    updateVehicle: (vehicleId: string, changes: VehicleChanges) => call<void>('updateVehicle', [vehicleId, changes]),
    saveStaff: (user: StaffInput, previousId: string | null) => call<StaffMember>('saveStaff', [user, previousId]),
    ensureStaff: (user: StaffInput) => call<StaffMember>('ensureStaff', [user]),
    getChaos: () => call<ChaosSettings>('getChaos', []),
    setChaos: (change: ChaosChange, changedBy: string) => call<ChaosSettings>('setChaos', [change, changedBy]),
    probe: () => call<ProbeResult>('probe', [])
}

const messageOf = (e: unknown) => String((e as { message?: unknown })?.message ?? e ?? '')
const strip = (message: string, tag: string) => message.slice(message.indexOf(tag) + tag.length).trim()

/** Whether chaos mode caused the failure. */
export const isChaos = (e: unknown) => messageOf(e).includes(ErrorTag.CHAOS)

/** Why an operation failed, in the service's words, without the tag in front. */
export function failureReason(e: unknown): string {
    const message = messageOf(e)
    const tag = Object.values(ErrorTag).find(t => message.includes(t))
    return tag ? strip(message, tag) : message
}

/** What to tell the person when a change failed. `failed` says what did not happen, such as "The note didn't save." */
export function failureMessage(e: unknown, failed: string): string {
    const message = messageOf(e)
    if (message.includes(ErrorTag.PARTIAL)) return 'Part of the visit saved before it failed. Check the unit’s history before logging it again.'
    if (message.includes(ErrorTag.DUPLICATE)) return `${strip(message, ErrorTag.DUPLICATE)}. Use a different email.`
    if (message.includes(ErrorTag.NOT_FOUND)) return 'That unit is no longer in the fleet. Reload the page.'
    if (message.includes(ErrorTag.CHAOS)) return `${failed} Chaos mode failed it on purpose. Try again.`
    return `${failed} Try again.`
}
