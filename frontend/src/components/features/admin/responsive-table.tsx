/** © 2026 Shaik Mudwar Masood — COMMONGROUND */
"use client";
import { Button } from "@/components/ui/button";

export interface Column<T> { header: string; cell: (row: T) => React.ReactNode; className?: string }

/** Table on md+ (scrolls inside its own wrapper, never the page); stacked cards on phones. */
export function ResponsiveTable<T>({ rows, columns, rowKey, caption }: { rows: T[]; columns: Column<T>[]; rowKey: (r: T) => string | number; caption: string }) {
  return (
    <>
      <div className="glass hidden overflow-x-auto rounded-3xl md:block">
        <table className="w-full min-w-[640px] text-left text-sm">
          <caption className="sr-only">{caption}</caption>
          <thead>
            <tr className="border-b border-fg/10 text-xs uppercase tracking-wider text-ink-3">
              {columns.map((c) => <th key={c.header} scope="col" className="px-4 py-3 font-semibold">{c.header}</th>)}
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={rowKey(r)} className="border-b border-fg/5 align-top last:border-0">
                {columns.map((c) => <td key={c.header} className={`px-4 py-3 ${c.className ?? ""}`}>{c.cell(r)}</td>)}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <ul className="space-y-3 md:hidden" aria-label={caption}>
        {rows.map((r) => (
          <li key={rowKey(r)} className="glass rounded-2xl p-4 text-sm">
            <div className="font-semibold">{columns[0].cell(r)}</div>
            <dl className="mt-2 space-y-1.5">
              {columns.slice(1).map((c) => (
                <div key={c.header} className="flex items-start justify-between gap-3">
                  <dt className="shrink-0 text-ink-3">{c.header}</dt>
                  <dd className="min-w-0 text-right">{c.cell(r)}</dd>
                </div>
              ))}
            </dl>
          </li>
        ))}
      </ul>
    </>
  );
}

export function Pager({ offset, pageSize, count, onChange }: { offset: number; pageSize: number; count: number; onChange: (o: number) => void }) {
  return (
    <nav aria-label="Pagination" className="mt-4 flex items-center justify-between gap-3 text-sm text-ink-3">
      <span>Showing {count === 0 ? 0 : offset + 1}–{offset + count}</span>
      <div className="flex gap-2">
        <Button size="sm" variant="outline" disabled={offset === 0} onClick={() => onChange(Math.max(0, offset - pageSize))}>Previous</Button>
        <Button size="sm" variant="outline" disabled={count < pageSize} onClick={() => onChange(offset + pageSize)}>Next</Button>
      </div>
    </nav>
  );
}

/** Small inline search/filter bar used by the admin lists. */
export function FilterBar({ children }: { children: React.ReactNode }) {
  return <div className="mb-4 flex flex-wrap items-end gap-3">{children}</div>;
}
