import { apiFetch } from "./api";

export type ShiftListingStatus =
  | "Open"
  | "PendingApproval"
  | "Approved"
  | "Rejected"
  | "Cancelled";

export interface ShiftListing {
  id: number;
  companyId: number;
  shiftId: number;
  position: string;
  originalShiftStart: string;
  originalShiftEnd: string;
  offerStartTime: string;
  offerEndTime: string;
  isPartial: boolean;
  sellerUserId: number;
  sellerFullName: string;
  buyerUserId: number | null;
  buyerFullName: string | null;
  status: ShiftListingStatus;
  sellerNote: string | null;
  reviewNote: string | null;
  reviewedByFullName: string | null;
  createdAt: string;
  claimedAt: string | null;
  reviewedAt: string | null;
  approvalDeadline: string;
  isDeadlineExpired: boolean;
}

export interface CreateShiftListingPayload {
  shiftId: number;
  offerStartTime: string | null;
  offerEndTime: string | null;
  sellerNote: string | null;
}

export function getMarketListings(companyId: number) {
  return apiFetch<ShiftListing[]>(`/api/companies/${companyId}/listings/market`);
}

export function getMyListings(companyId: number) {
  return apiFetch<ShiftListing[]>(`/api/companies/${companyId}/listings/my`);
}

export function getApprovalListings(companyId: number) {
  return apiFetch<ShiftListing[]>(
    `/api/companies/${companyId}/listings/approvals`
  );
}

export function createShiftListing(
  companyId: number,
  payload: CreateShiftListingPayload
) {
  return apiFetch<ShiftListing>(`/api/companies/${companyId}/listings`, {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export function cancelShiftListing(companyId: number, listingId: number) {
  return apiFetch<ShiftListing>(
    `/api/companies/${companyId}/listings/${listingId}/cancel`,
    { method: "POST" }
  );
}

export function claimShiftListing(companyId: number, listingId: number) {
  return apiFetch<ShiftListing>(
    `/api/companies/${companyId}/listings/${listingId}/claim`,
    { method: "POST" }
  );
}

export function approveShiftListing(
  companyId: number,
  listingId: number,
  reviewNote?: string
) {
  return apiFetch<ShiftListing>(
    `/api/companies/${companyId}/listings/${listingId}/approve`,
    {
      method: "POST",
      body: JSON.stringify({
        reviewNote: reviewNote?.trim() ? reviewNote.trim() : null,
      }),
    }
  );
}

export function rejectShiftListing(
  companyId: number,
  listingId: number,
  reviewNote?: string
) {
  return apiFetch<ShiftListing>(
    `/api/companies/${companyId}/listings/${listingId}/reject`,
    {
      method: "POST",
      body: JSON.stringify({
        reviewNote: reviewNote?.trim() ? reviewNote.trim() : null,
      }),
    }
  );
}