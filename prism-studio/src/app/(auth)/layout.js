import { GuestOnly } from '@/components/auth/Guards';

export default function AuthLayout({ children }) {
  return <GuestOnly>{children}</GuestOnly>;
}
