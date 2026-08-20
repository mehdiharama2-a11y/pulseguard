import type { Metadata } from 'next';
import './globals.css';
export const metadata: Metadata = { title: 'PulseGuard | Operations', description: 'Real-time multi-tenant event monitoring' };
export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en" suppressHydrationWarning><body>{children}</body></html>;
}
