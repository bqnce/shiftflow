"use client";

import { FormEvent, useState } from "react";
import { toast } from "sonner";
import { createCompany, joinCompany, UserCompany } from "@/lib/companies";

interface CompanyActionModalProps {
  initialTab?: "create" | "join";
  onClose: () => void;
  onSuccess: (company: UserCompany) => Promise<void> | void;
}

export function CompanyActionModal({
  initialTab = "create",
  onClose,
  onSuccess,
}: CompanyActionModalProps) {
  const [tab, setTab] = useState<"create" | "join">(initialTab);
  const [companyName, setCompanyName] = useState("");
  const [inviteCode, setInviteCode] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setIsSubmitting(true);

    try {
      const company =
        tab === "create"
          ? await createCompany(companyName.trim())
          : await joinCompany(inviteCode.trim().toUpperCase());

      toast.success(
        tab === "create"
          ? `„${company.companyName}” cég létrehozva (Admin).`
          : `Sikeresen csatlakoztál a(z) „${company.companyName}” céghez.`
      );
      await onSuccess(company);
      onClose();
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Sikertelen művelet."
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 px-4 backdrop-blur-xs">
      <div className="w-full max-w-md rounded-2xl border border-zinc-800 bg-zinc-900 p-6 shadow-2xl">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-lg font-semibold">Cég hozzáadása</h2>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg px-2 py-1 text-sm text-zinc-400 hover:bg-zinc-800 hover:text-zinc-100"
          >
            ✕
          </button>
        </div>

        <div className="mb-5 grid grid-cols-2 rounded-lg border border-zinc-800 bg-zinc-950 p-1 text-xs">
          <button
            type="button"
            onClick={() => setTab("create")}
            className={`rounded-md py-2 font-medium transition ${
              tab === "create"
                ? "bg-zinc-100 text-zinc-950"
                : "text-zinc-400 hover:text-zinc-100"
            }`}
          >
            Új cég létrehozása
          </button>
          <button
            type="button"
            onClick={() => setTab("join")}
            className={`rounded-md py-2 font-medium transition ${
              tab === "join"
                ? "bg-zinc-100 text-zinc-950"
                : "text-zinc-400 hover:text-zinc-100"
            }`}
          >
            Csatlakozás kóddal
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {tab === "create" ? (
            <div>
              <label className="mb-1.5 block text-xs font-medium text-zinc-300">
                Cég / egység neve
              </label>
              <input
                type="text"
                required
                minLength={2}
                maxLength={120}
                value={companyName}
                onChange={(e) => setCompanyName(e.target.value)}
                placeholder="pl. Telekom Ügyfélszolgálat – Miskolc"
                className="w-full rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2.5 text-sm text-zinc-100 placeholder-zinc-600 outline-none focus:border-zinc-500"
              />
              <p className="mt-1.5 text-xs text-zinc-500">
                A létrehozott cégben automatikusan Admin jogosultságot kapsz, és
                generálunk egy meghívókódot a csapatodnak.
              </p>
            </div>
          ) : (
            <div>
              <label className="mb-1.5 block text-xs font-medium text-zinc-300">
                Meghívókód
              </label>
              <input
                type="text"
                required
                maxLength={20}
                value={inviteCode}
                onChange={(e) => setInviteCode(e.target.value.toUpperCase())}
                placeholder="pl. SF-7K9M2P"
                className="w-full rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2.5 font-mono text-sm uppercase tracking-wider text-zinc-100 placeholder-zinc-600 outline-none focus:border-zinc-500"
              />
              <p className="mt-1.5 text-xs text-zinc-500">
                Kérd el a cég meghívókódját a műszakvezetőtől. Dolgozóként
                kerülsz be a csapatba.
              </p>
            </div>
          )}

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
              {isSubmitting
                ? "Feldolgozás..."
                : tab === "create"
                  ? "Cég létrehozása"
                  : "Csatlakozás"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}