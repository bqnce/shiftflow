"use client";

import { useState } from "react";
import { toast } from "sonner";
import {
  cancelShiftListing,
  claimShiftListing,
  ShiftListing,
  ShiftListingStatus,
} from "@/lib/listings";
import {
  formatDeadline,
  formatShiftDate,
  formatTime,
  getShiftDurationHours,
} from "@/lib/shifts";

interface MarketplacePanelProps {
  companyId: number;
  currentUserId: number;
  marketListings: ShiftListing[];
  myListings: ShiftListing[];
  isLoading: boolean;
  onChanged: () => Promise<void> | void;
}

const STATUS_BADGE: Record<
  ShiftListingStatus,
  { label: string; className: string }
> = {
  Open: {
    label: "Nyitott (vevőre vár)",
    className: "border-sky-800/60 bg-sky-950/50 text-sky-300",
  },
  PendingApproval: {
    label: "Vezetői jóváhagyásra vár",
    className: "border-amber-800/60 bg-amber-950/50 text-amber-300",
  },
  Approved: {
    label: "Jóváhagyva",
    className: "border-emerald-800/60 bg-emerald-950/50 text-emerald-300",
  },
  Rejected: {
    label: "Elutasítva",
    className: "border-red-900/60 bg-red-950/50 text-red-300",
  },
  Cancelled: {
    label: "Visszavonva",
    className: "border-zinc-700 bg-zinc-800 text-zinc-400",
  },
};

export function MarketplacePanel({
  companyId,
  currentUserId,
  marketListings,
  myListings,
  isLoading,
  onChanged,
}: MarketplacePanelProps) {
  const [busyId, setBusyId] = useState<number | null>(null);

  async function handleClaim(listing: ShiftListing) {
    const dateInfo = formatShiftDate(listing.offerStartTime);
    const confirmed = window.confirm(
      `Biztosan elviszed ${listing.sellerFullName} műszakját (${dateInfo.fullDate}, ${formatTime(listing.offerStartTime)}–${formatTime(listing.offerEndTime)})? A vezető jóváhagyása után kerül át a beosztásodba.`
    );
    if (!confirmed) return;

    setBusyId(listing.id);
    try {
      await claimShiftListing(companyId, listing.id);
      toast.success("Műszak lefoglalva! Vezetői jóváhagyásra vár.");
      await onChanged();
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Nem sikerült elvinni a műszakot."
      );
    } finally {
      setBusyId(null);
    }
  }

  async function handleCancel(listing: ShiftListing) {
    const confirmed = window.confirm(
      "Biztosan visszavonod ezt az eladási hirdetést?"
    );
    if (!confirmed) return;

    setBusyId(listing.id);
    try {
      await cancelShiftListing(companyId, listing.id);
      toast.success("Hirdetés visszavonva.");
      await onChanged();
    } catch (err) {
      toast.error(
        err instanceof Error
          ? err.message
          : "Nem sikerült visszavonni a hirdetést."
      );
    } finally {
      setBusyId(null);
    }
  }

  if (isLoading) {
    return (
      <div className="rounded-xl border border-zinc-800 bg-zinc-900/30 p-8 text-center text-sm text-zinc-400">
        Műszakbörze betöltése...
      </div>
    );
  }

  return (
    <div className="space-y-10">
      {/* 1. Nyitott eladó műszakok */}
      <section>
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-sm font-semibold text-zinc-200">
            Elvihető műszakok a cégnél ({marketListings.length} db)
          </h2>
        </div>

        {marketListings.length === 0 ? (
          <div className="rounded-xl border border-dashed border-zinc-800 bg-zinc-900/20 p-8 text-center">
            <p className="text-sm font-medium text-zinc-300">
              Jelenleg nincs eladó műszak a börzén.
            </p>
            <p className="mt-1 text-xs text-zinc-500">
              A saját műszakjaidat a „Saját műszakjaim” fülön adhatod fel
              eladásra.
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {marketListings.map((listing) => {
              const dateInfo = formatShiftDate(listing.offerStartTime);
              const hours = getShiftDurationHours(
                listing.offerStartTime,
                listing.offerEndTime
              );
              const isOwn = listing.sellerUserId === currentUserId;
              const isBusy = busyId === listing.id;

              return (
                <div
                  key={listing.id}
                  className="flex flex-col justify-between gap-4 rounded-xl border border-zinc-800 bg-zinc-900/60 p-4 sm:flex-row sm:items-center"
                >
                  <div className="flex items-start gap-4">
                    <div className="flex w-14 shrink-0 flex-col items-center justify-center rounded-lg border border-zinc-800 bg-zinc-950 py-2 text-center">
                      <span className="text-[10px] font-semibold tracking-wider text-zinc-400">
                        {dateInfo.monthShort}
                      </span>
                      <span className="text-lg font-bold leading-tight">
                        {dateInfo.dayNum}
                      </span>
                    </div>

                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-medium text-zinc-100">
                          {formatTime(listing.offerStartTime)} –{" "}
                          {formatTime(listing.offerEndTime)}
                        </span>
                        <span className="rounded-md bg-zinc-800 px-2 py-0.5 text-xs text-zinc-300">
                          {hours} óra
                        </span>
                        <span
                          className={`rounded-full border px-2 py-0.5 text-[11px] font-medium ${listing.isPartial
                              ? "border-indigo-800/60 bg-indigo-950/50 text-indigo-300"
                              : "border-zinc-700 bg-zinc-800 text-zinc-300"
                            }`}
                        >
                          {listing.isPartial ? "Részműszak" : "Teljes műszak"}
                        </span>
                      </div>

                      <p className="mt-1 text-sm text-zinc-300">
                        {listing.position}
                        <span className="text-zinc-500">
                          {" "}
                          · Eladó: {listing.sellerFullName}
                        </span>
                      </p>

                      {listing.sellerNote && (
                        <p className="mt-1 text-xs text-zinc-400">
                          „{listing.sellerNote}”
                        </p>
                      )}

                      <p className="mt-1 text-[11px] text-amber-300/80">
                        Elviteli és jóváhagyási határidő:{" "}
                        {formatDeadline(listing.approvalDeadline)}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center justify-end gap-2">
                    {isOwn ? (
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => handleCancel(listing)}
                        className="rounded-lg border border-zinc-700 px-3.5 py-2 text-xs font-medium text-zinc-200 transition hover:bg-zinc-800 disabled:opacity-50"
                      >
                        {isBusy ? "Visszavonás..." : "Visszavonás"}
                      </button>
                    ) : (
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => handleClaim(listing)}
                        className="rounded-lg bg-emerald-500 px-4 py-2 text-xs font-semibold text-zinc-950 transition hover:bg-emerald-400 disabled:opacity-50"
                      >
                        {isBusy ? "Feldolgozás..." : "Elviszem"}
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* 2. Saját eladások és igénylések */}
      <section>
        <h2 className="mb-3 text-sm font-semibold text-zinc-200">
          Saját hirdetéseim és elvitt műszakjaim ({myListings.length} db)
        </h2>

        {myListings.length === 0 ? (
          <div className="rounded-xl border border-dashed border-zinc-800 p-6 text-center text-xs text-zinc-500">
            Még nem adtál fel és nem vittél el műszakot ebben a cégben.
          </div>
        ) : (
          <div className="space-y-3">
            {myListings.map((listing) => {
              const dateInfo = formatShiftDate(listing.offerStartTime);
              const hours = getShiftDurationHours(
                listing.offerStartTime,
                listing.offerEndTime
              );
              const badge = STATUS_BADGE[listing.status];
              const isSeller = listing.sellerUserId === currentUserId;
              const isBusy = busyId === listing.id;

              return (
                <div
                  key={listing.id}
                  className="flex flex-col justify-between gap-3 rounded-xl border border-zinc-800 bg-zinc-900/40 p-4 sm:flex-row sm:items-center"
                >
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`rounded-full border px-2.5 py-0.5 text-[11px] font-medium ${badge.className}`}
                      >
                        {badge.label}
                      </span>
                      <span className="rounded bg-zinc-800 px-2 py-0.5 text-[11px] text-zinc-300">
                        {isSeller ? "Eladásom" : "Elvittem"}
                      </span>
                      <span className="text-xs text-zinc-400">
                        {dateInfo.fullDate},{" "}
                        {formatTime(listing.offerStartTime)} –{" "}
                        {formatTime(listing.offerEndTime)} ({hours} óra)
                      </span>
                    </div>

                    <p className="mt-1.5 text-sm text-zinc-200">
                      {listing.position}
                      <span className="text-zinc-400">
                        {" "}
                        · {listing.sellerFullName}
                        {listing.buyerFullName
                          ? ` → ${listing.buyerFullName}`
                          : ""}
                      </span>
                    </p>

                    {listing.reviewNote && (
                      <p className="mt-1 text-xs text-zinc-400">
                        Vezetői megjegyzés: „{listing.reviewNote}”
                      </p>
                    )}
                  </div>

                  {isSeller && listing.status === "Open" && (
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => handleCancel(listing)}
                      className="self-end rounded-lg border border-zinc-700 px-3 py-1.5 text-xs font-medium text-zinc-300 transition hover:bg-zinc-800 disabled:opacity-50 sm:self-center"
                    >
                      Visszavonás
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}