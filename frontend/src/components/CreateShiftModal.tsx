"use client";

import { FormEvent, useState } from "react";
import { toast } from "sonner";
import { createShift, EmployeeSummary } from "@/lib/shifts";

interface CreateShiftModalProps {
  employees: EmployeeSummary[];
  onClose: () => void;
  onCreated: () => void;
}

export function CreateShiftModal({
  employees,
  onClose,
  onCreated,
}: CreateShiftModalProps) {
  const [userId, setUserId] = useState<string>("");
  const [date, setDate] = useState<string>(() => {
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    return tomorrow.toISOString().slice(0, 10);
  });
  const [startClock, setStartClock] = useState("08:00");
  const [endClock, setEndClock] = useState("16:00");
  const [position, setPosition] = useState("Ügyfélszolgálat");
  const [notes, setNotes] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();

    const startDate = new Date(`${date}T${startClock}:00`);
    const endDate = new Date(`${date}T${endClock}:00`);

    // Éjszakai műszak támogatás: ha a befejezés korábbi, mint a kezdés (pl. 22:00 - 06:00), másnapra tolja
    if (endDate <= startDate) {
      endDate.setDate(endDate.getDate() + 1);
    }

    setIsSubmitting(true);
    try {
      await createShift({
        userId: userId === "" ? null : Number(userId),
        startTime: startDate.toISOString(),
        endTime: endDate.toISOString(),
        position: position.trim(),
        notes: notes.trim() === "" ? null : notes.trim(),
      });
      toast.success("Műszak sikeresen létrehozva.");
      onCreated();
      onClose();
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Nem sikerült létrehozni a műszakot."
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 px-4 backdrop-blur-xs">
      <div className="w-full max-w-md rounded-2xl border border-zinc-800 bg-zinc-900 p-6 shadow-2xl">
        <div className="mb-5 flex items-center justify-between">
          <h2 className="text-lg font-semibold">Új műszak létrehozása</h2>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg px-2 py-1 text-sm text-zinc-400 hover:bg-zinc-800 hover:text-zinc-100"
          >
            ✕
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="mb-1.5 block text-xs font-medium text-zinc-300">
              Dolgozó
            </label>
            <select
              value={userId}
              onChange={(e) => setUserId(e.target.value)}
              className="w-full rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2.5 text-sm text-zinc-100 outline-none focus:border-zinc-500"
            >
              <option value="">— Gazdátlan (szabad műszak) —</option>
              {employees
                .filter((emp) => emp.isActive)
                .map((emp) => (
                  <option key={emp.id} value={emp.id}>
                    {emp.fullName} ({emp.email})
                  </option>
                ))}
            </select>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-medium text-zinc-300">
              Dátum
            </label>
            <input
              type="date"
              required
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="w-full rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2.5 text-sm text-zinc-100 outline-none [color-scheme:dark] focus:border-zinc-500"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1.5 block text-xs font-medium text-zinc-300">
                Kezdés
              </label>
              <input
                type="time"
                required
                value={startClock}
                onChange={(e) => setStartClock(e.target.value)}
                className="w-full rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2.5 text-sm text-zinc-100 outline-none [color-scheme:dark] focus:border-zinc-500"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-medium text-zinc-300">
                Befejezés
              </label>
              <input
                type="time"
                required
                value={endClock}
                onChange={(e) => setEndClock(e.target.value)}
                className="w-full rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2.5 text-sm text-zinc-100 outline-none [color-scheme:dark] focus:border-zinc-500"
              />
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-medium text-zinc-300">
              Pozíció / részleg
            </label>
            <input
              type="text"
              required
              maxLength={80}
              value={position}
              onChange={(e) => setPosition(e.target.value)}
              placeholder="pl. Ügyfélszolgálat, Pult, Raktár"
              className="w-full rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2.5 text-sm text-zinc-100 placeholder-zinc-600 outline-none focus:border-zinc-500"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-medium text-zinc-300">
              Megjegyzés (opcionális)
            </label>
            <input
              type="text"
              maxLength={300}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="pl. Nyitás, kulcs átvétele"
              className="w-full rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2.5 text-sm text-zinc-100 placeholder-zinc-600 outline-none focus:border-zinc-500"
            />
          </div>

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
              disabled={isSubmitting}
              className="rounded-lg bg-zinc-100 px-4 py-2 text-sm font-medium text-zinc-950 transition hover:bg-zinc-200 disabled:opacity-50"
            >
              {isSubmitting ? "Mentés..." : "Létrehozás"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}