"use client";

import { Loader2, X } from "lucide-react";
import { cn } from "@/lib/utils";
import type { ActiveHold } from "@/hooks/useHolds";

function formatRemaining(seconds: number): string {
  const safe = Math.max(0, seconds);
  const m = Math.floor(safe / 60);
  const s = safe % 60;
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

type HoldModalProps = {
  holds: ActiveHold[];
  selectedHoldId: string | null;
  onSelectHold: (id: string) => void;
  onClose: () => void;
  email: string;
  onEmailChange: (email: string) => void;
  onConfirm: () => void;
  onRelease: (holdId: string) => void;
  busy: boolean;
  error: string | null;
  success: string | null;
  clockNowMs: number;
};

export function HoldModal({
  holds,
  selectedHoldId,
  onSelectHold,
  onClose,
  email,
  onEmailChange,
  onConfirm,
  onRelease,
  busy,
  error,
  success,
  clockNowMs,
}: HoldModalProps) {
  const selectedHold = holds.find((h) => h.id === selectedHoldId) ?? null;

  return (
    <div className="fixed inset-0 z-90 flex items-center justify-center bg-slate-900/40 p-4 backdrop-blur-sm">
      <div className="w-full max-w-3xl rounded-3xl bg-white p-6 shadow-2xl ring-1 ring-slate-200">
        <div className="flex items-center justify-between gap-3">
          <div>
            <h3 className="text-2xl font-black text-slate-900">Held Resources</h3>
            <p className="text-sm font-medium text-slate-500">
              You can keep up to 5 active holds for 10 minutes each.
            </p>
          </div>
          <button
            type="button"
            className="rounded-full bg-slate-100 p-2 text-slate-600 hover:bg-slate-200"
            onClick={onClose}
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {error ? (
          <p className="mt-4 rounded-xl bg-rose-50 px-3 py-2 text-sm font-semibold text-rose-700 ring-1 ring-rose-100">
            {error}
          </p>
        ) : null}
        {success ? (
          <p className="mt-4 rounded-xl bg-emerald-50 px-3 py-2 text-sm font-semibold text-emerald-700 ring-1 ring-emerald-100">
            {success}
          </p>
        ) : null}

        <div className="mt-5 grid gap-4 md:grid-cols-[1.2fr_1fr]">
          <div className="max-h-80 space-y-2 overflow-auto pr-1">
            {holds.length === 0 ? (
              <p className="rounded-2xl bg-slate-50 px-3 py-4 text-sm font-semibold text-slate-500 ring-1 ring-slate-100">
                No active holds. Place a hold from the resource cards first.
              </p>
            ) : (
              holds.map((hold) => {
                const remaining = Math.max(
                  0,
                  Math.ceil((new Date(hold.expiresAt).getTime() - clockNowMs) / 1000),
                );
                const active = selectedHoldId === hold.id;
                return (
                  <button
                    key={hold.id}
                    type="button"
                    className={cn(
                      "w-full rounded-2xl border px-3 py-3 text-left transition",
                      active
                        ? "border-blue-300 bg-blue-50 text-blue-900 ring-1 ring-blue-200"
                        : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50",
                    )}
                    onClick={() => onSelectHold(hold.id)}
                  >
                    <p className="text-sm font-black">{hold.resourceName}</p>
                    <p className="mt-1 text-xs font-semibold text-slate-500">
                      {new Date(hold.startAt).toLocaleString()} -{" "}
                      {new Date(hold.endAt).toLocaleString()}
                    </p>
                    <p className="mt-2 text-xs font-black uppercase tracking-widest text-amber-700">
                      Time left {formatRemaining(remaining)}
                    </p>
                  </button>
                );
              })
            )}
          </div>

          <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
            <p className="text-xs font-black uppercase tracking-widest text-slate-500">
              Booking Confirmation
            </p>
            {selectedHold ? (
              <>
                <p className="mt-2 text-lg font-black text-slate-900">
                  {selectedHold.resourceName}
                </p>
                <p className="mt-1 text-xs font-semibold text-slate-500">
                  {new Date(selectedHold.startAt).toLocaleString()} -{" "}
                  {new Date(selectedHold.endAt).toLocaleString()}
                </p>
              </>
            ) : (
              <p className="mt-2 text-sm font-semibold text-slate-500">
                Select a hold to continue.
              </p>
            )}

            <label
              className="mt-4 block text-xs font-black uppercase tracking-widest text-slate-500"
              htmlFor="hold-confirm-email"
            >
              Confirmation email
            </label>
            <input
              id="hold-confirm-email"
              type="email"
              value={email}
              onChange={(e) => onEmailChange(e.target.value)}
              className="mt-2 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-semibold text-slate-900"
              placeholder="you@example.com"
            />

            <div className="mt-4 flex flex-wrap gap-2">
              <button
                type="button"
                className="rounded-xl bg-slate-900 px-3 py-2 text-xs font-black uppercase tracking-widest text-white disabled:opacity-50"
                disabled={busy || !selectedHold || !email.trim()}
                onClick={onConfirm}
              >
                {busy ? (
                  <span className="inline-flex items-center gap-1">
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    Confirming
                  </span>
                ) : (
                  "Confirm Booking"
                )}
              </button>
              <button
                type="button"
                className="rounded-xl bg-slate-200 px-3 py-2 text-xs font-black uppercase tracking-widest text-slate-700 disabled:opacity-50"
                disabled={busy || !selectedHold}
                onClick={() => {
                  if (!selectedHold) return;
                  onRelease(selectedHold.id);
                }}
              >
                Release Hold
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
