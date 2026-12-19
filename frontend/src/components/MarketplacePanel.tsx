"use client";

import { useState } from "react";
import {
  ArrowLeftRight,
  ArrowRight,
  Clock,
  Tag,
  Undo2,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/base/buttons/button";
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
    className: "border-[#cbdcef] bg-[#f3f7fb] text-[#345278]",
  },
  PendingApproval: {
    label: "Vezetői jóváhagyásra vár",
    className: "border-amber-200 bg-amber-50 text-amber-800",
  },
  Approved: {
    label: "Jóváhagyva",
    className: "border-emerald-200 bg-emerald-50 text-emerald-700",
  },
  Rejected: {
    label: "Elutasítva",
    className: "border-red-200 bg-red-50 text-red-700",
  },
  Cancelled: {
    label: "Visszavonva",
    className: "border-slate-200 bg-slate-100 text-slate-500",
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
      <div className="rounded-2xl border border-slate-200/80 bg-white p-10 text-center text-sm text-slate-400 shadow-2xs">
        Műszakbörze betöltése...
      </div>
    );
  }

  return (
    <div className="space-y-8">
      {/* 1. Nyitott eladó műszakok */}
      <section className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-2xs">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 px-5 py-4">
          <div>
            <h2 className="text-sm font-semibold text-slate-900">
              Elvihető műszakok a cégnél
            </h2>
            <p className="mt-0.5 text-xs text-slate-500">
              Csak az előző munkanap 14:00-s határidőn belüli, szabad hirdetések
              látszanak.
            </p>
          </div>
          <span className="rounded-full bg-[#e8f0f9] px-2.5 py-0.5 text-xs font-semibold text-[#345278]">
            {marketListings.length} db
          </span>
        </div>

        {marketListings.length === 0 ? (
          <div className="p-12 text-center">
            <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-2xl bg-[#f3f7fb] text-[#4d77a8]">
              <ArrowLeftRight className="h-5 w-5" />
            </div>
            <p className="mt-3 text-sm font-medium text-slate-800">
              Jelenleg nincs eladó műszak a börzén.
            </p>
            <p className="mt-1 text-xs text-slate-500">
              A saját műszakjaidat a „Saját műszakjaim” fülön adhatod fel
              eladásra.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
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
                  className="flex flex-col justify-between gap-4 px-5 py-4 transition-colors duration-200 hover:bg-[#f9fafc] sm:flex-row sm:items-center"
                >
                  <div className="flex items-start gap-4">
                    <div className="flex w-13 shrink-0 flex-col items-center justify-center rounded-xl border border-slate-200/80 bg-[#f8fafc] py-2 text-center">
                      <span className="text-[10px] font-semibold tracking-wider text-[#4d77a8]">
                        {dateInfo.monthShort}
                      </span>
                      <span className="text-base font-bold leading-tight text-slate-900">
                        {dateInfo.dayNum}
                      </span>
                    </div>

                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-sm font-semibold text-slate-900">
                          {formatTime(listing.offerStartTime)} –{" "}
                          {formatTime(listing.offerEndTime)}
                        </span>
                        <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-600">
                          {hours} óra
                        </span>
                        <span
                          className={`rounded-full border px-2.5 py-0.5 text-[11px] font-medium ${
                            listing.isPartial
                              ? "border-[#cbdcef] bg-[#f3f7fb] text-[#345278]"
                              : "border-slate-200 bg-slate-50 text-slate-600"
                          }`}
                        >
                          {listing.isPartial ? "Részműszak" : "Teljes műszak"}
                        </span>
                      </div>

                      <p className="mt-1 text-xs text-slate-600">
                        <span className="font-medium text-slate-800">
                          {listing.position}
                        </span>
                        <span className="text-slate-400">
                          {" "}
                          · Eladó: {listing.sellerFullName}
                        </span>
                      </p>

                      {listing.sellerNote && (
                        <p className="mt-1 text-xs italic text-slate-500">
                          „{listing.sellerNote}”
                        </p>
                      )}

                      <p className="mt-1.5 inline-flex items-center gap-1 text-[11px] font-medium text-amber-700">
                        <Clock className="h-3 w-3" />
                        Határidő: {formatDeadline(listing.approvalDeadline)}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center justify-end gap-2">
                    {isOwn ? (
                      <Button
                        variant="secondary"
                        size="small"
                        disabled={isBusy}
                        onClick={() => handleCancel(listing)}
                        className="!h-9 !rounded-xl !border-slate-200 !bg-white !px-3.5 !text-xs !font-medium !text-slate-700 hover:!bg-slate-50"
                      >
                        <span className="inline-flex items-center gap-1.5">
                          <Undo2 className="h-3.5 w-3.5" />
                          {isBusy ? "Visszavonás..." : "Visszavonás"}
                        </span>
                      </Button>
                    ) : (
                      <Button
                        variant="primary"
                        size="small"
                        disabled={isBusy}
                        onClick={() => handleClaim(listing)}
                        className="!h-9 !rounded-xl !bg-[#4d77a8] !px-4 !text-xs !font-medium !text-white shadow-xs hover:!bg-[#3e6491]"
                      >
                        {isBusy ? "Feldolgozás..." : "Elviszem"}
                      </Button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* 2. Saját eladások és elvitt műszakok */}
      <section className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-2xs">
        <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
          <h2 className="text-sm font-semibold text-slate-900">
            Saját hirdetéseim és elvitt műszakjaim
          </h2>
          <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-600">
            {myListings.length} db
          </span>
        </div>

        {myListings.length === 0 ? (
          <div className="p-8 text-center text-xs text-slate-500">
            Még nem adtál fel és nem vittél el műszakot ebben a cégben.
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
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
                  className="flex flex-col justify-between gap-3 px-5 py-4 transition-colors duration-200 hover:bg-[#f9fafc] sm:flex-row sm:items-center"
                >
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`rounded-full border px-2.5 py-0.5 text-[11px] font-medium ${badge.className}`}
                      >
                        {badge.label}
                      </span>
                      <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-600">
                        <Tag className="h-3 w-3 text-[#4d77a8]" />
                        {isSeller ? "Eladásom" : "Elvittem"}
                      </span>
                      <span className="text-xs text-slate-500">
                        {dateInfo.fullDate},{" "}
                        {formatTime(listing.offerStartTime)} –{" "}
                        {formatTime(listing.offerEndTime)} ({hours} óra)
                      </span>
                    </div>

                    <div className="mt-1.5 flex flex-wrap items-center gap-1.5 text-xs text-slate-700">
                      <span className="font-semibold text-slate-900">
                        {listing.position}
                      </span>
                      <span className="text-slate-300">·</span>
                      <span>{listing.sellerFullName}</span>
                      {listing.buyerFullName && (
                        <>
                          <ArrowRight className="h-3 w-3 text-slate-400" />
                          <span className="font-medium text-[#345278]">
                            {listing.buyerFullName}
                          </span>
                        </>
                      )}
                    </div>

                    {listing.reviewNote && (
                      <p className="mt-1 text-xs text-slate-500">
                        Vezetői megjegyzés: „{listing.reviewNote}”
                      </p>
                    )}
                  </div>

                  {isSeller && listing.status === "Open" && (
                    <Button
                      variant="secondary"
                      size="small"
                      disabled={isBusy}
                      onClick={() => handleCancel(listing)}
                      className="self-end !h-8 !rounded-xl !border-slate-200 !bg-white !px-3 !text-xs !font-medium !text-slate-700 hover:!bg-slate-50 sm:self-center"
                    >
                      Visszavonás
                    </Button>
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