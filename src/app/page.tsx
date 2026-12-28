export default function HomePage() {
  return (
    <main className="min-h-screen bg-slate-50 text-slate-900 flex items-center justify-center p-6">
      <div className="max-w-xl w-full bg-white border border-slate-200 rounded-lg p-8 shadow-sm">
        <span className="inline-block text-xs font-semibold uppercase tracking-wider text-teal-700 bg-teal-50 px-2.5 py-1 rounded">
          CareFlow
        </span>
        <h1 className="mt-4 text-2xl font-bold tracking-tight">
          Multi-Branch Healthcare &amp; Live Queue Platform
        </h1>
        <p className="mt-2 text-sm text-slate-600">
          Walking skeleton is ready. Appointment booking, live waiting queue, doctor leave, and audit workflows are coming next.
        </p>
      </div>
    </main>
  );
}