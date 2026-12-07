/** © 2026 Shaik Mudwar Masood — COMMONGROUND */
"use client";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { motion } from "framer-motion";
import { CheckCircle2, Circle, PartyPopper, Send, ShieldCheck } from "lucide-react";
import { GlassCard } from "@/components/ui/glass-card";
import { Button } from "@/components/ui/button";
import { Avatar } from "@/components/ui/avatar";
import { PageHeader } from "@/components/ui/page-header";
import { Badge } from "@/components/ui/badge";
import { DemoNotice, StateCard } from "@/components/ui/demo-badge";
import { useCompleteRequest, useMessages, useRequest, useSendMessage } from "@/lib/queries";
import { useAuth, useIsDemo } from "@/stores/auth-store";

const stages = ["Requested", "Accepted", "In progress", "Completed"];
const stageOf = (status: string) => ({ open: 0, accepted: 1, in_progress: 2, completed: 3 } as Record<string, number>)[status] ?? 0;

export default function TaskRoom() {
  const params = useParams<{ id: string }>();
  const id = /^\d+$/.test(params.id) ? Number(params.id) : null;
  const demo = useIsDemo();
  const me = Number(useAuth((s) => s.user?.id));
  const req = useRequest(id);
  const msgs = useMessages(id);
  const send = useSendMessage(id ?? 0);
  const complete = useCompleteRequest(id ?? 0);
  const [msg, setMsg] = useState("");
  const endRef = useRef<HTMLDivElement>(null);
  useEffect(() => { endRef.current?.scrollIntoView({ block: "nearest" }); }, [msgs.data?.length]);

  if (demo || id === null) {
    return <StateCard title={demo ? "Task rooms need a real account" : "Task not found"}>{demo ? <DemoNotice>Sign in with a real account to chat with a helper and complete tasks.</DemoNotice> : <Link href="/dashboard" className="underline">Back to dashboard</Link>}</StateCard>;
  }
  if (req.isLoading) return <div className="skeleton h-96" aria-busy="true" />;
  if (req.isError || !req.data) return <StateCard tone="error" title="Task not found">{req.error instanceof Error ? req.error.message : "It may have been removed, or you aren’t part of it."} <Link href="/dashboard" className="underline">Dashboard</Link></StateCard>;

  const r = req.data;
  const stage = stageOf(r.status);
  const isAuthor = r.author_id === me;
  const isParticipant = isAuthor || r.helper_id === me;
  const cost = Math.max(1, Math.round(r.estimated_hours * 10));
  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const body = msg.trim();
    if (!body) return;
    send.mutate(body, { onSuccess: () => setMsg("") });
  };

  return (
    <div className="space-y-6">
      <PageHeader eyebrow="Task room" title={r.title} subtitle={r.description || undefined}
        actions={<Badge tone={r.status === "completed" ? "success" : r.status === "open" ? "info" : "warn"}>{r.status.replace("_", " ")}</Badge>} />

      <GlassCard hover={false}>
        <ol className="flex items-start" aria-label="Task timeline">
          {stages.map((s, i) => (
            <li key={s} className="flex flex-1 items-center last:flex-none">
              <div className="flex flex-col items-center gap-2 text-center">
                {i <= stage ? <CheckCircle2 className="h-6 w-6 text-accent" aria-hidden /> : <Circle className="h-6 w-6 text-ink-3" aria-hidden />}
                <span className={`text-[11px] sm:text-xs ${i <= stage ? "text-ink-1" : "text-ink-3"}`}>{s}{i === stage && <span className="sr-only"> (current)</span>}</span>
              </div>
              {i < stages.length - 1 && <div className="mx-1 mt-[11px] h-0.5 flex-1 overflow-hidden rounded bg-fg/10"><motion.div className="h-full bg-grad-brand" animate={{ width: i < stage ? "100%" : "0%" }} /></div>}
            </li>
          ))}
        </ol>
      </GlassCard>

      <div className="grid gap-6 lg:grid-cols-3">
        <GlassCard hover={false} className="flex h-[70dvh] max-h-[560px] min-h-[360px] flex-col lg:col-span-2">
          <h2 className="font-semibold">Communication hub</h2>
          {!isParticipant || !r.helper_id ? (
            <p className="mt-4 text-sm text-ink-3">Messaging opens once a helper has been chosen for this request. {isAuthor && <Link href={`/matches?request=${r.id}`} className="underline">Choose a helper</Link>}</p>
          ) : (
            <>
              <div className="mt-4 min-h-0 flex-1 space-y-3 overflow-y-auto overscroll-contain pr-1" aria-live="polite">
                {msgs.isError && <p role="alert" className="text-sm text-danger-text">Couldn’t load messages. {msgs.error instanceof Error ? msgs.error.message : ""}</p>}
                {msgs.data?.length === 0 && <p className="text-sm text-ink-3">No messages yet. Say hello!</p>}
                {msgs.data?.map((c) => {
                  const mine = c.sender_id === me;
                  return (
                    <div key={c.id} className={`flex items-end gap-2 ${mine ? "justify-end" : ""}`}>
                      {!mine && <Avatar name={c.sender_name} size={28} />}
                      <p className={`max-w-[75%] whitespace-pre-wrap break-words rounded-2xl px-4 py-2 text-sm ${mine ? "bg-grad-brand text-white" : "glass-flat"}`}>{c.body}</p>
                    </div>
                  );
                })}
                <div ref={endRef} />
              </div>
              {send.isError && <p role="alert" className="mt-2 text-xs text-danger-text">{send.error instanceof Error ? send.error.message : "Message not sent."}</p>}
              <form onSubmit={submit} className="mt-4 flex gap-2">
                <input aria-label="Message" maxLength={2000} disabled={r.status === "completed"} value={msg} onChange={(e) => setMsg(e.target.value)} placeholder={r.status === "completed" ? "Task completed — messaging closed" : "Write a message…"} className="field h-12 min-w-0 flex-1 py-0" />
                <Button type="submit" loading={send.isPending} disabled={r.status === "completed"} className="h-12 w-12 shrink-0 px-0" aria-label="Send"><Send className="h-4 w-4" aria-hidden /></Button>
              </form>
            </>
          )}
        </GlassCard>

        <div className="space-y-6">
          <GlassCard hover={false}>
            <h2 className="flex items-center gap-2 font-semibold"><ShieldCheck className="h-4 w-4 text-accent" aria-hidden />Safe contact sharing</h2>
            <p className="mt-2 text-xs text-ink-3">For your safety, keep conversation inside CommonGround. Direct contact sharing is not available yet.</p>
          </GlassCard>

          <GlassCard hover={false}>
            <h2 className="font-semibold">Completion</h2>
            {r.status === "completed" ? (
              <p className="mt-3 text-sm text-ink-2">This task is completed.</p>
            ) : isAuthor && r.helper_id ? (
              <>
                <p className="mt-2 text-xs text-ink-3">Confirming moves {cost} credits ({r.estimated_hours}h × 10) from you to your helper. Only you can confirm.</p>
                {complete.isError && <p role="alert" className="mt-2 text-xs text-danger-text">{complete.error instanceof Error ? complete.error.message : "Could not complete."}</p>}
                <Button onClick={() => complete.mutate()} loading={complete.isPending} className="mt-3 w-full">Confirm task complete</Button>
              </>
            ) : (
              <p className="mt-3 text-sm text-ink-3">{isAuthor ? "Choose a helper to continue." : "The requester confirms completion, which releases your credits."}</p>
            )}
          </GlassCard>
        </div>
      </div>

      {r.status === "completed" && (
        <div role="status" className="glass-flat flex items-center gap-4 rounded-3xl p-6 shadow-glow-emerald">
          <PartyPopper className="h-10 w-10 text-accent" aria-hidden />
          <div><p className="text-lg font-semibold">Task complete! {cost} credits transferred.</p></div>
        </div>
      )}
    </div>
  );
}
