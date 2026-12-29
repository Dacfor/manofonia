import basicSsl from '@vitejs/plugin-basic-ssl'
import { defineConfig } from 'vite'

// Phones only grant camera access over HTTPS: `npm run dev:phone` serves a
// self-signed certificate on the local network.
export default defineConfig(({ mode }) => ({
  plugins: mode === 'phone' ? [basicSsl()] : [],
  server: mode === 'phone' ? { host: true } : {},
  worker: { format: 'es' as const },
}))
