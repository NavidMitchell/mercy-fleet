import type { KinoticProjectConfig } from '@kinotic-ai/app-api'

const config: KinoticProjectConfig = {
  organizationId: "navid-test",
  applicationId: "mercy-fleet",
  projectId: "mercy-fleet-main",
  entitiesPaths: [
    {
      path: "packages/domain/model",
      repositoryPath: "packages/domain/repositories",
      mirrorFolderStructure: true
    }
  ],
  servicesPaths: ["packages/microservices/fleet-ops/src/services"],
  generatedPath: "packages/microservices/fleet-ops/src/generated",
  fileExtensionForImports: ".js",
  validate: false
}

export default config
