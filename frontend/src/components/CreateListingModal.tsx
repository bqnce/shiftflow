"use client";

import { FormEvent, useMemo, useState } from "react";
import { toast } from "sonner";
import { createShiftListing } from "@/lib/listings";
import {
  formatDeadline,
  formatShiftDate,
  formatTime,
  getShiftDurationHours,
  Shift,
} from "@/lib/shifts";

interface CreateListingModalProps {
  companyId: number;
  shift: Shift;
  onClose: () => void;
  onCreated: () => Promise<void> | void;
}

const STEP_MS = 30 * 60 * 1000; // 30 perces lépésköz

function buildTimeSlots(startIso: string, endIso: string) {
  const startMs = new Date(startIso).getTime();
  const endMs = new Date(endIso).getTime();
  const startDayKey = new Date(startMs).toDateString();

  const slots: { ms: number; iso: string; label: string }[] = [];

  for (let ms = startMs; ms < endMs; ms += STEP_MS) {
    const d = new Date(ms);
    const nextDayTag = d.toDateString() !== startDayKey ? " (+1 nap)" : "";
    slots.push({
      ms,
      iso: d.toISOString(),
      label: `${formatTime(d.toISOString())}${nextDayTag}`,
    });
  }

  const endDate = new Date(endMs);
  const endNextDayTag =
    endDate.toDateString() !== startDayKey ? " (+1 nap)" : "";
  slots.push({
    ms: endMs,
    iso: endDate.toISOString(),
    label: `${formatTime(endDate.toISOString())}${endNextDayTag}`,
  });

  return slots;
}

export function CreateListingModal({
  companyId,
  shift,
  onClose,
  onCreated,
}: CreateListingModalProps) {
  const startMs = new Date(shift.startTime).getTime();
  const endMs = new Date(shift.endTime).getTime();
  const totalHours = (endMs - startMs) / 3_600_000;
  // Részműszaknál min. 3 óra eladás + min. 1 óra maradvány kell -> legalább 4 órás műszak
  const canSellPartial = totalHours >= 4;

  const slots = useMemo(
    () => buildTimeSlots(shift.startTime, shift.endTime),
    [shift.startTime, shift.endTime]
  );

  const [mode, setMode] = useState<"full" | "partial">("full");
  const [offerStartIso, setOfferStartIso] = useState<string>(shift.startTime);
  const [offerEndIso, setOfferEndIso] = useState<string>(() => {
    const plus3h = startMs + 3 * 3_600_000;
    const match = slots.find((s) => s.ms === plus3h);
    return match ? match.iso : shift.endTime;
  });
  const [sellerNote, setSellerNote] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const validation = useMemo(() => {
    if (mode === "full") {
      return { isValid: true, error: null as string | null, offerHours: totalHours };
    }

    const selStart = new Date(offerStartIso).getTime();
    const selEnd = new Date(offerEndIso).getTime();

    if (selEnd <= selStart) {
      return {
        isValid: false,
        error: "A befejezésnek későbbre kell esnie a kezdésnél.",
        offerHours: 0,
      };
    }

    const offerHours = (selEnd - selStart) / 3_600_000;
    const isActuallyFull = selStart === startMs && selEnd === endMs;

    if (!isActuallyFull) {
      if (offerHours < 3) {
        return {
          isValid: false,
          error: "Részműszaknál legalább 3 órát kell feladni eladásra.",
          offerHours,
        };
      }

      const beforeHours = (selStart - startMs) / 3_600_000;
      if (beforeHours > 0 && beforeHours < 1) {
        return {
          isValid: false,
          error: "Az eladás előtt megmaradó rész legalább 1 órás kell legyen.",
          offerHours,
        };
      }

      const afterHours = (endMs - selEnd) / 3_600_000;
      if (afterHours > 0 && afterHours < 1) {
        return {
          isValid: false,
          error: "Az eladás után megmaradó rész legalább 1 órás kell legyen.",
          offerHours,
        };
      }
    }

    return { isValid: true, error: null, offerHours };
  }, [mode, offerStartIso, offerEndIso, startMs, endMs, totalHours]);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!validation.isValid) return;

    setIsSubmitting(true);
    try {
      await createShiftListing(companyId, {
        shiftId: shift.id,
        offerStartTime: mode === "full" ? null : offerStartIso,
        offerEndTime: mode === "full" ? null : offerEndIso,
        sellerNote: sellerNote.trim() === "" ? null : sellerNote.trim(),
      });
      toast.success("Műszak feladva a műszakbörzére.");
      await onCreated();
      onClose();
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Nem sikerült feladni a műszakot."
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  const dateInfo = formatShiftDate(shift.startTime);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 px-4 backdrop-blur-xs">
      <div className="w-full max-w-md rounded-2xl border border-zinc-800 bg-zinc-900 p-6 shadow-2xl">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-lg font-semibold">Műszak eladásra feladása</h2>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg px-2 py-1 text-sm text-zinc-400 hover:bg-zinc-800 hover:text-zinc-100"
          >
            ✕
          </button>
        </div>

        {/* Eredeti műszak összefoglaló */}
        <div className="mb-4 rounded-xl border border-zinc-800 bg-zinc-950/70 p-3.5 text-xs">
          <p className="font-medium text-zinc-200">
            {dateInfo.fullDate} ({dateInfo.weekday})
          </p>
          <p className="mt-1 text-zinc-400">
            {formatTime(shift.startTime)} – {formatTime(shift.endTime)} (
            {getShiftDurationHours(shift.startTime, shift.endTime)} óra) ·{" "}
            {shift.position}
          </p>
          <p className="mt-1.5 text-amber-300/90">
            Leadási / jóváhagyási határidő: {formatDeadline(shift.listingDeadline)}
          </p>
        </div>

        {/* Teljes vs Részműszak */}
        <div className="mb-4 grid grid-cols-2 rounded-lg border border-zinc-800 bg-zinc-950 p-1 text-xs">
          <button
            type="button"
            onClick={() => setMode("full")}
            className={`rounded-md py-2 font-medium transition ${
              mode === "full"
                ? "bg-zinc-100 text-zinc-950"
                : "text-zinc-400 hover:text-zinc-100"
            }`}
          >
            Teljes műszak
          </button>
          <button
            type="button"
            disabled={!canSellPartial}
            onClick={() => setMode("partial")}
            title={
              !canSellPartial
                ? "4 óránál rövidebb műszakból csak a teljes műszak adható el."
                : undefined
            }
            className={`rounded-md py-2 font-medium transition disabled:cursor-not-allowed disabled:opacity-40 ${
              mode === "partial"
                ? "bg-zinc-100 text-zinc-950"
                : "text-zinc-400 hover:text-zinc-100"
            }`}
          >
            Részműszak (min. 3 óra)
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {mode === "partial" && (
            <div className="space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1.5 block text-xs font-medium text-zinc-300">
                    Eladás kezdete
                  </label>
                  <select
                    value={offerStartIso}
                    onChange={(e) => setOfferStartIso(e.target.value)}
                    className="w-full rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm text-zinc-100 outline-none focus:border-zinc-500"
                  >
                    {slots.slice(0, -1).map((slot) => (
                      <option key={slot.iso} value={slot.iso}>
                        {slot.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-medium text-zinc-300">
                    Eladás vége
                  </label>
                  <select
                    value={offerEndIso}
                    onChange={(e) => setOfferEndIso(e.target.value)}
                    className="w-full rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm text-zinc-100 outline-none focus:border-zinc-500"
                  >
                    {slots.slice(1).map((slot) => (
                      <option key={slot.iso} value={slot.iso}>
                        {slot.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {validation.error ? (
                <p className="rounded-lg border border-red-900/60 bg-red-950/40 px-3 py-2 text-xs text-red-300">
                  {validation.error}
                </p>
              ) : (
                <p className="rounded-lg border border-emerald-900/50 bg-emerald-950/30 px-3 py-2 text-xs text-emerald-300">
                  Eladásra kínált idősáv:{" "}
                  <span className="font-semibold">
                    {formatTime(offerStartIso)} – {formatTime(offerEndIso)} (
                    {Math.round(validation.offerHours * 10) / 10} óra)
                  </span>
                </p>
              )}
            </div>
          )}

          <div>
            <label className="mb-1.5 block text-xs font-medium text-zinc-300">
              Megjegyzés a kollégáknak (opcionális)
            </label>
            <input
              type="text"
              maxLength={300}
              value={sellerNote}
              onChange={(e) => setSellerNote(e.target.value)}
              placeholder="pl. Orvosi vizsgálat miatt adnám le"
              className="w-full rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2.5 text-sm text-zinc-100 placeholder-zinc-600 outline-none focus:border-zinc-500"
            />
          </div>

          <p className="text-[11px] text-zinc-500">
            Ha egy kolléga elviszi a műszakodat, a műszak csak a cégvezető
            jóváhagyása után kerül át hivatalosan a nevére.
          </p>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-zinc-700 px-4 py-2 text-sm text-zinc-300 transition hover:bg-zinc-800"
            >
              Mégse
            </button>
            <button
              type="submit"
              disabled={isSubmitting || !validation.isValid}
              className="rounded-lg bg-zinc-100 px-4 py-2 text-sm font-medium text-zinc-950 transition hover:bg-zinc-200 disabled:opacity-50"
            >
              {isSubmitting ? "Feladás..." : "Feladás a börzére"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}