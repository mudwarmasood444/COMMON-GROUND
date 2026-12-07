/** © 2026 Shaik Mudwar Masood — COMMONGROUND */
export default function Loading() {
  return (
    <div className="space-y-4" role="status" aria-label="Loading page">
      <div className="skeleton h-10 w-64" />
      <div className="grid gap-4 md:grid-cols-3">
        {[0, 1, 2].map((i) => <div key={i} className="skeleton h-40" />)}
      </div>
      <div className="skeleton h-72" />
    </div>
  );
}
