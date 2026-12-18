"use client";

import { useState } from "react";
import { toast } from "sonner";
import {
  CompanyMember,
  CompanyRole,
  updateMemberRole,
} from "@/lib/companies";

interface MembersPanelProps {
  companyId: number;
  inviteCode: string | null;
  currentUserId: number;
  members: CompanyMember[];
  onUpdated: () => Promise<void> | void;
}

export function MembersPanel({
  companyId,
  inviteCode,
  currentUserId,
  members,
  onUpdated,
}: MembersPanelProps) {
  const [updatingUserId, setUpdatingUserId] = useState<number | null>(null);

  async function handleCopyInviteCode() {
    if (!inviteCode) return;
    try {
      await navigator.clipboard.writeText(inviteCode);
      toast.success("Meghívókód vágólapra másolva.");
    } catch {
      toast.error("Nem sikerült másolni a kódot.");
    }
  }

  async function handleToggleRole(member: CompanyMember) {
    const nextRole: CompanyRole =
      member.role === "Admin" ? "Employee" : "Admin";

    if (member.userId === currentUserId && nextRole === "Employee") {
      const ok = window.confirm(
        "Biztosan visszaminősíted magad Dolgozóvá ebben a cégben? Elveszíted az Admin jogosultságodat."
      );
      if (!ok) return;
    }

    setUpdatingUserId(member.userId);
    try {
      await updateMemberRole(companyId, member.userId, nextRole);
      toast.success(
        `${member.fullName} szerepköre frissítve: ${
          nextRole === "Admin" ? "Admin" : "Dolgozó"
        }.`
      );
      await onUpdated();
    } catch (err) {
      toast.error(
        err instanceof Error
          ? err.message
          : "Nem sikerült módosítani a szerepkört."
      );
    } finally {
      setUpdatingUserId(null);
    }
  }

  return (
    <div className="space-y-6">
      {/* Meghívókód kártya */}
      {inviteCode && (
        <div className="flex flex-col justify-between gap-4 rounded-xl border border-zinc-800 bg-zinc-900/60 p-5 sm:flex-row sm:items-center">
          <div>
            <p className="text-xs font-medium text-zinc-400">
              Cég meghívókódja
            </p>
            <p className="mt-1 font-mono text-xl font-semibold tracking-widest text-zinc-100">
              {inviteCode}
            </p>
            <p className="mt-1 text-xs text-zinc-500">
              Add meg ezt a kódot a dolgozóknak, hogy csatlakozhassanak ehhez a
              céghez.
            </p>
          </div>
          <button
            type="button"
            onClick={handleCopyInviteCode}
            className="shrink-0 rounded-lg border border-zinc-700 bg-zinc-800 px-4 py-2 text-xs font-medium text-zinc-100 transition hover:bg-zinc-700"
          >
            Kód másolása
          </button>
        </div>
      )}

      {/* Taglista */}
      <div className="overflow-hidden rounded-xl border border-zinc-800 bg-zinc-900/50">
        <div className="border-b border-zinc-800 px-4 py-3">
          <h2 className="text-sm font-semibold text-zinc-200">
            Cégtagok ({members.length} fő)
          </h2>
        </div>

        <div className="divide-y divide-zinc-800/80">
          {members.map((member) => {
            const isSelf = member.userId === currentUserId;
            const isBusy = updatingUserId === member.userId;

            return (
              <div
                key={member.userId}
                className="flex flex-col justify-between gap-3 px-4 py-3.5 sm:flex-row sm:items-center"
              >
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-sm font-medium text-zinc-100">
                      {member.fullName}
                    </span>
                    {isSelf && (
                      <span className="rounded bg-zinc-800 px-1.5 py-0.5 text-[10px] text-zinc-400">
                        Te
                      </span>
                    )}
                    <span
                      className={`rounded-full px-2 py-0.5 text-[11px] font-medium ${
                        member.role === "Admin"
                          ? "border border-emerald-800/60 bg-emerald-950/50 text-emerald-300"
                          : "border border-zinc-700 bg-zinc-800 text-zinc-300"
                      }`}
                    >
                      {member.role === "Admin" ? "Admin" : "Dolgozó"}
                    </span>
                  </div>
                  <p className="mt-0.5 text-xs text-zinc-500">{member.email}</p>
                </div>

                <div className="flex items-center justify-end">
                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={() => handleToggleRole(member)}
                    className="rounded-lg border border-zinc-700 px-3 py-1.5 text-xs font-medium text-zinc-200 transition hover:bg-zinc-800 disabled:opacity-50"
                  >
                    {isBusy
                      ? "Mentés..."
                      : member.role === "Admin"
                        ? "Visszaminősítés dolgozóvá"
                        : "Előléptetés Adminná"}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}