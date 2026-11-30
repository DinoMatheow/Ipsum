import { spawn } from 'node:child_process'
import { createRequire } from 'node:module'

const args = process.argv.slice(2)
if (
  process.env.NODE_ENV === 'production' ||
  ['VERCEL', 'VERCEL_ENV', 'VERCEL_URL', 'VERCEL_REGION'].some(
    (key) => process.env[key],
  ) ||
  args.some((arg) => arg !== '--webpack')
) {
  console.error('El modo de prueba solo se inicia en desarrollo local.')
  process.exitCode = 1
} else {
  const port = process.env.PORT || '3000'
  if (!/^[1-9]\d{0,4}$/.test(port) || Number(port) > 65535) {
    console.error('PORT debe ser un puerto TCP válido.')
    process.exitCode = 1
  } else {
    const require = createRequire(import.meta.url)
    const child = spawn(
      process.execPath,
      [
        require.resolve('next/dist/bin/next'),
        'dev',
        '--hostname',
        '127.0.0.1',
        '--port',
        port,
        ...args,
      ],
      {
        stdio: 'inherit',
        env: { ...process.env, TEAMBOARD_INTERNAL_LOOPBACK_PORT: port },
      },
    )
    child.on('error', () => {
      console.error('No se pudo iniciar el servidor local.')
      process.exitCode = 1
    })
    child.on('exit', (code) => {
      process.exitCode = code ?? 1
    })
    for (const signal of ['SIGINT', 'SIGTERM']) {
      process.once(signal, () => child.kill(signal))
    }
  }
}
