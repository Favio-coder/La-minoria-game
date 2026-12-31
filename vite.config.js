import react, { reactCompilerPreset } from '@vitejs/plugin-react'
import babel from '@rolldown/plugin-babel'
import { defineConfig, loadEnv } from 'vite'
import { localBackendPlugin } from './backend/local/server.js'

// https://vite.dev/config/
export default defineConfig(({ command, mode, isPreview }) => {
  const env = { ...loadEnv(mode, process.cwd(), 'VITE_'), ...process.env }
  // Sin configuración de AWS, `npm run dev` usa el backend local en memoria.
  const local = env.VITE_BACKEND === 'local' || (command === 'serve' && !isPreview && !env.VITE_APPSYNC_URL)
  return {
    devtools: {
      // Remove this `apply` property to enable devtools for build as well
      apply: 'serve',
    },
    define: { __LOCAL_BACKEND__: JSON.stringify(local) },
    server: { host: true },
    plugins: [
      react(),
      babel({ presets: [reactCompilerPreset()] }),
      ...(local ? [localBackendPlugin()] : []),
    ],
  }
})
