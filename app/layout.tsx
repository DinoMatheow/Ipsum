import { appName } from '@/lib/brand'
import { Analytics } from '@vercel/analytics/next'
import type { Metadata, Viewport } from 'next'
import { QueryProvider } from '@/providers/query-provider'
import './globals.css'

export const metadata: Metadata = {
  title: `${appName} — El equipo, en juego`,
  description: `Organiza las alineaciones de fútbol 7, básquet y vóley de tu equipo con ${appName}.`,
  generator: 'v0.app',
  icons: {
    icon: { url: '/ipsum-monogram.svg', type: 'image/svg+xml', sizes: 'any' },
    apple: { url: '/ipsum-apple-touch-icon.png', sizes: '180x180' },
  },
}

export const viewport: Viewport = {
  colorScheme: 'dark',
  themeColor: '#101014',
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html lang="es">
      <body className="antialiased">
        <QueryProvider>
          {children}
          {process.env.NODE_ENV === 'production' && <Analytics />}
        </QueryProvider>
      </body>
    </html>
  )
}
