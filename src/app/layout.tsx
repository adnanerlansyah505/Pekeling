import type { Metadata, Viewport } from 'next';
import { PwaRegister } from '@/components/pwa-register';
import './globals.css';

const APP_NAME = 'Pekeling';
const APP_DESCRIPTION =
  'Temukan pedagang siomay, batagor, dan jajanan keliling di sekitar Anda — lengkap dengan posisi terkini.';

export const metadata: Metadata = {
  applicationName: APP_NAME,
  title: {
    default: `${APP_NAME} — jajanan keliling di sekitar Anda`,
    template: `%s · ${APP_NAME}`,
  },
  description: APP_DESCRIPTION,
  manifest: '/manifest.webmanifest',
  appleWebApp: {
    capable: true,
    statusBarStyle: 'default',
    title: APP_NAME,
  },
  formatDetection: {
    telephone: false,
  },
  openGraph: {
    type: 'website',
    locale: 'id_ID',
    siteName: APP_NAME,
    title: `${APP_NAME} — jajanan keliling di sekitar Anda`,
    description: APP_DESCRIPTION,
  },
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#faf9f4' },
    { media: '(prefers-color-scheme: dark)', color: '#142d22' },
  ],
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="id" suppressHydrationWarning>
      <body className="min-h-svh antialiased">
        {children}
        <PwaRegister />
      </body>
    </html>
  );
}