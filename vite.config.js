import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { spawn } from 'node:child_process'
import net from 'node:net'

function ensureApiInDev() {
  return {
    name: 'creatons-dev-api',
    configureServer(server) {
      let apiProc = null
      const checkPort = () =>
        new Promise((resolve) => {
          const sock = net.createConnection({ host: '127.0.0.1', port: 3030 })
          sock.once('connect', () => {
            sock.destroy()
            resolve(true)
          })
          sock.once('error', () => resolve(false))
        })

      checkPort().then((running) => {
        if (running) return
        apiProc = spawn(process.execPath, ['server/index.js', '--port=3030'], {
          stdio: 'inherit',
        })
      })

      server.httpServer?.once('close', () => {
        if (apiProc && !apiProc.killed) apiProc.kill()
      })
    },
  }
}

export default defineConfig({
  plugins: [react(), ensureApiInDev()],
  server: {
    fs: { deny: ['.env', '.env.*', '*.{crt,pem}', '**/.git/**', '**/data/**', '**/*.sqlite*'] },
    proxy: { '/api': { target: 'http://127.0.0.1:3030', changeOrigin: false } },
  },
})
