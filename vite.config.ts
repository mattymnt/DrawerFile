import { reactRouter } from '@react-router/dev/vite'
import tailwindcss from '@tailwindcss/vite'
import { defineConfig } from 'vite'
import { assetManifest, productionDependencies } from './scripts/postbuild.ts'

export default defineConfig({ define: { __ASSETS__: JSON.stringify(assetManifest()), __DEPENDENCIES__: JSON.stringify(productionDependencies().map(({ name, version, license }) => ({ name, version, license }))) }, plugins: [tailwindcss(), reactRouter()], worker: { format: 'es' }, optimizeDeps: { include: ['libheif-js/wasm-bundle', 'fflate', 'lucide-react'], exclude: ['@jsquash/avif', '@jsquash/webp', '@jsquash/oxipng'] } })
