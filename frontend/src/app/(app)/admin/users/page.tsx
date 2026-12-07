/** © 2026 Shaik Mudwar Masood — COMMONGROUND */
"use client";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Modal } from "@/components/ui/modal";
import { PageHeader } from "@/components/ui/page-header";
import { EmptyState } from "@/components/ui/empty-state";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/components/ui/toast";
import { StateCard } from "@/components/ui/demo-badge";
import { FilterBar, Pager, ResponsiveTable } from "@/components/features/admin/responsive-table";
import { fmtDate } from "@/components/features/civic/ui";
import { PAGE_SIZE, useAdminUsers, usePatchUser, type AdminUser } from "@/lib/admin";
import { useAuth } from "@/stores/auth-store";
import type { Role } from "@/types";

export default function AdminUsers() {
  const me = useAuth((s) => s.user);
  const { push } = useToast();
  const [q, setQ] = useState(""); const [role, setRole] = useState(""); const [offset, setOffset] = useState(0);
  const [edit, setEdit] = useState<AdminUser | null>(null);
  const [newRole, setNewRole] = useState<Role>("user"); const [active, setActive] = useState(true);
  const list = useAdminUsers({ q: q.trim() || undefined, role: role || undefined, offset });
  const patch = usePatchUser();

  if (me?.role !== "admin") return <EmptyState title="Administrators only">User management isn’t available to moderators.</EmptyState>;
  const open = (u: AdminUser) => { setEdit(u); setNewRole(u.role); setActive(u.is_active); };
  const save = () => {
    if (!edit) return;
    const changes: { role?: Role; is_active?: boolean } = {};
    if (newRole !== edit.role) changes.role = newRole;
    if (active !== edit.is_active) changes.is_active = active;
    patch.mutate({ id: edit.id, changes }, {
      onSuccess: () => { push({ title: "User updated", tone: "success" }); setEdit(null); },
      onError: (e: Error) => push({ title: "Update failed", body: e.message, tone: "error" }),
    });
  };
  const changed = !!edit && (newRole !== edit.role || active !== edit.is_active);

  return (
    <div className="space-y-5">
      <PageHeader title="Users" subtitle="Roles are assigned here only. Every change is recorded in the audit log." />
      <FilterBar>
        <div><label htmlFor="uq" className="sr-only">Search users</label><input id="uq" type="search" className="field" placeholder="Name or email" value={q} onChange={(e) => { setQ(e.target.value); setOffset(0); }} /></div>
        <div><label htmlFor="ur" className="sr-only">Role</label><select id="ur" className="field" value={role} onChange={(e) => { setRole(e.target.value); setOffset(0); }}><option value="">All roles</option><option value="user">User</option><option value="moderator">Moderator</option><option value="admin">Admin</option></select></div>
      </FilterBar>
      {list.isLoading && <Skeleton className="h-64" />}
      {list.isError && <StateCard tone="error" title="Couldn’t load users">{list.error instanceof Error ? list.error.message : ""}</StateCard>}
      {list.data && list.data.length === 0 && <EmptyState title="No users found" />}
      {list.data && list.data.length > 0 && (
        <>
          <ResponsiveTable caption="Users" rows={list.data} rowKey={(u) => u.id} columns={[
            { header: "Name", cell: (u) => <span>{u.name}<span className="block text-xs font-normal text-ink-3 break-all">{u.email}</span></span> },
            { header: "Role", cell: (u) => <Badge tone={u.role === "admin" ? "info" : u.role === "moderator" ? "warn" : "neutral"}>{u.role}</Badge> },
            { header: "Status", cell: (u) => <Badge tone={u.is_active ? "success" : "danger"}>{u.is_active ? "Active" : "Deactivated"}</Badge> },
            { header: "Joined", cell: (u) => fmtDate(u.joined_at) },
            { header: "", cell: (u) => <Button size="sm" variant="outline" onClick={() => open(u)} disabled={u.id === Number(me.id)} aria-label={`Edit ${u.name}`}>{u.id === Number(me.id) ? "You" : "Edit"}</Button> },
          ]} />
          <Pager offset={offset} pageSize={PAGE_SIZE} count={list.data.length} onChange={setOffset} />
        </>
      )}
      <Modal open={!!edit} onClose={() => setEdit(null)} title={`Edit ${edit?.name ?? "user"}`}
        footer={<><Button variant="ghost" onClick={() => setEdit(null)}>Cancel</Button><Button onClick={save} loading={patch.isPending} disabled={!changed}>Confirm change</Button></>}>
        <div className="space-y-4">
          <div><label htmlFor="er" className="mb-1 block text-sm text-ink-2">Role</label><select id="er" className="field" value={newRole} onChange={(e) => setNewRole(e.target.value as Role)}><option value="user">User</option><option value="moderator">Moderator (moderation)</option><option value="admin">Admin (full access)</option></select></div>
          <label className="flex min-h-11 items-center gap-3 text-sm"><input type="checkbox" className="h-5 w-5 accent-secondary" checked={active} onChange={(e) => setActive(e.target.checked)} />Account active (deactivated users are signed out immediately)</label>
          {changed && <p className="rounded-xl bg-warn/10 px-3 py-2 text-sm text-warn-text">You’re about to change <b>{edit?.email}</b>{newRole !== edit?.role && <> to <b>{newRole}</b></>}{active !== edit?.is_active && <> and {active ? "reactivate" : "deactivate"} the account</>}.</p>}
        </div>
      </Modal>
    </div>
  );
}
