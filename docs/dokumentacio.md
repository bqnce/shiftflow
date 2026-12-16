# ShiftFlow – Projekt Dokumentáció (Aktuális állapot)

**Képzés / Csoport:** Szoftverfejlesztő és -tesztelő – OKTÁV 66/26T  
**Projekt neve:** ShiftFlow – Műszakkezelő és műszakcsere webalkalmazás  
**Dokumentum állapota:** Munkaközi verzió (2026. december 16.)  
**Repository:** https://github.com/bqnce/shiftflow

---

## 1. A projekt célja

### Megoldott valós probléma
Többműszakos munkahelyeken (például ügyfélszolgálatokon, vendéglátóhelyeken, kiskereskedelmi üzletekben) a beosztások kezelése és a műszakok módosítása jellemzően széttöredezett eszközökön – táblázatokban, papíralapon vagy chatcsoportokban (pl. Messenger) – zajlik. Ez a gyakorlat gyakori hibákhoz vezet:
- a dolgozók nem látják egységes, naprakész felületen a saját beosztásukat és a ledolgozandó óraszámukat,
- manuális beosztáskészítésnél könnyen előfordulnak időbeli átfedések ugyanannál a munkavállalónál,
- a gazdátlan (betöltetlen) műszakok nyomon követése átláthatatlan,
- a műszakcserék és jóváhagyások nem szabályozottak, nincs egységes naplózásuk.

A **ShiftFlow** egy központi webalkalmazás, amely kiváltja ezeket az informális csatornákat, és egyetlen, jogosultsági szintekre bontott felületen kezeli a műszakbeosztásokat.

### Célcsoport
- **Műszakvezetők / Adminisztrátorok (`Admin`):** KKV-k vezetői, koordinátorai, akik a csapat teljes beosztását tervezik, műszakokat hoznak létre, dolgozókhoz rendelik vagy törlik azokat.
- **Műszakos dolgozók (`Employee`):** Ügyfélszolgálati munkatársak, vendéglátós vagy bolti alkalmazottak, akik mobilon és asztali gépen is gyorsan meg akarják nézni a soron következő műszakjaikat.

### Aktuális vs. tervezett funkciók köre
- **Jelenleg elkészült és működik:** JWT-alapú autentikáció (`Employee` és `Admin` szerepkörökkel), jelszó-hashelés, relációs PostgreSQL adatbázis migrációkkal, teljes műszak CRUD backend ütközés- és időtartam-ellenőrzéssel, szerepkör-alapú reszponzív webes felület, valamint az üzleti szabályokat ellenőrző egységtesztek.
- **Következő fejlesztési mérföldkövek (még folyamatban):** Többcéges (multi-tenant) adatelkülönítés meghívókóddal, műszakbörze (eladás és közvetlen csere többlépcsős állapotgéppel), hétköznap 14:00-s leadási határidő-ellenőrzés, valamint integrációs tesztek.

---

## 2. Technikai leírás

### Alkalmazott technológiák

| Réteg | Technológia | Szerepe a projektben |
| :--- | :--- | :--- |
| **Backend** | ASP.NET Core Web API (C#, .NET) | REST API, autentikáció, üzleti logika és validáció |
| **ORM** | Entity Framework Core + Npgsql | Adatbázis-hozzáférés és séma-migrációk kezelése |
| **Biztonság** | JWT Bearer (`Microsoft.AspNetCore.Authentication.JwtBearer`), `BCrypt.Net-Next` | Tokenalapú hitelesítés, szerepkör-ellenőrzés, biztonságos jelszótárolás |
| **API dokumentáció** | Swagger / Swashbuckle | Interaktív REST API dokumentáció és végponttesztelés |
| **Adatbázis** | PostgreSQL (Supabase hosztolás, Session Pooler) | Relációs adattárolás |
| **Frontend** | Next.js (App Router), React, TypeScript | Kliensoldali webalkalmazás és útválasztás |
| **Stílus és UI** | Tailwind CSS, Sonner | Sötét, reszponzív felület és toast értesítések |
| **Tesztelés** | xUnit | Backend üzleti szabályok automatizált egységtesztelése |

---

### Adatbázis felépítése

Az adatbázis PostgreSQL alapú, a sémát Entity Framework Core migrációk (`AddUsersTable`, `AddShiftsTable`) tartják karban.

#### Adatbázismodell-diagram (ER-diagram)

```mermaid
erDiagram
    USERS ||--o{ SHIFTS : "assigned to (0..N)"

    USERS {
        int Id PK
        varchar(100) FullName "NOT NULL"
        varchar(150) Email "NOT NULL, UNIQUE"
        text PasswordHash "NOT NULL (BCrypt)"
        varchar(20) Role "NOT NULL (Employee | Admin)"
        boolean IsActive "NOT NULL, DEFAULT true"
        timestamptz CreatedAt "NOT NULL (UTC)"
    }

    SHIFTS {
        int Id PK
        int UserId FK "NULLABLE (ON DELETE SET NULL)"
        timestamptz StartTime "NOT NULL (UTC)"
        timestamptz EndTime "NOT NULL (UTC)"
        varchar(80) Position "NOT NULL"
        varchar(300) Notes "NULLABLE"
        timestamptz CreatedAt "NOT NULL (UTC)"
    }
```

#### Táblák és kapcsolatok leírása
- **`Users`:** A rendszer felhasználóit tárolja. Az `Email` oszlop egyedi indexszel (`UNIQUE`) védett, kisbetűsre normalizált. A jelszavak kizárólag BCrypt hash formájában kerülnek mentésre. A `Role` mező szöveges formában (`Employee` vagy `Admin`) tárolódik.
- **`Shifts`:** A műszakbeosztások táblája. A `UserId` idegen kulcs a `Users.Id` oszlopra mutat, és szándékosan `NULL` értéket is felvehet (gazdátlan, szabadon kiosztható műszakok). Felhasználó törlése esetén a kapcsolat `SET NULL` viselkedéssel megőrzi a műszakrekordot. Az átfedésvizsgálatok gyorsítására összetett index található a `(UserId, StartTime, EndTime)` oszlopokon.

---

### Backend architektúra és REST API végpontok

A backend rétegezett szerkezetet követ (`Controllers`, `Services`, `Data`, `Models`, `DTOs`):
- **Szerepkör-védelem:** A publikus `/api/auth/register` végpont nem fogad el szerepkört a klienstől, minden új regisztráció kötelezően `Employee` joggal jön létre. Az adminisztrátori műveletek `[Authorize(Roles = "Admin")]` attribútummal védettek.
- **Üzleti szabályok (`ShiftRules`):** Műszak létrehozásakor és módosításakor a szerver minden időpontot UTC-re konvertál, ellenőrzi, hogy a műszak hossza 1 és 16 óra között van-e, valamint adatbázisszinten megakadályozza, hogy egy dolgozónak két időben átfedő műszakja legyen (`409 Conflict`).

#### Jelenlegi REST API végpontok

| Metódus | Végpont | Jogosultság | Leírás | Főbb státuszkódok |
| :--- | :--- | :--- | :--- | :--- |
| `GET` | `/api/health` | Publikus | API és PostgreSQL adatbázis-kapcsolat ellenőrzése | `200 OK` |
| `POST` | `/api/auth/register` | Publikus | Új dolgozó regisztrációja (`Employee` szerepkörrel) | `201 Created`, `400 Bad Request`, `409 Conflict` |
| `POST` | `/api/auth/login` | Publikus | Bejelentkezés e-mail/jelszó párral, JWT token kiadása | `200 OK`, `401 Unauthorized` |
| `GET` | `/api/auth/me` | Bejelentkezett | Aktuális bejelentkezett felhasználó adatainak lekérése | `200 OK`, `401 Unauthorized` |
| `GET` | `/api/users` | `Admin` | Regisztrált felhasználók listázása műszak-kiosztáshoz | `200 OK`, `401`, `403 Forbidden` |
| `GET` | `/api/shifts/my` | Bejelentkezett | Saját műszakok lekérése (opcionális `from`, `to` szűrővel) | `200 OK`, `401` |
| `GET` | `/api/shifts` | `Admin` | Teljes csapatbeosztás lekérése (opcionális `from`, `to` szűrővel) | `200 OK`, `401`, `403` |
| `POST` | `/api/shifts` | `Admin` | Új műszak létrehozása időtartam- és ütközésvizsgálattal | `201 Created`, `400`, `409 Conflict` |
| `PUT` | `/api/shifts/{id}` | `Admin` | Meglévő műszak módosítása / átosztása ütközésvizsgálattal | `200 OK`, `400`, `404`, `409 Conflict` |
| `DELETE` | `/api/shifts/{id}` | `Admin` | Műszak törlése | `204 No Content`, `404 Not Found` |

---

### Kliensoldal (Webes, mobilon is használható felület)

A frontend Next.js App Router és Tailwind CSS alapokra épül, mobile-first reszponzív kialakítással (mobil kijelzőn egymás alá rendeződő kártyák és gombok, asztali nézetben többszlopos elrendezés és statisztikai sáv):
- **Állapotkezelés (`AuthContext`):** A JWT tokent `localStorage`-ban tárolja, oldalbetöltéskor a `/api/auth/me` végponton validálja a munkamenetet, és védi a belső útvonalakat.
- **Központi API kliens (`src/lib/api.ts`):** Automatikusan csatolja az `Authorization: Bearer <token>` fejlécet, és kinyeri a backend magyar nyelvű hibaüzeneteit (`message` és validációs `errors` mezők).
- **Oldalak és komponensek:**
  - `/` – Állapotfüggő átirányítás (`/dashboard` vagy `/login`).
  - `/login` – Bejelentkezési űrlap hibakezeléssel.
  - `/register` – Regisztrációs űrlap (jelszóhossz- és egyezés-ellenőrzéssel), sikeres regisztráció után átirányítás a `/login` oldalra Sonner toast visszajelzéssel.
  - `/dashboard` – Szerepkör-alapú irányítópult: statisztikai kártyák (műszakok száma, összes óra, következő műszak / gazdátlan műszakok száma), nézetváltó Adminoknak (`Teljes beosztás` / `Saját műszakok`), műszaklista és törlés.
  - `CreateShiftModal` – Új műszak felvétele modális ablakban, éjszakai (éjfélen átnyúló) műszakok automatikus dátumkezelésével.

---

## 3. Műszaki feltételek

### Futtatáshoz szükséges szoftverek és verziók

| Szoftver | Ajánlott / használt verzió | Cél |
| :--- | :--- | :--- |
| **.NET SDK** | .NET 11.0 Preview (vagy .NET 8/9 LTS, a `.csproj` célkeretrendszerével egyezően) | Backend fordítása, futtatása és tesztelése |
| **EF Core CLI (`dotnet-ef`)** | Globális .NET tool (`dotnet tool install --global dotnet-ef`) | Adatbázis-migrációk futtatása |
| **Node.js & npm** | Node.js 20 LTS vagy újabb, npm 10+ | Next.js frontend futtatása |
| **PostgreSQL** | PostgreSQL 15+ (helyi példány vagy Supabase Session Pooler) | Relációs adatbázis |
| **Git** | Git 2.40+ | Forráskód letöltése |
| **Böngésző** | Modern böngésző (Chrome, Edge, Firefox, Safari – asztali vagy mobil) | Kliensoldal használata |

### Telepítés és helyi futtatás lépései

#### 1. Projekt letöltése
```bash
git clone [https://github.com/bqnce/shiftflow.git](https://github.com/bqnce/shiftflow.git)
cd shiftflow
```

#### 2. Backend beállítása és indítása
Lépj a backend projekt mappájába:
```bash
cd backend/ShiftFlow.Api
```

Állítsd be a bizalmas konfigurációkat `user-secrets` segítségével (ezek nem kerülnek verziókövetésbe):
```bash
dotnet user-secrets init
dotnet user-secrets set "ConnectionStrings:DefaultConnection" "Host=<POOLER_HOST>;Port=5432;Database=postgres;Username=<DB_USER>;Password=<DB_PASSWORD>;SSL Mode=Require;Trust Server Certificate=true"
dotnet user-secrets set "Jwt:Key" "<LEGALABB_32_KARAKTERES_TITKOS_KULCS>"
dotnet user-secrets set "Jwt:Issuer" "ShiftFlow.Api"
dotnet user-secrets set "Jwt:Audience" "ShiftFlow.Client"
```

Futtasd le az adatbázis-migrációkat, majd indítsd el az API-t:
```bash
dotnet ef database update
dotnet run
```
Az API alapértelmezetten a `http://localhost:5021` címen indul el.
- Állapotellenőrzés: `http://localhost:5021/api/health` (`"databaseConnected": true`)
- Swagger felület: `http://localhost:5021/swagger`

#### 3. Frontend beállítása és indítása
Új terminálban lépj a `frontend` mappába:
```bash
cd frontend
```

Hozd létre a `.env.local` fájlt a `.env.example` alapján:
```env
NEXT_PUBLIC_API_URL=http://localhost:5021
```

Telepítsd a függőségeket és indítsd el a fejlesztői szervert:
```bash
npm install
npm run dev
```
Az alkalmazás a `http://localhost:3000` címen érhető el.

---

## 4. Felhasználói leírás

### 4.1. Regisztráció és bejelentkezés
1. Az alkalmazás megnyitásakor (`http://localhost:3000`) a még nem bejelentkezett felhasználó automatikusan a **Bejelentkezés (`/login`)** oldalra kerül.
2. Új fiók létrehozásához kattints a **Regisztráció** linkre (`/register`), add meg a teljes neved, e-mail címed és egy legalább 8 karakteres jelszót (megerősítéssel).
3. Sikeres regisztráció után az alkalmazás visszairányít a bejelentkezési képernyőre, és jobb felül zöld értesítésben (toast) jelzi a sikeres műveletet.
4. Jelentkezz be a megadott e-mail címmel és jelszóval. Hibás adatok esetén magyar nyelvű hibaüzenet jelenik meg.

![Bejelentkezési képernyő](./images/01-login.png)
![Regisztrációs képernyő és sikeres toast értesítés](./images/02-register.png)

### 4.2. Dolgozói nézet (`Employee`)
Bejelentkezés után a dolgozó a **Saját műszakjaim** irányítópultra érkezik:
- A felső fejlécben látható a szerepkör jelvény (`Dolgozó`), a felhasználó neve és a **Kijelentkezés** gomb.
- A statisztikai kártyák összegzik a listázott műszakok számát, az összes tervezett óraszámot és a legközelebbi műszak kezdési időpontját.
- A listában időrendben jelennek meg a saját műszakok dátummal, kezdés–befejezés intervallummal, óraszámmal, pozícióval és megjegyzéssel. A dolgozó mások műszakjait nem látja, és nem módosíthatja a beosztást.

![Dolgozói dashboard nézet](./images/03-employee-dashboard.png)

### 4.3. Műszakvezetői nézet (`Admin`)
Admin jogosultsággal belépve (a jelenlegi verzióban az első Admin szerepkör adatbázisban állítható be a `Users.Role` mező `Admin` értékre módosításával) kibővített kezelőfelület érhető el:
- **Nézetváltó:** Egy kattintással lehet váltani a **Teljes beosztás** (minden dolgozó és gazdátlan műszak) és a **Saját műszakok** között.
- **Gazdátlan műszakok figyelése:** A harmadik statisztikai kártya kiemeli, hány műszakhoz nincs még dolgozó rendelve.
- **Új műszak létrehozása (`+ Új műszak`):** A felugró ablakban kiválasztható a dolgozó (vagy gazdátlan állapot), a dátum, a kezdési/befejezési időpont (éjszakai műszaknál automatikusan másnapra tolja a végét), a pozíció és opcionális megjegyzés. Ha az adott dolgozónak már van átfedő műszakja, a rendszer piros toast üzenetben megakadályozza a mentést.
- **Műszak törlése:** A műszakkártyák jobb szélén lévő **Törlés** gombbal, megerősítés után eltávolítható a beosztás.

![Admin teljes beosztás nézet](./images/04-admin-dashboard.png)
![Új műszak létrehozása ablak és ütközésfigyelmeztetés](./images/05-create-shift-modal.png)
![Mobil reszponzív nézet](./images/06-mobile-view.png)

---

## 5. Tesztelés

### 5.1. Automatizált egységtesztek (xUnit)

A backend üzleti szabályait a `backend/ShiftFlow.Tests/ShiftRulesTests.cs` tesztosztály ellenőrzi adatbázis-függőség nélkül.

**Futtatási parancs:**
```bash
cd backend
dotnet test
```

**Megírt tesztesetek és eredmények (6/6 sikeres):**

| # | Teszt metódus neve | Tesztelt eset | Elvárt eredmény | Eredmény |
| :---: | :--- | :--- | :--- | :---: |
| 1 | `ValidateTimeRange_Valid8HourShift_ReturnsValid` | Szabályos 8 órás műszak (08:00–16:00) | Érvényes (`true`, nincs hibaüzenet) | Sikeres |
| 2 | `ValidateTimeRange_EndBeforeStart_ReturnsInvalid` | Befejezés korábbi, mint a kezdés (16:00–08:00) | Érvénytelen (`false`) | Sikeres |
| 3 | `ValidateTimeRange_OutOfBoundsDuration_ReturnsInvalid(30)` | 1 óránál rövidebb műszak (30 perc) | Érvénytelen (`false`) | Sikeres |
| 4 | `ValidateTimeRange_OutOfBoundsDuration_ReturnsInvalid(1020)` | 16 óránál hosszabb műszak (17 óra) | Érvénytelen (`false`) | Sikeres |
| 5 | `HasOverlap_PartiallyOverlappingShifts_ReturnsTrue` | Részben átfedő műszakok (08:00–16:00 és 14:00–22:00) | Átfedés észlelve (`true`) | Sikeres |
| 6 | `HasOverlap_BackToBackShifts_ReturnsFalse` | Közvetlenül egymás utáni műszakok (08:00–16:00 és 16:00–22:00) | Nincs átfedés (`false`) | Sikeres |

### 5.2. Manuális API és végponttól végpontig (E2E) tesztek

A fejlesztés során Swagger, PowerShell (`Invoke-RestMethod`) és böngésző segítségével ellenőrzött folyamatok:

| Teszteset | Lépések | Elvárt viselkedés | Állapot |
| :--- | :--- | :--- | :---: |
| Adatbázis-kapcsolat | `GET /api/health` hívása | `200 OK`, `databaseConnected: true` | Sikeres |
| Duplikált regisztráció | Regisztráció már létező e-mail címmel | `409 Conflict` magyar hibaüzenettel | Sikeres |
| Regisztrációs folyamat (UI) | Regisztráció `/register` oldalon | Átirányítás `/login`-ra, zöld toast értesítés, nincs automatikus belépés | Sikeres |
| Munkamenet megőrzése | Bejelentkezés után `F5` a `/dashboard` oldalon | `/api/auth/me` hitelesít, a felhasználó bejelentkezve marad | Sikeres |
| Szerepkör-védelem | `Employee` felhasználóval belépés a dashboardra | Csak saját műszakok látszanak; nincs létrehozás/törlés gomb | Sikeres |
| Műszakütközés blokkolása | Admin azonos idősávra vesz fel második műszakot ugyanannak a dolgozónak | Backend `409 Conflict`, frontend piros toast üzenet | Sikeres |
| Műszak törlése | Admin töröl egy műszakot a felületen | `204 No Content`, lista és statisztikák azonnal frissülnek | Sikeres |

---

## 6. Csapatmunka

A csapat a verziókövetéshez GitHub monorepo struktúrát (`backend/`, `frontend/`, `docs/`) használ.

| Csapattag neve | Szerepkör / Felelősségi terület | Eddigi főbb elvégzett feladatok |
| :--- | :--- | :--- |
| **Csobádi Bence** | *[pl. Full-stack fejlesztő / Projektvezető]* | Monorepo és GitHub repó létrehozása, Supabase PostgreSQL bekötése, ASP.NET Core autentikáció (JWT, BCrypt), `Shifts` API és ütközésvizsgálat, xUnit tesztek, Next.js auth és Dashboard felület |
| **[Csapattárs 2 neve]** | *[feladatkör kitöltendő]* | *[elvégzett feladatok kitöltendők]* |
| **[Csapattárs 3 neve]** | *[feladatkör kitöltendő – töröld a sort, ha ketten vagytok]* | *[elvégzett feladatok kitöltendők]* |