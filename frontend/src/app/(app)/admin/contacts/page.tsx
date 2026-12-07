/** © 2026 Shaik Mudwar Masood — COMMONGROUND */
"use client";
import { useState } from "react";
import { PhoneCall, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Modal } from "@/components/ui/modal";
import { PageHeader } from "@/components/ui/page-header";
import { EmptyState } from "@/components/ui/empty-state";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/components/ui/toast";
import { StateCard } from "@/components/ui/demo-badge";
import { ResponsiveTable } from "@/components/features/admin/responsive-table";
import { fmtDate } from "@/components/features/civic/ui";
import { useAdminContacts, useDeleteContact, useSaveContact, type AdminContact, type ContactInput } from "@/lib/admin";
import { useAuth } from "@/stores/auth-store";

const BLANK: ContactInput = { department: "", role_title: "", phone: "", email: "", address: "", source_url: "", is_active: true };

export default function AdminContacts() {
  const role = useAuth((s) => s.user?.role);
  const { push } = useToast();
  const list = useAdminContacts();
  const save = useSaveContact();
  const del = useDeleteContact();
  const [edit, setEdit] = useState<{ id?: number; body: ContactInput } | null>(null);
  const [rm, setRm] = useState<AdminContact | null>(null);
  if (role !== "admin") return <EmptyState title="Administrators only">The contact directory is managed by administrators.</EmptyState>;

  const b = edit?.body;
  const upd = (k: keyof ContactInput, v: string | boolean) => setEdit((e) => (e ? { ...e, body: { ...e.body, [k]: v } } : e));
  const valid = !!b && b.department.trim().length >= 2 && /^https?:\/\/.{4,}/.test(b.source_url.trim());
  const onSave = () => edit && save.mutate({ id: edit.id, body: { ...edit.body, source_url: edit.body.source_url.trim() } }, {
    onSuccess: () => { push({ title: "Contact saved", tone: "success" }); setEdit(null); },
    onError: (e: Error) => push({ title: "Couldn’t save", body: e.message, tone: "error" }),
  });
  const field = (id: string, label: string, k: keyof ContactInput, props: Record<string, unknown> = {}) => (
    <div><label htmlFor={id} className="mb-1 block text-sm text-ink-2">{label}</label><input id={id} className="field" value={String(b?.[k] ?? "")} onChange={(e) => upd(k, e.target.value)} {...props} /></div>
  );

  return (
    <div className="space-y-5">
      <PageHeader title="Contact directory" subtitle="Add only details you have checked against an official source. Saving re-stamps the verification date."
        actions={<Button onClick={() => setEdit({ body: { ...BLANK } })}><Plus className="h-4 w-4" aria-hidden />Add contact</Button>} />
      {list.isLoading && <Skeleton className="h-48" />}
      {list.isError && <StateCard tone="error" title="Couldn’t load contacts">{list.error instanceof Error ? list.error.message : ""}</StateCard>}
      {list.data && list.data.length === 0 && <EmptyState icon={PhoneCall} title="The directory is empty">Residents see “No contacts have been verified yet” until you add one with its source link.</EmptyState>}
      {list.data && list.data.length > 0 && (
        <ResponsiveTable caption="Contacts" rows={list.data} rowKey={(c) => c.id} columns={[
          { header: "Department", cell: (c) => <span>{c.department}<span className="block text-xs font-normal text-ink-3">{c.role_title}</span></span> },
          { header: "Contact", cell: (c) => <span className="break-all text-sm font-normal">{[c.phone, c.email].filter(Boolean).join(" · ") || "—"}</span> },
          { header: "Source", cell: (c) => <a href={c.source_url} target="_blank" rel="noopener noreferrer" className="focus-ring break-all rounded text-sm font-normal underline">{c.source_url}</a> },
          { header: "Verified", cell: (c) => <span>{c.verified_at ? fmtDate(c.verified_at) : "—"} <Badge tone={c.is_active ? "success" : "neutral"}>{c.is_active ? "Shown" : "Hidden"}</Badge></span> },
          { header: "", cell: (c) => <span className="flex justify-end gap-2"><Button size="sm" variant="outline" onClick={() => { const { id, verified_at: _v, ...body } = c; void _v; setEdit({ id, body }); }}>Edit</Button><Button size="sm" variant="danger" onClick={() => setRm(c)}>Delete</Button></span> },
        ]} />
      )}
      <Modal open={!!edit} onClose={() => setEdit(null)} title={edit?.id ? "Edit contact" : "Add contact"}
        footer={<><Button variant="ghost" onClick={() => setEdit(null)}>Cancel</Button><Button onClick={onSave} loading={save.isPending} disabled={!valid}>Save</Button></>}>
        <div className="space-y-3">
          {field("cd", "Department", "department", { maxLength: 160 })}
          {field("cr", "Role / title (optional)", "role_title", { maxLength: 160 })}
          {field("cp", "Phone (optional)", "phone", { maxLength: 40, inputMode: "tel" })}
          {field("ce", "Email (optional)", "email", { maxLength: 160, type: "email" })}
          {field("ca", "Address (optional)", "address", { maxLength: 300 })}
          {field("cu", "Official source URL (required)", "source_url", { maxLength: 300, type: "url", placeholder: "https://…" })}
          <label className="flex min-h-11 items-center gap-3 text-sm"><input type="checkbox" className="h-5 w-5 accent-secondary" checked={b?.is_active ?? true} onChange={(e) => upd("is_active", e.target.checked)} />Show to residents</label>
        </div>
      </Modal>
      <Modal open={!!rm} onClose={() => setRm(null)} title="Delete this contact?"
        footer={<><Button variant="ghost" onClick={() => setRm(null)}>Cancel</Button><Button variant="danger" loading={del.isPending} onClick={() => rm && del.mutate(rm.id, { onSuccess: () => { push({ title: "Contact deleted", tone: "success" }); setRm(null); }, onError: (e: Error) => push({ title: "Couldn’t delete", body: e.message, tone: "error" }) })}>Delete</Button></>}>
        <p className="text-sm text-ink-2">“{rm?.department}” will be removed from the directory. The deletion is recorded in the audit log.</p>
      </Modal>
    </div>
  );
}
