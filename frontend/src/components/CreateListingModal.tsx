"use client";

import { FormEvent, useMemo, useState } from "react";
import { AlertCircle, CheckCircle2, Clock, X } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/base/buttons/button";
import { Select, SelectItem } from "@/components/base/select/select";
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

const STEP_MS = 30 * 60 * 1000;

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
  const canSellPartial = totalHours >= 4;

  const slots = useMemo(
    () => buildTimeSlots(shift.startTime, shift.endTime),
    [shift.startTime, shift.endTime]
  );

  const [mode, setMode] = useState<"full" | "partial">("full");
  const [offerStartIso, setOfferStartIso] = useState<string>(
    () => slots[0]?.iso ?? shift.startTime
  );
  const [offerEndIso, setOfferEndIso] = useState<string>(() => {
    const plus3h = startMs + 3 * 3_600_000;
    const match = slots.find((s) => s.ms === plus3h);
    return match ? match.iso : slots[slots.length - 1]?.iso ?? shift.endTime;
  });
  const [sellerNote, setSellerNote] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const validation = useMemo(() => {
    if (mode === "full") {
      return {
        isValid: true,
        error: null as string | null,
        offerHours: totalHours,
      };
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
    <div
      onClick={onClose}
      className="fixed inset-0 z-40 flex items-center justify-center bg-slate-900/35 px-4 backdrop-blur-xs"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md rounded-3xl border border-slate-200/90 bg-white p-6 shadow-2xl"
      >
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-lg font-semibold tracking-tight text-slate-950">
            Műszak eladásra feladása
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Ablak bezárása"
            className="cursor-pointer rounded-xl p-1.5 text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Eredeti műszak összefoglaló */}
        <div className="mb-4 rounded-2xl border border-slate-200/80 bg-[#f8fafc] p-3.5 text-xs">
          <p className="font-semibold capitalize text-slate-900">
            {dateInfo.fullDate} ({dateInfo.weekday})
          </p>
          <p className="mt-1 text-slate-600">
            {formatTime(shift.startTime)} – {formatTime(shift.endTime)} (
            {getShiftDurationHours(shift.startTime, shift.endTime)} óra) ·{" "}
            {shift.position}
          </p>
          <p className="mt-2 inline-flex items-center gap-1.5 font-medium text-amber-700">
            <Clock className="h-3.5 w-3.5" />
            Leadási / jóváhagyási határidő:{" "}
            {formatDeadline(shift.listingDeadline)}
          </p>
        </div>

        {/* Teljes vs Részműszak váltó */}
        <div className="mb-4 grid grid-cols-2 gap-1 rounded-xl border border-slate-200/80 bg-[#f7f8fa] p-1 text-xs">
          <button
            type="button"
            onClick={() => setMode("full")}
            className={`cursor-pointer rounded-lg py-2 font-medium transition-all duration-200 ${
              mode === "full"
                ? "bg-white text-slate-950 shadow-2xs"
                : "text-slate-500 hover:text-slate-800"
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
            className={`cursor-pointer rounded-lg py-2 font-medium transition-all duration-200 disabled:cursor-not-allowed disabled:opacity-40 ${
              mode === "partial"
                ? "bg-white text-slate-950 shadow-2xs"
                : "text-slate-500 hover:text-slate-800"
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
                  <p className="mb-1.5 text-xs font-medium text-slate-700">
                    Eladás kezdete
                  </p>
                  <Select
                    aria-label="Eladás kezdete"
                    selectedKey={offerStartIso}
                    onSelectionChange={(key) => {
                      if (key !== null) setOfferStartIso(String(key));
                    }}
                    className="w-full"
                  >
                    {slots.slice(0, -1).map((slot) => (
                      <SelectItem
                        key={slot.iso}
                        id={slot.iso}
                        textValue={slot.label}
                      >
                        {slot.label}
                      </SelectItem>
                    ))}
                  </Select>
                </div>

                <div>
                  <p className="mb-1.5 text-xs font-medium text-slate-700">
                    Eladás vége
                  </p>
                  <Select
                    aria-label="Eladás vége"
                    selectedKey={offerEndIso}
                    onSelectionChange={(key) => {
                      if (key !== null) setOfferEndIso(String(key));
                    }}
                    className="w-full"
                  >
                    {slots.slice(1).map((slot) => (
                      <SelectItem
                        key={slot.iso}
                        id={slot.iso}
                        textValue={slot.label}
                      >
                        {slot.label}
                      </SelectItem>
                    ))}
                  </Select>
                </div>
              </div>

              {validation.error ? (
                <div className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
                  <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                  <span>{validation.error}</span>
                </div>
              ) : (
                <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs text-emerald-700">
                  <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
                  <span>
                    Kínált idősáv:{" "}
                    <strong className="font-semibold">
                      {formatTime(offerStartIso)} – {formatTime(offerEndIso)} (
                      {Math.round(validation.offerHours * 10) / 10} óra)
                    </strong>
                  </span>
                </div>
              )}
            </div>
          )}

          <div>
            <label className="mb-1.5 block text-xs font-medium text-slate-700">
              Megjegyzés a kollégáknak (opcionális)
            </label>
            <input
              type="text"
              maxLength={300}
              value={sellerNote}
              onChange={(e) => setSellerNote(e.target.value)}
              placeholder="pl. Orvosi vizsgálat miatt adnám le"
              className="w-full rounded-xl border border-slate-200 bg-[#f9fafc] px-3.5 py-2.5 text-sm text-slate-900 placeholder-slate-400 outline-none transition-all duration-200 hover:border-slate-300 focus:border-[#4d77a8] focus:bg-white focus:ring-4 focus:ring-[#4d77a8]/12"
            />
          </div>

          <p className="text-[11px] leading-relaxed text-slate-500">
            Ha egy kolléga elviszi a műszakodat, a beosztás csak a cégvezető
            jóváhagyása után módosul hivatalosan.
          </p>

          <div className="flex justify-end gap-2 pt-2">
            <Button
              variant="secondary"
              size="small"
              onClick={onClose}
              className="!h-9 !rounded-xl !border-slate-200 !bg-white !px-4 !text-xs !font-medium !text-slate-700 hover:!bg-slate-50"
            >
              Mégse
            </Button>
            <Button
              type="submit"
              variant="primary"
              size="small"
              disabled={isSubmitting || !validation.isValid}
              className="!h-9 !rounded-xl !bg-[#4d77a8] !px-4 !text-xs !font-medium !text-white shadow-xs hover:!bg-[#3e6491]"
            >
              {isSubmitting ? "Feladás..." : "Feladás a börzére"}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}