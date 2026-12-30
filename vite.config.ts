import { reactRouter } from '@react-router/dev/vite'
import tailwindcss from '@tailwindcss/vite'
import { defineConfig } from 'vite'

export default defineConfig({ plugins: [tailwindcss(), reactRouter()], worker: { format: 'es' }, optimizeDeps: { include: ['libheif-js/wasm-bundle', 'fflate', 'lucide-react'], exclude: ['@jsquash/avif', '@jsquash/webp', '@jsquash/oxipng'] } })
