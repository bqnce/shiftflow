"use client";

import { useState } from "react";
import { toast } from "sonner";
import {
  approveShiftListing,
  rejectShiftListing,
  ShiftListing,
} from "@/lib/listings";
import {
  formatDeadline,
  formatShiftDate,
  formatTime,
  getShiftDurationHours,
} from "@/lib/shifts";

interface ApprovalsPanelProps {
  companyId: number;
  listings: ShiftListing[];
  isLoading: boolean;
  onReviewed: () => Promise<void> | void;
}

export function ApprovalsPanel({
  companyId,
  listings,
  isLoading,
  onReviewed,
}: ApprovalsPanelProps) {
  const [notes, setNotes] = useState<Record<number, string>>({});
  const [busyId, setBusyId] = useState<number | null>(null);

  const pending = listings.filter((l) => l.status === "PendingApproval");
  const history = listings.filter((l) => l.status !== "PendingApproval");

  async function handleApprove(listing: ShiftListing) {
    setBusyId(listing.id);
    try {
      await approveShiftListing(companyId, listing.id, notes[listing.id]);
      toast.success(
        `Jóváhagyva! A műszak átírva ${listing.buyerFullName ?? "a vevő"} nevére.`
      );
      setNotes((prev) => ({ ...prev, [listing.id]: "" }));
      await onReviewed();
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Nem sikerült jóváhagyni."
      );
    } finally {
      setBusyId(null);
    }
  }

  async function handleReject(listing: ShiftListing) {
    const confirmed = window.confirm(
      "Biztosan elutasítod ezt a műszakátadást? A műszak marad az eredeti dolgozónál."
    );
    if (!confirmed) return;

    setBusyId(listing.id);
    try {
      await rejectShiftListing(companyId, listing.id, notes[listing.id]);
      toast.success("Műszakátadás elutasítva.");
      setNotes((prev) => ({ ...prev, [listing.id]: "" }));
      await onReviewed();
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Nem sikerült elutasítani."
      );
    } finally {
      setBusyId(null);
    }
  }

  if (isLoading) {
    return (
      <div className="rounded-xl border border-zinc-800 bg-zinc-900/30 p-8 text-center text-sm text-zinc-400">
        Jóváhagyások betöltése...
      </div>
    );
  }

  return (
    <div className="space-y-10">
      {/* Függőben lévő jóváhagyások */}
      <section>
        <h2 className="mb-3 text-sm font-semibold text-zinc-200">
          Jóváhagyásra váró műszakeladások ({pending.length} db)
        </h2>

        {pending.length === 0 ? (
          <div className="rounded-xl border border-dashed border-zinc-800 bg-zinc-900/20 p-8 text-center text-sm text-zinc-400">
            Nincs függőben lévő jóváhagyás ebben a cégben.
          </div>
        ) : (
          <div className="space-y-4">
            {pending.map((listing) => {
              const dateInfo = formatShiftDate(listing.offerStartTime);
              const hours = getShiftDurationHours(
                listing.offerStartTime,
                listing.offerEndTime
              );
              const isBusy = busyId === listing.id;
              const expired = listing.isDeadlineExpired;

              return (
                <div
                  key={listing.id}
                  className={`rounded-xl border bg-zinc-900/70 p-5 ${
                    expired ? "border-red-900/60" : "border-amber-800/40"
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      {expired ? (
                        <span className="rounded-full border border-red-900/60 bg-red-950/50 px-2.5 py-0.5 text-xs font-medium text-red-300">
                          Határidő lejárt
                        </span>
                      ) : (
                        <span className="rounded-full border border-amber-800/60 bg-amber-950/50 px-2.5 py-0.5 text-xs font-medium text-amber-300">
                          Jóváhagyásra vár
                        </span>
                      )}
                      <span
                        className={`rounded-full border px-2 py-0.5 text-[11px] font-medium ${
                          listing.isPartial
                            ? "border-indigo-800/60 bg-indigo-950/50 text-indigo-300"
                            : "border-zinc-700 bg-zinc-800 text-zinc-300"
                        }`}
                      >
                        {listing.isPartial
                          ? `Részműszak (eredeti: ${formatTime(listing.originalShiftStart)}–${formatTime(listing.originalShiftEnd)})`
                          : "Teljes műszak"}
                      </span>
                    </div>
                    <span className="text-xs text-zinc-400">
                      {dateInfo.fullDate} ({dateInfo.weekday})
                    </span>
                  </div>

                  <p
                    className={`mt-2 text-xs ${
                      expired ? "text-red-300" : "text-amber-300/90"
                    }`}
                  >
                    Jóváhagyási határidő:{" "}
                    {formatDeadline(listing.approvalDeadline)}
                    {expired
                      ? " — Már nem hagyható jóvá, zárd le elutasítással."
                      : ""}
                  </p>

                  <div className="mt-3 flex flex-wrap items-baseline gap-2">
                    <span className="text-base font-semibold text-zinc-100">
                      {formatTime(listing.offerStartTime)} –{" "}
                      {formatTime(listing.offerEndTime)} ({hours} óra)
                    </span>
                    <span className="text-sm text-zinc-400">
                      · {listing.position}
                    </span>
                  </div>

                  <div className="mt-2 flex flex-wrap items-center gap-2 text-sm">
                    <span className="rounded-md bg-zinc-800 px-2.5 py-1 text-zinc-200">
                      {listing.sellerFullName}
                    </span>
                    <span className="text-zinc-500">→</span>
                    <span className="rounded-md border border-emerald-800/50 bg-emerald-950/40 px-2.5 py-1 font-medium text-emerald-200">
                      {listing.buyerFullName}
                    </span>
                  </div>

                  {listing.sellerNote && (
                    <p className="mt-2 text-xs text-zinc-400">
                      Eladó megjegyzése: „{listing.sellerNote}”
                    </p>
                  )}

                  <div className="mt-4 flex flex-col gap-2 sm:flex-row">
                    <input
                      type="text"
                      maxLength={300}
                      value={notes[listing.id] ?? ""}
                      onChange={(e) =>
                        setNotes((prev) => ({
                          ...prev,
                          [listing.id]: e.target.value,
                        }))
                      }
                      placeholder="Vezetői megjegyzés (opcionális)..."
                      className="flex-1 rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 text-xs text-zinc-100 placeholder-zinc-600 outline-none focus:border-zinc-500"
                    />
                    <div className="flex gap-2">
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => handleReject(listing)}
                        className="rounded-lg border border-red-900/60 px-3.5 py-2 text-xs font-medium text-red-300 transition hover:bg-red-950/60 disabled:opacity-50"
                      >
                        Elutasítás
                      </button>
                      <button
                        type="button"
                        disabled={isBusy || expired}
                        title={
                          expired
                            ? "A jóváhagyási határidő lejárt (előző munkanap 14:00)."
                            : undefined
                        }
                        onClick={() => handleApprove(listing)}
                        className="rounded-lg bg-emerald-500 px-4 py-2 text-xs font-semibold text-zinc-950 transition hover:bg-emerald-400 disabled:cursor-not-allowed disabled:opacity-40"
                      >
                        {isBusy ? "Mentés..." : "Jóváhagyás"}
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Elbírált átadások naplója */}
      {history.length > 0 && (
        <section>
          <h2 className="mb-3 text-sm font-semibold text-zinc-300">
            Korábbi döntések ({history.length} db)
          </h2>
          <div className="space-y-2.5">
            {history.map((listing) => {
              const dateInfo = formatShiftDate(listing.offerStartTime);
              const approved = listing.status === "Approved";

              return (
                <div
                  key={listing.id}
                  className="rounded-xl border border-zinc-800 bg-zinc-900/40 p-4 text-xs"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`rounded-full border px-2 py-0.5 font-medium ${
                          approved
                            ? "border-emerald-800/60 bg-emerald-950/50 text-emerald-300"
                            : "border-red-900/60 bg-red-950/50 text-red-300"
                        }`}
                      >
                        {approved ? "Jóváhagyva" : "Elutasítva"}
                      </span>
                      <span className="font-medium text-zinc-200">
                        {listing.sellerFullName} → {listing.buyerFullName}
                      </span>
                      <span className="text-zinc-400">
                        · {dateInfo.fullDate},{" "}
                        {formatTime(listing.offerStartTime)}–
                        {formatTime(listing.offerEndTime)} ({listing.position})
                      </span>
                    </div>
                    {listing.reviewedByFullName && (
                      <span className="text-zinc-500">
                        Elbírálta: {listing.reviewedByFullName}
                      </span>
                    )}
                  </div>
                  {listing.reviewNote && (
                    <p className="mt-1.5 text-zinc-400">
                      Megjegyzés: „{listing.reviewNote}”
                    </p>
                  )}
                </div>
              );
            })}
          </div>
        </section>
      )}
    </div>
  );
}