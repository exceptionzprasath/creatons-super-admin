import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { spawn } from 'node:child_process'
import net from 'node:net'

function ensureApiInDev() {
  return {
    name: 'creatons-dev-api',
    async configureServer(server) {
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

      const running = await checkPort()
      if (!running) {
        apiProc = spawn(process.execPath, ['server/index.js', '--port=3030'], {
          stdio: 'inherit',
        })
        for (let i = 0; i < 40; i++) {
          if (apiProc.exitCode !== null) break
          if (await checkPort()) break
          await new Promise((r) => setTimeout(r, 100))
        }
      }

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
