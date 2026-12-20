"use client";

import { FormEvent, useState } from "react";
import { KeyRound, X } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/base/buttons/button";
import { ModalShell } from "@/components/ModalShell";
import { joinCompany, UserCompany } from "@/lib/companies";

interface CompanyActionModalProps {
  onClose: () => void;
  onSuccess: (company: UserCompany) => Promise<void> | void;
}

export function CompanyActionModal({
  onClose,
  onSuccess,
}: CompanyActionModalProps) {
  const [inviteCode, setInviteCode] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleSubmit(e: FormEvent, requestClose: () => void) {
    e.preventDefault();
    setIsSubmitting(true);

    try {
      const company = await joinCompany(inviteCode.trim().toUpperCase());
      toast.success(
        `Sikeresen csatlakoztál a(z) „${company.companyName}” céghez.`
      );
      await onSuccess(company);
      requestClose();
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Sikertelen csatlakozás."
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
            <div className="flex items-center gap-2.5">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#f3f7fb] text-[#4d77a8]">
                <KeyRound className="h-4 w-4" />
              </span>
              <h2 className="text-lg font-semibold tracking-tight text-slate-950">
                Csatlakozás céghez
              </h2>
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
              <label className="mb-1.5 block text-xs font-medium text-slate-700">
                Meghívókód
              </label>
              <input
                type="text"
                required
                maxLength={20}
                value={inviteCode}
                onChange={(e) => setInviteCode(e.target.value.toUpperCase())}
                placeholder="pl. SF-7K9M2P"
                className="w-full rounded-xl border border-slate-200 bg-[#f9fafc] px-3.5 py-2.5 font-mono text-sm uppercase tracking-wider text-slate-900 placeholder-slate-400 outline-none transition-all duration-200 hover:border-slate-300 focus:border-[#4d77a8] focus:bg-white focus:ring-4 focus:ring-[#4d77a8]/12"
              />
              <p className="mt-2 text-xs leading-relaxed text-slate-500">
                Add meg a cégvezetőtől kapott meghívókódot, vagy kérd meg, hogy
                adjon hozzá a regisztrált e-mail címed alapján.
              </p>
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
                {isSubmitting ? "Csatlakozás..." : "Csatlakozás"}
              </Button>
            </div>
          </form>
        </>
      )}
    </ModalShell>
  );
}