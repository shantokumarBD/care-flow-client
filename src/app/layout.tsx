import type { Metadata } from 'next';
import { Navbar } from '@/components/layout/Navbar';
import { getServerUser } from '@/lib/server-auth';
import './globals.css';

export const metadata: Metadata = {
  title: 'CareFlow — Multi-Branch Healthcare & Live Queue',
  description: 'Appointment booking, live waiting queue, doctor leave rebooking, and audit logs',
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const user = await getServerUser();

  return (
    <html lang="en" className="h-full antialiased">
      <body className="min-h-full bg-slate-50 text-slate-900 flex flex-col">
        <Navbar user={user} />
        <div className="flex-1">{children}</div>
      </body>
    </html>
  );
}