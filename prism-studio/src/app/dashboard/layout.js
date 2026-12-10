import UserShell from '@/components/layout/UserShell';

export const metadata = { title: 'Dashboard' };

export default function DashboardLayout({ children }) {
  return <UserShell>{children}</UserShell>;
}
