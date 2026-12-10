import AdminShell from '@/components/layout/AdminShell';

export const metadata = { title: 'Admin Console' };

export default function ConsoleLayout({ children }) {
  return <AdminShell>{children}</AdminShell>;
}
