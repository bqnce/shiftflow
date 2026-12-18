import { apiFetch } from "./api";

export type CompanyRole = "Employee" | "Admin";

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

export function getMyCompanies() {
  return apiFetch<UserCompany[]>("/api/companies");
}

export function createCompany(name: string) {
  return apiFetch<UserCompany>("/api/companies", {
    method: "POST",
    body: JSON.stringify({ name }),
  });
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

export function updateMemberRole(
  companyId: number,
  memberUserId: number,
  role: CompanyRole
) {
  return apiFetch<CompanyMember>(
    `/api/companies/${companyId}/members/${memberUserId}/role`,
    {
      method: "PATCH",
      body: JSON.stringify({ role }),
    }
  );
}