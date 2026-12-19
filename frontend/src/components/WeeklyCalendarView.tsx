"use client";

import { useMemo, useState } from "react";
import {
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Clock,
  Plus,
  Tag,
  Trash2,
  User,
  X,
} from "lucide-react";
import { Button } from "@/components/base/buttons/button";
import {
  formatDeadline,
  formatShiftDate,
  formatTime,
  getShiftDurationHours,
  Shift,
} from "@/lib/shifts";

interface WeeklyCalendarViewProps {
  shifts: Shift[];
  currentUserId: number;
  isManager: boolean;
  now: number | null;
  onListForSale: (shift: Shift) => void;
  onDelete: (shift: Shift) => void;
  onQuickCreate?: (dateStr: string) => void;
}

const DAY_NAMES_SHORT = ["Hét", "Kedd", "Sze", "Csüt", "Pén", "Szo", "Vas"];

function getMondayOfWeek(date: Date): Date {
  const d = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  const day = d.getDay(); // 0 = vasárnap, 1 = hétfő...
  const diff = day === 0 ? -6 : 1 - day;
  d.setDate(d.getDate() + diff);
  return d;
}

function addDays(date: Date, days: number): Date {
  const d = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  d.setDate(d.getDate() + days);
  return d;
}

function toLocalDateKey(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function getInitials(name: string | null | undefined): string {
  if (!name) return "?";
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

function formatWeekRangeLabel(weekStart: Date): string {
  const weekEnd = addDays(weekStart, 6);
  const sameYear = weekStart.getFullYear() === weekEnd.getFullYear();
  const sameMonth = sameYear && weekStart.getMonth() === weekEnd.getMonth();

  const startStr = weekStart.toLocaleDateString("hu-HU", {
    year: "numeric",
    month: "short",
    day: "numeric",
  });

  if (sameMonth) {
    return `${startStr} – ${weekEnd.getDate()}.`;
  }

  const endStr = weekEnd.toLocaleDateString("hu-HU", {
    year: sameYear ? undefined : "numeric",
    month: "short",
    day: "numeric",
  });

  return `${startStr} – ${endStr}`;
}

export function WeeklyCalendarView({
  shifts,
  currentUserId,
  isManager,
  now,
  onListForSale,
  onDelete,
  onQuickCreate,
}: WeeklyCalendarViewProps) {
  const [weekStart, setWeekStart] = useState<Date>(() =>
    getMondayOfWeek(new Date())
  );
  const [selectedShiftId, setSelectedShiftId] = useState<number | null>(null);

  const todayKey = useMemo(() => toLocalDateKey(new Date()), []);

  const weekDays = useMemo(() => {
    return Array.from({ length: 7 }, (_, i) => {
      const date = addDays(weekStart, i);
      return {
        date,
        key: toLocalDateKey(date),
        dayName: DAY_NAMES_SHORT[i],
        dayNum: date.getDate(),
        monthShort: date.toLocaleDateString("hu-HU", { month: "short" }),
        isWeekend: i >= 5,
      };
    });
  }, [weekStart]);

  const shiftsByDay = useMemo(() => {
    const map = new Map<string, Shift[]>();
    for (const shift of shifts) {
      const key = toLocalDateKey(new Date(shift.startTime));
      const list = map.get(key) ?? [];
      list.push(shift);
      map.set(key, list);
    }
    for (const list of map.values()) {
      list.sort(
        (a, b) =>
          new Date(a.startTime).getTime() - new Date(b.startTime).getTime()
      );
    }
    return map;
  }, [shifts]);

  const weekStats = useMemo(() => {
    let count = 0;
    let hours = 0;
    for (const day of weekDays) {
      const dayShifts = shiftsByDay.get(day.key) ?? [];
      count += dayShifts.length;
      for (const s of dayShifts) {
        hours += getShiftDurationHours(s.startTime, s.endTime);
      }
    }
    return { count, hours: Math.round(hours * 10) / 10 };
  }, [weekDays, shiftsByDay]);

  // Ha az aktuális héten nincs műszak, de máskor van, felajánlunk egy ugrógombot
  const nearestShiftDate = useMemo(() => {
    if (shifts.length === 0) return null;
    const refNow = now ?? Date.now();
    const upcoming = shifts.find(
      (s) => new Date(s.endTime).getTime() >= refNow
    );
    return new Date((upcoming ?? shifts[0]).startTime);
  }, [shifts, now]);

  const selectedShift = useMemo(
    () => shifts.find((s) => s.id === selectedShiftId) ?? null,
    [shifts, selectedShiftId]
  );

  return (
    <div className="p-4 sm:p-5">
      {/* Heti navigációs fejléc */}
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex items-center rounded-xl border border-slate-200/90 bg-[#f8fafc] p-0.5">
            <button
              type="button"
              onClick={() => setWeekStart((prev) => addDays(prev, -7))}
              aria-label="Előző hét"
              className="cursor-pointer rounded-lg p-1.5 text-slate-600 transition-colors hover:bg-white hover:text-slate-950"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => setWeekStart(getMondayOfWeek(new Date()))}
              className="cursor-pointer rounded-lg px-2.5 py-1 text-xs font-medium text-slate-700 transition-colors hover:bg-white hover:text-slate-950"
            >
              Ma
            </button>
            <button
              type="button"
              onClick={() => setWeekStart((prev) => addDays(prev, 7))}
              aria-label="Következő hét"
              className="cursor-pointer rounded-lg p-1.5 text-slate-600 transition-colors hover:bg-white hover:text-slate-950"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>

          <span className="text-sm font-semibold text-slate-900">
            {formatWeekRangeLabel(weekStart)}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
          <span className="rounded-full bg-[#f3f7fb] px-2.5 py-1 font-medium text-[#345278]">
            {weekStats.count} műszak · {weekStats.hours} óra ezen a héten
          </span>
          {weekStats.count === 0 && nearestShiftDate && (
            <button
              type="button"
              onClick={() => setWeekStart(getMondayOfWeek(nearestShiftDate))}
              className="cursor-pointer rounded-full border border-[#cbdcef] bg-white px-2.5 py-1 font-medium text-[#4d77a8] transition-colors hover:bg-[#f3f7fb]"
            >
              Ugrás a következő műszakhoz →
            </button>
          )}
        </div>
      </div>

      {/* 7 napos rács (mobilon 1-2 oszlop, nagy képernyőn 7 oszlop) */}
      <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-7">
        {weekDays.map((day) => {
          const dayShifts = shiftsByDay.get(day.key) ?? [];
          const isToday = day.key === todayKey;
          const dayHours =
            Math.round(
              dayShifts.reduce(
                (sum, s) => sum + getShiftDurationHours(s.startTime, s.endTime),
                0
              ) * 10
            ) / 10;

          return (
            <div
              key={day.key}
              className={`flex min-h-[210px] flex-col rounded-2xl border transition-colors ${
                isToday
                  ? "border-[#789fd0] bg-[#f8fbff]"
                  : day.isWeekend
                    ? "border-slate-200/70 bg-[#fafbfc]"
                    : "border-slate-200/80 bg-white"
              }`}
            >
              {/* Nap fejléce */}
              <div
                className={`flex items-center justify-between border-b px-3 py-2.5 ${
                  isToday ? "border-[#d7e5f4]" : "border-slate-100"
                }`}
              >
                <div className="flex items-center gap-2">
                  <span
                    className={`flex h-7 w-7 items-center justify-center rounded-full text-xs font-semibold ${
                      isToday
                        ? "bg-[#4d77a8] text-white"
                        : "bg-slate-100 text-slate-700"
                    }`}
                  >
                    {day.dayNum}
                  </span>
                  <div className="leading-tight">
                    <p
                      className={`text-xs font-semibold ${
                        isToday ? "text-[#283b54]" : "text-slate-800"
                      }`}
                    >
                      {day.dayName}
                    </p>
                    <p className="text-[10px] text-slate-400">
                      {dayHours > 0 ? `${dayHours} óra` : day.monthShort}
                    </p>
                  </div>
                </div>

                {isManager && onQuickCreate && (
                  <button
                    type="button"
                    onClick={() => onQuickCreate(day.key)}
                    title={`Új műszak erre a napra (${day.key})`}
                    aria-label={`Új műszak létrehozása: ${day.key}`}
                    className="flex h-6 w-6 cursor-pointer items-center justify-center rounded-lg text-slate-400 transition-colors hover:bg-[#e8f0f9] hover:text-[#4d77a8]"
                  >
                    <Plus className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>

              {/* Napi műszakok */}
              <div className="flex flex-1 flex-col gap-2 p-2">
                {dayShifts.length === 0 ? (
                  <div className="flex flex-1 items-center justify-center py-6 text-[11px] text-slate-300">
                    —
                  </div>
                ) : (
                  dayShifts.map((shift) => {
                    const hours = getShiftDurationHours(
                      shift.startTime,
                      shift.endTime
                    );
                    const isOvernight =
                      toLocalDateKey(new Date(shift.startTime)) !==
                      toLocalDateKey(new Date(shift.endTime));
                    const isMine = shift.userId === currentUserId;

                    let cardStyle =
                      "border-[#d7e5f4] bg-[#f3f7fb] hover:border-[#4d77a8] hover:bg-[#e8f0f9]";
                    if (shift.hasActiveListing) {
                      cardStyle =
                        "border-amber-200 bg-amber-50/80 hover:border-amber-400 hover:bg-amber-50";
                    } else if (shift.userId === null) {
                      cardStyle =
                        "border-dashed border-slate-300 bg-white hover:border-amber-400 hover:bg-amber-50/40";
                    } else if (isMine) {
                      cardStyle =
                        "border-[#789fd0] bg-[#e8f0f9] hover:border-[#3e6491] hover:bg-[#dce8f5]";
                    }

                    return (
                      <button
                        key={shift.id}
                        type="button"
                        onClick={() => setSelectedShiftId(shift.id)}
                        className={`w-full cursor-pointer rounded-xl border p-2.5 text-left transition-all duration-200 ${cardStyle}`}
                      >
                        <div className="flex items-center justify-between gap-1">
                          <span className="text-[11px] font-semibold text-slate-900">
                            {formatTime(shift.startTime)}–
                            {formatTime(shift.endTime)}
                            {isOvernight && (
                              <span className="ml-0.5 text-[10px] font-normal text-slate-500">
                                (+1)
                              </span>
                            )}
                          </span>
                          <span className="text-[10px] font-medium text-slate-500">
                            {hours}ó
                          </span>
                        </div>

                        <p className="mt-1 truncate text-[11px] font-medium text-slate-700">
                          {shift.position}
                        </p>

                        <div className="mt-2 flex items-center justify-between gap-1">
                          <span className="inline-flex min-w-0 items-center gap-1.5 text-[10px] text-slate-600">
                            <span className="flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-white text-[8px] font-bold text-[#345278] shadow-2xs">
                              {getInitials(shift.userFullName)}
                            </span>
                            <span className="truncate">
                              {shift.userFullName ?? "Gazdátlan"}
                            </span>
                          </span>

                          {shift.hasActiveListing && (
                            <Tag className="h-3 w-3 shrink-0 text-amber-600" />
                          )}
                        </div>
                      </button>
                    );
                  })
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Jelmagyarázat */}
      <div className="mt-4 flex flex-wrap items-center gap-4 text-[11px] text-slate-500">
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-sm border border-[#789fd0] bg-[#e8f0f9]" />
          Saját műszak
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-sm border border-[#d7e5f4] bg-[#f3f7fb]" />
          Kolléga műszakja
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-sm border border-amber-300 bg-amber-50" />
          Eladás alatt
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-sm border border-dashed border-slate-400 bg-white" />
          Gazdátlan
        </span>
      </div>

      {/* Műszak részletek modal (kártyára kattintáskor) */}
      {selectedShift &&
        (() => {
          const dateInfo = formatShiftDate(selectedShift.startTime);
          const hours = getShiftDurationHours(
            selectedShift.startTime,
            selectedShift.endTime
          );
          const isMine = selectedShift.userId === currentUserId;
          const isFuture =
            now !== null && new Date(selectedShift.startTime).getTime() > now;
          const isDeadlineExpired =
            now !== null &&
            now > new Date(selectedShift.listingDeadline).getTime();
          const canListForSale =
            isMine &&
            isFuture &&
            !selectedShift.hasActiveListing &&
            !isDeadlineExpired;

          return (
            <div
              onClick={() => setSelectedShiftId(null)}
              className="fixed inset-0 z-40 flex items-center justify-center bg-slate-900/35 px-4 backdrop-blur-xs"
            >
              <div
                onClick={(e) => e.stopPropagation()}
                className="w-full max-w-md rounded-3xl border border-slate-200/90 bg-white p-6 shadow-2xl"
              >
                <div className="mb-4 flex items-start justify-between gap-3">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="inline-flex items-center gap-1.5 text-xs font-semibold capitalize text-[#4d77a8]">
                        <CalendarDays className="h-3.5 w-3.5" />
                        {dateInfo.fullDate} ({dateInfo.weekday})
                      </span>
                      {selectedShift.hasActiveListing && (
                        <span className="inline-flex items-center gap-1 rounded-full border border-amber-200 bg-amber-50 px-2 py-0.5 text-[11px] font-medium text-amber-700">
                          <Tag className="h-3 w-3" />
                          Eladás alatt
                        </span>
                      )}
                    </div>
                    <h3 className="mt-1.5 text-lg font-semibold tracking-tight text-slate-950">
                      {formatTime(selectedShift.startTime)} –{" "}
                      {formatTime(selectedShift.endTime)}{" "}
                      <span className="text-sm font-normal text-slate-500">
                        ({hours} óra)
                      </span>
                    </h3>
                  </div>

                  <button
                    type="button"
                    onClick={() => setSelectedShiftId(null)}
                    aria-label="Ablak bezárása"
                    className="cursor-pointer rounded-xl p-1.5 text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>

                <div className="space-y-3 rounded-2xl border border-slate-200/80 bg-[#f8fafc] p-4 text-xs">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-slate-500">Pozíció</span>
                    <span className="font-semibold text-slate-900">
                      {selectedShift.position}
                    </span>
                  </div>

                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1 text-slate-500">
                      <User className="h-3.5 w-3.5" />
                      Dolgozó
                    </span>
                    <span className="font-medium text-slate-900">
                      {selectedShift.userFullName ?? "Gazdátlan műszak"}
                    </span>
                  </div>

                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1 text-slate-500">
                      <Clock className="h-3.5 w-3.5" />
                      Leadási határidő
                    </span>
                    <span
                      className={`font-medium ${
                        isDeadlineExpired ? "text-red-600" : "text-amber-700"
                      }`}
                    >
                      {formatDeadline(selectedShift.listingDeadline)}
                    </span>
                  </div>

                  {selectedShift.notes && (
                    <div className="border-t border-slate-200/70 pt-2.5 text-slate-600">
                      <p className="text-[11px] font-medium text-slate-400">
                        Megjegyzés
                      </p>
                      <p className="mt-0.5">{selectedShift.notes}</p>
                    </div>
                  )}
                </div>

                <div className="mt-5 flex flex-wrap items-center justify-end gap-2">
                  {canListForSale && (
                    <Button
                      variant="primary"
                      size="small"
                      onClick={() => {
                        const target = selectedShift;
                        setSelectedShiftId(null);
                        onListForSale(target);
                      }}
                      className="!h-9 !rounded-xl !bg-[#4d77a8] !px-4 !text-xs !font-medium !text-white hover:!bg-[#3e6491]"
                    >
                      Eladásra feladom
                    </Button>
                  )}

                  {isMine &&
                    isFuture &&
                    !selectedShift.hasActiveListing &&
                    isDeadlineExpired && (
                      <span className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs text-slate-400">
                        <Clock className="h-3.5 w-3.5" />
                        Leadási határidő lejárt
                      </span>
                    )}

                  {isManager && (
                    <Button
                      variant="secondary"
                      size="small"
                      onClick={() => {
                        const target = selectedShift;
                        setSelectedShiftId(null);
                        onDelete(target);
                      }}
                      className="!h-9 !rounded-xl !border-red-200 !bg-white !px-3.5 !text-xs !font-medium !text-red-600 hover:!bg-red-50"
                    >
                      <span className="inline-flex items-center gap-1.5">
                        <Trash2 className="h-3.5 w-3.5" />
                        Törlés
                      </span>
                    </Button>
                  )}

                  <Button
                    variant="secondary"
                    size="small"
                    onClick={() => setSelectedShiftId(null)}
                    className="!h-9 !rounded-xl !border-slate-200 !bg-white !px-4 !text-xs !font-medium !text-slate-700 hover:!bg-slate-50"
                  >
                    Bezárás
                  </Button>
                </div>
              </div>
            </div>
          );
        })()}
    </div>
  );
}