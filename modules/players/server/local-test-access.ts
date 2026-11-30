
import 'server-only'

export function isSameOrigin(request: Request) {
  const origin = request.headers.get('origin')
  return !origin || origin === new URL(request.url).origin
}

export function isLocalDevelopmentRequest(request: Request) {
  const port = process.env.TEAMBOARD_INTERNAL_LOOPBACK_PORT

  if (
    process.env.NODE_ENV !== 'development' ||
    process.env.VERCEL ||
    process.env.VERCEL_ENV ||
    process.env.VERCEL_URL ||
    process.env.VERCEL_REGION ||
    !port
  ) {
    return false
  }

  const loopbackHosts = [
    `127.0.0.1:${port}`,
    `localhost:${port}`,
  ]

  const host = request.headers.get('host')
  const url = new URL(request.url)
  const origin = request.headers.get('origin')
  const forwardedHost = request.headers.get('x-forwarded-host')
  const forwardedFor = request.headers.get('x-forwarded-for')
  const site = request.headers.get('sec-fetch-site')

  return (
    url.protocol === 'http:' &&
    loopbackHosts.includes(url.host) &&
    host !== null &&
    loopbackHosts.includes(host) &&
    (!forwardedHost || forwardedHost === host) &&
    (!forwardedFor ||
      forwardedFor === '127.0.0.1' ||
      forwardedFor === '::ffff:127.0.0.1') &&
    (!site || site === 'same-origin' || site === 'none') &&
    (!origin || origin === `http://${host}`)
  )
}

export function isLocalTestRequest(request: Request) {
  return (
    process.env.TEAMBOARD_LOCAL_TEST_MODE === 'true' &&
    isLocalDevelopmentRequest(request)
  )
}
