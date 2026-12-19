"use client";

import { FormEvent, useState } from "react";
import { Check, Copy, KeyRound, Mail, UserPlus, Users } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/base/buttons/button";
import { addCompanyMemberByEmail, CompanyMember } from "@/lib/companies";

interface MembersPanelProps {
  companyId: number;
  inviteCode: string | null;
  currentUserId: number;
  members: CompanyMember[];
  onUpdated: () => Promise<void> | void;
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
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
  const [copied, setCopied] = useState(false);

  async function handleCopyInviteCode() {
    if (!inviteCode) return;
    try {
      await navigator.clipboard.writeText(inviteCode);
      setCopied(true);
      toast.success("Meghívókód vágólapra másolva.");
      setTimeout(() => setCopied(false), 2000);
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
      {/* Felső akciókártyák */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        {/* Dolgozó hozzáadása e-mail alapján */}
        <form
          onSubmit={handleAddMember}
          className={`rounded-2xl border border-slate-200/80 bg-white p-5 shadow-2xs ${
            inviteCode ? "lg:col-span-7" : "lg:col-span-12"
          }`}
        >
          <div className="flex items-center gap-2">
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#f3f7fb] text-[#4d77a8]">
              <UserPlus className="h-4 w-4" />
            </span>
            <div>
              <p className="text-sm font-semibold text-slate-900">
                Dolgozó hozzáadása e-mail alapján
              </p>
              <p className="text-xs text-slate-500">
                A dolgozónak előbb regisztrálnia kell a ShiftFlow-ba.
              </p>
            </div>
          </div>

          <div className="mt-4 flex flex-col gap-2.5 sm:flex-row">
            <div className="relative flex-1">
              <Mail className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="dolgozo@ceg.hu"
                className="w-full rounded-xl border border-slate-200 bg-[#f9fafc] py-2.5 pr-3.5 pl-10 text-sm text-slate-900 placeholder-slate-400 outline-none transition-all duration-200 hover:border-slate-300 focus:border-[#4d77a8] focus:bg-white focus:ring-4 focus:ring-[#4d77a8]/12"
              />
            </div>

            <Button
              type="submit"
              variant="primary"
              size="medium"
              disabled={isAdding}
              className="!h-[42px] !rounded-xl !bg-[#4d77a8] !px-4 !text-xs !font-medium !text-white shadow-xs hover:!bg-[#3e6491]"
            >
              {isAdding ? "Hozzáadás..." : "Hozzáadás"}
            </Button>
          </div>
        </form>

        {/* Meghívókód kártya (csak Vezető látja) */}
        {inviteCode && (
          <div className="flex flex-col justify-between rounded-2xl border border-[#d7e5f4] bg-[#f3f7fb] p-5 shadow-2xs lg:col-span-5">
            <div className="flex items-start justify-between gap-2">
              <div>
                <p className="flex items-center gap-1.5 text-xs font-semibold text-[#283b54]">
                  <KeyRound className="h-3.5 w-3.5 text-[#4d77a8]" />
                  Cég meghívókódja
                </p>
                <p className="mt-0.5 text-[11px] text-[#4d77a8]">
                  Önálló csatlakozáshoz oszd meg a csapattal.
                </p>
              </div>
            </div>

            <div className="mt-4 flex items-center justify-between gap-3 rounded-xl border border-[#cbdcef] bg-white px-3.5 py-2.5">
              <span className="font-mono text-lg font-semibold tracking-widest text-slate-900">
                {inviteCode}
              </span>
              <Button
                variant="secondary"
                size="small"
                onClick={handleCopyInviteCode}
                className="!h-8 !rounded-lg !border-slate-200 !bg-slate-50 !px-3 !text-xs !font-medium !text-slate-700 hover:!bg-slate-100"
              >
                <span className="inline-flex items-center gap-1.5">
                  {copied ? (
                    <>
                      <Check className="h-3.5 w-3.5 text-emerald-600" />
                      Másolva
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5" />
                      Másolás
                    </>
                  )}
                </span>
              </Button>
            </div>
          </div>
        )}
      </div>

      {/* Taglista */}
      <div className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-2xs">
        <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
          <h2 className="flex items-center gap-2 text-sm font-semibold text-slate-900">
            <Users className="h-4 w-4 text-[#4d77a8]" />
            Cégtagok
          </h2>
          <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-600">
            {members.length} fő
          </span>
        </div>

        <div className="divide-y divide-slate-100">
          {members.map((member) => (
            <div
              key={member.userId}
              className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5 transition-colors duration-200 hover:bg-[#f9fafc]"
            >
              <div className="flex items-center gap-3">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#e8f0f9] text-xs font-semibold text-[#345278]">
                  {getInitials(member.fullName)}
                </span>

                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-sm font-medium text-slate-900">
                      {member.fullName}
                    </span>
                    {member.userId === currentUserId && (
                      <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-medium text-slate-500">
                        Te
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-slate-500">{member.email}</p>
                </div>
              </div>

              <span
                className={`rounded-full border px-2.5 py-0.5 text-xs font-medium ${
                  member.role === "Manager"
                    ? "border-[#cbdcef] bg-[#f3f7fb] text-[#345278]"
                    : "border-slate-200 bg-slate-50 text-slate-600"
                }`}
              >
                {member.role === "Manager" ? "Vezető" : "Dolgozó"}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}