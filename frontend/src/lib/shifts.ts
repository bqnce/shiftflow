import { apiFetch } from "./api";

export interface Shift {
  id: number;
  companyId: number;
  userId: number | null;
  userFullName: string | null;
  startTime: string;
  endTime: string;
  position: string;
  notes: string | null;
  hasActiveListing: boolean;
  listingDeadline: string;
}

export interface CreateShiftPayload {
  userId: number | null;
  startTime: string;
  endTime: string;
  position: string;
  notes: string | null;
}

export function getMyShifts(companyId: number) {
  return apiFetch<Shift[]>(`/api/companies/${companyId}/shifts/my`);
}

export function getAllShifts(companyId: number) {
  return apiFetch<Shift[]>(`/api/companies/${companyId}/shifts`);
}

export function createShift(companyId: number, payload: CreateShiftPayload) {
  return apiFetch<Shift>(`/api/companies/${companyId}/shifts`, {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export function deleteShift(companyId: number, shiftId: number) {
  return apiFetch<void>(`/api/companies/${companyId}/shifts/${shiftId}`, {
    method: "DELETE",
  });
}

export function getShiftDurationHours(startIso: string, endIso: string): number {
  const diffMs = new Date(endIso).getTime() - new Date(startIso).getTime();
  return Math.max(0, Math.round((diffMs / (1000 * 60 * 60)) * 10) / 10);
}

export function formatShiftDate(iso: string): {
  monthShort: string;
  dayNum: string;
  weekday: string;
  fullDate: string;
} {
  const date = new Date(iso);
  return {
    monthShort: date
      .toLocaleDateString("hu-HU", { month: "short" })
      .replace(".", "")
      .toUpperCase(),
    dayNum: date.toLocaleDateString("hu-HU", { day: "2-digit" }),
    weekday: date.toLocaleDateString("hu-HU", { weekday: "long" }),
    fullDate: date.toLocaleDateString("hu-HU", {
      year: "numeric",
      month: "long",
      day: "numeric",
    }),
  };
}

export function formatTime(iso: string): string {
  return new Date(iso).toLocaleTimeString("hu-HU", {
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function formatDeadline(iso: string): string {
  const date = new Date(iso);
  return date.toLocaleString("hu-HU", {
    month: "short",
    day: "2-digit",
    weekday: "short",
    hour: "2-digit",
    minute: "2-digit",
  });
}