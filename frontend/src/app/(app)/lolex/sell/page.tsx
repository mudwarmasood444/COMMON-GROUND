/** © 2026 Shaik Mudwar Masood — COMMONGROUND — Create / edit a LOLEX listing (edit via ?edit=ID) */
"use client";
import { Suspense, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { ArrowLeft, ImagePlus, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { StateCard } from "@/components/ui/demo-badge";
import { PageHeader } from "@/components/ui/page-header";
import { assetUrl, postForm } from "@/lib/api";
import {
  CATEGORY_META, CONDITION_LABEL, MAX_PHOTOS, titleCase, useCreateListing, useListing, useRemovePhoto, useUpdateListing, validatePhoto,
  type Condition, type ListingInput, type LolexCategory, type OfferType,
} from "@/lib/lolex";
import { DemoGate, SafetyNotice, useNotify } from "../_components/shared";

interface Form {
  category: LolexCategory; sub_type: string; title: string; description: string; price: string; offer_type: OfferType; condition: Condition;
  brand: string; year: string; bedrooms: string; location_text: string; attrs: Record<string, string>;
}
interface NewPhoto { id: string; file: File; preview: string }

/** Category-specific extras stored in `attributes` (free-form on the server). */
const EXTRA_FIELDS: Record<LolexCategory, { key: string; label: string; type: "text" | "number" | "select"; options?: string[]; hint?: string }[]> = {
  electronics: [
    { key: "model", label: "Model", type: "text" },
    { key: "storage", label: "Storage / RAM", type: "text", hint: "e.g. 256 GB / 8 GB" },
    { key: "warranty_months_left", label: "Warranty left (months)", type: "number" },
    { key: "bill_available", label: "Bill / box available", type: "select", options: ["Yes", "No"] },
  ],
  vehicles: [
    { key: "model", label: "Model", type: "text" },
    { key: "km_driven", label: "Kilometres driven", type: "number" },
    { key: "fuel", label: "Fuel", type: "select", options: ["Petrol", "Diesel", "Electric", "CNG", "Other"] },
    { key: "owners", label: "Number of owners", type: "number" },
  ],
  properties: [
    { key: "area_sqft", label: "Area (sq ft)", type: "number" },
    { key: "furnishing", label: "Furnishing", type: "select", options: ["Unfurnished", "Semi-furnished", "Furnished"] },
    { key: "floor", label: "Floor", type: "text" },
    { key: "facing", label: "Facing", type: "text" },
  ],
};

const blank = (): Form => ({
  category: "electronics", sub_type: "laptop", title: "", description: "", price: "", offer_type: "sale", condition: "used",
  brand: "", year: "", bedrooms: "", location_text: "Nellore", attrs: {},
});

function toInput(f: Form): { value?: ListingInput; error?: string } {
  const title = f.title.trim();
  if (title.length < 3) return { error: "Add a title of at least 3 characters." };
  const price = Number(f.price);
  if (f.price.trim() === "" || !Number.isInteger(price) || price < 0 || price > 10_000_000_000) return { error: "Enter the price in whole rupees (0 or more)." };
  let year: number | null = null;
  if (f.category === "vehicles" && f.year.trim()) {
    year = Number(f.year);
    if (!Number.isInteger(year) || year < 1950 || year > 2100) return { error: "Year must be between 1950 and 2100." };
  }
  let bedrooms: number | null = null;
  if (f.category === "properties" && f.bedrooms.trim()) {
    bedrooms = Number(f.bedrooms);
    if (!Number.isInteger(bedrooms) || bedrooms < 0 || bedrooms > 50) return { error: "Bedrooms must be a whole number from 0 to 50." };
  }
  const attributes: Record<string, string | number | boolean> = {};
  for (const fld of EXTRA_FIELDS[f.category]) {
    const raw = (f.attrs[fld.key] ?? "").trim();
    if (!raw) continue;
    if (fld.type === "number") {
      const n = Number(raw);
      if (!Number.isFinite(n) || n < 0) return { error: `${fld.label} must be a number.` };
      attributes[fld.key] = n;
    } else attributes[fld.key] = raw.slice(0, 200);
  }
  return {
    value: {
      category: f.category, sub_type: f.sub_type, title, description: f.description.trim(), price, offer_type: f.offer_type, condition: f.condition,
      brand: f.category === "properties" ? "" : f.brand.trim(), year, bedrooms, location_text: f.location_text.trim(), latitude: null, longitude: null, attributes,
    },
  };
}

function SellForm({ editId }: { editId: number | null }) {
  const router = useRouter();
  const notify = useNotify();
  const existing = useListing(editId);
  const create = useCreateListing();
  const update = useUpdateListing(editId ?? 0);
  const removePhoto = useRemovePhoto();
  const [f, setF] = useState<Form>(blank);
  const [photos, setPhotos] = useState<NewPhoto[]>([]);
  const [photoErrors, setPhotoErrors] = useState<string[]>([]);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState("");
  const loadedFor = useRef<number | null>(null);
  const previews = useRef<string[]>([]);

  // Prefill once when editing.
  useEffect(() => {
    const l = existing.data;
    if (!editId || !l || loadedFor.current === editId) return;
    loadedFor.current = editId;
    const attrs: Record<string, string> = {};
    for (const [k, v] of Object.entries(l.attributes ?? {})) attrs[k] = String(v);
    setF({
      category: l.category, sub_type: l.sub_type, title: l.title, description: l.description, price: String(l.price), offer_type: l.offer_type,
      condition: l.condition, brand: l.brand, year: l.year?.toString() ?? "", bedrooms: l.bedrooms?.toString() ?? "", location_text: l.location_text, attrs,
    });
  }, [editId, existing.data]);

  // Release object URLs on unmount (memory).
  useEffect(() => () => { previews.current.forEach((u) => URL.revokeObjectURL(u)); }, []);

  const keptPhotos = existing.data?.images ?? [];
  const slotsLeft = MAX_PHOTOS - keptPhotos.length - photos.length;
  const set = <K extends keyof Form>(k: K, v: Form[K]) => setF((p) => ({ ...p, [k]: v }));
  const subTypes = CATEGORY_META[f.category].subTypes;
  const isProp = f.category === "properties";

  const onCategory = (c: LolexCategory) => setF((p) => ({
    ...p, category: c, sub_type: CATEGORY_META[c].subTypes[0], attrs: {}, brand: c === "properties" ? "" : p.brand,
    offer_type: c === "properties" ? p.offer_type : p.offer_type, condition: c === "properties" ? "n/a" : p.condition === "n/a" ? "used" : p.condition,
  }));

  const addFiles = (list: FileList | null) => {
    if (!list) return;
    const errs: string[] = [];
    const next: NewPhoto[] = [];
    let room = slotsLeft;
    for (const file of Array.from(list)) {
      const bad = validatePhoto(file);
      if (bad) { errs.push(bad); continue; }
      if (room <= 0) { errs.push(`${file.name}: a listing can have at most ${MAX_PHOTOS} photos`); continue; }
      const preview = URL.createObjectURL(file);
      previews.current.push(preview);
      next.push({ id: `${file.name}-${file.size}-${file.lastModified}-${Math.random().toString(36).slice(2, 7)}`, file, preview });
      room -= 1;
    }
    setPhotoErrors(errs);
    if (next.length) setPhotos((p) => [...p, ...next]);
  };
  const dropPhoto = (id: string) => setPhotos((p) => {
    const gone = p.find((x) => x.id === id);
    if (gone) { URL.revokeObjectURL(gone.preview); previews.current = previews.current.filter((u) => u !== gone.preview); }
    return p.filter((x) => x.id !== id);
  });

  const uploadAll = async (listingId: number): Promise<string[]> => {
    const failed: string[] = [];
    let i = 0;
    for (const p of photos) {
      i += 1;
      setProgress(`Uploading photo ${i} of ${photos.length}…`);
      try { await postForm(`/lolex/listings/${listingId}/images`, { file: p.file }); }
      catch (e) { failed.push(`${p.file.name}: ${e instanceof Error ? e.message : "upload failed"}`); }
    }
    return failed;
  };

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    const r = toInput(f);
    if (r.error || !r.value) { setError(r.error ?? "Check the form."); return; }
    setBusy(true);
    try {
      const saved = editId ? await update.mutateAsync(r.value) : await create.mutateAsync(r.value);
      const failed = photos.length ? await uploadAll(saved.id) : [];
      if (failed.length) {
        notify(`Saved, but ${failed.length} photo${failed.length > 1 ? "s" : ""} failed: ${failed[0]}`, "error");
        photos.forEach((p) => URL.revokeObjectURL(p.preview));
        setPhotos([]);
        router.replace(`/lolex/sell?edit=${saved.id}`);
        return;
      }
      notify(editId ? "Listing updated" : "Listing published");
      router.push(`/lolex/listings/${saved.id}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save the listing.");
    } finally { setBusy(false); setProgress(""); }
  };

  if (editId) {
    if (existing.isLoading) return <div className="skeleton h-96 rounded-3xl" aria-busy="true" />;
    if (existing.isError || !existing.data) return <StateCard tone="error" title="We couldn’t load that listing">{existing.error?.message}</StateCard>;
    if (!existing.data.is_owner) return <StateCard tone="error" title="You can only edit your own listings" />;
    if (existing.data.status === "removed") return <StateCard tone="error" title="This listing was removed by a moderator">It can’t be edited.</StateCard>;
  }

  const fields = useMemo(() => EXTRA_FIELDS[f.category], [f.category]);

  return (
    <form onSubmit={onSubmit} className="mx-auto max-w-3xl space-y-6" noValidate>
      <fieldset className="glass space-y-4 rounded-3xl p-5 md:p-6">
        <legend className="px-1 font-display text-lg font-bold">What are you selling?</legend>
        <div role="radiogroup" aria-label="Category" className="grid gap-3 sm:grid-cols-3">
          {(Object.keys(CATEGORY_META) as LolexCategory[]).map((c) => (
            <label key={c} className={`focus-within:ring-2 focus-within:ring-secondary flex cursor-pointer items-center gap-3 rounded-2xl border p-3 text-sm font-semibold transition ${f.category === c ? "border-secondary bg-secondary/10" : "border-fg/15 hover:bg-fg/5"} ${editId ? "cursor-not-allowed opacity-60" : ""}`}>
              <input type="radio" name="category" value={c} checked={f.category === c} disabled={!!editId && f.category !== c && false} onChange={() => onCategory(c)} className="h-4 w-4 accent-secondary" />
              {CATEGORY_META[c].label}
            </label>
          ))}
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="text-sm"><span className="mb-1 block text-ink-3">Type</span>
            <select value={f.sub_type} onChange={(e) => set("sub_type", e.target.value)} className="field">{subTypes.map((s) => <option key={s} value={s}>{titleCase(s)}</option>)}</select>
          </label>
          <label className="text-sm"><span className="mb-1 block text-ink-3">Offer</span>
            <select value={f.offer_type} onChange={(e) => set("offer_type", e.target.value as OfferType)} className="field">
              <option value="sale">For sale</option><option value="rent">For rent (price is per month)</option>
            </select>
          </label>
        </div>
        <label className="block text-sm"><span className="mb-1 block text-ink-3">Title *</span>
          <input value={f.title} onChange={(e) => set("title", e.target.value)} maxLength={160} required className="field" placeholder={isProp ? "2 BHK house near Dargamitta" : "Honda Activa 2019, single owner"} />
        </label>
        <label className="block text-sm"><span className="mb-1 block text-ink-3">Description</span>
          <textarea value={f.description} onChange={(e) => set("description", e.target.value)} rows={5} maxLength={5000} className="field resize-y" placeholder="Condition, what’s included, reason for selling… Don’t put your phone number here; use enquiries." />
        </label>
      </fieldset>

      <fieldset className="glass space-y-4 rounded-3xl p-5 md:p-6">
        <legend className="px-1 font-display text-lg font-bold">Price & details</legend>
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="text-sm"><span className="mb-1 block text-ink-3">{f.offer_type === "rent" ? "Monthly rent (₹) *" : "Price (₹) *"}</span>
            <input type="number" inputMode="numeric" min={0} step={1} value={f.price} onChange={(e) => set("price", e.target.value)} required className="field" />
          </label>
          {!isProp && (
            <label className="text-sm"><span className="mb-1 block text-ink-3">Condition</span>
              <select value={f.condition} onChange={(e) => set("condition", e.target.value as Condition)} className="field">
                {(["new", "like_new", "used"] as Condition[]).map((c) => <option key={c} value={c}>{CONDITION_LABEL[c]}</option>)}
              </select>
            </label>
          )}
          {!isProp && (
            <label className="text-sm"><span className="mb-1 block text-ink-3">Brand</span>
              <input value={f.brand} onChange={(e) => set("brand", e.target.value)} maxLength={80} className="field" />
            </label>
          )}
          {f.category === "vehicles" && (
            <label className="text-sm"><span className="mb-1 block text-ink-3">Year</span>
              <input type="number" inputMode="numeric" min={1950} max={2100} value={f.year} onChange={(e) => set("year", e.target.value)} className="field" />
            </label>
          )}
          {isProp && (
            <label className="text-sm"><span className="mb-1 block text-ink-3">Bedrooms</span>
              <input type="number" inputMode="numeric" min={0} max={50} value={f.bedrooms} onChange={(e) => set("bedrooms", e.target.value)} className="field" />
            </label>
          )}
          <label className="text-sm sm:col-span-2"><span className="mb-1 block text-ink-3">Area / locality in Nellore</span>
            <input value={f.location_text} onChange={(e) => set("location_text", e.target.value)} maxLength={200} className="field" placeholder="e.g. Stonehousepet, Nellore" />
          </label>
          {fields.map((fld) => (
            <label key={fld.key} className="text-sm"><span className="mb-1 block text-ink-3">{fld.label}</span>
              {fld.type === "select" ? (
                <select value={f.attrs[fld.key] ?? ""} onChange={(e) => set("attrs", { ...f.attrs, [fld.key]: e.target.value })} className="field">
                  <option value="">Not specified</option>{fld.options?.map((o) => <option key={o} value={o}>{o}</option>)}
                </select>
              ) : (
                <input type={fld.type} inputMode={fld.type === "number" ? "numeric" : undefined} min={fld.type === "number" ? 0 : undefined} value={f.attrs[fld.key] ?? ""} maxLength={200}
                  onChange={(e) => set("attrs", { ...f.attrs, [fld.key]: e.target.value })} className="field" placeholder={fld.hint} />
              )}
            </label>
          ))}
        </div>
      </fieldset>

      <fieldset className="glass space-y-4 rounded-3xl p-5 md:p-6">
        <legend className="px-1 font-display text-lg font-bold">Photos <span className="text-sm font-normal text-ink-3">({keptPhotos.length + photos.length}/{MAX_PHOTOS})</span></legend>
        <p className="text-sm text-ink-3">JPEG, PNG or WebP, up to 5 MB each. The first photo is the cover. Don’t include photos showing documents, ID numbers or faces.</p>
        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {keptPhotos.map((p) => (
            <li key={p.id} className="relative overflow-hidden rounded-2xl border border-fg/15">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={assetUrl(p.url)} alt="Uploaded listing photo" width={200} height={150} loading="lazy" decoding="async" className="aspect-[4/3] w-full object-cover" />
              <button type="button" aria-label="Remove this photo" disabled={removePhoto.isPending}
                onClick={() => editId && removePhoto.mutate({ listingId: editId, imageId: p.id }, { onError: (e: Error) => notify(e.message, "error") })}
                className="focus-ring absolute right-1.5 top-1.5 grid h-9 w-9 place-items-center rounded-full bg-black/70 text-white"><X className="h-4 w-4" aria-hidden /></button>
            </li>
          ))}
          {photos.map((p) => (
            <li key={p.id} className="relative overflow-hidden rounded-2xl border border-secondary/50">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={p.preview} alt={`Preview of ${p.file.name}`} width={200} height={150} className="aspect-[4/3] w-full object-cover" />
              <span className="absolute bottom-1.5 left-1.5 rounded-full bg-black/70 px-2 py-0.5 text-xs text-white">New</span>
              <button type="button" aria-label={`Remove ${p.file.name}`} onClick={() => dropPhoto(p.id)}
                className="focus-ring absolute right-1.5 top-1.5 grid h-9 w-9 place-items-center rounded-full bg-black/70 text-white"><X className="h-4 w-4" aria-hidden /></button>
            </li>
          ))}
          {slotsLeft > 0 && (
            <li>
              <label className="focus-within:ring-2 focus-within:ring-secondary grid aspect-[4/3] cursor-pointer place-items-center rounded-2xl border-2 border-dashed border-fg/25 text-center text-sm text-ink-2 hover:bg-fg/5">
                <span><ImagePlus className="mx-auto mb-1 h-6 w-6" aria-hidden />Add photos</span>
                <input type="file" accept="image/jpeg,image/png,image/webp" multiple className="sr-only" onChange={(e) => { addFiles(e.target.files); e.target.value = ""; }} />
              </label>
            </li>
          )}
        </ul>
        {photoErrors.length > 0 && <ul role="alert" className="space-y-1 rounded-xl bg-danger/10 px-3 py-2 text-sm text-danger-text">{photoErrors.map((m) => <li key={m}>{m}</li>)}</ul>}
      </fieldset>

      <SafetyNotice compact />
      {error && <p role="alert" className="rounded-xl bg-danger/10 px-4 py-3 text-sm text-danger-text">{error}</p>}
      <div className="flex flex-wrap items-center justify-end gap-3">
        {progress && <span role="status" className="text-sm text-ink-3">{progress}</span>}
        <Link href={editId ? `/lolex/listings/${editId}` : "/lolex"} className="focus-ring inline-flex h-12 items-center rounded-2xl px-5 text-sm font-semibold text-ink-2 hover:bg-fg/10">Cancel</Link>
        <Button type="submit" loading={busy}>{editId ? "Save changes" : "Publish listing"}</Button>
      </div>
    </form>
  );
}

function SellInner() {
  const sp = useSearchParams();
  const raw = sp.get("edit");
  const editId = raw && /^\d+$/.test(raw) ? Number(raw) : null;
  return (
    <div className="space-y-6">
      <Link href="/lolex" className="focus-ring inline-flex items-center gap-2 rounded text-sm text-ink-2 hover:text-ink-1"><ArrowLeft className="h-4 w-4" aria-hidden />Marketplace</Link>
      <PageHeader title={editId ? "Edit listing" : "Sell on LOLEX"} subtitle={editId ? "Update the details or photos. Changes go live immediately." : "Post an item for sale or rent. It goes live straight away and you can hide or delete it any time."} />
      <SellForm key={editId ?? "new"} editId={editId} />
    </div>
  );
}

export default function SellPage() {
  return (
    <DemoGate>
      <Suspense fallback={<div className="skeleton h-96 rounded-3xl" />}><SellInner /></Suspense>
    </DemoGate>
  );
}
