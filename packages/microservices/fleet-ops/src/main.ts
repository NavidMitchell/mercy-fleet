import { appZone } from '@kinotic-ai/app-api'
import { Kinotic } from '@kinotic-ai/core'
import config from '../../../../.config/kinotic.config'
// The service definitions must be registered before any service is instantiated
import './generated/ServiceDefinitions.ts'

// Kinotic records a span for every service invocation, on both the calling and the receiving
// side. Deployed, the runtime workload preloads the OpenTelemetry SDK into this process and
// exports them through its node. src/chaos.ts adds a span per step, chaos faults and counters.

// The zone prefix must be set before any @Publish class is instantiated.
Kinotic.zonePrefix = appZone(config.organizationId, config.applicationId)

const { FleetOpsService } = await import('./services/FleetOpsService.ts')
new FleetOpsService()

// Resolves the server from KINOTIC_SERVER_HOST / KINOTIC_SERVER_PORT / KINOTIC_SERVER_USE_SSL and
// the credentials from KINOTIC_CLIENT_ID + KINOTIC_CLIENT_SECRET, or KINOTIC_TOKEN.
await Kinotic.connect()
console.log(`fleet-ops running in zone ${Kinotic.zonePrefix}`)
