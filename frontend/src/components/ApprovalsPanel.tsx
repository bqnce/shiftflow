"use client";

import { useState } from "react";
import {
  AlertTriangle,
  ArrowRight,
  Check,
  CheckCircle2,
  Clock,
  History,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/base/buttons/button";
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
      <div className="rounded-2xl border border-slate-200/80 bg-white p-10 text-center text-sm text-slate-400 shadow-2xs">
        Jóváhagyások betöltése...
      </div>
    );
  }

  return (
    <div className="space-y-8">
      {/* Függőben lévő jóváhagyások */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-sm font-semibold text-slate-900">
              Jóváhagyásra váró műszakeladások
            </h2>
            <p className="mt-0.5 text-xs text-slate-500">
              A műszak átírása és részműszak-felbontása jóváhagyáskor történik
              meg.
            </p>
          </div>
          <span className="rounded-full bg-[#e8f0f9] px-2.5 py-0.5 text-xs font-semibold text-[#345278]">
            {pending.length} függő
          </span>
        </div>

        {pending.length === 0 ? (
          <div className="rounded-2xl border border-slate-200/80 bg-white p-12 text-center shadow-2xs">
            <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-600">
              <CheckCircle2 className="h-5 w-5" />
            </div>
            <p className="mt-3 text-sm font-medium text-slate-800">
              Minden kérelem elbírálva.
            </p>
            <p className="mt-1 text-xs text-slate-500">
              Nincs függőben lévő jóváhagyás ebben a cégben.
            </p>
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
                  className={`rounded-2xl border bg-white p-5 shadow-2xs transition-all duration-200 ${
                    expired
                      ? "border-red-200"
                      : "border-slate-200/90 hover:border-[#cbdcef]"
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      {expired ? (
                        <span className="inline-flex items-center gap-1 rounded-full border border-red-200 bg-red-50 px-2.5 py-0.5 text-xs font-medium text-red-700">
                          <AlertTriangle className="h-3 w-3" />
                          Határidő lejárt
                        </span>
                      ) : (
                        <span className="rounded-full border border-amber-200 bg-amber-50 px-2.5 py-0.5 text-xs font-medium text-amber-800">
                          Jóváhagyásra vár
                        </span>
                      )}

                      <span
                        className={`rounded-full border px-2.5 py-0.5 text-[11px] font-medium ${
                          listing.isPartial
                            ? "border-[#cbdcef] bg-[#f3f7fb] text-[#345278]"
                            : "border-slate-200 bg-slate-50 text-slate-600"
                        }`}
                      >
                        {listing.isPartial
                          ? `Részműszak (eredeti: ${formatTime(listing.originalShiftStart)}–${formatTime(listing.originalShiftEnd)})`
                          : "Teljes műszak"}
                      </span>
                    </div>

                    <span className="text-xs font-medium capitalize text-slate-500">
                      {dateInfo.fullDate} ({dateInfo.weekday})
                    </span>
                  </div>

                  <div
                    className={`mt-3 inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-medium ${
                      expired
                        ? "bg-red-50 text-red-700"
                        : "bg-amber-50/80 text-amber-800"
                    }`}
                  >
                    <Clock className="h-3.5 w-3.5 shrink-0" />
                    Jóváhagyási határidő:{" "}
                    {formatDeadline(listing.approvalDeadline)}
                    {expired
                      ? " — Már nem hagyható jóvá, zárd le elutasítással."
                      : ""}
                  </div>

                  <div className="mt-4 flex flex-wrap items-baseline gap-2">
                    <span className="text-base font-semibold text-slate-950">
                      {formatTime(listing.offerStartTime)} –{" "}
                      {formatTime(listing.offerEndTime)}
                    </span>
                    <span className="rounded-full bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-600">
                      {hours} óra
                    </span>
                    <span className="text-sm text-slate-500">
                      · {listing.position}
                    </span>
                  </div>

                  <div className="mt-3 flex flex-wrap items-center gap-2 text-xs">
                    <span className="rounded-full border border-slate-200 bg-[#f8fafc] px-3 py-1 font-medium text-slate-700">
                      {listing.sellerFullName}
                    </span>
                    <ArrowRight className="h-3.5 w-3.5 text-slate-400" />
                    <span className="rounded-full border border-[#cbdcef] bg-[#f3f7fb] px-3 py-1 font-semibold text-[#283b54]">
                      {listing.buyerFullName}
                    </span>
                  </div>

                  {listing.sellerNote && (
                    <p className="mt-3 rounded-xl border border-slate-100 bg-[#f9fafc] px-3.5 py-2 text-xs text-slate-600">
                      Eladó megjegyzése: „{listing.sellerNote}”
                    </p>
                  )}

                  <div className="mt-4 flex flex-col gap-2.5 border-t border-slate-100 pt-4 sm:flex-row">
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
                      className="flex-1 rounded-xl border border-slate-200 bg-[#f9fafc] px-3.5 py-2 text-xs text-slate-900 placeholder-slate-400 outline-none transition-all duration-200 hover:border-slate-300 focus:border-[#4d77a8] focus:bg-white focus:ring-4 focus:ring-[#4d77a8]/12"
                    />
                    <div className="flex justify-end gap-2">
                      <Button
                        variant="secondary"
                        size="small"
                        disabled={isBusy}
                        onClick={() => handleReject(listing)}
                        className="!h-9 !rounded-xl !border-red-200 !bg-white !px-3.5 !text-xs !font-medium !text-red-600 hover:!bg-red-50"
                      >
                        <span className="inline-flex items-center gap-1">
                          <X className="h-3.5 w-3.5" />
                          Elutasítás
                        </span>
                      </Button>

                      <Button
                        variant="primary"
                        size="small"
                        disabled={isBusy || expired}
                        title={
                          expired
                            ? "A jóváhagyási határidő lejárt (előző munkanap 14:00)."
                            : undefined
                        }
                        onClick={() => handleApprove(listing)}
                        className="!h-9 !rounded-xl !bg-[#4d77a8] !px-4 !text-xs !font-medium !text-white shadow-xs hover:!bg-[#3e6491] disabled:opacity-40"
                      >
                        <span className="inline-flex items-center gap-1.5">
                          <Check className="h-3.5 w-3.5" />
                          {isBusy ? "Mentés..." : "Jóváhagyás"}
                        </span>
                      </Button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Korábbi döntések naplója */}
      {history.length > 0 && (
        <section className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-2xs">
          <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
            <h2 className="flex items-center gap-2 text-sm font-semibold text-slate-900">
              <History className="h-4 w-4 text-[#4d77a8]" />
              Korábbi döntések
            </h2>
            <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-600">
              {history.length} db
            </span>
          </div>

          <div className="divide-y divide-slate-100">
            {history.map((listing) => {
              const dateInfo = formatShiftDate(listing.offerStartTime);
              const approved = listing.status === "Approved";

              return (
                <div
                  key={listing.id}
                  className="px-5 py-3.5 text-xs transition-colors duration-200 hover:bg-[#f9fafc]"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`rounded-full border px-2.5 py-0.5 text-[11px] font-medium ${
                          approved
                            ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                            : "border-red-200 bg-red-50 text-red-700"
                        }`}
                      >
                        {approved ? "Jóváhagyva" : "Elutasítva"}
                      </span>
                      <span className="font-semibold text-slate-900">
                        {listing.sellerFullName} → {listing.buyerFullName}
                      </span>
                      <span className="text-slate-500">
                        · {dateInfo.fullDate},{" "}
                        {formatTime(listing.offerStartTime)}–
                        {formatTime(listing.offerEndTime)} ({listing.position})
                      </span>
                    </div>
                    {listing.reviewedByFullName && (
                      <span className="text-slate-400">
                        Elbírálta: {listing.reviewedByFullName}
                      </span>
                    )}
                  </div>
                  {listing.reviewNote && (
                    <p className="mt-1.5 text-slate-500">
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