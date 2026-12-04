// <kinotic-use> is a custom element registered by @kinotic-ai/app-api/use; React 19 passes it through as is
declare module 'react' {
    namespace JSX {
        interface IntrinsicElements {
            'kinotic-use': { side?: 'left' | 'right' }
        }
    }
}

export {}
