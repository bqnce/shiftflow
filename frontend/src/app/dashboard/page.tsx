"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeftRight,
  BarChart3,
  Building2,
  CalendarClock,
  CalendarDays,
  CheckCircle2,
  Clock,
  KeyRound,
  LogOut,
  Menu,
  Plus,
  ShieldCheck,
  Tag,
  Trash2,
  UserCheck,
  Users,
  LayoutGrid,
  List,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/base/buttons/button";
import { useAuth } from "@/context/AuthContext";
import {
  CompanyMember,
  getCompanyMembers,
  UserCompany,
} from "@/lib/companies";
import {
  deleteShift,
  formatDeadline,
  formatShiftDate,
  formatTime,
  getAllShifts,
  getMyShifts,
  getShiftDurationHours,
  Shift,
} from "@/lib/shifts";
import {
  getApprovalListings,
  getMarketListings,
  getMyListings,
  ShiftListing,
} from "@/lib/listings";
import { Select, SelectItem } from "@/components/base/select/select";
import { CreateShiftModal } from "@/components/CreateShiftModal";
import { CompanyActionModal } from "@/components/CompanyActionModal";
import { MembersPanel } from "@/components/MembersPanel";
import { AdminPanel } from "@/components/AdminPanel";
import { CreateListingModal } from "@/components/CreateListingModal";
import { MarketplacePanel } from "@/components/MarketplacePanel";
import { ApprovalsPanel } from "@/components/ApprovalsPanel";
import { WeeklyCalendarView } from "@/components/WeeklyCalendarView";

type ViewMode = "all" | "my" | "market" | "approvals" | "members";
type ShiftFilter = "all" | "upcoming" | "listed" | "unassigned";

const WEEKDAY_LABELS = ["H", "K", "Sze", "Cs", "P", "Szo", "V"];

function getInitials(name: string | null | undefined): string {
  if (!name) return "?";
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

export default function DashboardPage() {
  const {
    user,
    activeCompany,
    isLoading,
    setActiveCompanyId,
    refreshUser,
    logout,
  } = useAuth();
  const router = useRouter();

  const isSystemAdmin = user?.isSystemAdmin ?? false;
  const isManager = activeCompany?.role === "Manager";
  const activeCompanyId = activeCompany?.companyId ?? null;
  const activeCompanyRole = activeCompany?.role ?? null;

  const [showAdminPanel, setShowAdminPanel] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [viewMode, setViewMode] = useState<ViewMode>("my");
  const [shiftFilter, setShiftFilter] = useState<ShiftFilter>("all");
  const [displayMode, setDisplayMode] = useState<"calendar" | "list">("calendar");
  const [createDefaultDate, setCreateDefaultDate] = useState<string | undefined>(
    undefined
  );

  const [shifts, setShifts] = useState<Shift[]>([]);
  const [members, setMembers] = useState<CompanyMember[]>([]);
  const [marketListings, setMarketListings] = useState<ShiftListing[]>([]);
  const [myListings, setMyListings] = useState<ShiftListing[]>([]);
  const [approvalListings, setApprovalListings] = useState<ShiftListing[]>([]);
  const [isFetching, setIsFetching] = useState(false);

  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showJoinModal, setShowJoinModal] = useState(false);
  const [listingShift, setListingShift] = useState<Shift | null>(null);
  const [now, setNow] = useState<number | null>(null);

  useEffect(() => {
    setNow(Date.now());
  }, []);

  useEffect(() => {
    if (!isLoading && !user) {
      router.replace("/login");
    }
  }, [user, isLoading, router]);

  useEffect(() => {
    if (user?.isSystemAdmin && !activeCompany) {
      setShowAdminPanel(true);
    }
  }, [user?.isSystemAdmin, activeCompany]);

  useEffect(() => {
    if (!activeCompanyId || !activeCompanyRole) return;
    setViewMode(activeCompanyRole === "Manager" ? "all" : "my");
    setShiftFilter("all");
  }, [activeCompanyId, activeCompanyRole]);

  const loadData = useCallback(async () => {
    if (!user || !activeCompany || showAdminPanel) {
      setShifts([]);
      setMembers([]);
      setMarketListings([]);
      setMyListings([]);
      setApprovalListings([]);
      return;
    }

    setIsFetching(true);
    try {
      const companyId = activeCompany.companyId;
      const manager = activeCompany.role === "Manager";

      const tasks: Promise<void>[] = [];

      if (viewMode === "all" || viewMode === "my") {
        tasks.push(
          (manager && viewMode === "all"
            ? getAllShifts(companyId)
            : getMyShifts(companyId)
          ).then((data) => {
            setShifts(data);
            setNow(Date.now());
          })
        );
      }

      // A műszakbörze számlálója mindig élő legyen az oldalsávon és a KPI-ban
      tasks.push(getMarketListings(companyId).then(setMarketListings));

      if (viewMode === "market") {
        tasks.push(getMyListings(companyId).then(setMyListings));
      }

      if (manager) {
        tasks.push(getCompanyMembers(companyId).then(setMembers));
        tasks.push(getApprovalListings(companyId).then(setApprovalListings));
      } else {
        setMembers([]);
        setApprovalListings([]);
      }

      await Promise.all(tasks);
    } catch (err) {
      toast.error(
        err instanceof Error
          ? err.message
          : "Nem sikerült betölteni a cég adatait."
      );
    } finally {
      setIsFetching(false);
    }
  }, [user, activeCompany, viewMode, showAdminPanel]);

  useEffect(() => {
    if (user && activeCompany && !showAdminPanel) {
      loadData();
    }
  }, [user, activeCompany, showAdminPanel, loadData]);

  async function handleCompanyJoined(company: UserCompany) {
    await refreshUser();
    setActiveCompanyId(company.companyId);
    setShowAdminPanel(false);
  }

  async function handleDelete(shift: Shift) {
    if (!activeCompany) return;
    const confirmed = window.confirm(
      `Biztosan törlöd ezt a műszakot? (${shift.position}, ${formatShiftDate(shift.startTime).fullDate})`
    );
    if (!confirmed) return;

    try {
      await deleteShift(activeCompany.companyId, shift.id);
      toast.success("Műszak törölve.");
      await loadData();
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Nem sikerült törölni a műszakot."
      );
    }
  }

  const pendingApprovalsCount = useMemo(
    () =>
      approvalListings.filter((l) => l.status === "PendingApproval").length,
    [approvalListings]
  );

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
    const listedCount = shifts.filter((s) => s.hasActiveListing).length;
    const avgHours =
      shifts.length > 0
        ? Math.round((totalHours / shifts.length) * 10) / 10
        : 0;

    return {
      totalCount: shifts.length,
      upcomingCount: upcoming.length,
      totalHours: Math.round(totalHours * 10) / 10,
      avgHours,
      nextShift: upcoming[0] ?? null,
      upcomingQueue: upcoming.slice(0, 5),
      unassignedCount,
      listedCount,
    };
  }, [shifts, now]);

  // Heti óraszám-eloszlás a betöltött műszakok alapján (H–V)
  const weeklyDistribution = useMemo(() => {
    const buckets = WEEKDAY_LABELS.map((label) => ({
      label,
      assignedHours: 0,
      unassignedHours: 0,
      count: 0,
    }));

    for (const shift of shifts) {
      const jsDay = new Date(shift.startTime).getDay(); // 0=V, 1=H...
      const index = jsDay === 0 ? 6 : jsDay - 1;
      const hours = getShiftDurationHours(shift.startTime, shift.endTime);
      buckets[index].count += 1;
      if (shift.userId === null) {
        buckets[index].unassignedHours += hours;
      } else {
        buckets[index].assignedHours += hours;
      }
    }

    const maxHours = Math.max(
      ...buckets.map((b) => b.assignedHours + b.unassignedHours),
      1
    );

    const todayIndex =
      now === null ? -1 : (new Date(now).getDay() + 6) % 7;

    return { buckets, maxHours, todayIndex };
  }, [shifts, now]);

  const filteredShifts = useMemo(() => {
    return shifts.filter((s) => {
      if (shiftFilter === "upcoming") {
        return now === null ? true : new Date(s.endTime).getTime() >= now;
      }
      if (shiftFilter === "listed") {
        return s.hasActiveListing;
      }
      if (shiftFilter === "unassigned") {
        return s.userId === null;
      }
      return true;
    });
  }, [shifts, shiftFilter, now]);

  const todayFormatted = useMemo(() => {
    if (now === null) return "";
    return new Date(now).toLocaleDateString("hu-HU", {
      year: "numeric",
      month: "short",
      day: "numeric",
      weekday: "long",
    });
  }, [now]);

  if (isLoading || !user) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#f7f8fa] text-sm text-slate-500">
        Betöltés...
      </main>
    );
  }

  const pageTitle = showAdminPanel
    ? "Rendszer-Adminisztráció"
    : !activeCompany
      ? "Üdvözöl a ShiftFlow"
      : viewMode === "members"
        ? "Csapat és tagfelvétel"
        : viewMode === "market"
          ? "Műszakbörze"
          : viewMode === "approvals"
            ? "Vezetői jóváhagyások"
            : isManager && viewMode === "all"
              ? "Csapatbeosztás"
              : "Saját műszakjaim";

  function selectNav(mode: ViewMode) {
    setShowAdminPanel(false);
    setViewMode(mode);
    setMobileMenuOpen(false);
  }

  const sidebarContent = (
    <div className="flex h-full flex-col justify-between bg-white">
      <div className="p-4">
        {/* Márka + mobil bezárás */}
        <div className="flex items-center justify-between px-1 pb-4">
          <Link
            href="/"
            className="group flex items-center gap-2.5 transition-opacity duration-200 hover:opacity-90"
          >
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#4d77a8] text-white shadow-xs transition-transform duration-200 group-hover:scale-105">
              <CalendarClock className="h-4 w-4" />
            </span>
            <span className="text-sm font-semibold tracking-tight text-slate-900">
              ShiftFlow
            </span>
          </Link>

          <button
            type="button"
            onClick={() => setMobileMenuOpen(false)}
            aria-label="Menü bezárása"
            className="rounded-lg p-1.5 text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700 lg:hidden"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Cégválasztó (BoardUI Select) */}
        {user.companies.length > 0 && activeCompany && (
          <div className="mb-5 px-1">
            <p className="mb-1.5 flex items-center gap-1.5 px-1.5 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
              <Building2 className="h-3 w-3 text-[#4d77a8]" />
              Aktív cég
            </p>
            <Select
              aria-label="Aktív cég kiválasztása"
              selectedKey={String(activeCompany.companyId)}
              onSelectionChange={(key) => {
                if (key === null) return;
                setActiveCompanyId(Number(key));
                setShowAdminPanel(false);
                setMobileMenuOpen(false);
              }}
              className="w-full"
            >
              {user.companies.map((c) => {
                const roleLabel = c.role === "Manager" ? "Vezető" : "Dolgozó";
                return (
                  <SelectItem
                    key={c.companyId}
                    id={String(c.companyId)}
                    textValue={`${c.companyName} (${roleLabel})`}
                  >
                    <span className="truncate">{c.companyName}</span>
                    <span
                      className={`shrink-0 rounded-full px-1.5 py-0.5 text-[10px] font-medium ${c.role === "Manager"
                        ? "bg-[#e8f0f9] text-[#345278]"
                        : "bg-slate-100 text-slate-600"
                        }`}
                    >
                      {roleLabel}
                    </span>
                  </SelectItem>
                );
              })}
            </Select>
          </div>
        )}

        {/* Munkaterület navigáció */}
        {activeCompany && (
          <div>
            <p className="mb-2 px-2.5 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
              Munkaterület
            </p>
            <nav className="space-y-1">
              {isManager && (
                <button
                  type="button"
                  onClick={() => selectNav("all")}
                  className={`flex w-full cursor-pointer items-center justify-between rounded-xl px-3 py-2 text-xs font-medium transition-all duration-200 ease-out ${!showAdminPanel && viewMode === "all"
                    ? "bg-[#e8f0f9] text-[#283b54]"
                    : "text-slate-600 hover:bg-slate-100/80 hover:text-slate-900"
                    }`}
                >
                  <span className="flex items-center gap-2.5">
                    <CalendarDays
                      className={`h-4 w-4 ${!showAdminPanel && viewMode === "all"
                        ? "text-[#4d77a8]"
                        : "text-slate-400"
                        }`}
                    />
                    Csapatbeosztás
                  </span>
                </button>
              )}

              <button
                type="button"
                onClick={() => selectNav("my")}
                className={`flex w-full cursor-pointer items-center justify-between rounded-xl px-3 py-2 text-xs font-medium transition-all duration-200 ease-out ${!showAdminPanel && viewMode === "my"
                  ? "bg-[#e8f0f9] text-[#283b54]"
                  : "text-slate-600 hover:bg-slate-100/80 hover:text-slate-900"
                  }`}
              >
                <span className="flex items-center gap-2.5">
                  <UserCheck
                    className={`h-4 w-4 ${!showAdminPanel && viewMode === "my"
                      ? "text-[#4d77a8]"
                      : "text-slate-400"
                      }`}
                  />
                  Saját műszakjaim
                </span>
              </button>

              <button
                type="button"
                onClick={() => selectNav("market")}
                className={`flex w-full cursor-pointer items-center justify-between rounded-xl px-3 py-2 text-xs font-medium transition-all duration-200 ease-out ${!showAdminPanel && viewMode === "market"
                  ? "bg-[#e8f0f9] text-[#283b54]"
                  : "text-slate-600 hover:bg-slate-100/80 hover:text-slate-900"
                  }`}
              >
                <span className="flex items-center gap-2.5">
                  <ArrowLeftRight
                    className={`h-4 w-4 ${!showAdminPanel && viewMode === "market"
                      ? "text-[#4d77a8]"
                      : "text-slate-400"
                      }`}
                  />
                  Műszakbörze
                </span>
                {marketListings.length > 0 && (
                  <span className="rounded-full bg-[#e8f0f9] px-2 py-0.5 text-[10px] font-semibold text-[#345278]">
                    {marketListings.length}
                  </span>
                )}
              </button>

              {isManager && (
                <>
                  <button
                    type="button"
                    onClick={() => selectNav("approvals")}
                    className={`flex w-full cursor-pointer items-center justify-between rounded-xl px-3 py-2 text-xs font-medium transition-all duration-200 ease-out ${!showAdminPanel && viewMode === "approvals"
                      ? "bg-[#e8f0f9] text-[#283b54]"
                      : "text-slate-600 hover:bg-slate-100/80 hover:text-slate-900"
                      }`}
                  >
                    <span className="flex items-center gap-2.5">
                      <CheckCircle2
                        className={`h-4 w-4 ${!showAdminPanel && viewMode === "approvals"
                          ? "text-[#4d77a8]"
                          : "text-slate-400"
                          }`}
                      />
                      Jóváhagyások
                    </span>
                    {pendingApprovalsCount > 0 && (
                      <span className="rounded-full bg-[#4d77a8] px-2 py-0.5 text-[10px] font-semibold text-white">
                        {pendingApprovalsCount}
                      </span>
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={() => selectNav("members")}
                    className={`flex w-full cursor-pointer items-center justify-between rounded-xl px-3 py-2 text-xs font-medium transition-all duration-200 ease-out ${!showAdminPanel && viewMode === "members"
                      ? "bg-[#e8f0f9] text-[#283b54]"
                      : "text-slate-600 hover:bg-slate-100/80 hover:text-slate-900"
                      }`}
                  >
                    <span className="flex items-center gap-2.5">
                      <Users
                        className={`h-4 w-4 ${!showAdminPanel && viewMode === "members"
                          ? "text-[#4d77a8]"
                          : "text-slate-400"
                          }`}
                      />
                      Csapat
                    </span>
                    <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-slate-600">
                      {members.length}
                    </span>
                  </button>
                </>
              )}
            </nav>
          </div>
        )}

        {/* Kezelés szekció */}
        <div className="mt-6">
          <p className="mb-2 px-2.5 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
            Kezelés
          </p>
          <div className="space-y-1">
            {isSystemAdmin && (
              <button
                type="button"
                onClick={() => {
                  setShowAdminPanel(true);
                  setMobileMenuOpen(false);
                }}
                className={`flex w-full cursor-pointer items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-medium transition-all duration-200 ease-out ${showAdminPanel
                  ? "bg-[#e8f0f9] text-[#283b54]"
                  : "text-slate-600 hover:bg-slate-100/80 hover:text-slate-900"
                  }`}
              >
                <ShieldCheck
                  className={`h-4 w-4 ${showAdminPanel ? "text-[#4d77a8]" : "text-slate-400"
                    }`}
                />
                Admin panel
              </button>
            )}

            {!isSystemAdmin && (
              <button
                type="button"
                onClick={() => {
                  setShowJoinModal(true);
                  setMobileMenuOpen(false);
                }}
                className="flex w-full cursor-pointer items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-medium text-slate-600 transition-all duration-200 ease-out hover:bg-slate-100/80 hover:text-slate-900"
              >
                <KeyRound className="h-4 w-4 text-slate-400" />
                Csatlakozás kóddal
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Oldalsáv alja: 14:00 szabály widget + profil */}
      <div className="space-y-3 border-t border-slate-100 p-4">
        <div className="rounded-xl border border-[#d7e5f4] bg-[#f3f7fb] p-3">
          <div className="flex items-center gap-2 text-xs font-semibold text-[#283b54]">
            <Clock className="h-3.5 w-3.5 text-[#4d77a8]" />
            14:00 leadási zárás
          </div>
          <p className="mt-1 text-[11px] leading-relaxed text-[#4d77a8]">
            Műszakcsere előző munkanap 14:00-ig (hétvégére péntek 14:00).
          </p>
        </div>

        <div className="flex items-center justify-between gap-2 rounded-xl border border-slate-200/80 bg-[#f9fafc] p-2.5">
          <div className="flex min-w-0 items-center gap-2.5">
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#4d77a8] text-xs font-semibold text-white">
              {getInitials(user.fullName)}
            </span>
            <div className="min-w-0">
              <p className="truncate text-xs font-semibold text-slate-900">
                {user.fullName}
              </p>
              <p className="truncate text-[11px] text-slate-500">
                {user.email}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              logout();
              router.replace("/login");
            }}
            title="Kijelentkezés"
            aria-label="Kijelentkezés"
            className="shrink-0 cursor-pointer rounded-lg p-1.5 text-slate-400 transition-colors duration-200 hover:bg-red-50 hover:text-red-600"
          >
            <LogOut className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-[#f7f8fa] text-slate-900">
      {/* Asztali bal oldalsáv */}
      <aside className="hidden w-64 shrink-0 border-r border-slate-200/80 bg-white lg:fixed lg:inset-y-0 lg:left-0 lg:block">
        {sidebarContent}
      </aside>

      {/* Mobilos fiók oldalsáv */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            onClick={() => setMobileMenuOpen(false)}
            className="fixed inset-0 bg-slate-900/30 backdrop-blur-xs"
          />
          <aside className="relative z-10 w-72 max-w-[85vw] border-r border-slate-200 bg-white shadow-xl">
            {sidebarContent}
          </aside>
        </div>
      )}

      {/* Jobb oldali fő tartalom */}
      <div className="flex min-w-0 flex-1 flex-col lg:pl-64">
        {/* Felső fejléc sáv breadcrumb-bal */}
        <header className="sticky top-0 z-30 border-b border-slate-200/80 bg-white/90 backdrop-blur-md">
          <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-3 px-4 sm:px-6">
            <div className="flex min-w-0 items-center gap-3">
              <button
                type="button"
                onClick={() => setMobileMenuOpen(true)}
                aria-label="Menü megnyitása"
                className="rounded-lg border border-slate-200 bg-white p-2 text-slate-600 transition-colors hover:bg-slate-50 lg:hidden"
              >
                <Menu className="h-4 w-4" />
              </button>

              <nav
                aria-label="Breadcrumb"
                className="flex min-w-0 items-center gap-2 text-xs sm:text-sm"
              >
                {isSystemAdmin && showAdminPanel ? (
                  <>
                    <ShieldCheck className="h-4 w-4 shrink-0 text-[#4d77a8]" />
                    <span className="hidden truncate text-slate-500 sm:inline">
                      ShiftFlow
                    </span>
                    <span className="hidden text-slate-300 sm:inline">/</span>
                    <h1 className="truncate font-semibold tracking-tight text-slate-950">
                      {pageTitle}
                    </h1>
                  </>
                ) : activeCompany ? (
                  <>
                    <Building2 className="h-4 w-4 shrink-0 text-[#4d77a8]" />
                    <button
                      type="button"
                      onClick={() => selectNav(isManager ? "all" : "my")}
                      className="hidden max-w-[180px] cursor-pointer truncate text-slate-500 transition-colors duration-200 hover:text-slate-900 sm:inline"
                    >
                      {activeCompany.companyName}
                    </button>
                    <span className="hidden text-slate-300 sm:inline">/</span>
                    <h1 className="truncate font-semibold tracking-tight text-slate-950">
                      {pageTitle}
                    </h1>
                    <span
                      className={`hidden shrink-0 rounded-full border px-2.5 py-0.5 text-[11px] font-medium sm:inline-flex ${
                        isManager
                          ? "border-[#cbdcef] bg-[#f3f7fb] text-[#345278]"
                          : "border-slate-200 bg-slate-50 text-slate-600"
                      }`}
                    >
                      {isManager ? "Vezető" : "Dolgozó"}
                    </span>
                  </>
                ) : (
                  <>
                    <CalendarClock className="h-4 w-4 shrink-0 text-[#4d77a8]" />
                    <span className="hidden text-slate-500 sm:inline">
                      ShiftFlow
                    </span>
                    <span className="hidden text-slate-300 sm:inline">/</span>
                    <h1 className="truncate font-semibold tracking-tight text-slate-950">
                      {pageTitle}
                    </h1>
                  </>
                )}
              </nav>
            </div>

            <div className="flex shrink-0 items-center gap-3">
              {todayFormatted && (
                <span className="hidden text-xs capitalize text-slate-400 md:inline">
                  {todayFormatted}
                </span>
              )}

              {isManager &&
                !showAdminPanel &&
                activeCompany &&
                (viewMode === "all" || viewMode === "my") && (
                  <Button
                    variant="primary"
                    size="small"
                    onClick={() => {
                      setCreateDefaultDate(undefined);
                      setShowCreateModal(true);
                    }}
                    className="!h-9 !rounded-xl !bg-[#4d77a8] !px-3.5 !text-xs !font-medium !text-white shadow-xs transition-all duration-200 ease-out hover:!bg-[#3e6491]"
                  >
                    <span className="inline-flex items-center gap-1.5">
                      <Plus className="h-3.5 w-3.5" />
                      Új műszak
                    </span>
                  </Button>
                )}
            </div>
          </div>
        </header>

        {/* Fő tartalmi terület */}
        <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 sm:px-6 sm:py-8">
          {isSystemAdmin && showAdminPanel ? (
            <AdminPanel onChanged={refreshUser} />
          ) : !activeCompany ? (
            <section className="mx-auto mt-10 max-w-xl rounded-3xl border border-slate-200/85 bg-white p-8 text-center shadow-xs sm:p-10">
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-[#f3f7fb] text-[#4d77a8]">
                <Building2 className="h-6 w-6" />
              </div>
              <h2 className="mt-4 text-xl font-semibold tracking-tight text-slate-950">
                Üdv a ShiftFlow-ban, {user.fullName}!
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-slate-500">
                Még nem tartozol egyetlen céghez sem. Add meg a cégvezetődnek a
                regisztrált e-mail címedet (
                <span className="font-mono font-medium text-slate-800">
                  {user.email}
                </span>
                ), hogy felvegyen a csapatba, vagy csatlakozz meghívókóddal.
              </p>
              <div className="mt-6 flex justify-center">
                <Button
                  variant="primary"
                  size="medium"
                  onClick={() => setShowJoinModal(true)}
                  className="!h-10 !rounded-xl !bg-[#4d77a8] !px-5 !text-sm !font-medium !text-white hover:!bg-[#3e6491]"
                >
                  Csatlakozás meghívókóddal
                </Button>
              </div>
            </section>
          ) : viewMode === "members" && isManager ? (
            <MembersPanel
              companyId={activeCompany.companyId}
              inviteCode={activeCompany.inviteCode}
              currentUserId={user.id}
              members={members}
              onUpdated={loadData}
            />
          ) : viewMode === "market" ? (
            <MarketplacePanel
              companyId={activeCompany.companyId}
              currentUserId={user.id}
              marketListings={marketListings}
              myListings={myListings}
              isLoading={isFetching}
              onChanged={loadData}
            />
          ) : viewMode === "approvals" && isManager ? (
            <ApprovalsPanel
              companyId={activeCompany.companyId}
              listings={approvalListings}
              isLoading={isFetching}
              onReviewed={loadData}
            />
          ) : (
            <div className="space-y-6">
              {/* 1. sor: 4 KPI kártya (Clinora-stílus) */}
              <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
                <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-2xs transition-all duration-200 hover:border-[#cbdcef]">
                  <div className="flex items-center gap-2 text-xs font-medium text-slate-500">
                    <CalendarDays className="h-4 w-4 text-[#4d77a8]" />
                    Listázott műszakok
                  </div>
                  <p className="mt-3 text-2xl font-semibold tracking-tight text-slate-950">
                    {stats.totalCount} db
                  </p>
                  <p className="mt-1 text-xs text-slate-500">
                    {stats.upcomingCount} közelgő műszak
                  </p>
                </div>

                <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-2xs transition-all duration-200 hover:border-[#cbdcef]">
                  <div className="flex items-center gap-2 text-xs font-medium text-slate-500">
                    <Clock className="h-4 w-4 text-[#4d77a8]" />
                    Tervezett óraszám
                  </div>
                  <p className="mt-3 text-2xl font-semibold tracking-tight text-slate-950">
                    {stats.totalHours} óra
                  </p>
                  <p className="mt-1 text-xs text-slate-500">
                    Átlag: {stats.avgHours} óra / műszak
                  </p>
                </div>

                <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-2xs transition-all duration-200 hover:border-[#cbdcef]">
                  {isManager && viewMode === "all" ? (
                    <>
                      <div className="flex items-center gap-2 text-xs font-medium text-slate-500">
                        <Users className="h-4 w-4 text-[#4d77a8]" />
                        Gazdátlan műszakok
                      </div>
                      <p
                        className={`mt-3 text-2xl font-semibold tracking-tight ${stats.unassignedCount > 0
                          ? "text-amber-600"
                          : "text-slate-950"
                          }`}
                      >
                        {stats.unassignedCount} db
                      </p>
                      <p className="mt-1 text-xs text-slate-500">
                        {stats.listedCount} műszak eladás alatt
                      </p>
                    </>
                  ) : (
                    <>
                      <div className="flex items-center gap-2 text-xs font-medium text-slate-500">
                        <CalendarClock className="h-4 w-4 text-[#4d77a8]" />
                        Következő műszak
                      </div>
                      <p className="mt-3 text-base font-semibold tracking-tight text-slate-950">
                        {stats.nextShift
                          ? formatShiftDate(stats.nextShift.startTime).fullDate
                          : "Nincs közelgő"}
                      </p>
                      <p className="mt-1 text-xs text-slate-500">
                        {stats.nextShift
                          ? `${formatTime(stats.nextShift.startTime)} – ${formatTime(stats.nextShift.endTime)} · ${stats.nextShift.position}`
                          : "Jelenleg szabad a beosztásod"}
                      </p>
                    </>
                  )}
                </div>

                {isManager ? (
                  <button
                    type="button"
                    onClick={() => selectNav("approvals")}
                    className="cursor-pointer rounded-2xl border border-slate-200/80 bg-white p-5 text-left shadow-2xs transition-all duration-200 hover:-translate-y-0.5 hover:border-[#cbdcef] hover:shadow-sm"
                  >
                    <div className="flex items-center justify-between text-xs font-medium text-slate-500">
                      <span className="flex items-center gap-2">
                        <CheckCircle2 className="h-4 w-4 text-[#4d77a8]" />
                        Függő jóváhagyás
                      </span>
                      <span className="text-[11px] text-[#4d77a8]">
                        Megnyitás →
                      </span>
                    </div>
                    <p
                      className={`mt-3 text-2xl font-semibold tracking-tight ${pendingApprovalsCount > 0
                        ? "text-[#4d77a8]"
                        : "text-slate-950"
                        }`}
                    >
                      {pendingApprovalsCount} db
                    </p>
                    <p className="mt-1 text-xs text-slate-500">
                      {marketListings.length} nyitott hirdetés a börzén
                    </p>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => selectNav("market")}
                    className="cursor-pointer rounded-2xl border border-slate-200/80 bg-white p-5 text-left shadow-2xs transition-all duration-200 hover:-translate-y-0.5 hover:border-[#cbdcef] hover:shadow-sm"
                  >
                    <div className="flex items-center justify-between text-xs font-medium text-slate-500">
                      <span className="flex items-center gap-2">
                        <ArrowLeftRight className="h-4 w-4 text-[#4d77a8]" />
                        Műszakbörze
                      </span>
                      <span className="text-[11px] text-[#4d77a8]">
                        Böngészés →
                      </span>
                    </div>
                    <p className="mt-3 text-2xl font-semibold tracking-tight text-[#4d77a8]">
                      {marketListings.length} db
                    </p>
                    <p className="mt-1 text-xs text-slate-500">
                      Elvihető műszak a cégnél
                    </p>
                  </button>
                )}
              </section>

              {/* 2. sor: Heti óraszám-eloszlás grafikon + Közelgő sor (Clinora középső blokk) */}
              {shifts.length > 0 && (
                <section className="grid grid-cols-1 gap-4 lg:grid-cols-12">
                  {/* Heti óraszám-eloszlás */}
                  <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-2xs lg:col-span-7">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <h2 className="flex items-center gap-2 text-sm font-semibold text-slate-900">
                          <BarChart3 className="h-4 w-4 text-[#4d77a8]" />
                          Heti óraszám eloszlás
                        </h2>
                        <p className="mt-0.5 text-xs text-slate-500">
                          Napok szerinti bontás a betöltött műszakok alapján
                        </p>
                      </div>
                      <div className="flex items-center gap-3 text-[11px] text-slate-500">
                        <span className="inline-flex items-center gap-1.5">
                          <span className="h-2 w-2 rounded-full bg-[#4d77a8]" />
                          Kiosztott
                        </span>
                        <span className="inline-flex items-center gap-1.5">
                          <span className="h-2 w-2 rounded-full bg-[#cbdcef]" />
                          Gazdátlan
                        </span>
                      </div>
                    </div>

                    <div className="mt-6 grid h-44 grid-cols-7 items-end gap-2 sm:gap-3">
                      {weeklyDistribution.buckets.map((bucket, idx) => {
                        const total =
                          bucket.assignedHours + bucket.unassignedHours;
                        const assignedPct =
                          (bucket.assignedHours /
                            weeklyDistribution.maxHours) *
                          100;
                        const unassignedPct =
                          (bucket.unassignedHours /
                            weeklyDistribution.maxHours) *
                          100;
                        const isToday = idx === weeklyDistribution.todayIndex;

                        return (
                          <div
                            key={bucket.label}
                            className="group flex h-full flex-col items-center justify-end gap-2"
                          >
                            <span className="text-[11px] font-medium text-slate-400 transition-colors group-hover:text-slate-800">
                              {total > 0 ? `${Math.round(total * 10) / 10}ó` : ""}
                            </span>
                            <div className="flex h-28 w-full max-w-[34px] flex-col justify-end overflow-hidden rounded-lg bg-slate-100/80">
                              {bucket.unassignedHours > 0 && (
                                <div
                                  style={{ height: `${unassignedPct}%` }}
                                  title={`Gazdátlan: ${bucket.unassignedHours} óra`}
                                  className="w-full bg-[#cbdcef] transition-all duration-300 ease-out"
                                />
                              )}
                              {bucket.assignedHours > 0 && (
                                <div
                                  style={{ height: `${assignedPct}%` }}
                                  title={`Kiosztott: ${bucket.assignedHours} óra (${bucket.count} db)`}
                                  className={`w-full transition-all duration-300 ease-out ${isToday
                                    ? "bg-[#345278]"
                                    : "bg-[#4d77a8] group-hover:bg-[#3e6491]"
                                    }`}
                                />
                              )}
                            </div>
                            <span
                              className={`text-xs ${isToday
                                ? "font-semibold text-[#345278]"
                                : "text-slate-500"
                                }`}
                            >
                              {bucket.label}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  {/* Közelgő műszakok sáv (Clinora "Live queue" stílus) */}
                  <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-2xs lg:col-span-5">
                    <div className="flex items-center justify-between">
                      <div>
                        <h2 className="text-sm font-semibold text-slate-900">
                          Közelgő sorrend
                        </h2>
                        <p className="mt-0.5 text-xs text-slate-500">
                          A következő {stats.upcomingQueue.length} aktív műszak
                        </p>
                      </div>
                      <span className="rounded-full bg-[#f3f7fb] px-2.5 py-0.5 text-[11px] font-medium text-[#345278]">
                        {stats.upcomingCount} aktív
                      </span>
                    </div>

                    {stats.upcomingQueue.length === 0 ? (
                      <div className="mt-6 rounded-xl border border-dashed border-slate-200 p-6 text-center text-xs text-slate-400">
                        Nincs közelgő műszak ebben a nézetben.
                      </div>
                    ) : (
                      <div className="mt-4 divide-y divide-slate-100">
                        {stats.upcomingQueue.map((shift) => {
                          const d = formatShiftDate(shift.startTime);
                          return (
                            <div
                              key={shift.id}
                              className="flex items-center justify-between gap-3 py-2.5 first:pt-0 last:pb-0"
                            >
                              <div className="flex min-w-0 items-center gap-2.5">
                                <span className="w-11 shrink-0 font-mono text-xs font-semibold text-slate-700">
                                  {formatTime(shift.startTime)}
                                </span>
                                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#e8f0f9] text-[10px] font-semibold text-[#345278]">
                                  {getInitials(shift.userFullName)}
                                </span>
                                <div className="min-w-0">
                                  <p className="truncate text-xs font-medium text-slate-900">
                                    {shift.userFullName ?? "Gazdátlan műszak"}
                                  </p>
                                  <p className="truncate text-[11px] text-slate-500">
                                    {d.monthShort} {d.dayNum}. · {shift.position}
                                  </p>
                                </div>
                              </div>

                              <span
                                className={`shrink-0 rounded-full border px-2 py-0.5 text-[10px] font-medium ${shift.hasActiveListing
                                  ? "border-amber-200 bg-amber-50 text-amber-700"
                                  : shift.userFullName
                                    ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                                    : "border-slate-200 bg-slate-50 text-slate-600"
                                  }`}
                              >
                                {shift.hasActiveListing
                                  ? "Eladás alatt"
                                  : shift.userFullName
                                    ? "Beosztva"
                                    : "Szabad"}
                              </span>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                </section>
              )}

              {/* 3. sor: Teljes műszaklista szűrőkkel */}
              <section className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-2xs">
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-5 py-4">
                  <div>
                    <h2 className="text-sm font-semibold text-slate-900">
                      {isManager && viewMode === "all"
                        ? "Teljes csapatbeosztás"
                        : "Saját műszakok listája"}
                    </h2>
                    <p className="mt-0.5 text-xs text-slate-500">
                      {filteredShifts.length} megjelenített műszak
                    </p>
                  </div>

                  {/* Valós kliensoldali szűrőgombok */}
                  <div className="flex flex-wrap items-center gap-2">
                    {/* Naptár / Lista váltó */}
                    <div className="inline-flex items-center gap-1 rounded-xl border border-slate-200/80 bg-[#f7f8fa] p-1 text-xs">
                      <button
                        type="button"
                        onClick={() => setDisplayMode("calendar")}
                        className={`inline-flex cursor-pointer items-center gap-1.5 rounded-lg px-2.5 py-1 font-medium transition-all duration-200 ${displayMode === "calendar"
                          ? "bg-white text-slate-900 shadow-2xs"
                          : "text-slate-500 hover:text-slate-800"
                          }`}
                      >
                        <LayoutGrid className="h-3.5 w-3.5 text-[#4d77a8]" />
                        Naptár
                      </button>
                      <button
                        type="button"
                        onClick={() => setDisplayMode("list")}
                        className={`inline-flex cursor-pointer items-center gap-1.5 rounded-lg px-2.5 py-1 font-medium transition-all duration-200 ${displayMode === "list"
                          ? "bg-white text-slate-900 shadow-2xs"
                          : "text-slate-500 hover:text-slate-800"
                          }`}
                      >
                        <List className="h-3.5 w-3.5 text-[#4d77a8]" />
                        Lista
                      </button>
                    </div>

                    {/* Valós kliensoldali szűrőgombok */}
                    <div className="inline-flex flex-wrap items-center gap-1 rounded-xl border border-slate-200/80 bg-[#f7f8fa] p-1 text-xs">
                      {/* ...a meglévő 4 szűrőgomb változatlanul marad... */}
                    </div>
                  </div>
                </div>

                {isFetching ? (
                  <div className="p-10 text-center text-sm text-slate-400">
                    Beosztás betöltése...
                  </div>
                ) : displayMode === "calendar" ? (
                  <WeeklyCalendarView
                    shifts={filteredShifts}
                    currentUserId={user.id}
                    isManager={isManager}
                    now={now}
                    onListForSale={(shift) => setListingShift(shift)}
                    onDelete={handleDelete}
                    onQuickCreate={
                      isManager
                        ? (dateStr) => {
                          setCreateDefaultDate(dateStr);
                          setShowCreateModal(true);
                        }
                        : undefined
                    }
                  />
                ) : filteredShifts.length === 0 ? (
                  <div className="p-12 text-center">
                    <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-2xl bg-[#f3f7fb] text-[#4d77a8]">
                      <CalendarDays className="h-5 w-5" />
                    </div>
                    <p className="mt-3 text-sm font-medium text-slate-800">
                      Nincs a szűrésnek megfelelő műszak.
                    </p>
                    <p className="mt-1 text-xs text-slate-500">
                      {isManager && shiftFilter === "all"
                        ? "Kattints a felső „+ Új műszak” gombra az első beosztás létrehozásához."
                        : "Válts szűrőt, vagy nézz szét a Műszakbörzén."}
                    </p>
                  </div>
                ) : (
                  <div className="divide-y divide-slate-100">
                    {filteredShifts.map((shift) => {
                      const dateInfo = formatShiftDate(shift.startTime);
                      const hours = getShiftDurationHours(
                        shift.startTime,
                        shift.endTime
                      );
                      const isMine = shift.userId === user.id;
                      const isFuture =
                        now !== null &&
                        new Date(shift.startTime).getTime() > now;
                      const isDeadlineExpired =
                        now !== null &&
                        now > new Date(shift.listingDeadline).getTime();
                      const canListForSale =
                        isMine &&
                        isFuture &&
                        !shift.hasActiveListing &&
                        !isDeadlineExpired;

                      return (
                        <div
                          key={shift.id}
                          className="flex flex-col justify-between gap-4 px-5 py-4 transition-colors duration-200 hover:bg-[#f9fafc] sm:flex-row sm:items-center"
                        >
                          <div className="flex items-start gap-4">
                            <div className="flex w-13 shrink-0 flex-col items-center justify-center rounded-xl border border-slate-200/80 bg-[#f8fafc] py-2 text-center">
                              <span className="text-[10px] font-semibold tracking-wider text-[#4d77a8]">
                                {dateInfo.monthShort}
                              </span>
                              <span className="text-base font-bold leading-tight text-slate-900">
                                {dateInfo.dayNum}
                              </span>
                            </div>

                            <div>
                              <div className="flex flex-wrap items-center gap-2">
                                <span className="text-sm font-semibold text-slate-900">
                                  {formatTime(shift.startTime)} –{" "}
                                  {formatTime(shift.endTime)}
                                </span>
                                <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-600">
                                  {hours} óra
                                </span>
                                <span className="text-xs capitalize text-slate-400">
                                  {dateInfo.weekday}
                                </span>
                                {shift.hasActiveListing && (
                                  <span className="inline-flex items-center gap-1 rounded-full border border-amber-200 bg-amber-50 px-2 py-0.5 text-[11px] font-medium text-amber-700">
                                    <Tag className="h-3 w-3" />
                                    Eladás alatt
                                  </span>
                                )}
                              </div>

                              <p className="mt-1 text-xs text-slate-600">
                                <span className="font-medium text-slate-700">
                                  {shift.position}
                                </span>
                                {shift.notes ? (
                                  <span className="text-slate-400">
                                    {" "}
                                    · {shift.notes}
                                  </span>
                                ) : null}
                              </p>

                              <div className="mt-2 flex flex-wrap items-center gap-2">
                                {shift.userFullName ? (
                                  <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-200/80 bg-white px-2.5 py-0.5 text-xs font-medium text-slate-700">
                                    <span className="flex h-4 w-4 items-center justify-center rounded-full bg-[#e8f0f9] text-[9px] font-semibold text-[#345278]">
                                      {getInitials(shift.userFullName)}
                                    </span>
                                    {shift.userFullName}
                                  </span>
                                ) : (
                                  <span className="inline-flex items-center rounded-full border border-amber-200 bg-amber-50 px-2.5 py-0.5 text-xs font-medium text-amber-700">
                                    Gazdátlan műszak
                                  </span>
                                )}
                              </div>
                            </div>
                          </div>

                          <div className="flex flex-wrap items-center justify-end gap-2">
                            {canListForSale && (
                              <button
                                type="button"
                                onClick={() => setListingShift(shift)}
                                className="cursor-pointer rounded-xl border border-[#cbdcef] bg-[#f3f7fb] px-3 py-1.5 text-xs font-medium text-[#345278] transition-all duration-200 hover:border-[#4d77a8] hover:bg-[#e8f0f9]"
                              >
                                Eladásra feladom
                              </button>
                            )}

                            {isMine &&
                              isFuture &&
                              !shift.hasActiveListing &&
                              isDeadlineExpired && (
                                <span
                                  title={`Leadási határidő volt: ${formatDeadline(shift.listingDeadline)}`}
                                  className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-[11px] text-slate-400"
                                >
                                  <Clock className="h-3 w-3" />
                                  Határidő lejárt
                                </span>
                              )}

                            {isManager && (
                              <button
                                type="button"
                                onClick={() => handleDelete(shift)}
                                title="Műszak törlése"
                                className="inline-flex cursor-pointer items-center gap-1 rounded-xl border border-red-200/80 bg-white px-3 py-1.5 text-xs font-medium text-red-600 transition-all duration-200 hover:bg-red-50"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                                Törlés
                              </button>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </section>
            </div>
          )}
        </main>
      </div>

      {showCreateModal && activeCompany && (
        <CreateShiftModal
          companyId={activeCompany.companyId}
          members={members}
          defaultDate={createDefaultDate}
          onClose={() => {
            setShowCreateModal(false);
            setCreateDefaultDate(undefined);
          }}
          onCreated={loadData}
        />
      )}

      {listingShift && activeCompany && (
        <CreateListingModal
          companyId={activeCompany.companyId}
          shift={listingShift}
          onClose={() => setListingShift(null)}
          onCreated={loadData}
        />
      )}

      {showJoinModal && (
        <CompanyActionModal
          onClose={() => setShowJoinModal(false)}
          onSuccess={handleCompanyJoined}
        />
      )}
    </div>
  );
}