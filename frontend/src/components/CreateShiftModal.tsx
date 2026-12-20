"use client";

import { FormEvent, useMemo, useState } from "react";
import { CalendarDays, Clock, X } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/base/buttons/button";
import { Select, SelectItem } from "@/components/base/select/select";
import { ModalShell } from "@/components/ModalShell";
import { CompanyMember } from "@/lib/companies";
import { createShift } from "@/lib/shifts";

interface CreateShiftModalProps {
  companyId: number;
  members: CompanyMember[];
  defaultDate?: string;
  onClose: () => void;
  onCreated: () => Promise<void> | void;
}

function getDefaultDateString(): string {
  const tomorrow = new Date();
  tomorrow.setDate(tomorrow.getDate() + 1);
  const year = tomorrow.getFullYear();
  const month = String(tomorrow.getMonth() + 1).padStart(2, "0");
  const day = String(tomorrow.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function CreateShiftModal({
  companyId,
  members,
  defaultDate,
  onClose,
  onCreated,
}: CreateShiftModalProps) {
  const [date, setDate] = useState(() => defaultDate || getDefaultDateString());
  const [startTime, setStartTime] = useState("08:00");
  const [endTime, setEndTime] = useState("16:00");
  const [position, setPosition] = useState("");
  const [selectedUserKey, setSelectedUserKey] = useState<string>("unassigned");
  const [notes, setNotes] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const computedRange = useMemo(() => {
    if (!date || !startTime || !endTime) return null;
    const start = new Date(`${date}T${startTime}:00`);
    const end = new Date(`${date}T${endTime}:00`);
    if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) {
      return null;
    }

    let isOvernight = false;
    if (end <= start) {
      end.setDate(end.getDate() + 1);
      isOvernight = true;
    }

    const hours =
      Math.round(((end.getTime() - start.getTime()) / 3_600_000) * 10) / 10;

    return { start, end, hours, isOvernight };
  }, [date, startTime, endTime]);

  async function handleSubmit(e: FormEvent, requestClose: () => void) {
    e.preventDefault();
    if (!computedRange) {
      toast.error("Add meg a műszak dátumát és időpontját.");
      return;
    }

    setIsSubmitting(true);
    try {
      await createShift(companyId, {
        userId:
          selectedUserKey === "unassigned" ? null : Number(selectedUserKey),
        startTime: computedRange.start.toISOString(),
        endTime: computedRange.end.toISOString(),
        position: position.trim(),
        notes: notes.trim() === "" ? null : notes.trim(),
      });
      toast.success("Új műszak létrehozva.");
      await onCreated();
      requestClose();
    } catch (err) {
      toast.error(
        err instanceof Error
          ? err.message
          : "Nem sikerült létrehozni a műszakot."
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <ModalShell onClose={onClose}>
      {(requestClose) => (
        <>
          <div className="mb-5 flex items-center justify-between">
            <div>
              <h2 className="text-lg font-semibold tracking-tight text-slate-950">
                Új műszak létrehozása
              </h2>
              <p className="mt-0.5 text-xs text-slate-500">
                Add meg az időpontot, pozíciót és opcionálisan a beosztott
                dolgozót.
              </p>
            </div>
            <button
              type="button"
              onClick={requestClose}
              aria-label="Ablak bezárása"
              className="cursor-pointer rounded-xl p-1.5 text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <form
            onSubmit={(e) => handleSubmit(e, requestClose)}
            className="space-y-4"
          >
            <div>
              <label className="mb-1.5 flex items-center gap-1.5 text-xs font-medium text-slate-700">
                <CalendarDays className="h-3.5 w-3.5 text-[#4d77a8]" />
                Dátum
              </label>
              <input
                type="date"
                required
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-[#f9fafc] px-3.5 py-2.5 text-sm text-slate-900 outline-none transition-all duration-200 hover:border-slate-300 focus:border-[#4d77a8] focus:bg-white focus:ring-4 focus:ring-[#4d77a8]/12"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1.5 block text-xs font-medium text-slate-700">
                  Kezdés
                </label>
                <input
                  type="time"
                  required
                  value={startTime}
                  onChange={(e) => setStartTime(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 bg-[#f9fafc] px-3.5 py-2.5 text-sm text-slate-900 outline-none transition-all duration-200 hover:border-slate-300 focus:border-[#4d77a8] focus:bg-white focus:ring-4 focus:ring-[#4d77a8]/12"
                />
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-medium text-slate-700">
                  Befejezés
                </label>
                <input
                  type="time"
                  required
                  value={endTime}
                  onChange={(e) => setEndTime(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 bg-[#f9fafc] px-3.5 py-2.5 text-sm text-slate-900 outline-none transition-all duration-200 hover:border-slate-300 focus:border-[#4d77a8] focus:bg-white focus:ring-4 focus:ring-[#4d77a8]/12"
                />
              </div>
            </div>

            {computedRange && (
              <div className="flex items-center gap-1.5 rounded-xl border border-[#d7e5f4] bg-[#f3f7fb] px-3 py-2 text-xs font-medium text-[#345278]">
                <Clock className="h-3.5 w-3.5 text-[#4d77a8]" />
                Időtartam: {computedRange.hours} óra
                {computedRange.isOvernight ? " (éjszakai műszak, +1 nap)" : ""}
              </div>
            )}

            <div>
              <label className="mb-1.5 block text-xs font-medium text-slate-700">
                Pozíció / munkakör
              </label>
              <input
                type="text"
                required
                minLength={2}
                maxLength={80}
                value={position}
                onChange={(e) => setPosition(e.target.value)}
                placeholder="pl. Ügyfélszolgálat, Chat support"
                className="w-full rounded-xl border border-slate-200 bg-[#f9fafc] px-3.5 py-2.5 text-sm text-slate-900 placeholder-slate-400 outline-none transition-all duration-200 hover:border-slate-300 focus:border-[#4d77a8] focus:bg-white focus:ring-4 focus:ring-[#4d77a8]/12"
              />
            </div>

            <div>
              <p className="mb-1.5 text-xs font-medium text-slate-700">
                Dolgozó kiválasztása
              </p>
              <Select
                aria-label="Dolgozó kiválasztása"
                selectedKey={selectedUserKey}
                onSelectionChange={(key) => {
                  if (key !== null) setSelectedUserKey(String(key));
                }}
                className="w-full"
              >
                <SelectItem id="unassigned" textValue="Gazdátlan műszak">
                  Gazdátlan műszak (nincs kiosztva)
                </SelectItem>
                {members.map((m) => (
                  <SelectItem
                    key={m.userId}
                    id={String(m.userId)}
                    textValue={m.fullName}
                  >
                    {m.fullName} ({m.role === "Manager" ? "Vezető" : "Dolgozó"})
                  </SelectItem>
                ))}
              </Select>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-medium text-slate-700">
                Megjegyzés (opcionális)
              </label>
              <input
                type="text"
                maxLength={300}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="pl. Home office műszak"
                className="w-full rounded-xl border border-slate-200 bg-[#f9fafc] px-3.5 py-2.5 text-sm text-slate-900 placeholder-slate-400 outline-none transition-all duration-200 hover:border-slate-300 focus:border-[#4d77a8] focus:bg-white focus:ring-4 focus:ring-[#4d77a8]/12"
              />
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <Button
                variant="secondary"
                size="small"
                onClick={requestClose}
                className="!h-9 !rounded-xl !border-slate-200 !bg-white !px-4 !text-xs !font-medium !text-slate-700 hover:!bg-slate-50"
              >
                Mégse
              </Button>
              <Button
                type="submit"
                variant="primary"
                size="small"
                disabled={isSubmitting}
                className="!h-9 !rounded-xl !bg-[#4d77a8] !px-4 !text-xs !font-medium !text-white shadow-xs hover:!bg-[#3e6491]"
              >
                {isSubmitting ? "Mentés..." : "Műszak létrehozása"}
              </Button>
            </div>
          </form>
        </>
      )}
    </ModalShell>
  );
}