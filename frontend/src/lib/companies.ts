import { apiFetch } from "./api";

export type CompanyRole = "Employee" | "Manager";

export interface UserCompany {
  companyId: number;
  companyName: string;
  role: CompanyRole;
  inviteCode: string | null;
}

export interface CompanyMember {
  userId: number;
  fullName: string;
  email: string;
  role: CompanyRole;
  isActive: boolean;
  joinedAt: string;
}

export interface AdminManagerSummary {
  userId: number;
  fullName: string;
  email: string;
}

export interface AdminCompanySummary {
  companyId: number;
  name: string;
  createdAt: string;
  memberCount: number;
  managers: AdminManagerSummary[];
}

// Dolgozói / Vezetői végpontok
export function getMyCompanies() {
  return apiFetch<UserCompany[]>("/api/companies");
}

export function joinCompany(inviteCode: string) {
  return apiFetch<UserCompany>("/api/companies/join", {
    method: "POST",
    body: JSON.stringify({ inviteCode }),
  });
}

export function getCompanyMembers(companyId: number) {
  return apiFetch<CompanyMember[]>(`/api/companies/${companyId}/members`);
}

export function addCompanyMemberByEmail(companyId: number, email: string) {
  return apiFetch<CompanyMember>(`/api/companies/${companyId}/members`, {
    method: "POST",
    body: JSON.stringify({ email }),
  });
}

// Rendszer-Admin végpontok
export function getAdminCompanies() {
  return apiFetch<AdminCompanySummary[]>("/api/admin/companies");
}

export function adminCreateCompany(name: string, initialManagerEmail?: string) {
  return apiFetch<AdminCompanySummary>("/api/admin/companies", {
    method: "POST",
    body: JSON.stringify({
      name,
      initialManagerEmail: initialManagerEmail?.trim() || null,
    }),
  });
}

export function adminAssignManager(companyId: number, email: string) {
  return apiFetch<AdminManagerSummary>(
    `/api/admin/companies/${companyId}/managers`,
    {
      method: "POST",
      body: JSON.stringify({ email }),
    }
  );
}

export function adminRevokeManager(companyId: number, userId: number) {
  return apiFetch<void>(
    `/api/admin/companies/${companyId}/managers/${userId}`,
    {
      method: "DELETE",
    }
  );
}