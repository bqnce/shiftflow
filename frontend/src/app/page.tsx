"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeftRight,
  ArrowRight,
  Building2,
  CalendarClock,
  CalendarDays,
  Check,
  CheckCircle2,
  ChevronDown,
  Clock,
  ShieldCheck,
  UserCheck,
  Users,
} from "lucide-react";
import { Button } from "@/components/base/buttons/button";
import { useAuth } from "@/context/AuthContext";

type PreviewTab = "shifts" | "market" | "approvals";

const FEATURES = [
  {
    icon: Building2,
    tag: "Multi-tenant",
    title: "Szigorú cégközi adatizoláció",
    description:
      "Egy vezető vagy dolgozó több cégben is aktív lehet eltérő szerepkörrel, miközben minden műszak és taglista szerveroldalon cégre van zárva.",
  },
  {
    icon: ArrowLeftRight,
    tag: "Min. 3 óra",
    title: "Automatikus részműszak-felbontás",
    description:
      "Nem csak teljes napot lehet átadni: egy 8 órás műszak közepéből is eladható legalább 3 óra, a rendszer pedig jóváhagyáskor tisztán szétbontja a maradvány részekkel együtt.",
  },
  {
    icon: Clock,
    tag: "Europe/Budapest",
    title: "Előző munkanap 14:00-s zárás",
    description:
      "A másnapi műszakokat előző munkanap 14:00-ig lehet feladni, elvinni és jóváhagyni. Szombati, vasárnapi és hétfői műszaknál a határidő automatikusan péntek 14:00.",
  },
  {
    icon: ShieldCheck,
    tag: "Least Privilege",
    title: "Háromszintű jogosultsági védelem",
    description:
      "A Rendszer-Admin csak cégeket regisztrál és vezetőket nevez ki — céges műszakokat adatvédelmi okokból nem láthat. A beosztás kizárólag a Vezetőé és a csapaté.",
  },
];

const WORKFLOW_STEPS = [
  {
    step: "01",
    title: "Feladás a börzére",
    description:
      "A dolgozó a saját műszakjánál kiválasztja a teljes időtartamot vagy egy min. 3 órás szeletet (legalább 1 órás maradvánnyal).",
  },
  {
    step: "02",
    title: "Elvitel ütközésvizsgálattal",
    description:
      "Egy cégen belüli kolléga lefoglalja a műszakot. A backend azonnal ellenőrzi, hogy nincs-e átfedő beosztása ugyanebben az idősávban.",
  },
  {
    step: "03",
    title: "Vezetői jóváhagyás",
    description:
      "A cégvezető egy kattintással jóváhagyja vagy elutasítja az átadást. A műszak átírása és felbontása csak jóváhagyáskor, adatbázis-tranzakcióban fut le.",
  },
];

const ROLES = [
  {
    icon: ShieldCheck,
    name: "Rendszer-Admin",
    badge: "Platform szint",
    points: [
      "Új cégek létrehozása a rendszerben",
      "Cégvezetők kinevezése és visszavonása",
      "Belső céges műszakadatokhoz nincs hozzáférése",
    ],
  },
  {
    icon: UserCheck,
    name: "Cégvezető",
    badge: "Cégen belül",
    points: [
      "Csapatbeosztás és szabad műszakok kezelése",
      "Dolgozók felvétele e-maillel vagy meghívókóddal",
      "Műszakátadások jóváhagyása döntési naplóval",
    ],
  },
  {
    icon: Users,
    name: "Dolgozó",
    badge: "1 vagy több cég",
    points: [
      "Saját beosztás és tervezett óraszám követése",
      "Teljes vagy részműszak feladása határidőn belül",
      "Eladó műszakok átvétele a cég műszakbörzéjén",
    ],
  },
];

const FAQS = [
  {
    q: "Hogyan működik a 14:00-s leadási határidő hétvégén?",
    a: "A szabály minden műszaknál az előző munkanap (hétfőtől péntekig) 14:00 magyar időhöz kötött. Ezért a szombati, vasárnapi és hétfői műszakokat is legkésőbb péntek 14:00-ig lehet feladni, elvinni és vezetőként jóváhagyni.",
  },
  {
    q: "Mi történik az eredeti műszakkal, ha csak a közepét adja el valaki?",
    a: "Például egy 08:00–16:00 műszakból a 11:00–14:00 idősáv átadásakor a rendszer jóváhagyáskor automatikusan három műszakot hoz létre tranzakcióban: 08:00–11:00 és 14:00–16:00 marad az eladónál, a 11:00–14:00 pedig átkerül a vevő nevére.",
  },
  {
    q: "Láthatja egy cég dolgozója egy másik cég beosztását?",
    a: "Nem. Minden műszak-, tag- és műszakbörze-lekérdezés útvonalon és szerveroldali tagság-ellenőrzéssel van izolálva. Ha valaki nem aktív tagja az adott cégnek, a szerver azonnal 403 Forbidden választ ad.",
  },
  {
    q: "Hogyan kerül be egy új dolgozó a cégbe?",
    a: "Regisztráció után két út van: a cégvezető közvetlenül felveszi a dolgozót az e-mail címe alapján a Csapat fülön, vagy kiadja neki a cég egyedi meghívókódját, amellyel önállóan csatlakozhat.",
  },
];

const PREVIEW_SHIFTS = [
  {
    day: "Kedd, dec. 22.",
    time: "08:00 – 16:00",
    hours: "8 óra",
    position: "Ügyfélszolgálat",
    employee: "Kovács Anna",
    initials: "KA",
    status: "Eladás alatt",
    statusStyle: "bg-amber-50 text-amber-700 border-amber-200/80",
  },
  {
    day: "Kedd, dec. 22.",
    time: "14:00 – 22:00",
    hours: "8 óra",
    position: "Technikai support",
    employee: "Szabó Márton",
    initials: "SZM",
    status: "Aktív",
    statusStyle: "bg-emerald-50 text-emerald-700 border-emerald-200/80",
  },
  {
    day: "Szerda, dec. 23.",
    time: "08:00 – 14:00",
    hours: "6 óra",
    position: "Chat ügyfélszolgálat",
    employee: "Tóth Eszter",
    initials: "TE",
    status: "Aktív",
    statusStyle: "bg-emerald-50 text-emerald-700 border-emerald-200/80",
  },
  {
    day: "Szerda, dec. 23.",
    time: "12:00 – 20:00",
    hours: "8 óra",
    position: "Ügyfélszolgálat",
    employee: "Nincs kiosztva",
    initials: "?",
    status: "Gazdátlan",
    statusStyle: "bg-slate-100 text-slate-600 border-slate-200",
  },
];

export default function LandingPage() {
  const router = useRouter();
  const { user, isLoading } = useAuth();
  const [previewTab, setPreviewTab] = useState<PreviewTab>("approvals");
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  return (
    <div className="min-h-screen bg-[#f9fafc] text-slate-900 selection:bg-[#d7e5f4] selection:text-slate-950">
      {/* Lebegő, lekerekített navbar */}
      <div className="pointer-events-none fixed inset-x-0 top-5 z-50 px-4 sm:top-6">
        <header className="pointer-events-auto mx-auto flex h-14 max-w-4xl items-center justify-between rounded-full border border-slate-200/80 bg-white/85 px-2.5 pl-4 shadow-[0_8px_30px_rgb(15,23,42,0.06)] backdrop-blur-md transition-shadow duration-300 ease-out hover:shadow-[0_12px_36px_rgb(15,23,42,0.09)]">
          <Link
            href="/"
            className="group flex items-center gap-2.5 transition-opacity duration-200 ease-out hover:opacity-90"
          >
            <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[#4d77a8] text-white shadow-xs transition-transform duration-200 ease-out group-hover:scale-105">
              <CalendarClock className="h-4 w-4" />
            </span>
            <span className="text-sm font-semibold tracking-tight text-slate-900">
              ShiftFlow
            </span>
          </Link>

          <nav className="hidden items-center gap-1 text-sm text-slate-600 md:flex">
            <a
              href="#funkciok"
              className="rounded-full px-3.5 py-1.5 transition-all duration-200 ease-out hover:bg-slate-100 hover:text-slate-950"
            >
              Funkciók
            </a>
            <a
              href="#mukodes"
              className="rounded-full px-3.5 py-1.5 transition-all duration-200 ease-out hover:bg-slate-100 hover:text-slate-950"
            >
              Működés
            </a>
            <a
              href="#szerepkorok"
              className="rounded-full px-3.5 py-1.5 transition-all duration-200 ease-out hover:bg-slate-100 hover:text-slate-950"
            >
              Szerepkörök
            </a>
            <a
              href="#gyik"
              className="rounded-full px-3.5 py-1.5 transition-all duration-200 ease-out hover:bg-slate-100 hover:text-slate-950"
            >
              GYIK
            </a>
          </nav>

          <div className="flex items-center gap-1.5">
            {!isLoading && user ? (
              <Button
                variant="primary"
                size="small"
                onClick={() => router.push("/dashboard")}
                className="group !h-9 !rounded-full !bg-[#4d77a8] !px-4 !text-xs !font-medium !text-white transition-all duration-200 ease-out hover:!bg-[#3e6491]"
              >
                <span className="inline-flex items-center gap-1.5">
                  Vezérlőpult
                  <ArrowRight className="h-3.5 w-3.5 transition-transform duration-200 ease-out group-hover:translate-x-0.5" />
                </span>
              </Button>
            ) : (
              <>
                <Button
                  variant="ghost"
                  size="small"
                  onClick={() => router.push("/login")}
                  className="!h-9 !rounded-full !px-3.5 !text-xs !font-medium !text-slate-700 transition-all duration-200 ease-out hover:!bg-slate-100"
                >
                  Bejelentkezés
                </Button>
                <Button
                  variant="primary"
                  size="small"
                  onClick={() => router.push("/register")}
                  className="!h-9 !rounded-full !bg-[#4d77a8] !px-4 !text-xs !font-medium !text-white transition-all duration-200 ease-out hover:!bg-[#3e6491]"
                >
                  Regisztráció
                </Button>
              </>
            )}
          </div>
        </header>
      </div>

      <main className="relative overflow-hidden">
        <div
          aria-hidden
          className="pointer-events-none absolute inset-x-0 top-0 h-[520px] bg-[radial-gradient(ellipse_65%_50%_at_50%_-5%,rgba(77,119,168,0.12),transparent_70%)]"
        />

        {/* Hero szekció */}
        <section className="relative mx-auto max-w-5xl px-4 pt-32 pb-12 text-center sm:px-6 sm:pt-40">
          <div className="inline-flex items-center gap-2 rounded-full border border-[#d2e0f0] bg-white/90 px-3.5 py-1.5 text-xs font-medium text-[#345278] shadow-2xs">
            <span className="h-1.5 w-1.5 rounded-full bg-[#4d77a8]" />
            Többcéges műszakkezelés · Kontrollált műszakbörze
          </div>

          <h1 className="mx-auto mt-6 max-w-3xl text-4xl font-semibold tracking-tight text-slate-950 sm:text-6xl sm:leading-[1.08]">
            Átlátható műszakbeosztás,{" "}
            <span className="text-[#4d77a8]">szabályozott cserékkel.</span>
          </h1>

          <p className="mx-auto mt-5 max-w-2xl text-base leading-relaxed text-slate-600 sm:text-lg">
            Cégenként teljesen elkülönített munkarend, legalább 3 órás
            részműszak-eladás, előző munkanap 14:00-s zárás és kötelező vezetői
            jóváhagyás — chatcsoportok és táblázatkáosz nélkül.
          </p>

          <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
            <Button
              variant="primary"
              size="medium"
              onClick={() => router.push(user ? "/dashboard" : "/register")}
              className="group !h-11 !rounded-full !bg-[#4d77a8] !px-6 !text-sm !font-medium !text-white shadow-sm transition-all duration-200 ease-out hover:-translate-y-0.5 hover:!bg-[#3e6491] hover:shadow-md"
            >
              <span className="inline-flex items-center gap-2">
                {user ? "Megnyitás: Vezérlőpult" : "Fiók létrehozása"}
                <ArrowRight className="h-4 w-4 transition-transform duration-200 ease-out group-hover:translate-x-0.5" />
              </span>
            </Button>

            {!user && (
              <Button
                variant="secondary"
                size="medium"
                onClick={() => router.push("/login")}
                className="!h-11 !rounded-full !border-slate-200 !bg-white !px-6 !text-sm !font-medium !text-slate-700 shadow-2xs transition-all duration-200 ease-out hover:-translate-y-0.5 hover:!border-slate-300 hover:!bg-slate-50 hover:shadow-sm"
              >
                Bejelentkezés
              </Button>
            )}
          </div>
        </section>

        {/* Interaktív termék-előnézet */}
        <section className="relative mx-auto max-w-6xl px-4 pb-20 sm:px-6 lg:pb-28">
          <div className="overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-[0_24px_70px_-18px_rgba(15,23,42,0.12)] transition-shadow duration-300 ease-out hover:shadow-[0_28px_80px_-16px_rgba(15,23,42,0.16)]">
            <div className="grid grid-cols-1 md:grid-cols-12">
              {/* Bal oldalsáv */}
              <aside className="hidden border-r border-slate-200/80 bg-[#f8fafc] p-4 md:col-span-3 md:flex md:flex-col md:justify-between">
                <div>
                  <div className="flex items-center gap-2.5 rounded-xl border border-slate-200/80 bg-white p-2.5 shadow-2xs">
                    <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#e6eff8] text-[#4d77a8]">
                      <Building2 className="h-4 w-4" />
                    </div>
                    <div className="min-w-0">
                      <p className="truncate text-xs font-semibold text-slate-900">
                        Telekom Csapat A
                      </p>
                      <p className="text-[11px] text-slate-500">Vezető</p>
                    </div>
                  </div>

                  <p className="mt-5 mb-2 px-2 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                    Munkaterület
                  </p>
                  <div className="space-y-1">
                    <button
                      type="button"
                      onClick={() => setPreviewTab("shifts")}
                      className={`flex w-full cursor-pointer items-center gap-2.5 rounded-xl px-3 py-2 text-left text-xs font-medium transition-all duration-200 ease-out ${
                        previewTab === "shifts"
                          ? "bg-[#e6eff8] text-[#283b54]"
                          : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                      }`}
                    >
                      <CalendarDays className="h-4 w-4 shrink-0 text-[#4d77a8]" />
                      Csapatbeosztás
                    </button>

                    <button
                      type="button"
                      onClick={() => setPreviewTab("market")}
                      className={`flex w-full cursor-pointer items-center justify-between rounded-xl px-3 py-2 text-left text-xs font-medium transition-all duration-200 ease-out ${
                        previewTab === "market"
                          ? "bg-[#e6eff8] text-[#283b54]"
                          : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                      }`}
                    >
                      <span className="flex items-center gap-2.5">
                        <ArrowLeftRight className="h-4 w-4 shrink-0 text-[#4d77a8]" />
                        Műszakbörze
                      </span>
                      <span className="rounded-full bg-slate-200/80 px-1.5 py-0.5 text-[10px] font-semibold text-slate-700">
                        2
                      </span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setPreviewTab("approvals")}
                      className={`flex w-full cursor-pointer items-center justify-between rounded-xl px-3 py-2 text-left text-xs font-medium transition-all duration-200 ease-out ${
                        previewTab === "approvals"
                          ? "bg-[#e6eff8] text-[#283b54]"
                          : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                      }`}
                    >
                      <span className="flex items-center gap-2.5">
                        <CheckCircle2 className="h-4 w-4 shrink-0 text-[#4d77a8]" />
                        Jóváhagyások
                      </span>
                      <span className="rounded-full bg-[#4d77a8] px-1.5 py-0.5 text-[10px] font-semibold text-white">
                        1
                      </span>
                    </button>
                  </div>

                  <p className="mt-6 mb-2 px-2 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                    Cégeim
                  </p>
                  <div className="space-y-1 text-xs text-slate-500">
                    <div className="flex items-center gap-2 rounded-lg px-2.5 py-1.5 text-slate-800">
                      <span className="h-2 w-2 rounded-full bg-[#4d77a8]" />
                      Telekom Csapat A
                    </div>
                    <div className="flex items-center gap-2 rounded-lg px-2.5 py-1.5">
                      <span className="h-2 w-2 rounded-full bg-slate-300" />
                      Kávézó Csapat B
                    </div>
                  </div>
                </div>

                <div className="rounded-xl border border-[#d7e5f4] bg-[#f3f7fb] p-3 text-[11px] text-[#345278]">
                  <p className="font-semibold">14:00 zárás aktív</p>
                  <p className="mt-0.5 text-[#4d77a8]">
                    Előző munkanap · Budapest
                  </p>
                </div>
              </aside>

              {/* Jobb főpanel */}
              <div className="md:col-span-9">
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200/80 px-5 py-3.5">
                  <div className="flex items-center gap-2 text-xs text-slate-500">
                    <Building2 className="h-3.5 w-3.5 text-[#4d77a8]" />
                    <span>Telekom Csapat A</span>
                    <span className="text-slate-300">/</span>
                    <span className="font-medium text-slate-900">
                      {previewTab === "shifts"
                        ? "Csapatbeosztás"
                        : previewTab === "market"
                          ? "Műszakbörze"
                          : "Vezetői jóváhagyások"}
                    </span>
                  </div>

                  <div className="flex items-center gap-1 rounded-full border border-slate-200 bg-slate-50 p-0.5 text-[11px] md:hidden">
                    <button
                      type="button"
                      onClick={() => setPreviewTab("approvals")}
                      className={`rounded-full px-2.5 py-1 font-medium transition-all duration-200 ease-out ${
                        previewTab === "approvals"
                          ? "bg-white text-slate-900 shadow-2xs"
                          : "text-slate-500 hover:text-slate-800"
                      }`}
                    >
                      Jóváhagyás
                    </button>
                    <button
                      type="button"
                      onClick={() => setPreviewTab("shifts")}
                      className={`rounded-full px-2.5 py-1 font-medium transition-all duration-200 ease-out ${
                        previewTab === "shifts"
                          ? "bg-white text-slate-900 shadow-2xs"
                          : "text-slate-500 hover:text-slate-800"
                      }`}
                    >
                      Beosztás
                    </button>
                    <button
                      type="button"
                      onClick={() => setPreviewTab("market")}
                      className={`rounded-full px-2.5 py-1 font-medium transition-all duration-200 ease-out ${
                        previewTab === "market"
                          ? "bg-white text-slate-900 shadow-2xs"
                          : "text-slate-500 hover:text-slate-800"
                      }`}
                    >
                      Börze
                    </button>
                  </div>

                  <span className="hidden rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-[11px] font-medium text-emerald-700 sm:inline-flex">
                    Izolált munkaterület
                  </span>
                </div>

                {/* KPI sáv */}
                <div className="grid grid-cols-2 gap-4 border-b border-slate-200/80 bg-slate-50/50 px-5 py-4 sm:grid-cols-4">
                  <div>
                    <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                      Aktív tagok
                    </p>
                    <div className="mt-1 flex items-center gap-2">
                      <span className="h-3.5 w-0.5 rounded-full bg-[#4d77a8]" />
                      <span className="text-sm font-semibold text-slate-900">
                        12 fő
                      </span>
                    </div>
                  </div>
                  <div>
                    <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                      Heti műszakok
                    </p>
                    <div className="mt-1 flex items-center gap-2">
                      <span className="h-3.5 w-0.5 rounded-full bg-[#789fd0]" />
                      <span className="text-sm font-semibold text-slate-900">
                        142 óra
                      </span>
                    </div>
                  </div>
                  <div>
                    <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                      Függő csere
                    </p>
                    <div className="mt-1 flex items-center gap-2">
                      <span className="h-3.5 w-0.5 rounded-full bg-amber-400" />
                      <span className="text-sm font-semibold text-slate-900">
                        1 db
                      </span>
                    </div>
                  </div>
                  <div>
                    <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                      Leadási szabály
                    </p>
                    <div className="mt-1 flex items-center gap-2">
                      <span className="h-3.5 w-0.5 rounded-full bg-emerald-500" />
                      <span className="text-sm font-semibold text-slate-900">
                        Előző nap 14:00
                      </span>
                    </div>
                  </div>
                </div>

                {/* Dinamikus tartalom */}
                <div className="p-5 sm:p-6">
                  {previewTab === "approvals" && (
                    <div className="space-y-4">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <span className="rounded-full border border-amber-200 bg-amber-50 px-2.5 py-0.5 text-[11px] font-medium text-amber-800">
                            Jóváhagyásra vár
                          </span>
                          <span className="rounded-full border border-[#d2e0f0] bg-[#f3f7fb] px-2.5 py-0.5 text-[11px] font-medium text-[#345278]">
                            Részműszak · 3 óra
                          </span>
                        </div>
                        <span className="inline-flex items-center gap-1 text-xs font-medium text-amber-700">
                          <Clock className="h-3.5 w-3.5" />
                          Határidő: Hétfő 14:00
                        </span>
                      </div>

                      <div className="rounded-xl border border-slate-200/90 bg-[#f9fafc] p-4">
                        <div className="flex flex-wrap items-center justify-between gap-3">
                          <div>
                            <p className="text-xs text-slate-500">
                              Kedd, dec. 22. · Ügyfélszolgálat
                            </p>
                            <p className="mt-0.5 text-base font-semibold text-slate-900">
                              11:00 – 14:00 átadása
                            </p>
                          </div>

                          <div className="flex items-center gap-2 text-xs">
                            <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-2.5 py-1 font-medium text-slate-700">
                              <span className="flex h-5 w-5 items-center justify-center rounded-full bg-slate-100 text-[10px] font-semibold text-slate-600">
                                KA
                              </span>
                              Kovács Anna
                            </span>
                            <ArrowRight className="h-3.5 w-3.5 text-slate-400" />
                            <span className="inline-flex items-center gap-1.5 rounded-full border border-[#cbdcef] bg-[#f3f7fb] px-2.5 py-1 font-semibold text-[#283b54]">
                              <span className="flex h-5 w-5 items-center justify-center rounded-full bg-[#4d77a8] text-[10px] font-semibold text-white">
                                SZM
                              </span>
                              Szabó Márton
                            </span>
                          </div>
                        </div>

                        <div className="mt-4">
                          <p className="mb-2 text-[11px] font-medium text-slate-500">
                            Eredmény jóváhagyás után (eredeti műszak: 08:00 – 16:00):
                          </p>
                          <div className="grid grid-cols-8 gap-1.5">
                            <div className="col-span-3 rounded-lg border border-slate-200 bg-white px-2.5 py-2 transition-colors duration-200 ease-out hover:border-slate-300">
                              <p className="text-[11px] font-semibold text-slate-700">
                                08:00 – 11:00
                              </p>
                              <p className="truncate text-[10px] text-slate-500">
                                Kovács Anna · 3 óra
                              </p>
                            </div>
                            <div className="col-span-3 rounded-lg border border-[#789fd0] bg-[#e6eff8] px-2.5 py-2 transition-colors duration-200 ease-out hover:bg-[#dce8f5]">
                              <p className="text-[11px] font-semibold text-[#283b54]">
                                11:00 – 14:00
                              </p>
                              <p className="truncate text-[10px] text-[#345278]">
                                Szabó Márton · 3 óra
                              </p>
                            </div>
                            <div className="col-span-2 rounded-lg border border-slate-200 bg-white px-2.5 py-2 transition-colors duration-200 ease-out hover:border-slate-300">
                              <p className="text-[11px] font-semibold text-slate-700">
                                14:00 – 16:00
                              </p>
                              <p className="truncate text-[10px] text-slate-500">
                                Kovács Anna · 2 óra
                              </p>
                            </div>
                          </div>
                        </div>

                        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-slate-200/80 pt-3.5">
                          <span className="inline-flex items-center gap-1.5 text-xs text-slate-600">
                            <Check className="h-3.5 w-3.5 text-[#4d77a8]" />
                            Ütközésmentes · Maradvány részek ≥ 1 óra
                          </span>
                          <div className="flex items-center gap-2">
                            <span className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-600">
                              Elutasítás
                            </span>
                            <span className="rounded-lg bg-[#4d77a8] px-3.5 py-1.5 text-xs font-medium text-white shadow-2xs">
                              Jóváhagyás
                            </span>
                          </div>
                        </div>
                      </div>
                    </div>
                  )}

                  {previewTab === "shifts" && (
                    <div className="overflow-x-auto">
                      <table className="w-full text-left text-xs">
                        <thead>
                          <tr className="border-b border-slate-200/80 text-[11px] font-medium text-slate-400">
                            <th className="pb-2.5 font-medium">Nap & idősáv</th>
                            <th className="pb-2.5 font-medium">Pozíció</th>
                            <th className="pb-2.5 font-medium">Dolgozó</th>
                            <th className="pb-2.5 text-right font-medium">
                              Státusz
                            </th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                          {PREVIEW_SHIFTS.map((row, idx) => (
                            <tr
                              key={idx}
                              className="transition-colors duration-200 ease-out hover:bg-slate-50/80"
                            >
                              <td className="py-3 pr-3">
                                <p className="font-semibold text-slate-900">
                                  {row.time}
                                </p>
                                <p className="text-[11px] text-slate-500">
                                  {row.day} · {row.hours}
                                </p>
                              </td>
                              <td className="py-3 pr-3 text-slate-600">
                                {row.position}
                              </td>
                              <td className="py-3 pr-3">
                                <span className="inline-flex items-center gap-2 text-slate-800">
                                  <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#e6eff8] text-[10px] font-semibold text-[#345278]">
                                    {row.initials}
                                  </span>
                                  {row.employee}
                                </span>
                              </td>
                              <td className="py-3 text-right">
                                <span
                                  className={`inline-flex rounded-full border px-2.5 py-0.5 text-[11px] font-medium ${row.statusStyle}`}
                                >
                                  {row.status}
                                </span>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}

                  {previewTab === "market" && (
                    <div className="space-y-3">
                      <div className="flex flex-col justify-between gap-3 rounded-xl border border-slate-200/90 bg-[#f9fafc] p-4 transition-all duration-200 ease-out hover:border-[#cbdcef] hover:bg-white sm:flex-row sm:items-center">
                        <div>
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="text-sm font-semibold text-slate-900">
                              Csütörtök, dec. 24. · 08:00 – 12:00
                            </span>
                            <span className="rounded-full border border-[#d2e0f0] bg-[#f3f7fb] px-2.5 py-0.5 text-[11px] font-medium text-[#345278]">
                              Részműszak · 4 óra
                            </span>
                          </div>
                          <p className="mt-1 text-xs text-slate-500">
                            Ügyfélszolgálat · Eladó: Kovács Anna · Határidő:
                            Szerda 14:00
                          </p>
                        </div>
                        <span className="inline-flex shrink-0 items-center justify-center rounded-lg bg-[#4d77a8] px-3.5 py-2 text-xs font-medium text-white">
                          Elviszem
                        </span>
                      </div>

                      <div className="flex flex-col justify-between gap-3 rounded-xl border border-slate-200/90 bg-[#f9fafc] p-4 transition-all duration-200 ease-out hover:border-[#cbdcef] hover:bg-white sm:flex-row sm:items-center">
                        <div>
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="text-sm font-semibold text-slate-900">
                              Hétfő, dec. 28. · 14:00 – 22:00
                            </span>
                            <span className="rounded-full border border-slate-200 bg-white px-2.5 py-0.5 text-[11px] font-medium text-slate-600">
                              Teljes műszak · 8 óra
                            </span>
                          </div>
                          <p className="mt-1 text-xs text-slate-500">
                            Technikai support · Eladó: Tóth Eszter · Határidő:
                            Péntek 14:00
                          </p>
                        </div>
                        <span className="inline-flex shrink-0 items-center justify-center rounded-lg bg-[#4d77a8] px-3.5 py-2 text-xs font-medium text-white">
                          Elviszem
                        </span>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Funkciók */}
        <section
          id="funkciok"
          className="scroll-mt-24 mx-auto max-w-6xl px-4 py-16 sm:px-6 lg:py-24"
        >
          <div className="mx-auto max-w-2xl text-center">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#4d77a8]">
              Funkciók
            </p>
            <h2 className="mt-2 text-3xl font-semibold tracking-tight text-slate-950 sm:text-4xl">
              Valós operatív szabályokra építve
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-slate-600 sm:text-base">
              Minden korlátozás és ütközésvizsgálat szerveroldalon fut, így a
              beosztás akkor is tiszta marad, ha egyszerre több csapat cserél
              műszakot.
            </p>
          </div>

          <div className="mt-12 grid grid-cols-1 gap-5 sm:grid-cols-2">
            {FEATURES.map((feature) => {
              const Icon = feature.icon;
              return (
                <div
                  key={feature.title}
                  className="group rounded-2xl border border-slate-200/80 bg-white p-7 shadow-2xs transition-all duration-300 ease-out hover:-translate-y-1 hover:border-[#cbdcef] hover:shadow-md"
                >
                  <div className="flex items-center justify-between">
                    <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-[#d7e5f4] bg-[#f3f7fb] text-[#4d77a8] transition-colors duration-300 ease-out group-hover:border-[#4d77a8] group-hover:bg-[#4d77a8] group-hover:text-white">
                      <Icon className="h-5 w-5" />
                    </div>
                    <span className="rounded-full bg-slate-100 px-2.5 py-1 text-[11px] font-medium text-slate-600 transition-colors duration-300 ease-out group-hover:bg-[#e6eff8] group-hover:text-[#345278]">
                      {feature.tag}
                    </span>
                  </div>
                  <h3 className="mt-5 text-lg font-semibold text-slate-900">
                    {feature.title}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-slate-600">
                    {feature.description}
                  </p>
                </div>
              );
            })}
          </div>
        </section>

        {/* Munkafolyamat */}
        <section
          id="mukodes"
          className="scroll-mt-24 mx-auto max-w-6xl px-4 py-16 sm:px-6 lg:py-24"
        >
          <div className="mx-auto max-w-2xl text-center">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#4d77a8]">
              Munkafolyamat
            </p>
            <h2 className="mt-2 text-3xl font-semibold tracking-tight text-slate-950 sm:text-4xl">
              Három ellenőrzött lépés a műszakátadásig
            </h2>
          </div>

          <div className="mt-12 grid grid-cols-1 gap-5 md:grid-cols-3">
            {WORKFLOW_STEPS.map((item) => (
              <div
                key={item.step}
                className="group rounded-2xl border border-slate-200/80 bg-white p-7 shadow-2xs transition-all duration-300 ease-out hover:-translate-y-1 hover:border-[#cbdcef] hover:shadow-md"
              >
                <span className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-[#e6eff8] font-mono text-xs font-semibold text-[#345278] transition-colors duration-300 ease-out group-hover:bg-[#4d77a8] group-hover:text-white">
                  {item.step}
                </span>
                <h3 className="mt-4 text-base font-semibold text-slate-900">
                  {item.title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-600">
                  {item.description}
                </p>
              </div>
            ))}
          </div>
        </section>

        {/* Szerepkörök */}
        <section
          id="szerepkorok"
          className="scroll-mt-24 mx-auto max-w-6xl px-4 py-16 sm:px-6 lg:py-24"
        >
          <div className="mx-auto max-w-2xl text-center">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#4d77a8]">
              Jogosultsági modell
            </p>
            <h2 className="mt-2 text-3xl font-semibold tracking-tight text-slate-950 sm:text-4xl">
              Minden szerepkör tiszta határokkal
            </h2>
          </div>

          <div className="mt-12 grid grid-cols-1 gap-5 md:grid-cols-3">
            {ROLES.map((role) => {
              const Icon = role.icon;
              return (
                <div
                  key={role.name}
                  className="group flex flex-col rounded-2xl border border-slate-200/80 bg-white p-7 shadow-2xs transition-all duration-300 ease-out hover:-translate-y-1 hover:border-[#cbdcef] hover:shadow-md"
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2.5">
                      <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#f3f7fb] text-[#4d77a8] transition-colors duration-300 ease-out group-hover:bg-[#4d77a8] group-hover:text-white">
                        <Icon className="h-4 w-4" />
                      </span>
                      <h3 className="text-base font-semibold text-slate-900">
                        {role.name}
                      </h3>
                    </div>
                    <span className="rounded-full border border-slate-200 bg-slate-50 px-2.5 py-0.5 text-[11px] font-medium text-slate-600">
                      {role.badge}
                    </span>
                  </div>

                  <ul className="mt-6 space-y-3 text-sm text-slate-600">
                    {role.points.map((point) => (
                      <li key={point} className="flex items-start gap-2.5">
                        <span className="mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-[#e6eff8] text-[#4d77a8]">
                          <Check className="h-3 w-3" />
                        </span>
                        <span>{point}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              );
            })}
          </div>
        </section>

        {/* GYIK szekció (sima magasság + opacity átmenettel) */}
        <section
          id="gyik"
          className="scroll-mt-24 mx-auto max-w-3xl px-4 py-16 sm:px-6 lg:py-20"
        >
          <div className="text-center">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#4d77a8]">
              Gyakori kérdések
            </p>
            <h2 className="mt-2 text-2xl font-semibold tracking-tight text-slate-950 sm:text-3xl">
              Mielőtt elkezded használni
            </h2>
          </div>

          <div className="mt-10 space-y-3">
            {FAQS.map((item, index) => {
              const isOpen = openFaq === index;
              return (
                <div
                  key={item.q}
                  className={`overflow-hidden rounded-2xl border bg-white transition-all duration-300 ease-out ${
                    isOpen
                      ? "border-[#cbdcef] shadow-sm"
                      : "border-slate-200/80 hover:border-slate-300"
                  }`}
                >
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    onClick={() => setOpenFaq(isOpen ? null : index)}
                    className="flex w-full cursor-pointer items-center justify-between gap-4 px-6 py-4 text-left text-sm font-medium text-slate-900 transition-colors duration-200 ease-out hover:bg-slate-50/70"
                  >
                    <span>{item.q}</span>
                    <ChevronDown
                      className={`h-4 w-4 shrink-0 transition-transform duration-300 ease-out ${
                        isOpen ? "rotate-180 text-[#4d77a8]" : "text-slate-400"
                      }`}
                    />
                  </button>

                  <div
                    className={`grid transition-[grid-template-rows,opacity] duration-300 ease-out ${
                      isOpen
                        ? "grid-rows-[1fr] opacity-100"
                        : "grid-rows-[0fr] opacity-0"
                    }`}
                  >
                    <div className="overflow-hidden">
                      <div className="border-t border-slate-100 px-6 py-4 text-sm leading-relaxed text-slate-600">
                        {item.a}
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* Alsó CTA kártya */}
        <section className="mx-auto max-w-5xl px-4 pt-6 pb-20 sm:px-6">
          <div className="relative overflow-hidden rounded-3xl border border-[#cbdcef] bg-gradient-to-br from-[#f3f7fb] via-white to-[#e8f0f9] p-8 text-center shadow-xs sm:p-14">
            <h2 className="mx-auto max-w-xl text-2xl font-semibold tracking-tight text-slate-950 sm:text-3xl">
              Kész a csapatod egy átláthatóbb műszakrendszerre?
            </h2>
            <p className="mx-auto mt-3 max-w-lg text-sm text-slate-600 sm:text-base">
              Lépj be a meglévő fiókoddal, vagy regisztrálj egy perc alatt, és
              csatlakozz a cégedhez.
            </p>
            <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
              <Button
                variant="primary"
                size="medium"
                onClick={() => router.push(user ? "/dashboard" : "/register")}
                className="!h-11 !rounded-full !bg-[#4d77a8] !px-6 !text-sm !font-medium !text-white shadow-sm transition-all duration-200 ease-out hover:-translate-y-0.5 hover:!bg-[#3e6491] hover:shadow-md"
              >
                {user ? "Tovább a vezérlőpultra" : "Regisztráció"}
              </Button>
              {!user && (
                <Button
                  variant="secondary"
                  size="medium"
                  onClick={() => router.push("/login")}
                  className="!h-11 !rounded-full !border-slate-200 !bg-white !px-6 !text-sm !font-medium !text-slate-700 transition-all duration-200 ease-out hover:-translate-y-0.5 hover:!border-slate-300 hover:!bg-slate-50 hover:shadow-sm"
                >
                  Bejelentkezés
                </Button>
              )}
            </div>
          </div>
        </section>
      </main>

      {/* Lábléc */}
      <footer className="border-t border-slate-200/80 bg-white">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-3 px-4 py-7 text-xs text-slate-500 sm:flex-row sm:px-6">
          <div className="flex items-center gap-2 font-semibold text-slate-800">
            <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#4d77a8] text-white">
              <CalendarClock className="h-3.5 w-3.5" />
            </span>
            ShiftFlow
          </div>
          <p>Többcéges műszakkezelő és műszakcsere rendszer</p>
        </div>
      </footer>
    </div>
  );
}