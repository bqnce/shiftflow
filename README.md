# ShiftFlow – Műszakkezelő és műszakcsere webalkalmazás

A **ShiftFlow** egy többműszakos csapatok számára készülő webes alkalmazás, amely kiváltja a chatcsoportokban (pl. Messenger) és manuális táblázatokban történő műszakcseréket és beosztáskezelést.

## Megoldott probléma és célcsoport
Többműszakos munkahelyeken (ügyfélszolgálatok, vendéglátóhelyek, kiskereskedelmi üzletek) a műszakok cseréje és átadása gyakran átláthatatlan üzenetváltásokon keresztül zajlik, ami ütközésekhez, késői leadásokhoz és adminisztrációs hibákhoz vezet. A rendszer strukturált felületet ad a **dolgozóknak** a beosztás megtekintéséhez és a cserék kezdeményezéséhez, a **műszakvezetőknek (Admin)** pedig a beosztás kezeléséhez és a kérelmek szabályozott jóváhagyásához.

## Tervezett fő funkciók
- **Autentikáció és szerepkörök:** JWT-alapú bejelentkezés, `Employee` (dolgozó) és `Admin` (műszakvezető) jogosultsági szintek.
- **Beosztáskezelés:** Műszakok létrehozása, kiosztása, szerkesztése és személyes naptár/listanézet.
- **Műszakbörze (eladás és csere):** Műszak felajánlása átvételre vagy közvetlen csere kezdeményezése kollégával.
- **Üzleti szabályok és jóváhagyás:** Többlépcsős állapotgép (`Open` → `AcceptedByColleague` → `Approved` / `Rejected`), leadási határidő-ellenőrzés (hétköznap 14:00) és műszak-átfedés tiltása a backend oldalon.
- **Reszponzív felület:** Mobilon és asztali böngészőben egyaránt használható kliens.

## Technológiák
- **Backend:** ASP.NET Core Web API (C#), Entity Framework Core, Npgsql, JWT, Swagger
- **Tesztek:** xUnit (unit és integrációs tesztek)
- **Frontend:** Next.js (App Router, TypeScript), Tailwind CSS
- **Adatbázis:** PostgreSQL (relációs adatbázis)

teszt