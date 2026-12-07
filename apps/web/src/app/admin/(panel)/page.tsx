import { adminCopy } from '@/data/pages-copy';

export default function AdminDashboardPage() {
  return (
    <section className="flex flex-col gap-6">
      <h1 className="font-serif text-4xl text-navy">{adminCopy.dashboardTitle}</h1>
      <p>{adminCopy.dashboardIntro}</p>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {adminCopy.cards.map((label) => (
          <div key={label} className="rounded-card bg-white p-6 shadow-card">
            <p className="text-sm">{label}</p>
            <p className="mt-2 font-serif text-3xl text-gray-400">{adminCopy.noData}</p>
          </div>
        ))}
      </div>
    </section>
  );
}
