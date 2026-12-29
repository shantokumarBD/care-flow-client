import { LiveQueueBoard } from '@/components/queue/LiveQueueBoard';
import { getServerUser } from '@/lib/server-auth';
import { BranchItem, DoctorItem } from '@/lib/types';

export const dynamic = 'force-dynamic';

async function fetchPublicDirectory(): Promise<{
  branches: BranchItem[];
  doctors: DoctorItem[];
}> {
  const backendUrl = process.env.BACKEND_URL;
  if (!backendUrl) return { branches: [], doctors: [] };

  try {
    const [bRes, dRes] = await Promise.all([
      fetch(`${backendUrl}/api/branches`, { cache: 'no-store' }),
      fetch(`${backendUrl}/api/doctors`, { cache: 'no-store' }),
    ]);

    const bJson = bRes.ok
      ? ((await bRes.json()) as { data?: { branches?: BranchItem[] } })
      : null;
    const dJson = dRes.ok
      ? ((await dRes.json()) as { data?: { doctors?: DoctorItem[] } })
      : null;

    return {
      branches: bJson?.data?.branches ?? [],
      doctors: dJson?.data?.doctors ?? [],
    };
  } catch {
    return { branches: [], doctors: [] };
  }
}

export default async function HomePage() {
  const [user, directory] = await Promise.all([getServerUser(), fetchPublicDirectory()]);

  return (
    <LiveQueueBoard
      initialBranches={directory.branches}
      initialDoctors={directory.doctors}
      isAuthenticated={Boolean(user)}
    />
  );
}