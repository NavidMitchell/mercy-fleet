import { fileURLToPath } from 'node:url'
import { kinoticDecorators } from '@kinotic-ai/persistence/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

export default defineConfig({
    // Compiles the TC39 decorators on entity and repository classes, which Vite leaves in the bundle
    plugins: [kinoticDecorators(), react()],
    resolve: {
        // The deployment builds this UI without building the domain package, so bundle its source
        alias: {
            '@mercy-fleet/domain': fileURLToPath(new URL('../../domain/index.ts', import.meta.url))
        }
    }
})
