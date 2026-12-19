"use client";

import { FormEvent, useCallback, useEffect, useState } from "react";
import {
  Building2,
  Mail,
  Plus,
  ShieldCheck,
  UserPlus,
  Users,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/base/buttons/button";
import {
  adminAssignManager,
  AdminCompanySummary,
  adminCreateCompany,
  adminRevokeManager,
  getAdminCompanies,
} from "@/lib/companies";

interface AdminPanelProps {
  onChanged?: () => Promise<unknown> | void;
}

export function AdminPanel({ onChanged }: AdminPanelProps) {
  const [companies, setCompanies] = useState<AdminCompanySummary[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const [newName, setNewName] = useState("");
  const [initialManagerEmail, setInitialManagerEmail] = useState("");
  const [isCreating, setIsCreating] = useState(false);

  const [managerEmails, setManagerEmails] = useState<Record<number, string>>(
    {}
  );
  const [busyCompanyId, setBusyCompanyId] = useState<number | null>(null);

  const loadCompanies = useCallback(async () => {
    setIsLoading(true);
    try {
      const data = await getAdminCompanies();
      setCompanies(data);
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Nem sikerült betölteni a cégeket."
      );
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadCompanies();
  }, [loadCompanies]);

  async function handleCreateCompany(e: FormEvent) {
    e.preventDefault();
    setIsCreating(true);
    try {
      const created = await adminCreateCompany(
        newName.trim(),
        initialManagerEmail
      );
      toast.success(`„${created.name}” cég létrehozva.`);
      setNewName("");
      setInitialManagerEmail("");
      await loadCompanies();
      await onChanged?.();
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Nem sikerült létrehozni a céget."
      );
    } finally {
      setIsCreating(false);
    }
  }

  async function handleAssignManager(e: FormEvent, companyId: number) {
    e.preventDefault();
    const email = (managerEmails[companyId] ?? "").trim();
    if (!email) return;

    setBusyCompanyId(companyId);
    try {
      const assigned = await adminAssignManager(companyId, email);
      toast.success(`${assigned.fullName} Vezető lett a cégben.`);
      setManagerEmails((prev) => ({ ...prev, [companyId]: "" }));
      await loadCompanies();
      await onChanged?.();
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Nem sikerült kinevezni a vezetőt."
      );
    } finally {
      setBusyCompanyId(null);
    }
  }

  async function handleRevokeManager(
    companyId: number,
    userId: number,
    fullName: string
  ) {
    const ok = window.confirm(
      `Biztosan elveszed ${fullName} Vezetői jogosultságát ebben a cégben?`
    );
    if (!ok) return;

    setBusyCompanyId(companyId);
    try {
      await adminRevokeManager(companyId, userId);
      toast.success(`${fullName} vezetői joga visszavonva.`);
      await loadCompanies();
      await onChanged?.();
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Nem sikerült visszavonni a jogot."
      );
    } finally {
      setBusyCompanyId(null);
    }
  }

  return (
    <div className="space-y-6">
      {/* Adatvédelmi emlékeztető sáv */}
      <div className="flex items-start gap-3 rounded-2xl border border-[#d7e5f4] bg-[#f3f7fb] p-4">
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white text-[#4d77a8] shadow-2xs">
          <ShieldCheck className="h-4 w-4" />
        </span>
        <div>
          <p className="text-sm font-semibold text-[#283b54]">
            Cégek és cégvezetők kezelése
          </p>
          <p className="mt-0.5 text-xs leading-relaxed text-[#4d77a8]">
            Adatvédelmi okokból Rendszer-Adminként nem látsz belső céges
            műszakokat és meghívókódokat — kizárólag cégeket regisztrálhatsz és
            Vezetőket nevezhetsz ki.
          </p>
        </div>
      </div>

      {/* Új cég létrehozása */}
      <form
        onSubmit={handleCreateCompany}
        className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-2xs"
      >
        <h2 className="text-sm font-semibold text-slate-900">
          Új cég regisztrálása
        </h2>
        <p className="mt-0.5 text-xs text-slate-500">
          Opcionálisan egyből megadhatod az első cégvezető regisztrált e-mail
          címét is.
        </p>

        <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-12">
          <div className="relative sm:col-span-5">
            <Building2 className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              required
              minLength={2}
              maxLength={120}
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              placeholder="Cég neve (pl. Telekom – Miskolc)"
              className="w-full rounded-xl border border-slate-200 bg-[#f9fafc] py-2.5 pr-3.5 pl-10 text-sm text-slate-900 placeholder-slate-400 outline-none transition-all duration-200 hover:border-slate-300 focus:border-[#4d77a8] focus:bg-white focus:ring-4 focus:ring-[#4d77a8]/12"
            />
          </div>

          <div className="relative sm:col-span-5">
            <Mail className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="email"
              value={initialManagerEmail}
              onChange={(e) => setInitialManagerEmail(e.target.value)}
              placeholder="Első Vezető e-mailje (opcionális)"
              className="w-full rounded-xl border border-slate-200 bg-[#f9fafc] py-2.5 pr-3.5 pl-10 text-sm text-slate-900 placeholder-slate-400 outline-none transition-all duration-200 hover:border-slate-300 focus:border-[#4d77a8] focus:bg-white focus:ring-4 focus:ring-[#4d77a8]/12"
            />
          </div>

          <div className="sm:col-span-2">
            <Button
              type="submit"
              variant="primary"
              size="medium"
              disabled={isCreating}
              className="!h-[42px] !w-full !rounded-xl !bg-[#4d77a8] !text-xs !font-medium !text-white shadow-xs hover:!bg-[#3e6491]"
            >
              <span className="inline-flex items-center gap-1">
                <Plus className="h-3.5 w-3.5" />
                {isCreating ? "Mentés..." : "Létrehozás"}
              </span>
            </Button>
          </div>
        </div>
      </form>

      {/* Cégek listája */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-semibold text-slate-900">
            Rendszerben lévő cégek
          </h2>
          <span className="rounded-full bg-slate-200/70 px-2.5 py-0.5 text-xs font-medium text-slate-700">
            {companies.length} db
          </span>
        </div>

        {isLoading ? (
          <div className="rounded-2xl border border-slate-200/80 bg-white p-10 text-center text-sm text-slate-400 shadow-2xs">
            Cégek betöltése...
          </div>
        ) : companies.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center text-sm text-slate-500">
            Még nincs létrehozott cég a rendszerben.
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4">
            {companies.map((company) => (
              <div
                key={company.companyId}
                className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-2xs transition-all duration-200 hover:border-[#cbdcef]"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-3">
                    <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#f3f7fb] text-[#4d77a8]">
                      <Building2 className="h-5 w-5" />
                    </span>
                    <div>
                      <h3 className="text-base font-semibold text-slate-900">
                        {company.name}
                      </h3>
                      <p className="flex items-center gap-2 text-xs text-slate-500">
                        <span>ID: #{company.companyId}</span>
                        <span>·</span>
                        <span className="inline-flex items-center gap-1">
                          <Users className="h-3 w-3" />
                          {company.memberCount} aktív tag
                        </span>
                      </p>
                    </div>
                  </div>
                </div>

                {/* Vezetők */}
                <div className="mt-4 border-t border-slate-100 pt-4">
                  <p className="text-xs font-medium text-slate-500">
                    Kijelölt vezetők:
                  </p>
                  {company.managers.length === 0 ? (
                    <p className="mt-1.5 text-xs font-medium text-amber-700">
                      Még nincs kijelölt Vezető ehhez a céghez.
                    </p>
                  ) : (
                    <div className="mt-2 flex flex-wrap gap-2">
                      {company.managers.map((m) => (
                        <div
                          key={m.userId}
                          className="inline-flex items-center gap-2 rounded-full border border-[#cbdcef] bg-[#f3f7fb] py-1 pr-2 pl-3 text-xs font-medium text-[#283b54]"
                        >
                          <span>
                            {m.fullName}{" "}
                            <span className="font-normal text-[#4d77a8]">
                              ({m.email})
                            </span>
                          </span>
                          <button
                            type="button"
                            disabled={busyCompanyId === company.companyId}
                            onClick={() =>
                              handleRevokeManager(
                                company.companyId,
                                m.userId,
                                m.fullName
                              )
                            }
                            className="cursor-pointer rounded-full p-0.5 text-[#4d77a8] transition-colors hover:bg-red-100 hover:text-red-600"
                            title="Vezetői jog elvétele"
                          >
                            <X className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Új vezető kinevezése */}
                <form
                  onSubmit={(e) => handleAssignManager(e, company.companyId)}
                  className="mt-4 flex flex-col gap-2 sm:flex-row"
                >
                  <input
                    type="email"
                    required
                    value={managerEmails[company.companyId] ?? ""}
                    onChange={(e) =>
                      setManagerEmails((prev) => ({
                        ...prev,
                        [company.companyId]: e.target.value,
                      }))
                    }
                    placeholder="Regisztrált felhasználó e-mail címe..."
                    className="flex-1 rounded-xl border border-slate-200 bg-[#f9fafc] px-3.5 py-2 text-xs text-slate-900 placeholder-slate-400 outline-none transition-all duration-200 hover:border-slate-300 focus:border-[#4d77a8] focus:bg-white focus:ring-4 focus:ring-[#4d77a8]/12"
                  />
                  <Button
                    type="submit"
                    variant="secondary"
                    size="small"
                    disabled={busyCompanyId === company.companyId}
                    className="!h-9 !rounded-xl !border-slate-200 !bg-white !px-3.5 !text-xs !font-medium !text-slate-700 hover:!bg-slate-50"
                  >
                    <span className="inline-flex items-center gap-1.5">
                      <UserPlus className="h-3.5 w-3.5 text-[#4d77a8]" />
                      Vezető kinevezése
                    </span>
                  </Button>
                </form>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}