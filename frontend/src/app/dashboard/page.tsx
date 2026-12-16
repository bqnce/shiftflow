"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { useAuth } from "@/context/AuthContext";
import {
  deleteShift,
  EmployeeSummary,
  formatShiftDate,
  formatTime,
  getAllShifts,
  getMyShifts,
  getShiftDurationHours,
  getUsers,
  Shift,
} from "@/lib/shifts";
import { CreateShiftModal } from "@/components/CreateShiftModal";

export default function DashboardPage() {
  const { user, isLoading, logout } = useAuth();
  const router = useRouter();

  const isAdmin = user?.role === "Admin";

  const [viewMode, setViewMode] = useState<"all" | "my">("my");
  const [shifts, setShifts] = useState<Shift[]>([]);
  const [employees, setEmployees] = useState<EmployeeSummary[]>([]);
  const [isFetching, setIsFetching] = useState(true);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [now, setNow] = useState<number | null>(null);

  // Adminnál alapból a teljes beosztást nyissa meg
  useEffect(() => {
    if (user) {
      setViewMode(user.role === "Admin" ? "all" : "my");
    }
  }, [user]);

  useEffect(() => {
    if (!isLoading && !user) {
      router.replace("/login");
    }
  }, [user, isLoading, router]);

  const loadData = useCallback(async () => {
    if (!user) return;
    setIsFetching(true);
    try {
      const shiftData =
        user.role === "Admin" && viewMode === "all"
          ? await getAllShifts()
          : await getMyShifts();
      setShifts(shiftData);
      setNow(Date.now());

      if (user.role === "Admin") {
        const userList = await getUsers();
        setEmployees(userList);
      }
    } catch (err) {
      toast.error(
        err instanceof Error
          ? err.message
          : "Nem sikerült betölteni a beosztást."
      );
    } finally {
      setIsFetching(false);
    }
  }, [user, viewMode]);

  useEffect(() => {
    if (user) {
      loadData();
    }
  }, [user, loadData]);

  async function handleDelete(shift: Shift) {
    const confirmed = window.confirm(
      `Biztosan törlöd ezt a műszakot? (${shift.position}, ${formatShiftDate(shift.startTime).fullDate})`
    );
    if (!confirmed) return;

    try {
      await deleteShift(shift.id);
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
        <div className="mx-auto flex max-w-5xl items-center justify-between px-4 py-4">
          <div className="flex items-center gap-3">
            <span className="text-lg font-semibold tracking-tight">
              ShiftFlow
            </span>
            <span className="rounded-full border border-zinc-700 bg-zinc-800 px-2.5 py-0.5 text-xs font-medium text-zinc-300">
              {isAdmin ? "Admin" : "Dolgozó"}
            </span>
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
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-2xl font-semibold tracking-tight">
              {isAdmin && viewMode === "all"
                ? "Csapatbeosztás"
                : "Saját műszakjaim"}
            </h1>
            <p className="mt-1 text-sm text-zinc-400">
              Üdv, {user.fullName} ({user.email})
            </p>
          </div>

          {isAdmin && (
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
                  Teljes beosztás
                </button>
                <button
                  onClick={() => setViewMode("my")}
                  className={`rounded-md px-3 py-1.5 font-medium transition ${
                    viewMode === "my"
                      ? "bg-zinc-100 text-zinc-950"
                      : "text-zinc-400 hover:text-zinc-100"
                  }`}
                >
                  Saját műszakok
                </button>
              </div>

              <button
                onClick={() => setShowCreateModal(true)}
                className="rounded-lg bg-zinc-100 px-4 py-2 text-sm font-medium text-zinc-950 transition hover:bg-zinc-200"
              >
                + Új műszak
              </button>
            </div>
          )}
        </div>

        {/* Statisztika kártyák */}
        <section className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div className="rounded-xl border border-zinc-800 bg-zinc-900/50 p-4">
            <p className="text-xs text-zinc-400">Listázott műszakok</p>
            <p className="mt-1 text-2xl font-semibold">{stats.totalCount} db</p>
          </div>

          <div className="rounded-xl border border-zinc-800 bg-zinc-900/50 p-4">
            <p className="text-xs text-zinc-400">Összes tervezett óra</p>
            <p className="mt-1 text-2xl font-semibold">{stats.totalHours} óra</p>
          </div>

          <div className="rounded-xl border border-zinc-800 bg-zinc-900/50 p-4">
            {isAdmin && viewMode === "all" ? (
              <>
                <p className="text-xs text-zinc-400">Gazdátlan műszakok</p>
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
                <p className="text-xs text-zinc-400">Következő műszak</p>
                <p className="mt-1 text-sm font-medium text-zinc-100">
                  {stats.nextShift
                    ? `${formatShiftDate(stats.nextShift.startTime).fullDate}, ${formatTime(stats.nextShift.startTime)}`
                    : "Nincs közelgő műszak"}
                </p>
              </>
            )}
          </div>
        </section>

        {/* Műszaklista */}
        <section className="mt-8">
          {isFetching ? (
            <div className="rounded-xl border border-zinc-800 bg-zinc-900/30 p-8 text-center text-sm text-zinc-400">
              Beosztás betöltése...
            </div>
          ) : shifts.length === 0 ? (
            <div className="rounded-xl border border-dashed border-zinc-800 bg-zinc-900/20 p-10 text-center">
              <p className="text-sm font-medium text-zinc-300">
                Nincs megjeleníthető műszak.
              </p>
              <p className="mt-1 text-xs text-zinc-500">
                {isAdmin
                  ? "Kattints a „+ Új műszak” gombra az első beosztás létrehozásához."
                  : "Amint a műszakvezető beoszt téged, itt fognak megjelenni a műszakjaid."}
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
                      {/* Dátum blokk */}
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

                    {isAdmin && (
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
      </main>

      {showCreateModal && (
        <CreateShiftModal
          employees={employees}
          onClose={() => setShowCreateModal(false)}
          onCreated={loadData}
        />
      )}
    </div>
  );
}