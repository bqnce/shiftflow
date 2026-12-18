"use client";

import { FormEvent, useCallback, useEffect, useState } from "react";
import { toast } from "sonner";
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
      const created = await adminCreateCompany(newName.trim(), initialManagerEmail);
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
    <div className="space-y-8">
      <div>
        <p className="text-xs font-medium uppercase tracking-wider text-amber-400">
          Rendszer-Adminisztráció
        </p>
        <h1 className="mt-0.5 text-2xl font-semibold tracking-tight">
          Cégek és Vezetők kezelése
        </h1>
        <p className="mt-1 text-sm text-zinc-400">
          Adatvédelmi okokból Adminként nem látsz céges műszakokat és
          meghívókódokat – kizárólag cégeket hozhatsz létre és Vezetőket
          nevezhetsz ki.
        </p>
      </div>

      {/* Új cég létrehozása */}
      <form
        onSubmit={handleCreateCompany}
        className="rounded-xl border border-zinc-800 bg-zinc-900/60 p-5"
      >
        <h2 className="text-sm font-semibold text-zinc-100">
          Új cég regisztrálása
        </h2>
        <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
          <input
            type="text"
            required
            minLength={2}
            maxLength={120}
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            placeholder="Cég neve (pl. Telekom – Miskolc)"
            className="rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm text-zinc-100 placeholder-zinc-600 outline-none focus:border-zinc-500"
          />
          <input
            type="email"
            value={initialManagerEmail}
            onChange={(e) => setInitialManagerEmail(e.target.value)}
            placeholder="Első Vezető e-mailje (opcionális)"
            className="rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm text-zinc-100 placeholder-zinc-600 outline-none focus:border-zinc-500"
          />
          <button
            type="submit"
            disabled={isCreating}
            className="rounded-lg bg-zinc-100 px-4 py-2 text-sm font-medium text-zinc-950 transition hover:bg-zinc-200 disabled:opacity-50"
          >
            {isCreating ? "Létrehozás..." : "+ Cég létrehozása"}
          </button>
        </div>
      </form>

      {/* Cégek listája */}
      <div className="space-y-4">
        <h2 className="text-sm font-semibold text-zinc-300">
          Rendszerben lévő cégek ({companies.length} db)
        </h2>

        {isLoading ? (
          <div className="rounded-xl border border-zinc-800 bg-zinc-900/30 p-8 text-center text-sm text-zinc-400">
            Cégek betöltése...
          </div>
        ) : companies.length === 0 ? (
          <div className="rounded-xl border border-dashed border-zinc-800 p-8 text-center text-sm text-zinc-500">
            Még nincs létrehozott cég a rendszerben.
          </div>
        ) : (
          companies.map((company) => (
            <div
              key={company.companyId}
              className="rounded-xl border border-zinc-800 bg-zinc-900/50 p-5"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="text-base font-semibold text-zinc-100">
                    {company.name}
                  </h3>
                  <p className="text-xs text-zinc-500">
                    ID: #{company.companyId} · {company.memberCount} aktív tag
                  </p>
                </div>
              </div>

              {/* Vezetők listája */}
              <div className="mt-4">
                <p className="text-xs font-medium text-zinc-400">Vezetők:</p>
                {company.managers.length === 0 ? (
                  <p className="mt-1 text-xs text-amber-400">
                    Még nincs kijelölt Vezető ehhez a céghez.
                  </p>
                ) : (
                  <div className="mt-2 flex flex-wrap gap-2">
                    {company.managers.map((m) => (
                      <div
                        key={m.userId}
                        className="inline-flex items-center gap-2 rounded-full border border-emerald-800/60 bg-emerald-950/40 px-3 py-1 text-xs text-emerald-200"
                      >
                        <span>
                          {m.fullName} ({m.email})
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
                          className="text-emerald-400 hover:text-red-300"
                          title="Vezetői jog elvétele"
                        >
                          ✕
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
                  className="flex-1 rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 text-xs text-zinc-100 placeholder-zinc-600 outline-none focus:border-zinc-500"
                />
                <button
                  type="submit"
                  disabled={busyCompanyId === company.companyId}
                  className="rounded-lg border border-zinc-700 bg-zinc-800 px-3.5 py-2 text-xs font-medium text-zinc-100 transition hover:bg-zinc-700 disabled:opacity-50"
                >
                  Vezető kinevezése
                </button>
              </form>
            </div>
          ))
        )}
      </div>
    </div>
  );
}