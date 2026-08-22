# Scoring Tabulator

Web-based scoring tabulator para sa school events (Buwan ng Wika, Acquaintance
Party, Intramurals, atbp.), may **Admin** at **Judge** accounts, login/logout,
at filter per level (Elementary, Junior High School, Senior High School,
College). Gawa gamit ang **TypeScript** sa backend (Express API) at frontend
(React). Navy blue + gold theme.

## Roles

- **Admin** — gumagawa ng mga account (admin/judge), gumagawa at nagse-set up
  ng events (pangalan, petsa, schedule, level/category), nagdaragdag ng
  criteria, contestants, at nag-a-assign ng mga judge sa bawat event.
- **Judge** — mag-lo-login gamit ang sariling account, makikita lang ang mga
  event na naka-assign sa kanya, at doon lang siya makaka-score. Pwedeng
  maraming judge account nang sabay-sabay, bawat isa may sariling login at
  makikita lang nila ang sarili nilang score entries.

Bawat event ay may sariling bilang ng **judging criteria** na itinakda ng
admin (hal. 3, 5, o ilang criteria man) — awtomatikong sumusunod dito ang
scoring form na makikita ng judge, walang extra na code na kailangan.

## Features

- **Login / Logout** — session-based (12 hours), naka-save sa browser kaya
  hindi kailangang mag-login ulit kada refresh.
- **Users (Admin only)** — gumawa ng admin o judge account, i-reset ang
  password, baguhin ang role, o burahin ang account.
- **Events** — bawat event may pangalan, petsa, schedule (oras/lugar), at
  **level/category** (Elementary, Junior High School, Senior High School,
  College). May filter dropdown para makita lang ang events sa piniling level.
- **Criteria** — magdagdag ng judging criteria per event na may weight (%)
  (hal. Costume 40%, Presentation 60%). Ilan man ang criteria na itakda dito,
  siya ring bilang ng score fields na lalabas sa judge.
- **Contestants / Entries** — magdagdag ng contestants, teams, o sections.
- **Judge Assignment** — pipiliin ng admin kung sinong judge account (mula sa
  Users) ang maka-a-access at maka-score sa bawat event. Pwedeng maraming
  judge sa iisang event.
- **Judging** — kapag naka-login ang isang judge, makikita lang niya ang mga
  event na naka-assign sa kanya. Pumipili siya ng contestant at naglalagay ng
  score (0–100) per criterion — laging sarili niyang score lang ang
  nagagalaw niya. Pwedeng i-edit/update ang score anumang oras.
- **Results & Tally** — automatic na kinukwenta ang weighted score per judge,
  ang final score (average ng lahat ng judges), at ang overall ranking.
  May "Breakdown" view para makita ang score ng bawat judge per criterion.
  May "Complete / Pending" status para malaman kung sino pang contestant ang
  kulang sa score. May Print/Export button (browser print to PDF).
- Lahat ng datos naka-save sa isang JSON file sa server (`server/data/db.json`)
  — hindi nawawala kahit i-restart ang server.

## Requirements

- [Node.js](https://nodejs.org) version 18 o mas bago (may kasama nang npm).

## Paano patakbuhin (unang beses)

Buksan ang terminal / command prompt sa loob ng naka-unzip na folder.

### 1. I-install at i-build ang server

```bash
cd server
npm install
npm run build
```

### 2. I-install at i-build ang client (frontend)

```bash
cd ../client
npm install
npm run build
```

### 3. Patakbuhin ang server

```bash
cd ../server
npm start
```

Makikita mo ang message na:

```
Scoring Tabulator server running on http://localhost:4000
```

Buksan lang ang **http://localhost:4000** sa browser (Chrome/Edge) — dito na
gagana ang buong app (frontend + API sa iisang server/port lang).

> Tip: Pwede mo ring i-access ito sa ibang computer sa parehong WiFi gamit ang
> IP address ng server computer, hal. `http://192.168.1.5:4000` — kapaki-pakinabang
> kung maraming judges na gagamit ng sarili nilang phone/laptop.

### Sa susunod na pagpapatakbo

Hindi mo na kailangan ulitin ang `npm install` / `npm run build` maliban kung
may binago kang code. Sapat na ang:

```bash
cd server
npm start
```

## Unang login (default admin account)

Sa unang pagpapatakbo, awtomatikong gagawa ang app ng default admin account:

```
Username: admin
Password: admin123
```

**Mahalaga:** Pagkatapos mag-login, pumunta agad sa **Users** at palitan ang
password nito (o gumawa ng bagong admin account) para sa seguridad, lalo na
kung online i-de-deploy ang app.

> Tandaan: naka-store lang ang session sa memory ng server, kaya kapag
> nag-restart ang server, kailangan mag-login ulit ang lahat.

## Paano gamitin

### Bilang Admin

1. **Log in** gamit ang admin account.
2. Pumunta sa **Users** para gumawa ng judge account para sa bawat hurado
   (username + password + full name). Pwede ring gumawa ng ibang admin.
3. Pumunta sa **Events** — gumawa ng event: pangalan, **level/category**
   (Elementary / Junior High / Senior High / College), petsa, at schedule.
   May filter dropdown sa itaas para tingnan lang ang events sa isang level.
4. Pindutin ang **Setup** ng event para magdagdag ng:
   - **Criteria** — pangalan + weight % (dapat umabot sa 100% ang total).
   - **Contestants / Entries**.
   - **Judges** — piliin dito kung sinong judge account (mula sa Users) ang
     maka-a-access sa event na ito. Pwedeng piliin ang parehong judge sa
     maraming event, at pwedeng maraming judge sa iisang event.
5. Pindutin ang **Results** para makita ang live tally, ranking, at breakdown
   per judge.

### Bilang Judge

1. **Log in** gamit ang judge account na ginawa ng admin.
2. Makikita mo lang ang mga event na **naka-assign sa iyo** sa **My Events**
   (may filter din per level).
3. Pindutin ang **Judge Now** — pumili ng contestant, ilagay ang score sa
   bawat criterion (kung ilan ang itinakdang criteria ng admin, siya ring
   bilang ng score fields dito), i-save. Ulitin para sa bawat contestant.
4. Pindutin ang **Results** para makita ang live tally.

## Project structure

```
tabulator/
├── server/          Express + TypeScript API, JSON file storage
│   ├── src/
│   │   ├── index.ts        Entry point / serves built client
│   │   ├── db.ts            JSON file database + default admin seeding
│   │   ├── auth.ts          Password hashing + session tokens
│   │   ├── types.ts
│   │   ├── middleware/
│   │   │   └── auth.ts      authenticate / requireAdmin / requireJudge
│   │   └── routes/          auth, users, events, criteria, contestants,
│   │                        judges (assignment), scores, results
│   └── data/db.json         Auto-created — lahat ng data dito naka-save
└── client/          React + TypeScript (Vite) frontend
    └── src/
        ├── AuthContext.tsx  Login/logout/session restore
        ├── pages/
        │   ├── LoginPage, AdminEventsPage, UsersPage, SetupPage,
        │   │   JudgeDashboardPage, JudgingPage, ResultsPage
        ├── api.ts           API client (may Authorization header na)
        ├── types.ts
        └── index.css        Navy blue / gold theme
```

## Notes

- Iisang laptop/PC lang ang kailangan patakbuhin — ang mga judges pwedeng
  kumonekta gamit ang browser nila (kung same WiFi) o direkta sa parehong PC,
  bawat isa may sariling login.
- Kung gusto mong i-deploy online (hal. sa Render.com), i-set lang ang
  **Build Command** sa `cd client && npm install && npm run build && cd ../server && npm install && npm run build`
  at ang **Start Command** sa `cd server && npm start`. I-set din ang
  environment variable na `PORT` kung required ng hosting provider, at
  **`JWT_SECRET`** (kahit anong mahabang random string) para hindi
  nagre-reset ang session signing key kada restart ng server — awtomatiko
  na itong babasahin ng server.
