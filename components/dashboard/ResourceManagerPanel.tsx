"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  BedDouble,
  ImagePlus,
  Loader2,
  Mountain,
  MoonStar,
  PartyPopper,
  PencilLine,
  Plus,
  RefreshCcw,
  Save,
  SunMedium,
  Trash2,
  Trees,
  Upload,
} from "lucide-react";
import type { ResourcePublicDto } from "@/lib/catalog/dto";
import type { PartyMetadata, PicnicMetadata, ResortMetadata, RoomMetadata } from "@/lib/dashboard-data";
import { cn } from "@/lib/utils";

type ResourceKindValue = ResourcePublicDto["kind"];
type PriceUnitValue = ResourcePublicDto["priceUnit"];
type StatusValue = ResourcePublicDto["status"];
type FilterKind = ResourceKindValue | "ALL";

type Props = {
  initialKind?: FilterKind;
  title?: string;
  description?: string;
};

type ResourceDraft = {
  id: string;
  kind: ResourceKindValue;
  slug: string;
  name: string;
  description: string;
  imageUrl: string;
  imageAlt: string;
  basePrice: string;
  priceUnit: PriceUnitValue;
  status: StatusValue;
  isActive: boolean;
  tier: string;
  guestCount: string;
  guestLabel: string;
  featureIcon: string;
  featureLabel: string;
  occupiedBadge: string;
  capacityLabel: string;
  blurb: string;
  fromPrice: string;
};

type ApiError = { ok: false; error?: { message?: string } };

const KIND_OPTIONS: Array<{
  value: ResourceKindValue;
  label: string;
  icon: typeof BedDouble;
}> = [
  { value: "ROOM", label: "Rooms", icon: BedDouble },
  { value: "PICNIC_SPOT", label: "Picnic Spots", icon: Trees },
  { value: "PARTY_VENUE", label: "Party Venues", icon: PartyPopper },
  { value: "RESORT_VENUE", label: "Resort Venues", icon: Mountain },
];

const FILTER_OPTIONS: Array<{ value: FilterKind; label: string }> = [
  { value: "ALL", label: "All Resources" },
  ...KIND_OPTIONS.map(({ value, label }) => ({ value, label })),
];

const STATUS_OPTIONS: StatusValue[] = ["AVAILABLE", "OCCUPIED", "MAINTENANCE"];

function priceUnitForKind(kind: ResourceKindValue): PriceUnitValue {
  if (kind === "ROOM") return "PER_NIGHT";
  if (kind === "PICNIC_SPOT" || kind === "RESORT_VENUE") return "PER_SESSION";
  return "PER_EVENT";
}

function createEmptyDraft(kind: ResourceKindValue = "ROOM"): ResourceDraft {
  return {
    id: "",
    kind,
    slug: "",
    name: "",
    description: "",
    imageUrl: "",
    imageAlt: "",
    basePrice: "0",
    priceUnit: priceUnitForKind(kind),
    status: "AVAILABLE",
    isActive: true,
    tier: "Premium",
    guestCount: "2",
    guestLabel: "2 Guests",
    featureIcon: "star",
    featureLabel: "Ocean View",
    occupiedBadge: "",
    capacityLabel: "",
    blurb: "",
    fromPrice: "",
  };
}

function draftFromResource(resource: ResourcePublicDto): ResourceDraft {
  const draft = createEmptyDraft(resource.kind);
  const roomMeta = (resource.metadata ?? {}) as Partial<RoomMetadata>;
  const picnicMeta = (resource.metadata ?? {}) as Partial<PicnicMetadata>;
  const partyMeta = (resource.metadata ?? {}) as Partial<PartyMetadata>;

  return {
    ...draft,
    id: resource.id,
    kind: resource.kind,
    slug: resource.slug ?? "",
    name: resource.name,
    description: resource.description ?? "",
    imageUrl: resource.imageUrl,
    imageAlt: resource.imageAlt,
    basePrice: String(resource.basePrice),
    priceUnit: resource.priceUnit,
    status: resource.status,
    isActive: resource.isActive,
    tier: roomMeta.tier ?? draft.tier,
    guestCount: roomMeta.guestCount != null ? String(roomMeta.guestCount) : draft.guestCount,
    guestLabel: roomMeta.guestLabel ?? draft.guestLabel,
    featureIcon: roomMeta.featureIcon ?? draft.featureIcon,
    featureLabel: roomMeta.featureLabel ?? draft.featureLabel,
    occupiedBadge: roomMeta.occupiedBadge ?? "",
    capacityLabel: picnicMeta.capacityLabel ?? "",
    blurb: partyMeta.blurb ?? "",
    fromPrice: partyMeta.from != null ? String(partyMeta.from) : "",
  };
}

function buildMetadata(draft: ResourceDraft): RoomMetadata | PicnicMetadata | PartyMetadata | ResortMetadata {
  if (draft.kind === "ROOM") {
    return {
      tier: draft.tier.trim() || "Premium",
      guestCount: Number(draft.guestCount) || 0,
      guestLabel: draft.guestLabel.trim() || `${Number(draft.guestCount) || 0} Guests`,
      featureIcon: draft.featureIcon.trim() || "star",
      featureLabel: draft.featureLabel.trim() || "Signature Stay",
      ...(draft.occupiedBadge.trim() ? { occupiedBadge: draft.occupiedBadge.trim() } : {}),
    };
  }

  if (draft.kind === "PICNIC_SPOT") {
    return {
      capacityLabel: draft.capacityLabel.trim() || "Private outdoor session",
    };
  }

  if (draft.kind === "RESORT_VENUE") {
    return {
      tier: draft.tier.trim() || "Resort Venue",
      guestLabel: draft.guestLabel.trim() || "Private session",
      featureLabel: draft.featureLabel.trim() || "Slot Booking",
    };
  }

  return {
    blurb: draft.blurb.trim() || "Elegant event venue for curated gatherings.",
    ...(draft.fromPrice.trim() ? { from: Number(draft.fromPrice) || 0 } : {}),
  };
}

function buildPayload(draft: ResourceDraft) {
  return {
    id: draft.id.trim(),
    kind: draft.kind,
    slug: draft.slug.trim() || null,
    name: draft.name.trim(),
    description: draft.description.trim() || null,
    imageUrl: draft.imageUrl.trim(),
    imageAlt: draft.imageAlt.trim(),
    basePrice: Number(draft.basePrice) || 0,
    priceUnit: draft.priceUnit,
    status: draft.status,
    isActive: draft.isActive,
    metadata: buildMetadata(draft),
  };
}

function resourceKindLabel(kind: ResourceKindValue) {
  return KIND_OPTIONS.find((option) => option.value === kind)?.label ?? kind;
}

export function ResourceManagerPanel({
  initialKind = "ALL",
  title = "Resource Manager",
  description = "Create, edit, and retire rooms, picnic spots, and venues using the existing admin APIs.",
}: Props) {
  const [resources, setResources] = useState<ResourcePublicDto[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [filterKind, setFilterKind] = useState<FilterKind>(initialKind);
  const [draft, setDraft] = useState<ResourceDraft>(createEmptyDraft(initialKind === "ALL" ? "ROOM" : initialKind));
  const [editingId, setEditingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [forbidden, setForbidden] = useState(false);

  const loadResources = useCallback(async () => {
    setLoading(true);
    setError(null);
    setForbidden(false);

    try {
      const res = await fetch("/api/admin/resources", { cache: "no-store" });
      const data = (await res.json()) as { ok?: boolean; resources?: ResourcePublicDto[] } | ApiError;

      if (res.status === 403) {
        setForbidden(true);
        setResources([]);
        return;
      }

      if (!res.ok || !data || !("resources" in data)) {
        setError((data as ApiError)?.error?.message ?? "Could not load resources.");
        setResources([]);
        return;
      }

      setResources(data.resources ?? []);
    } catch {
      setError("Could not load resources.");
      setResources([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadResources();
  }, [loadResources]);

  const filteredResources = useMemo(() => {
    if (filterKind === "ALL") return resources;
    return resources.filter((resource) => resource.kind === filterKind);
  }, [filterKind, resources]);

  const resetDraft = useCallback(
    (kind?: ResourceKindValue) => {
      const nextKind = kind ?? (filterKind === "ALL" ? "ROOM" : filterKind);
      setDraft(createEmptyDraft(nextKind));
      setEditingId(null);
      setSuccess(null);
      setError(null);
    },
    [filterKind],
  );

  const onUploadFile = useCallback(async (file: File | null) => {
    if (!file) return;
    setUploading(true);
    setError(null);
    setSuccess(null);

    try {
      const formData = new FormData();
      formData.append("file", file);
      const res = await fetch("/api/admin/uploads", {
        method: "POST",
        body: formData,
      });
      const data = (await res.json()) as { ok?: boolean; path?: string } | ApiError;

      if (!res.ok || !("path" in data) || !data.path) {
        setError((data as ApiError)?.error?.message ?? "Could not upload image.");
        return;
      }

      setDraft((current) => ({
        ...current,
        imageUrl: data.path ?? current.imageUrl,
        imageAlt: current.imageAlt || file.name.replace(/\.[^.]+$/, ""),
      }));
      setSuccess("Image uploaded. The local path has been attached to this draft.");
    } catch {
      setError("Could not upload image.");
    } finally {
      setUploading(false);
    }
  }, []);

  const onSave = useCallback(async () => {
    setSaving(true);
    setError(null);
    setSuccess(null);

    try {
      const payload = buildPayload(draft);
      const endpoint = editingId ? `/api/admin/resources/${encodeURIComponent(editingId)}` : "/api/admin/resources";
      const method = editingId ? "PATCH" : "POST";
      const res = await fetch(endpoint, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(editingId ? { ...payload, id: undefined } : payload),
      });
      const data = (await res.json()) as { ok?: boolean; resource?: ResourcePublicDto } | ApiError;

      if (!res.ok || !("resource" in data) || !data.resource) {
        setError((data as ApiError)?.error?.message ?? "Could not save resource.");
        return;
      }

      await loadResources();
      setEditingId(data.resource.id);
      setDraft(draftFromResource(data.resource));
      setSuccess(editingId ? "Resource updated." : "Resource created.");
    } catch {
      setError("Could not save resource.");
    } finally {
      setSaving(false);
    }
  }, [draft, editingId, loadResources]);

  const onDelete = useCallback(async () => {
    if (!editingId) return;
    if (!window.confirm("Delete this resource? Existing holds and bookings linked to it will be removed by cascade rules.")) {
      return;
    }

    setSaving(true);
    setError(null);
    setSuccess(null);

    try {
      const res = await fetch(`/api/admin/resources/${encodeURIComponent(editingId)}`, { method: "DELETE" });
      const data = (await res.json()) as { ok?: boolean } | ApiError;
      if (!res.ok || data.ok !== true) {
        setError((data as ApiError)?.error?.message ?? "Could not delete resource.");
        return;
      }

      await loadResources();
      resetDraft();
      setSuccess("Resource deleted.");
    } catch {
      setError("Could not delete resource.");
    } finally {
      setSaving(false);
    }
  }, [editingId, loadResources, resetDraft]);

  const onEdit = useCallback((resource: ResourcePublicDto) => {
    setDraft(draftFromResource(resource));
    setEditingId(resource.id);
    setSuccess(null);
    setError(null);
  }, []);

  const setDraftField = useCallback(<K extends keyof ResourceDraft>(key: K, value: ResourceDraft[K]) => {
    setDraft((current) => ({ ...current, [key]: value }));
  }, []);

  const summary = useMemo(() => {
    const activeCount = filteredResources.filter((resource) => resource.isActive).length;
    return {
      total: filteredResources.length,
      active: activeCount,
      inactive: filteredResources.length - activeCount,
    };
  }, [filteredResources]);

  if (forbidden) {
    return (
      <section className="rounded-4xl border border-amber-200 bg-amber-50/80 p-6 shadow-sm ring-1 ring-amber-900/10">
        <p className="text-xs font-black uppercase tracking-[0.25em] text-amber-700">Admin Required</p>
        <h2 className="mt-2 text-2xl font-black tracking-tight text-slate-900">Room management is restricted</h2>
        <p className="mt-3 max-w-2xl text-sm font-medium text-slate-600">
          This workspace uses the protected admin APIs. Sign in with an admin account to create rooms, upload local images,
          or update availability settings.
        </p>
        <div className="mt-5 flex flex-wrap gap-3">
          <Link
            href="/login"
            className="rounded-2xl bg-slate-900 px-5 py-3 text-sm font-bold text-white transition hover:bg-slate-800"
          >
            Sign in
          </Link>
          <Link
            href="/admin/resources"
            className="rounded-2xl bg-white px-5 py-3 text-sm font-bold text-slate-700 ring-1 ring-slate-200 transition hover:bg-slate-50"
          >
            Open admin route
          </Link>
        </div>
      </section>
    );
  }

  return (
    <section className="rounded-[2.5rem] border border-slate-200/80 bg-white p-6 shadow-xl shadow-slate-200/40 ring-1 ring-slate-900/5 sm:p-8">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <p className="text-[11px] font-black uppercase tracking-[0.3em] text-blue-600">Operations</p>
          <h2 className="mt-2 text-3xl font-black tracking-tight text-slate-900">{title}</h2>
          <p className="mt-3 max-w-3xl text-sm font-medium leading-relaxed text-slate-500">{description}</p>
        </div>
        <div className="grid grid-cols-3 gap-3 sm:min-w-[20rem]">
          <div className="rounded-2xl bg-slate-50 px-4 py-3 ring-1 ring-slate-200">
            <p className="text-[10px] font-black uppercase tracking-widest text-slate-400">Visible</p>
            <p className="mt-1 text-2xl font-black text-slate-900">{summary.total}</p>
          </div>
          <div className="rounded-2xl bg-emerald-50/80 px-4 py-3 ring-1 ring-emerald-200">
            <p className="text-[10px] font-black uppercase tracking-widest text-emerald-600">Active</p>
            <p className="mt-1 text-2xl font-black text-emerald-900">{summary.active}</p>
          </div>
          <div className="rounded-2xl bg-amber-50/80 px-4 py-3 ring-1 ring-amber-200">
            <p className="text-[10px] font-black uppercase tracking-widest text-amber-700">Inactive</p>
            <p className="mt-1 text-2xl font-black text-amber-900">{summary.inactive}</p>
          </div>
        </div>
      </div>

      <div className="mt-6 flex flex-wrap items-center gap-3">
        {FILTER_OPTIONS.map((option) => (
          <button
            key={option.value}
            type="button"
            onClick={() => {
              setFilterKind(option.value);
              if (editingId === null) {
                resetDraft(option.value === "ALL" ? "ROOM" : option.value);
              }
            }}
            className={cn(
              "rounded-full px-4 py-2 text-xs font-black uppercase tracking-widest transition",
              filterKind === option.value
                ? "bg-slate-900 text-white"
                : "bg-slate-100 text-slate-600 hover:bg-slate-200 hover:text-slate-900",
            )}
          >
            {option.label}
          </button>
        ))}

        <button
          type="button"
          onClick={() => void loadResources()}
          className="ml-auto inline-flex items-center gap-2 rounded-2xl bg-white px-4 py-2.5 text-sm font-bold text-slate-700 ring-1 ring-slate-200 transition hover:bg-slate-50"
        >
          <RefreshCcw className={cn("h-4 w-4", loading && "animate-spin")} />
          Refresh
        </button>
      </div>

      {error ? <p className="mt-4 text-sm font-semibold text-rose-700">{error}</p> : null}
      {success ? <p className="mt-4 text-sm font-semibold text-emerald-700">{success}</p> : null}

      <div className="mt-8 grid gap-6 xl:grid-cols-[1.15fr_0.85fr]">
        <div className="space-y-4">
          {loading ? (
            Array.from({ length: 4 }).map((_, index) => (
              <div key={index} className="h-28 animate-pulse rounded-4xl bg-slate-100 ring-1 ring-slate-200" />
            ))
          ) : filteredResources.length === 0 ? (
            <div className="rounded-4xl border border-dashed border-slate-300 bg-slate-50 p-8 text-center">
              <p className="text-lg font-black tracking-tight text-slate-900">No resources yet</p>
              <p className="mt-2 text-sm font-medium text-slate-500">
                Start by creating a new {filterKind === "ALL" ? "resource" : resourceKindLabel(filterKind).toLowerCase()}.
              </p>
            </div>
          ) : (
            filteredResources.map((resource) => {
              const Icon = KIND_OPTIONS.find((option) => option.value === resource.kind)?.icon ?? BedDouble;
              const selected = editingId === resource.id;
              return (
                <article
                  key={resource.id}
                  className={cn(
                    "rounded-4xl border p-5 shadow-sm transition",
                    selected
                      ? "border-blue-200 bg-blue-50/60 ring-1 ring-blue-200"
                      : "border-slate-200 bg-white hover:border-slate-300 hover:shadow-md",
                  )}
                >
                  <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
                    <div className="flex items-start gap-4">
                      <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-900 text-white">
                        <Icon className="h-5 w-5" />
                      </div>
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="text-lg font-black text-slate-900">{resource.name}</h3>
                          <span className="rounded-full bg-slate-100 px-2.5 py-1 text-[10px] font-black uppercase tracking-widest text-slate-500">
                            {resourceKindLabel(resource.kind)}
                          </span>
                          {!resource.isActive ? (
                            <span className="rounded-full bg-amber-100 px-2.5 py-1 text-[10px] font-black uppercase tracking-widest text-amber-700">
                              Inactive
                            </span>
                          ) : null}
                        </div>
                        <p className="mt-1 text-sm font-medium text-slate-500">{resource.description ?? "No description yet."}</p>
                        <div className="mt-3 flex flex-wrap gap-3 text-xs font-bold uppercase tracking-widest text-slate-400">
                          <span>{resource.id}</span>
                          <span>{resource.status}</span>
                          <span>${Math.round(resource.basePrice)}</span>
                        </div>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => onEdit(resource)}
                      className="inline-flex items-center gap-2 rounded-2xl bg-slate-900 px-4 py-3 text-sm font-bold text-white transition hover:bg-slate-800"
                    >
                      <PencilLine className="h-4 w-4" />
                      Edit
                    </button>
                  </div>
                </article>
              );
            })
          )}
        </div>

        <div className="rounded-4xl bg-slate-50 p-5 ring-1 ring-slate-200 sm:p-6">
          <div className="flex items-center justify-between gap-3">
            <div>
              <p className="text-[10px] font-black uppercase tracking-[0.25em] text-slate-400">
                {editingId ? "Editing" : "Create New"}
              </p>
              <h3 className="mt-1 text-xl font-black tracking-tight text-slate-900">
                {editingId ? draft.name || editingId : "New Resource"}
              </h3>
            </div>
            <button
              type="button"
              onClick={() => resetDraft()}
              className="inline-flex items-center gap-2 rounded-2xl bg-white px-4 py-2.5 text-sm font-bold text-slate-700 ring-1 ring-slate-200 transition hover:bg-slate-100"
            >
              <Plus className="h-4 w-4" />
              New
            </button>
          </div>

          <div className="mt-6 space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <label className="block">
                <span className="text-xs font-black uppercase tracking-widest text-slate-400">Kind</span>
                <select
                  value={draft.kind}
                  onChange={(event) => {
                    const kind = event.target.value as ResourceKindValue;
                    setDraft((current) => ({
                      ...createEmptyDraft(kind),
                      id: current.id,
                      slug: current.slug,
                      name: current.name,
                      description: current.description,
                      imageUrl: current.imageUrl,
                      imageAlt: current.imageAlt,
                      basePrice: current.basePrice,
                      status: current.status,
                      isActive: current.isActive,
                    }));
                  }}
                  className="mt-2 w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm font-semibold text-slate-900 shadow-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
                >
                  {KIND_OPTIONS.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </select>
              </label>

              <label className="block">
                <span className="text-xs font-black uppercase tracking-widest text-slate-400">ID</span>
                <input
                  value={draft.id}
                  onChange={(event) => setDraftField("id", event.target.value)}
                  disabled={Boolean(editingId)}
                  className="mt-2 w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm font-semibold text-slate-900 shadow-sm disabled:cursor-not-allowed disabled:bg-slate-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
                  placeholder="ocean-suite-01"
                />
              </label>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <label className="block">
                <span className="text-xs font-black uppercase tracking-widest text-slate-400">Name</span>
                <input
                  value={draft.name}
                  onChange={(event) => setDraftField("name", event.target.value)}
                  className="mt-2 w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm font-semibold text-slate-900 shadow-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
                  placeholder="Ocean Cliff Suite"
                />
              </label>

              <label className="block">
                <span className="text-xs font-black uppercase tracking-widest text-slate-400">Slug</span>
                <input
                  value={draft.slug}
                  onChange={(event) => setDraftField("slug", event.target.value)}
                  className="mt-2 w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm font-semibold text-slate-900 shadow-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
                  placeholder="ocean-cliff-suite"
                />
              </label>
            </div>

            <label className="block">
              <span className="text-xs font-black uppercase tracking-widest text-slate-400">Description</span>
              <textarea
                value={draft.description}
                onChange={(event) => setDraftField("description", event.target.value)}
                rows={3}
                className="mt-2 w-full rounded-3xl border border-slate-200 bg-white px-4 py-3 text-sm font-medium text-slate-900 shadow-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
                placeholder="Describe the stay, capacity, and key selling points."
              />
            </label>

            <div className="grid gap-4 sm:grid-cols-2">
              <label className="block">
                <span className="text-xs font-black uppercase tracking-widest text-slate-400">Image Path or URL</span>
                <input
                  value={draft.imageUrl}
                  onChange={(event) => setDraftField("imageUrl", event.target.value)}
                  className="mt-2 w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm font-semibold text-slate-900 shadow-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
                  placeholder="/uploads/ocean-suite.jpg"
                />
              </label>

              <label className="block">
                <span className="text-xs font-black uppercase tracking-widest text-slate-400">Image Alt</span>
                <input
                  value={draft.imageAlt}
                  onChange={(event) => setDraftField("imageAlt", event.target.value)}
                  className="mt-2 w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm font-semibold text-slate-900 shadow-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
                  placeholder="Ocean Cliff Suite exterior view"
                />
              </label>
            </div>

            <div className="rounded-3xl border border-dashed border-slate-300 bg-white p-4">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <p className="text-sm font-black text-slate-900">Local image upload</p>
                  <p className="mt-1 text-xs font-medium text-slate-500">
                    Upload an image into the app's public uploads directory. The returned path is saved as `/uploads/...`.
                  </p>
                </div>
                <label className="inline-flex cursor-pointer items-center gap-2 rounded-2xl bg-slate-900 px-4 py-3 text-sm font-bold text-white transition hover:bg-slate-800">
                  {uploading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Upload className="h-4 w-4" />}
                  Upload image
                  <input
                    type="file"
                    accept="image/png,image/jpeg,image/webp,image/gif,image/avif,image/svg+xml"
                    className="hidden"
                    onChange={(event) => void onUploadFile(event.target.files?.[0] ?? null)}
                  />
                </label>
              </div>

              {draft.imageUrl ? (
                <div className="mt-4 overflow-hidden rounded-xl border border-slate-200 bg-slate-50">
                  <div className="aspect-video w-full overflow-hidden bg-slate-100">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={draft.imageUrl} alt={draft.imageAlt || draft.name || "Preview"} className="h-full w-full object-cover" />
                  </div>
                </div>
              ) : (
                <div className="mt-4 flex aspect-video items-center justify-center rounded-xl border border-dashed border-slate-200 bg-slate-50 text-slate-400">
                  <ImagePlus className="h-8 w-8" />
                </div>
              )}
            </div>

            <div className="grid gap-4 sm:grid-cols-3">
              <label className="block">
                <span className="text-xs font-black uppercase tracking-widest text-slate-400">Base Price</span>
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  value={draft.basePrice}
                  onChange={(event) => setDraftField("basePrice", event.target.value)}
                  className="mt-2 w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm font-semibold text-slate-900 shadow-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
                />
              </label>

              <label className="block">
                <span className="text-xs font-black uppercase tracking-widest text-slate-400">Price Unit</span>
                <input
                  value={draft.priceUnit}
                  readOnly
                  className="mt-2 w-full rounded-2xl border border-slate-200 bg-slate-100 px-4 py-3 text-sm font-semibold text-slate-700"
                />
              </label>

              <label className="block">
                <span className="text-xs font-black uppercase tracking-widest text-slate-400">Status</span>
                <select
                  value={draft.status}
                  onChange={(event) => setDraftField("status", event.target.value as StatusValue)}
                  className="mt-2 w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm font-semibold text-slate-900 shadow-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
                >
                  {STATUS_OPTIONS.map((status) => (
                    <option key={status} value={status}>
                      {status}
                    </option>
                  ))}
                </select>
              </label>
            </div>

            <label className="flex items-center gap-3 rounded-2xl bg-white px-4 py-3 ring-1 ring-slate-200">
              <input
                type="checkbox"
                checked={draft.isActive}
                onChange={(event) => setDraftField("isActive", event.target.checked)}
                className="h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
              />
              <span className="text-sm font-semibold text-slate-700">List this resource in the public catalog</span>
            </label>

            <div className="rounded-3xl bg-white p-4 ring-1 ring-slate-200">
              <div className="flex items-center gap-2">
                {draft.kind === "ROOM" ? <BedDouble className="h-4 w-4 text-blue-600" /> : null}
                {draft.kind === "PICNIC_SPOT" ? <SunMedium className="h-4 w-4 text-blue-600" /> : null}
                {draft.kind === "PARTY_VENUE" ? <MoonStar className="h-4 w-4 text-blue-600" /> : null}
                <p className="text-sm font-black text-slate-900">Kind-specific details</p>
              </div>

              {draft.kind === "ROOM" ? (
                <div className="mt-4 grid gap-4 sm:grid-cols-2">
                  <label className="block">
                    <span className="text-xs font-black uppercase tracking-widest text-slate-400">Tier</span>
                    <input value={draft.tier} onChange={(event) => setDraftField("tier", event.target.value)} className="mt-2 w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm font-semibold text-slate-900 shadow-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600" />
                  </label>
                  <label className="block">
                    <span className="text-xs font-black uppercase tracking-widest text-slate-400">Guest Count</span>
                    <input type="number" min="1" value={draft.guestCount} onChange={(event) => setDraftField("guestCount", event.target.value)} className="mt-2 w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm font-semibold text-slate-900 shadow-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600" />
                  </label>
                  <label className="block">
                    <span className="text-xs font-black uppercase tracking-widest text-slate-400">Guest Label</span>
                    <input value={draft.guestLabel} onChange={(event) => setDraftField("guestLabel", event.target.value)} className="mt-2 w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm font-semibold text-slate-900 shadow-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600" />
                  </label>
                  <label className="block">
                    <span className="text-xs font-black uppercase tracking-widest text-slate-400">Feature Icon</span>
                    <input value={draft.featureIcon} onChange={(event) => setDraftField("featureIcon", event.target.value)} className="mt-2 w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm font-semibold text-slate-900 shadow-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600" />
                  </label>
                  <label className="block">
                    <span className="text-xs font-black uppercase tracking-widest text-slate-400">Feature Label</span>
                    <input value={draft.featureLabel} onChange={(event) => setDraftField("featureLabel", event.target.value)} className="mt-2 w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm font-semibold text-slate-900 shadow-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600" />
                  </label>
                  <label className="block">
                    <span className="text-xs font-black uppercase tracking-widest text-slate-400">Occupied Badge</span>
                    <input value={draft.occupiedBadge} onChange={(event) => setDraftField("occupiedBadge", event.target.value)} className="mt-2 w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm font-semibold text-slate-900 shadow-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600" placeholder="Occupied" />
                  </label>
                </div>
              ) : null}

              {draft.kind === "PICNIC_SPOT" ? (
                <div className="mt-4 grid gap-4 sm:grid-cols-2">
                  <label className="block sm:col-span-2">
                    <span className="text-xs font-black uppercase tracking-widest text-slate-400">Capacity Label</span>
                    <input value={draft.capacityLabel} onChange={(event) => setDraftField("capacityLabel", event.target.value)} className="mt-2 w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm font-semibold text-slate-900 shadow-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600" placeholder="Up to 12 guests" />
                  </label>
                </div>
              ) : null}

              {draft.kind === "PARTY_VENUE" ? (
                <div className="mt-4 grid gap-4 sm:grid-cols-2">
                  <label className="block sm:col-span-2">
                    <span className="text-xs font-black uppercase tracking-widest text-slate-400">Venue Blurb</span>
                    <textarea value={draft.blurb} onChange={(event) => setDraftField("blurb", event.target.value)} rows={3} className="mt-2 w-full rounded-3xl border border-slate-200 bg-white px-4 py-3 text-sm font-medium text-slate-900 shadow-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600" placeholder="Grand coastal hall for weddings, launches, and evening celebrations." />
                  </label>
                  <label className="block">
                    <span className="text-xs font-black uppercase tracking-widest text-slate-400">From Price Override</span>
                    <input type="number" min="0" step="0.01" value={draft.fromPrice} onChange={(event) => setDraftField("fromPrice", event.target.value)} className="mt-2 w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm font-semibold text-slate-900 shadow-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600" placeholder="Optional" />
                  </label>
                </div>
              ) : null}
            </div>

            <div className="flex flex-wrap gap-3 pt-2">
              <button
                type="button"
                onClick={() => void onSave()}
                disabled={saving || uploading}
                className="inline-flex items-center gap-2 rounded-2xl bg-blue-600 px-5 py-3 text-sm font-bold text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
                {editingId ? "Update Resource" : "Create Resource"}
              </button>
              <button
                type="button"
                onClick={() => resetDraft()}
                className="inline-flex items-center gap-2 rounded-2xl bg-white px-5 py-3 text-sm font-bold text-slate-700 ring-1 ring-slate-200 transition hover:bg-slate-50"
              >
                <RefreshCcw className="h-4 w-4" />
                Reset Draft
              </button>
              {editingId ? (
                <button
                  type="button"
                  onClick={() => void onDelete()}
                  disabled={saving}
                  className="inline-flex items-center gap-2 rounded-2xl bg-rose-600 px-5 py-3 text-sm font-bold text-white transition hover:bg-rose-700 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  <Trash2 className="h-4 w-4" />
                  Delete Resource
                </button>
              ) : null}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}