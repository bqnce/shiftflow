"use client";

import { FormEvent, useState } from "react";
import { toast } from "sonner";
import { addCompanyMemberByEmail, CompanyMember } from "@/lib/companies";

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
  const [email, setEmail] = useState("");
  const [isAdding, setIsAdding] = useState(false);

  async function handleCopyInviteCode() {
    if (!inviteCode) return;
    try {
      await navigator.clipboard.writeText(inviteCode);
      toast.success("Meghívókód vágólapra másolva.");
    } catch {
      toast.error("Nem sikerült másolni a kódot.");
    }
  }

  async function handleAddMember(e: FormEvent) {
    e.preventDefault();
    if (!email.trim()) return;

    setIsAdding(true);
    try {
      const added = await addCompanyMemberByEmail(companyId, email.trim());
      toast.success(`${added.fullName} hozzáadva a céghez (Dolgozó).`);
      setEmail("");
      await onUpdated();
    } catch (err) {
      toast.error(
        err instanceof Error
          ? err.message
          : "Nem sikerült hozzáadni a dolgozót."
      );
    } finally {
      setIsAdding(false);
    }
  }

  return (
    <div className="space-y-6">
      {/* Dolgozó hozzáadása e-mail alapján */}
      <form
        onSubmit={handleAddMember}
        className="rounded-xl border border-zinc-800 bg-zinc-900/60 p-5"
      >
        <p className="text-sm font-semibold text-zinc-100">
          Dolgozó hozzáadása e-mail alapján
        </p>
        <p className="mt-1 text-xs text-zinc-500">
          A dolgozónak előbb regisztrálnia kell a ShiftFlow-ba, utána itt
          közvetlenül felveheted a csapatodba.
        </p>
        <div className="mt-3 flex flex-col gap-2 sm:flex-row">
          <input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="dolgozo@ceg.hu"
            className="flex-1 rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm text-zinc-100 placeholder-zinc-600 outline-none focus:border-zinc-500"
          />
          <button
            type="submit"
            disabled={isAdding}
            className="rounded-lg bg-zinc-100 px-4 py-2 text-sm font-medium text-zinc-950 transition hover:bg-zinc-200 disabled:opacity-50"
          >
            {isAdding ? "Hozzáadás..." : "+ Hozzáadás"}
          </button>
        </div>
      </form>

      {/* Meghívókód kártya (csak Vezető látja) */}
      {inviteCode && (
        <div className="flex flex-col justify-between gap-4 rounded-xl border border-zinc-800 bg-zinc-900/60 p-5 sm:flex-row sm:items-center">
          <div>
            <p className="text-xs font-medium text-zinc-400">
              Cég meghívókódja (alternatív csatlakozás)
            </p>
            <p className="mt-1 font-mono text-xl font-semibold tracking-widest text-zinc-100">
              {inviteCode}
            </p>
            <p className="mt-1 text-xs text-zinc-500">
              Ezzel a kóddal a dolgozók önállóan is csatlakozhatnak a céghez.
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
          {members.map((member) => (
            <div
              key={member.userId}
              className="flex items-center justify-between gap-3 px-4 py-3.5"
            >
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-sm font-medium text-zinc-100">
                    {member.fullName}
                  </span>
                  {member.userId === currentUserId && (
                    <span className="rounded bg-zinc-800 px-1.5 py-0.5 text-[10px] text-zinc-400">
                      Te
                    </span>
                  )}
                  <span
                    className={`rounded-full px-2 py-0.5 text-[11px] font-medium ${
                      member.role === "Manager"
                        ? "border border-emerald-800/60 bg-emerald-950/50 text-emerald-300"
                        : "border border-zinc-700 bg-zinc-800 text-zinc-300"
                    }`}
                  >
                    {member.role === "Manager" ? "Vezető" : "Dolgozó"}
                  </span>
                </div>
                <p className="mt-0.5 text-xs text-zinc-500">{member.email}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}