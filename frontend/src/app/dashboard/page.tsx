"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { useAuth } from "@/context/AuthContext";
import {
  CompanyMember,
  getCompanyMembers,
  UserCompany,
} from "@/lib/companies";
import {
  deleteShift,
  formatShiftDate,
  formatTime,
  getAllShifts,
  getMyShifts,
  getShiftDurationHours,
  Shift,
} from "@/lib/shifts";
import { CreateShiftModal } from "@/components/CreateShiftModal";
import { CompanyActionModal } from "@/components/CompanyActionModal";
import { MembersPanel } from "@/components/MembersPanel";
import { AdminPanel } from "@/components/AdminPanel";

type ViewMode = "all" | "my" | "members";

export default function DashboardPage() {
  const {
    user,
    activeCompany,
    isLoading,
    setActiveCompanyId,
    refreshUser,
    logout,
  } = useAuth();
  const router = useRouter();

  const isSystemAdmin = user?.isSystemAdmin ?? false;
  const isManager = activeCompany?.role === "Manager";

  const [showAdminPanel, setShowAdminPanel] = useState(false);
  const [viewMode, setViewMode] = useState<ViewMode>("my");
  const [shifts, setShifts] = useState<Shift[]>([]);
  const [members, setMembers] = useState<CompanyMember[]>([]);
  const [isFetching, setIsFetching] = useState(false);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showJoinModal, setShowJoinModal] = useState(false);
  const [now, setNow] = useState<number | null>(null);

  useEffect(() => {
    if (!isLoading && !user) {
      router.replace("/login");
    }
  }, [user, isLoading, router]);

  // Ha az Admin nem tagja egyetlen cégnek sem, nyíljon meg automatikusan az Admin panel
  useEffect(() => {
    if (user?.isSystemAdmin && !activeCompany) {
      setShowAdminPanel(true);
    }
  }, [user?.isSystemAdmin, activeCompany]);

  useEffect(() => {
    if (!activeCompany) return;
    setViewMode(activeCompany.role === "Manager" ? "all" : "my");
  }, [activeCompany?.companyId, activeCompany?.role]);

  const loadData = useCallback(async () => {
    if (!user || !activeCompany || showAdminPanel) {
      setShifts([]);
      setMembers([]);
      return;
    }

    setIsFetching(true);
    try {
      const companyId = activeCompany.companyId;
      const shiftData =
        activeCompany.role === "Manager" && viewMode !== "my"
          ? await getAllShifts(companyId)
          : await getMyShifts(companyId);

      setShifts(shiftData);
      setNow(Date.now());

      if (activeCompany.role === "Manager") {
        const memberList = await getCompanyMembers(companyId);
        setMembers(memberList);
      } else {
        setMembers([]);
      }
    } catch (err) {
      toast.error(
        err instanceof Error
          ? err.message
          : "Nem sikerült betölteni a cég adatait."
      );
    } finally {
      setIsFetching(false);
    }
  }, [user, activeCompany, viewMode, showAdminPanel]);

  useEffect(() => {
    if (user && activeCompany && !showAdminPanel) {
      loadData();
    }
  }, [user, activeCompany, showAdminPanel, loadData]);

  async function handleCompanyJoined(company: UserCompany) {
    await refreshUser();
    setActiveCompanyId(company.companyId);
    setShowAdminPanel(false);
  }

  async function handleDelete(shift: Shift) {
    if (!activeCompany) return;
    const confirmed = window.confirm(
      `Biztosan törlöd ezt a műszakot? (${shift.position}, ${formatShiftDate(shift.startTime).fullDate})`
    );
    if (!confirmed) return;

    try {
      await deleteShift(activeCompany.companyId, shift.id);
      toast.success("Műszak törölve.");
      await loadData();
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Nem sikerült törölni a műszakot."
      );
    }
  }

  const stats = useMemo(() => {
    const upcoming =
      now === null
        ? []
        : shifts.filter((s) => new Date(s.endTime).getTime() >= now);
    const totalHours = shifts.reduce(
      (sum, s) => sum + getShiftDurationHours(s.startTime, s.endTime),
      0
    );
    const unassignedCount = shifts.filter((s) => s.userId === null).length;

    return {
      totalCount: shifts.length,
      totalHours: Math.round(totalHours * 10) / 10,
      nextShift: upcoming[0] ?? null,
      unassignedCount,
    };
  }, [shifts, now]);

  if (isLoading || !user) {
    return (
      <main className="flex min-h-screen items-center justify-center text-sm text-zinc-400">
        Betöltés...
      </main>
    );
  }

  return (
    <div className="min-h-screen pb-16">
      <header className="border-b border-zinc-800 bg-zinc-900/50">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-3 px-4 py-4">
          <div className="flex flex-wrap items-center gap-3">
            <span className="text-lg font-semibold tracking-tight">
              ShiftFlow
            </span>

            {isSystemAdmin && (
              <button
                type="button"
                onClick={() => setShowAdminPanel((prev) => !prev)}
                className={`rounded-lg px-2.5 py-1.5 text-xs font-medium transition ${
                  showAdminPanel
                    ? "bg-amber-400 text-zinc-950"
                    : "border border-amber-700/60 bg-amber-950/40 text-amber-300 hover:bg-amber-950/70"
                }`}
              >
                {showAdminPanel ? "Admin panel (aktív)" : "Admin panel"}
              </button>
            )}

            {/* Cégválasztó (csak ha vannak cégei és nem az Admin panelben áll) */}
            {user.companies.length > 0 && activeCompany && (
              <select
                aria-label="Aktív cég kiválasztása"
                value={activeCompany.companyId}
                onChange={(e) => {
                  setActiveCompanyId(Number(e.target.value));
                  setShowAdminPanel(false);
                }}
                className="rounded-lg border border-zinc-700 bg-zinc-950 px-2.5 py-1.5 text-xs font-medium text-zinc-100 outline-none focus:border-zinc-500"
              >
                {user.companies.map((c) => (
                  <option key={c.companyId} value={c.companyId}>
                    {c.companyName} ({c.role === "Manager" ? "Vezető" : "Dolgozó"})
                  </option>
                ))}
              </select>
            )}

            {!isSystemAdmin && (
              <button
                type="button"
                onClick={() => setShowJoinModal(true)}
                className="rounded-lg border border-zinc-700 px-2.5 py-1.5 text-xs font-medium text-zinc-300 transition hover:bg-zinc-800 hover:text-zinc-100"
              >
                + Csatlakozás kóddal
              </button>
            )}

            {!showAdminPanel && activeCompany && (
              <span
                className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${
                  isManager
                    ? "border border-emerald-800/60 bg-emerald-950/50 text-emerald-300"
                    : "border border-zinc-700 bg-zinc-800 text-zinc-300"
                }`}
              >
                {isManager ? "Vezető" : "Dolgozó"}
              </span>
            )}
          </div>

          <div className="flex items-center gap-4">
            <span className="hidden text-sm text-zinc-400 sm:inline">
              {user.fullName}
            </span>
            <button
              onClick={() => {
                logout();
                router.replace("/login");
              }}
              className="rounded-lg border border-zinc-700 px-3 py-1.5 text-xs font-medium text-zinc-200 transition hover:bg-zinc-800"
            >
              Kijelentkezés
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-4 py-8">
        {isSystemAdmin && showAdminPanel ? (
          <AdminPanel onChanged={refreshUser} />
        ) : !activeCompany ? (
          <section className="mx-auto mt-10 max-w-xl rounded-2xl border border-zinc-800 bg-zinc-900/60 p-8 text-center">
            <h1 className="text-2xl font-semibold tracking-tight">
              Üdv a ShiftFlow-ban, {user.fullName}!
            </h1>
            <p className="mt-2 text-sm text-zinc-400">
              Még nem tartozol egyetlen céghez sem. Add meg a cégvezetődnek a
              regisztrált e-mail címedet (
              <span className="font-mono text-zinc-200">{user.email}</span>),
              hogy felvegyen a csapatba, vagy csatlakozz meghívókóddal.
            </p>
            <div className="mt-6 flex justify-center">
              <button
                type="button"
                onClick={() => setShowJoinModal(true)}
                className="rounded-lg bg-zinc-100 px-5 py-2.5 text-sm font-medium text-zinc-950 transition hover:bg-zinc-200"
              >
                Csatlakozás meghívókóddal
              </button>
            </div>
          </section>
        ) : (
          <>
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <p className="text-xs font-medium uppercase tracking-wider text-zinc-500">
                  {activeCompany.companyName}
                </p>
                <h1 className="mt-0.5 text-2xl font-semibold tracking-tight">
                  {viewMode === "members"
                    ? "Csapat és tagfelvétel"
                    : isManager && viewMode === "all"
                      ? "Csapatbeosztás"
                      : "Saját műszakjaim"}
                </h1>
              </div>

              {isManager && (
                <div className="flex flex-wrap items-center gap-2">
                  <div className="inline-flex rounded-lg border border-zinc-800 bg-zinc-900 p-1 text-xs">
                    <button
                      onClick={() => setViewMode("all")}
                      className={`rounded-md px-3 py-1.5 font-medium transition ${
                        viewMode === "all"
                          ? "bg-zinc-100 text-zinc-950"
                          : "text-zinc-400 hover:text-zinc-100"
                      }`}
                    >
                      Beosztás
                    </button>
                    <button
                      onClick={() => setViewMode("my")}
                      className={`rounded-md px-3 py-1.5 font-medium transition ${
                        viewMode === "my"
                          ? "bg-zinc-100 text-zinc-950"
                          : "text-zinc-400 hover:text-zinc-100"
                      }`}
                    >
                      Saját
                    </button>
                    <button
                      onClick={() => setViewMode("members")}
                      className={`rounded-md px-3 py-1.5 font-medium transition ${
                        viewMode === "members"
                          ? "bg-zinc-100 text-zinc-950"
                          : "text-zinc-400 hover:text-zinc-100"
                      }`}
                    >
                      Csapat ({members.length})
                    </button>
                  </div>

                  {viewMode !== "members" && (
                    <button
                      onClick={() => setShowCreateModal(true)}
                      className="rounded-lg bg-zinc-100 px-4 py-2 text-sm font-medium text-zinc-950 transition hover:bg-zinc-200"
                    >
                      + Új műszak
                    </button>
                  )}
                </div>
              )}
            </div>

            {viewMode === "members" && isManager ? (
              <section className="mt-6">
                <MembersPanel
                  companyId={activeCompany.companyId}
                  inviteCode={activeCompany.inviteCode}
                  currentUserId={user.id}
                  members={members}
                  onUpdated={loadData}
                />
              </section>
            ) : (
              <>
                <section className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-3">
                  <div className="rounded-xl border border-zinc-800 bg-zinc-900/50 p-4">
                    <p className="text-xs text-zinc-400">Listázott műszakok</p>
                    <p className="mt-1 text-2xl font-semibold">
                      {stats.totalCount} db
                    </p>
                  </div>

                  <div className="rounded-xl border border-zinc-800 bg-zinc-900/50 p-4">
                    <p className="text-xs text-zinc-400">Összes tervezett óra</p>
                    <p className="mt-1 text-2xl font-semibold">
                      {stats.totalHours} óra
                    </p>
                  </div>

                  <div className="rounded-xl border border-zinc-800 bg-zinc-900/50 p-4">
                    {isManager && viewMode === "all" ? (
                      <>
                        <p className="text-xs text-zinc-400">
                          Gazdátlan műszakok
                        </p>
                        <p
                          className={`mt-1 text-2xl font-semibold ${
                            stats.unassignedCount > 0 ? "text-amber-400" : ""
                          }`}
                        >
                          {stats.unassignedCount} db
                        </p>
                      </>
                    ) : (
                      <>
                        <p className="text-xs text-zinc-400">
                          Következő műszak
                        </p>
                        <p className="mt-1 text-sm font-medium text-zinc-100">
                          {stats.nextShift
                            ? `${formatShiftDate(stats.nextShift.startTime).fullDate}, ${formatTime(stats.nextShift.startTime)}`
                            : "Nincs közelgő műszak"}
                        </p>
                      </>
                    )}
                  </div>
                </section>

                <section className="mt-8">
                  {isFetching ? (
                    <div className="rounded-xl border border-zinc-800 bg-zinc-900/30 p-8 text-center text-sm text-zinc-400">
                      Beosztás betöltése...
                    </div>
                  ) : shifts.length === 0 ? (
                    <div className="rounded-xl border border-dashed border-zinc-800 bg-zinc-900/20 p-10 text-center">
                      <p className="text-sm font-medium text-zinc-300">
                        Nincs megjeleníthető műszak ebben a cégben.
                      </p>
                      <p className="mt-1 text-xs text-zinc-500">
                        {isManager
                          ? "Kattints a „+ Új műszak” gombra az első beosztás létrehozásához."
                          : "Amint a vezetőd beoszt téged, itt fognak megjelenni a műszakjaid."}
                      </p>
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {shifts.map((shift) => {
                        const dateInfo = formatShiftDate(shift.startTime);
                        const hours = getShiftDurationHours(
                          shift.startTime,
                          shift.endTime
                        );

                        return (
                          <div
                            key={shift.id}
                            className="flex flex-col justify-between gap-4 rounded-xl border border-zinc-800 bg-zinc-900/60 p-4 sm:flex-row sm:items-center"
                          >
                            <div className="flex items-start gap-4">
                              <div className="flex w-14 shrink-0 flex-col items-center justify-center rounded-lg border border-zinc-800 bg-zinc-950 py-2 text-center">
                                <span className="text-[10px] font-semibold tracking-wider text-zinc-400">
                                  {dateInfo.monthShort}
                                </span>
                                <span className="text-lg font-bold leading-tight">
                                  {dateInfo.dayNum}
                                </span>
                              </div>

                              <div>
                                <div className="flex flex-wrap items-center gap-2">
                                  <span className="font-medium text-zinc-100">
                                    {formatTime(shift.startTime)} –{" "}
                                    {formatTime(shift.endTime)}
                                  </span>
                                  <span className="rounded-md bg-zinc-800 px-2 py-0.5 text-xs text-zinc-300">
                                    {hours} óra
                                  </span>
                                  <span className="text-xs capitalize text-zinc-500">
                                    {dateInfo.weekday}
                                  </span>
                                </div>

                                <p className="mt-1 text-sm text-zinc-300">
                                  {shift.position}
                                  {shift.notes ? (
                                    <span className="text-zinc-500">
                                      {" "}
                                      · {shift.notes}
                                    </span>
                                  ) : null}
                                </p>

                                <div className="mt-2">
                                  {shift.userFullName ? (
                                    <span className="inline-flex items-center rounded-full border border-zinc-700 bg-zinc-800/80 px-2.5 py-0.5 text-xs text-zinc-200">
                                      {shift.userFullName}
                                    </span>
                                  ) : (
                                    <span className="inline-flex items-center rounded-full border border-amber-800/60 bg-amber-950/50 px-2.5 py-0.5 text-xs text-amber-300">
                                      Gazdátlan műszak
                                    </span>
                                  )}
                                </div>
                              </div>
                            </div>

                            {isManager && (
                              <div className="flex items-center justify-end gap-2">
                                <button
                                  onClick={() => handleDelete(shift)}
                                  className="rounded-lg border border-red-900/50 px-3 py-1.5 text-xs font-medium text-red-300 transition hover:bg-red-950/60"
                                >
                                  Törlés
                                </button>
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  )}
                </section>
              </>
            )}
          </>
        )}
      </main>

      {showCreateModal && activeCompany && (
        <CreateShiftModal
          companyId={activeCompany.companyId}
          members={members}
          onClose={() => setShowCreateModal(false)}
          onCreated={loadData}
        />
      )}

      {showJoinModal && (
        <CompanyActionModal
          onClose={() => setShowJoinModal(false)}
          onSuccess={handleCompanyJoined}
        />
      )}
    </div>
  );
}