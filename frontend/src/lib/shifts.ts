import { apiFetch } from "./api";

export interface Shift {
  id: number;
  userId: number | null;
  userFullName: string | null;
  startTime: string;
  endTime: string;
  position: string;
  notes: string | null;
}

export interface EmployeeSummary {
  id: number;
  fullName: string;
  email: string;
  role: "Employee" | "Admin";
  isActive: boolean;
}

export interface CreateShiftPayload {
  userId: number | null;
  startTime: string;
  endTime: string;
  position: string;
  notes: string | null;
}

export function getMyShifts() {
  return apiFetch<Shift[]>("/api/shifts/my");
}

export function getAllShifts() {
  return apiFetch<Shift[]>("/api/shifts");
}

export function getUsers() {
  return apiFetch<EmployeeSummary[]>("/api/users");
}

export function createShift(payload: CreateShiftPayload) {
  return apiFetch<Shift>("/api/shifts", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export function deleteShift(id: number) {
  return apiFetch<void>(`/api/shifts/${id}`, {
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