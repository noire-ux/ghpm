import { Inter, Space_Grotesk } from 'next/font/google';
import { AuthProvider } from '@/components/auth/AuthProvider';
import { ToastProvider } from '@/components/ui/Toast';
import '@/styles/tokens.css';
import '@/styles/base.css';
import '@/styles/components.css';
import '@/styles/layout.css';
import '@/styles/pages.css';

const inter = Inter({ subsets: ['latin'], variable: '--font-inter', display: 'swap' });
const grotesk = Space_Grotesk({ subsets: ['latin'], variable: '--font-grotesk', display: 'swap' });

export const metadata = {
  title: { default: 'PRISM STUDIO — Studio Manajemen GitHub', template: '%s · PRISM STUDIO' },
  description:
    'Kelola GitHub dari satu tempat: buat & hapus repo, edit file, upload dan extract ZIP, branch, commit — dengan antarmuka glassmorphism modern.',
  applicationName: 'PRISM STUDIO',
};

export const viewport = {
  themeColor: '#050506',
  width: 'device-width',
  initialScale: 1,
};

export default function RootLayout({ children }) {
  return (
    <html lang="id" className={`${inter.variable} ${grotesk.variable}`}>
      <body>
        <div className="scene" aria-hidden="true" />
        <AuthProvider>
          <ToastProvider>{children}</ToastProvider>
        </AuthProvider>
      </body>
    </html>
  );
}
