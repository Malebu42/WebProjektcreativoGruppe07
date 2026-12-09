# Projektdokumentation – WebProjekt creativo (Gruppe 07)

Stand: 09.12.2026, Branch `Beitrage`

Diese Dokumentation beschreibt den aktuellen Stand des Codes. Sie erklärt die verwendete Technik, den Aufbau des Projekts, den Weg einer Anfrage durch die App und den Aufbau der Datenbank. Den größten Teil macht **Abschnitt 5** aus: Dort wird **jedes Script des Projekts einzeln** erklärt, nach Ordnern sortiert.

Zu jeder Erklärung steht der **zugehörige Ausschnitt aus dem echten Code**. Die erste Kommentarzeile im Codeblock nennt die Datei. `// …` bedeutet, dass an dieser Stelle Code weggelassen wurde.

---

## Inhalt

1. [Überblick](#1-überblick)
2. [Projekt starten](#2-projekt-starten)
3. [Ordnerstruktur](#3-ordnerstruktur)
4. [Wie eine Anfrage verarbeitet wird](#4-wie-eine-anfrage-verarbeitet-wird)
5. [Alle Scripts im Einzelnen](#5-alle-scripts-im-einzelnen)
   - [5.1 Einstiegspunkte: `ace.js` und `bin/`](#51-einstiegspunkte-acejs-und-bin)
   - [5.2 Projektkonfiguration: `adonisrc.ts`, `vite.config.ts`, `eslint.config.js`, `tsconfig.json`](#52-projektkonfiguration)
   - [5.3 Startdateien: `start/`](#53-startdateien-start)
   - [5.4 Middleware: `app/middleware/`](#54-middleware-appmiddleware)
   - [5.5 Fehlerbehandlung: `app/exceptions/handler.ts`](#55-fehlerbehandlung-appexceptionshandlerts)
   - [5.6 Controller: `app/controllers/`](#56-controller-appcontrollers)
   - [5.7 Validatoren: `app/validators/`](#57-validatoren-appvalidators)
   - [5.8 Datenbankzugriff ohne Models: Lucid Queries und `app/auth/`](#58-datenbankzugriff-ohne-models-lucid-queries-und-appauth)
   - [5.9 Datenbank-Scripts: `database/`](#59-datenbank-scripts-database)
   - [5.10 Konfiguration der Pakete: `config/`](#510-konfiguration-der-pakete-config)
   - [5.11 Frontend-Script: `resources/js/app.js`](#511-frontend-script-resourcesjsappjs)
   - [5.12 Tests: `tests/bootstrap.ts`](#512-tests-testsbootstrapts)
   - [5.13 Generierte Dateien: `.adonisjs/server/`](#513-generierte-dateien-adonisjsserver)
6. [Routen](#6-routen)
7. [Datenbank: Tabellen und Beziehungen](#7-datenbank-tabellen-und-beziehungen)
8. [Frontend: Views, Komponenten, CSS](#8-frontend-views-komponenten-css)
9. [Sicherheit](#9-sicherheit)
10. [Wichtige Befehle](#10-wichtige-befehle)
11. [Was fehlt noch / nächste Schritte](#11-was-fehlt-noch--nächste-schritte)

---

## 1. Überblick

**creativo** ist eine Plattform für kreative Arbeiten wie Fotografie, Illustration oder Design. Nutzer veröffentlichen ihre Arbeiten als Beiträge. Andere Nutzer können Beiträge liken und kommentieren und einander folgen. Über solche Aktionen wird man per Benachrichtigung informiert.

### Technik

| Bereich | Technik | Wofür |
|---|---|---|
| Backend-Framework | **AdonisJS 7** (TypeScript, Node.js ≥ 24) | Routing, Controller, Middleware, Konfiguration |
| Datenbank | **Lucid** (Datenbank-Paket von AdonisJS) + **SQLite** (`better-sqlite3`) | Tabellen, Migrations, **Lucid Queries** (Query Builder `db`, keine Models) |
| Templates | **Edge.js** | HTML wird auf dem Server gerendert |
| Validierung | **VineJS** | Formulareingaben prüfen |
| Auth | `@adonisjs/auth` (Session-Guard) | Login per Session-Cookie |
| Sicherheit | `@adonisjs/shield` | CSRF-Schutz, Security-Header |
| Rate Limiting | `@adonisjs/limiter` | Login-Versuche begrenzen |
| Datei-Speicher | `@adonisjs/drive` (Treiber `fs`) | Hochgeladene Bilder in `storage/` ablegen und unter `/uploads` ausliefern |
| Frontend-Build | **Vite** | CSS/JS bündeln, Hot Reload |
| Frontend-Interaktivität | **Alpine.js** | kleine Interaktionen (Theme-Umschalter, Alerts) |
| Icons | `edge-iconify` + Lucide-Icons | `@svg('lucide:house')` in Templates |
| Tests | **Japa** | Test-Runner (noch keine Tests geschrieben) |

Die Pakete und Versionen stehen in der `package.json`:

```json
// package.json (Auszug)
"engines": { "node": ">=24.0.0" },
"dependencies": {
  "@adonisjs/auth": "^10.1.0",
  "@adonisjs/core": "^7.5.2",
  "@adonisjs/drive": "^4.0.0",
  "@adonisjs/limiter": "^3.0.1",
  "@adonisjs/lucid": "^22.4.2",
  "@adonisjs/session": "^8.1.0",
  "@adonisjs/shield": "^9.0.0",
  "@adonisjs/static": "^2.0.1",
  "@adonisjs/vite": "^6.0.2",
  "@vinejs/vine": "^4.4.0",
  "better-sqlite3": "^13.0.3",
  "edge-iconify": "^2.0.2",
  "edge.js": "^6.5.1",
  "luxon": "^3.7.2",
  "reflect-metadata": "^0.2.2"
},
"devDependencies": {
  "@iconify-json/lucide": "^1.2.136",
  "@japa/runner": "^5.3.0",
  "alpinejs": "^3.17.4",
  "vite": "^8.3.0",
  // …
}
```

Die App ist eine **klassische, serverseitig gerenderte Web-App** ohne React oder Vue. Der Server liefert fertiges HTML, Formulare werden per normalem POST abgeschickt:

```ts
// app/controllers/posts_controller.ts – Controller rendert eine Edge-View zu HTML
return view.render('pages/posts/create', { categories })
```

---

## 2. Projekt starten

```bash
npm install                 # Abhängigkeiten installieren
node ace migration:run      # Tabellen anlegen (bzw. neue Migrations nachziehen)
node ace db:seed            # Startdaten (Kategorien) einfügen – nur bei leerer Datenbank
npm run dev                 # Dev-Server mit Hot Reload starten
```

Danach läuft die App unter **http://localhost:3333**.

> **Achtung, Stand Git:** In der `.gitignore` sind die Zeilen für `tmp/*` und `.env` aktuell **auskommentiert**. Deshalb sind `.env` (inkl. `APP_KEY`) und die Datenbank `tmp/db.sqlite3` **im Repository eingecheckt**. Das heißt:
> - Wer das Repo klont, hat schon eine `.env` und muss `node ace generate:key` nicht ausführen.
> - Alle teilen sich denselben Datenbank-Stand aus Git. Lokale Änderungen an der DB erzeugen Git-Änderungen und können beim Mergen Konflikte geben (die Datei ist binär und lässt sich nicht zusammenführen).
> - Siehe auch [Abschnitt 9](#9-sicherheit) und [Abschnitt 11](#11-was-fehlt-noch--nächste-schritte).
>
> ```gitignore
> # .gitignore (Auszug)
> # tmp/*
> # !tmp/.gitkeep
>
> # Secrets
> # .env
> # .env.local
> ```

Datenbank komplett neu aufsetzen:

```bash
node ace migration:fresh --seed   # ACHTUNG: löscht alle Tabellen und Daten
```

Hochgeladene Bilder landen im Ordner `storage/` (Unterordner `avatars/` und `posts/`). Der Ordner ist in `config/drive.ts` festgelegt:

```ts
// config/drive.ts (Auszug)
fs: services.fs({
  location: app.makePath('storage'),
  // …
}),
```

### Umgebungsvariablen (`.env`)

Welche Variablen es gibt und welchen Typ sie haben, prüft [start/env.ts](../start/env.ts). Fehlt eine Variable oder hat sie einen ungültigen Wert, startet die App nicht.

| Variable | Beispiel | Bedeutung |
|---|---|---|
| `TZ` | `UTC` | Zeitzone |
| `PORT` | `3333` | Port des Servers |
| `HOST` | `localhost` | Host |
| `NODE_ENV` | `development` | `development`, `production` oder `test` |
| `LOG_LEVEL` | `info` | Wie viel geloggt wird |
| `APP_KEY` | (geheim) | Schlüssel zum Verschlüsseln und Signieren von Cookies |
| `APP_URL` | `http://localhost:3333` | Basis-URL der App |
| `SESSION_DRIVER` | `cookie` | Wo Sessions gespeichert werden (`cookie`, `memory`, `database`) |
| `LIMITER_STORE` | `database` | Wo der Limiter seine Zähler speichert (`database` = Tabelle `rate_limits`, `memory` = Arbeitsspeicher) |
| `DRIVE_DISK` | `fs` | Welcher Datei-Speicher verwendet wird (aktuell nur `fs` = lokale Festplatte) |

So sieht die `.env` aus (Schlüssel hier ersetzt):

```bash
# .env
# Node
TZ=UTC
PORT=3333
HOST=localhost
NODE_ENV=development

# App
LOG_LEVEL=info
APP_KEY=<geheim>
APP_URL=http://${HOST}:${PORT}

# Session
SESSION_DRIVER=cookie
LIMITER_STORE=database
DRIVE_DISK=fs
```

`TZ` steht zwar in der `.env`, wird in `start/env.ts` aber nicht geprüft. Node.js liest die Variable selbst.

---

## 3. Ordnerstruktur

```
├── ace.js                   Einstiegspunkt für die Kommandozeile (node ace …)
├── adonisrc.ts              Zentrale AdonisJS-Konfiguration (Provider, Preloads, Tests)
├── vite.config.ts           Konfiguration des Frontend-Builds
├── eslint.config.js         Linter-Regeln
├── bin/                     Startskripte: server.ts, console.ts, test.ts
├── app/
│   ├── auth/                Eigener User-Provider für den Login (lädt User per Query)
│   ├── controllers/         Controller: Logik hinter den Routen, inkl. aller Lucid Queries
│   ├── exceptions/          Zentrale Fehlerbehandlung (handler.ts)
│   ├── middleware/          Middleware (auth, guest, …)
│   └── validators/          VineJS-Validatoren für Formulare
├── config/                  Konfiguration der einzelnen Pakete
├── database/
│   ├── migrations/          Migrations: erzeugen die Tabellen
│   └── seeders/             Startdaten
├── resources/
│   ├── css/                 app.css (Basis) + layout.css + auth.css
│   ├── js/app.js            Alpine.js-Komponenten
│   └── views/               Edge-Templates (Seiten, Layouts, Komponenten)
├── start/
│   ├── routes.ts            Alle Routen
│   ├── kernel.ts            Middleware-Registrierung
│   ├── env.ts               Prüfung der Umgebungsvariablen
│   ├── limiter.ts           Vorlage für Rate-Limit-Middleware (aktuell ungenutzt)
│   ├── validator.ts         Globale VineJS-Einstellungen
│   └── view.ts              Edge-Plugins (Icons)
├── storage/                 Hochgeladene Dateien (avatars/, posts/)
├── tests/bootstrap.ts       Test-Setup (Japa)
├── tmp/                     SQLite-Datenbank db.sqlite3
└── .adonisjs/               Von AdonisJS generierte Dateien (z. B. Controller-Index)
```

### Import-Aliase

In `package.json` (Feld `imports`) sind Kurzpfade definiert, damit man keine langen relativen Pfade schreiben muss:

```json
// package.json (Auszug)
"imports": {
  "#controllers/*": "./app/controllers/*.js",
  "#exceptions/*": "./app/exceptions/*.js",
  "#auth/*": "./app/auth/*.js",
  "#generated/*": "./.adonisjs/server/*.js",
  "#middleware/*": "./app/middleware/*.js",
  "#validators/*": "./app/validators/*.js",
  "#database/*": "./database/*.js",
  "#start/*": "./start/*.js",
  "#config/*": "./config/*.js",
  // …
}
```

Verwendet werden sie so:

```ts
import { DbUserProvider } from '#auth/db_user_provider'   // → app/auth/db_user_provider.ts
import { signupValidator } from '#validators/user'
import { middleware } from '#start/kernel'
import { controllers } from '#generated/controllers'  // → .adonisjs/server/controllers.ts
```

Im Alias steht die Endung `.js`, gemeint sind die `.ts`-Dateien. Node.js übersetzt das beim Ausführen automatisch.

---

## 4. Wie eine Anfrage verarbeitet wird

Am Beispiel „Nutzer schickt das Registrierungsformular ab“:

```
Browser  ──POST /signup──►  Server-Middleware  ──►  Router-Middleware  ──►  Route-Middleware  ──►  Controller  ──►  Antwort
                            (container bindings,    (bodyparser,           (guest)                NewAccount
                             static, vite)           session, shield,                             .store()
                                                     auth init,
                                                     silent auth)
```

1. **Server-Middleware** läuft bei *jeder* Anfrage, auch wenn es keine passende Route gibt.
2. **Router-Middleware** läuft bei jeder Anfrage, für die eine Route existiert.
3. **Benannte Middleware** (`guest`, `auth`) hängt nur an bestimmten Routen.
4. Der **Controller** macht die eigentliche Arbeit und gibt eine Antwort zurück. Entweder rendert er HTML oder er leitet weiter.
5. Tritt ein Fehler auf, kümmert sich der **Exception-Handler** darum.

Die Schritte 1, 2 und 5 sind in `start/kernel.ts` registriert:

```ts
// start/kernel.ts (Auszug)
server.errorHandler(() => import('#exceptions/handler'))          // 5. Fehler

server.use([                                                      // 1. Server-Middleware
  () => import('#middleware/container_bindings_middleware'),
  () => import('@adonisjs/static/static_middleware'),
  () => import('@adonisjs/vite/vite_middleware'),
])

router.use([                                                      // 2. Router-Middleware
  () => import('@adonisjs/core/bodyparser_middleware'),
  () => import('@adonisjs/session/session_middleware'),
  () => import('@adonisjs/shield/shield_middleware'),
  () => import('@adonisjs/auth/initialize_auth_middleware'),
  () => import('#middleware/silent_auth_middleware'),
])
```

Schritte 3 und 4 stehen in `start/routes.ts`:

```ts
// start/routes.ts (Auszug)
router
  .group(() => {
    router.post('signup', [controllers.NewAccount, 'store'])      // 4. Controller
    // …
  })
  .use(middleware.guest())                                        // 3. benannte Middleware
```

Welche Datei welchen Schritt erledigt, steht in [5.3 `start/kernel.ts`](#startkernelts), [5.4 Middleware](#54-middleware-appmiddleware) und [5.5 Fehlerbehandlung](#55-fehlerbehandlung-appexceptionshandlerts).

---

## 5. Alle Scripts im Einzelnen

### 5.1 Einstiegspunkte: `ace.js` und `bin/`

Node.js kann TypeScript nicht direkt ausführen. Deshalb gibt es kleine Startdateien, die TypeScript vorbereiten und dann die App hochfahren.

#### [`ace.js`](../ace.js)

Wird bei **jedem** `node ace …`-Befehl ausgeführt.

1. `import '@poppinss/ts-exec'` registriert einen Hook, damit Node `.ts`-Dateien laden kann.
2. Danach wird `bin/console.ts` importiert, das die eigentliche Kommandozeile startet.

```js
// ace.js
/*
| DO NOT MODIFY THIS FILE AS IT WILL BE OVERRIDDEN DURING THE BUILD
| PROCESS.
*/

/**
 * Register hook to process TypeScript files using ts-node
 */
import '@poppinss/ts-exec'

/**
 * Import ace console entrypoint
 */
await import('./bin/console.js')
```

Die Datei ist die einzige JavaScript-Datei im Projekt und **darf nicht verändert werden**. Beim Production-Build wird sie überschrieben (siehe Kommentar oben in der Datei).

#### [`bin/console.ts`](../bin/console.ts)

Startet die **Kommandozeile Ace**, also `node ace migration:run`, `node ace make:controller` usw.

- `APP_ROOT` ist der Projektordner. Daraus löst AdonisJS alle Pfade auf.
- `IMPORTER` lädt Dateien relativ zum Projektordner.

```ts
// bin/console.ts (Auszug)
const APP_ROOT = new URL('../', import.meta.url)

const IMPORTER = (filePath: string) => {
  if (filePath.startsWith('./') || filePath.startsWith('../')) {
    return import(new URL(filePath, APP_ROOT).href)
  }
  return import(filePath)
}
```

- `Ignitor` ist der „Zündschlüssel“ von AdonisJS. Er bootet die App:
  - `app.booting(...)` lädt vorher `#start/env`, damit die Umgebungsvariablen geprüft sind.
  - `SIGTERM` (und bei PM2 auch `SIGINT`) beendet die App sauber.
  - `.ace().handle(process.argv.splice(2))` führt den Befehl aus, der hinter `node ace` steht.
- Bei einem Fehler wird er formatiert ausgegeben (`prettyPrintError`), und der Prozess endet mit Exit-Code 1.

```ts
// bin/console.ts (Auszug)
new Ignitor(APP_ROOT, { importer: IMPORTER })
  .tap((app) => {
    app.booting(async () => {
      await import('#start/env')
    })
    app.listen('SIGTERM', () => app.terminate())
    app.listenIf(app.managedByPm2, 'SIGINT', () => app.terminate())
  })
  .ace()
  .handle(process.argv.splice(2))
  .catch((error) => {
    process.exitCode = 1
    prettyPrintError(error)
  })
```

Die meisten Befehle booten die App nicht vollständig. Nur Befehle, die die App brauchen (z. B. Migrations), starten Provider und Datenbank. So steht es auch im Kopfkommentar der Datei:

```ts
// bin/console.ts
| Commands do not boot the application, unless the currently running command
| has "options.startApp" flag set to true.
```

#### [`bin/server.ts`](../bin/server.ts)

Startet den **HTTP-Server**. Aufbau wie `console.ts`, nur am Ende `.httpServer().start()` statt `.ace()`. Danach werden Provider, Preloads (`start/routes.ts`, `start/kernel.ts`, …) geladen, und der Server lauscht auf `HOST:PORT`.

```ts
// bin/server.ts (Auszug)
new Ignitor(APP_ROOT, { importer: IMPORTER })
  .tap((app) => {
    // … wie in console.ts
  })
  .httpServer()
  .start()
  .catch((error) => {
    process.exitCode = 1
    prettyPrintError(error)
  })
```

- `npm run dev` → `node ace serve --hmr` startet diese Datei und startet sie bei Codeänderungen neu (Hot Module Reload).
- `npm start` → `node bin/server.js` startet den fertigen Production-Build.

```json
// package.json (Auszug)
"scripts": {
  "start": "node bin/server.js",
  "dev": "node ace serve --hmr",
  // …
}
```

#### [`bin/test.ts`](../bin/test.ts)

Startet den **Test-Runner Japa**.

1. Setzt `NODE_ENV = 'test'`, damit z. B. Session und Limiter im Testmodus laufen.
2. Bootet die App mit `.testRunner()`.
3. Lädt `tests/bootstrap.ts` (Plugins und Hooks) und verbindet es mit den Test-Suites aus `adonisrc.ts`.
4. Liest CLI-Argumente wie `--files` oder `--tests` (`processCLIArgs`).
5. Nach allen Tests wird die App beendet (`teardown` + `app.terminate()`).

```ts
// bin/test.ts (Auszug)
process.env.NODE_ENV = 'test'                                       // 1.

// …
new Ignitor(APP_ROOT, { importer: IMPORTER })
  .tap((app) => { /* … wie in console.ts */ })
  .testRunner()                                                     // 2.
  .configure(async (app) => {
    const { runnerHooks, ...config } = await import('../tests/bootstrap.js')  // 3.

    processCLIArgs(process.argv.splice(2))                          // 4.
    configure({
      ...app.rcFile.tests,                                          // Suites aus adonisrc.ts
      ...config,
      ...{
        setup: runnerHooks.setup,
        teardown: runnerHooks.teardown.concat([() => app.terminate()]),  // 5.
      },
    })
  })
  .run(() => run())
```

Aufruf über `npm test` bzw. `node ace test`.

---

### 5.2 Projektkonfiguration

#### [`adonisrc.ts`](../adonisrc.ts)

Die **zentrale Konfiguration** von AdonisJS. Sie legt fest, was beim Start geladen wird.

| Bereich | Inhalt |
|---|---|
| `commands` | Welche Ace-Befehle verfügbar sind: Kernbefehle, Lucid (`migration:*`, `db:seed`, `make:model`), Session |
| `providers` | Pakete, die beim Start registriert werden: App, Hash, REPL (nur in `repl`/`test`), VineJS, Edge, Session, Vite, Shield, Static, Lucid, Auth, **Limiter**, **Drive** |
| `preloads` | Dateien, die beim Start einmal ausgeführt werden: `start/routes`, `start/kernel`, `start/validator`, `start/view` |
| `tests.suites` | Drei Suites: `unit` (`tests/unit/**/*.spec.ts`, 2 s Timeout), `functional` (30 s), `browser` (300 s) |
| `metaFiles` | Dateien, die mit in den Build kopiert werden: Edge-Templates und `public/**`. Änderungen daran starten den Server **nicht** neu. |
| `hooks.init` | `indexEntities()` erzeugt beim Start `.adonisjs/server/controllers.ts` (siehe 5.13) |
| `hooks.buildStarting` | Vite-Build-Hook: baut beim `npm run build` auch CSS/JS |

`commands`, `providers` und `preloads`:

```ts
// adonisrc.ts (Auszug)
commands: [
  () => import('@adonisjs/core/commands'),
  () => import('@adonisjs/lucid/commands'),
  () => import('@adonisjs/session/commands'),
],

providers: [
  () => import('@adonisjs/core/providers/app_provider'),
  () => import('@adonisjs/core/providers/hash_provider'),
  {
    file: () => import('@adonisjs/core/providers/repl_provider'),
    environment: ['repl', 'test'],
  },
  () => import('@adonisjs/core/providers/vinejs_provider'),
  () => import('@adonisjs/core/providers/edge_provider'),
  () => import('@adonisjs/session/session_provider'),
  () => import('@adonisjs/vite/vite_provider'),
  () => import('@adonisjs/shield/shield_provider'),
  () => import('@adonisjs/static/static_provider'),
  () => import('@adonisjs/lucid/database_provider'),
  () => import('@adonisjs/auth/auth_provider'),
  () => import('@adonisjs/limiter/limiter_provider'),
  () => import('@adonisjs/drive/drive_provider')
],

preloads: [
  () => import('#start/routes'),
  () => import('#start/kernel'),
  () => import('#start/validator'),
  () => import('#start/view'),
],
```

`tests`, `metaFiles` und `hooks`:

```ts
// adonisrc.ts (Auszug)
tests: {
  suites: [
    { files: ['tests/unit/**/*.spec.ts'], name: 'unit', timeout: 2000 },
    { files: ['tests/functional/**/*.spec.ts'], name: 'functional', timeout: 30000 },
    { files: ['tests/browser/**/*.spec.ts'], name: 'browser', timeout: 300000 },
  ],
  forceExit: false,
},

metaFiles: [
  { pattern: 'resources/views/**/*.edge', reloadServer: false },
  { pattern: 'public/**', reloadServer: false },
],

hooks: {
  init: [indexEntities()],
  buildStarting: [() => import('@adonisjs/vite/build_hook')],
},
```

Wer ein neues Paket mit `node ace add <paket>` installiert, bekommt hier automatisch einen neuen Provider eingetragen. So sind z. B. Limiter und Drive in die Liste gekommen.

#### [`vite.config.ts`](../vite.config.ts)

Konfiguriert den **Frontend-Build**.

- `entryPoints`: `resources/css/app.css` und `resources/js/app.js`. Jeder Einstiegspunkt ergibt ein eigenes Bundle. Im Layout werden sie mit `@vite([...])` eingebunden.
- `reload`: Ändert sich eine `.edge`-Datei, lädt der Browser automatisch neu.
- `server.watch.ignored`: `storage/` und `tmp/` werden nicht beobachtet. Sonst würde z. B. jeder Bild-Upload oder jede DB-Änderung ein Neuladen auslösen.

```ts
// vite.config.ts
export default defineConfig({
  plugins: [
    adonisjs({
      entryPoints: ['resources/css/app.css', 'resources/js/app.js'],
      reload: ['resources/views/**/*.edge'],
    }),
  ],

  server: {
    watch: {
      ignored: ['**/storage/**', '**/tmp/**'],
    },
  },
})
```

Eingebunden werden die Bundles im Layout:

```edge
{{-- resources/views/components/layouts/app.edge --}}
@vite(['resources/css/app.css', 'resources/js/app.js'])
```

#### [`eslint.config.js`](../eslint.config.js)

Übernimmt die Standard-Lint-Regeln von AdonisJS (`configApp()` aus `@adonisjs/eslint-config`). Ausführen mit `npm run lint`.

```js
// eslint.config.js
import { configApp } from '@adonisjs/eslint-config'
export default configApp()
```

#### `tsconfig.json`

TypeScript-Einstellungen. Übernimmt die Vorgaben von AdonisJS und legt fest, dass der Build in `build/` landet. `npm run typecheck` prüft damit alle Typen, ohne etwas zu erzeugen (`tsc --noEmit`).

```json
// tsconfig.json
{
  "extends": "@adonisjs/tsconfig/tsconfig.app.json",
  "compilerOptions": {
    "rootDir": "./",
    "outDir": "./build"
  }
}
```

#### `package.json` – npm-Scripts

| Script | Befehl | Wirkung |
|---|---|---|
| `dev` | `node ace serve --hmr` | Dev-Server mit Hot Reload |
| `build` | `node ace build` | Production-Build nach `build/` |
| `start` | `node bin/server.js` | Production-Build starten (im `build/`-Ordner) |
| `test` | `node ace test` | Tests ausführen |
| `lint` | `eslint .` | Code-Stil prüfen |
| `format` | `prettier --write .` | Code automatisch formatieren |
| `typecheck` | `tsc --noEmit` | TypeScript-Fehler finden |

```json
// package.json (Auszug)
"scripts": {
  "start": "node bin/server.js",
  "build": "node ace build",
  "dev": "node ace serve --hmr",
  "test": "node ace test",
  "lint": "eslint .",
  "format": "prettier --write .",
  "typecheck": "tsc --noEmit"
},
```

---

### 5.3 Startdateien: `start/`

Diese Dateien werden beim Start einmal ausgeführt (als `preloads` in `adonisrc.ts` bzw. von anderen Dateien importiert).

#### [`start/env.ts`](../start/env.ts)

Liest die `.env` und **prüft jede Variable** gegen ein Schema (`Env.schema.number()`, `.enum([...])`, `.secret()` …). Werte werden dabei in den richtigen Typ umgewandelt, z. B. `PORT` in eine Zahl.

```ts
// start/env.ts
export default await Env.create(new URL('../', import.meta.url), {
  // Node
  NODE_ENV: Env.schema.enum(['development', 'production', 'test'] as const),
  PORT: Env.schema.number(),
  HOST: Env.schema.string({ format: 'host' }),
  LOG_LEVEL: Env.schema.string(),

  // App
  APP_KEY: Env.schema.secret(),
  APP_URL: Env.schema.string({ format: 'url', tld: false }),

  // Session
  SESSION_DRIVER: Env.schema.enum(['cookie', 'memory', 'database'] as const),

  LIMITER_STORE: Env.schema.enum(['database', 'memory'] as const),

  DRIVE_DISK: Env.schema.enum(['fs'] as const)
})
```

Im Code liest man Variablen immer über diesen Service, nie über `process.env`:

```ts
// config/drive.ts
import env from '#start/env'
default: env.get('DRIVE_DISK'), // 'fs' – mit Typ, geprüft
```

Wer eine neue Variable braucht, muss sie **hier** und in der `.env` eintragen.

#### [`start/kernel.ts`](../start/kernel.ts)

Registriert **Fehlerbehandlung und Middleware**.

- `server.errorHandler(...)` → `app/exceptions/handler.ts`

```ts
// start/kernel.ts
server.errorHandler(() => import('#exceptions/handler'))
```

- `server.use([...])`, **Server-Middleware** für jede Anfrage:
  1. `container_bindings_middleware` (siehe 5.4)
  2. `static_middleware`: liefert Dateien aus `public/` aus
  3. `vite_middleware`: liefert im Dev-Modus CSS/JS über Vite aus

```ts
// start/kernel.ts
server.use([
  () => import('#middleware/container_bindings_middleware'),
  () => import('@adonisjs/static/static_middleware'),
  () => import('@adonisjs/vite/vite_middleware'),
])
```

- `router.use([...])`, **Router-Middleware** für jede Anfrage mit passender Route:
  1. `bodyparser`: liest Formulardaten, JSON und Datei-Uploads
  2. `session`: lädt die Session aus dem Cookie
  3. `shield`: prüft das CSRF-Token, setzt Security-Header
  4. `initialize_auth_middleware`: stellt `ctx.auth` bereit
  5. `silent_auth_middleware` (siehe 5.4)

```ts
// start/kernel.ts
router.use([
  () => import('@adonisjs/core/bodyparser_middleware'),
  () => import('@adonisjs/session/session_middleware'),
  () => import('@adonisjs/shield/shield_middleware'),
  () => import('@adonisjs/auth/initialize_auth_middleware'),
  () => import('#middleware/silent_auth_middleware'),
])
```

- `router.named({...})`, **benannte Middleware** zum Anhängen an Routen: `guest` und `auth`. Exportiert als `middleware`, damit `routes.ts` sie verwenden kann.

```ts
// start/kernel.ts
export const middleware = router.named({
  guest: () => import('#middleware/guest_middleware'),
  auth: () => import('#middleware/auth_middleware'),
})
```

Die Reihenfolge ist wichtig. Z. B. braucht `shield` die Session, und `silent_auth` braucht `ctx.auth`.

#### [`start/routes.ts`](../start/routes.ts)

Definiert **alle URLs** der App. Die vollständige Liste steht in [Abschnitt 6](#6-routen).

- `router.on('/').render('pages/home')` rendert eine View direkt, ohne Controller.

```ts
// start/routes.ts
router.on('/').render('pages/home').as('home')
```

- `router.group(() => {...}).use(middleware.guest())` hängt eine Middleware an alle Routen der Gruppe.

```ts
// start/routes.ts
router
  .group(() => {
    router.get('signup', [controllers.NewAccount, 'create'])
    router.post('signup', [controllers.NewAccount, 'store'])

    router.get('login', [controllers.Session, 'create'])
    router.post('login', [controllers.Session, 'store'])
  })
  .use(middleware.guest())
```

- `[controllers.Posts, 'store']` heißt: Methode `store` im `PostsController`. `controllers` kommt aus der generierten Datei `#generated/controllers`. Die Controller werden erst beim ersten Aufruf geladen (Lazy Loading).
- `.as('posts.store')` setzt den Routennamen. Ohne `.as()` bildet AdonisJS den Namen selbst (`NewAccountController` + `store` → `new_account.store`).

```ts
// start/routes.ts
import { controllers } from '#generated/controllers'
// …
router.post('posts', [controllers.Posts, 'store']).as('posts.store')   // Name selbst gesetzt
router.post('signup', [controllers.NewAccount, 'store'])               // Name automatisch: new_account.store
```

#### [`start/limiter.ts`](../start/limiter.ts)

Definiert eine **Rate-Limit-Middleware** `throttle`: höchstens 10 Anfragen pro Minute. Sie ist eine Vorlage, die bei der Installation von `@adonisjs/limiter` erzeugt wurde. **Sie wird aktuell nirgends verwendet** und ist auch nicht in `adonisrc.ts` als Preload eingetragen. Die Begrenzung der Login-Versuche läuft stattdessen direkt im `SessionController` (siehe 5.6).

```ts
// start/limiter.ts
import limiter from '@adonisjs/limiter/services/main'

export const throttle = limiter.define('global', () => {
  return limiter.allowRequests(10).every('1 minute')
})
```

Verwenden könnte man sie so:

```ts
import { throttle } from '#start/limiter'
router.post('posts', [controllers.Posts, 'store']).use(throttle)
```

#### [`start/validator.ts`](../start/validator.ts)

Globale Einstellung für VineJS: Datumswerte werden nach der Validierung als **Luxon-`DateTime`** statt als JavaScript-`Date` zurückgegeben. Diese Einstellung stammt aus dem Starterkit. Für die Lucid Queries im Projekt spielt sie aktuell keine Rolle, weil kein Validator ein Datum abfragt. Der `declare module`-Block sorgt dafür, dass TypeScript den richtigen Typ kennt.

```ts
// start/validator.ts
import { DateTime } from 'luxon'
import { VineDate } from '@vinejs/vine'

declare module '@vinejs/vine/types' {
  interface VineGlobalTransforms {
    date: DateTime
  }
}

VineDate.transform((value) => DateTime.fromJSDate(value))
```

#### [`start/view.ts`](../start/view.ts)

Richtet **Icons in Edge** ein:

- `edge.use(edgeIconify)` aktiviert den Tag `@svg(...)`.
- `addCollection(lucideIcons)` lädt alle Lucide-Icons.

```ts
// start/view.ts
import edge from 'edge.js'
import { addCollection, edgeIconify } from 'edge-iconify'
import lucideIcons from '@iconify-json/lucide/icons.json' with { type: 'json' }

edge.use(edgeIconify)
addCollection(lucideIcons)
```

Danach kann jedes Template `@svg(...)` verwenden. Das SVG wird direkt ins HTML geschrieben, es muss also keine Icon-Datei geladen werden:

```edge
{{-- resources/views/components/layouts/app.edge --}}
@svg('lucide:log-out', { width: 15, height: 15 })
```

---

### 5.4 Middleware: `app/middleware/`

Middleware sind Funktionen, die **vor dem Controller** laufen. Jede hat eine Methode `handle(ctx, next)`. Ruft sie `next()` auf, geht die Anfrage weiter. Gibt sie selbst eine Antwort zurück (z. B. Weiterleitung), endet die Anfrage dort.

#### [`container_bindings_middleware.ts`](../app/middleware/container_bindings_middleware.ts)

Bindet `HttpContext` und `Logger` an die aktuelle Anfrage. Dadurch kann man sie per Dependency Injection in Klassen anfordern (`@inject()`), ohne `ctx` durchzureichen. Wird aktuell im Projekt nicht direkt genutzt, schadet aber nicht.

```ts
// app/middleware/container_bindings_middleware.ts
export default class ContainerBindingsMiddleware {
  handle(ctx: HttpContext, next: NextFn) {
    ctx.containerResolver.bindValue(HttpContext, ctx)
    ctx.containerResolver.bindValue(Logger, ctx.logger)

    return next()
  }
}
```

#### [`silent_auth_middleware.ts`](../app/middleware/silent_auth_middleware.ts)

Ruft `ctx.auth.check()` auf: Ist jemand eingeloggt, wird der User geladen (per Query im eigenen User-Provider, siehe [5.8](#58-datenbankzugriff-ohne-models-lucid-queries-und-appauth)). Ist niemand eingeloggt, passiert **nichts**, es gibt keine Weiterleitung. So ist `auth.user` auf **jeder** Seite verfügbar, z. B. für den Header auf der Startseite.

```ts
// app/middleware/silent_auth_middleware.ts
export default class SilentAuthMiddleware {
  async handle(ctx: HttpContext, next: NextFn) {
    await ctx.auth.check()

    return next()
  }
}
```

Genutzt wird das z. B. im Layout der Startseite:

```edge
{{-- resources/views/components/layouts/marketing.edge --}}
@if(auth?.user)
  @link({ route: 'dashboard', class: 'btn btn--primary btn--sm' })
    Dashboard
  @end
@else
  {{-- … Links zu Login und Registrierung --}}
@end
```

#### [`auth_middleware.ts`](../app/middleware/auth_middleware.ts)

Schützt Routen, die nur eingeloggte Nutzer sehen dürfen. `authenticateUsing(...)` prüft die Session. Ist niemand eingeloggt, wird auf **`/login`** umgeleitet (`redirectTo`). Über `options.guards` könnte man andere Guards angeben, es gibt aber nur `web`.

```ts
// app/middleware/auth_middleware.ts
export default class AuthMiddleware {
  redirectTo = '/login'

  async handle(
    ctx: HttpContext,
    next: NextFn,
    options: {
      guards?: (keyof Authenticators)[]
    } = {}
  ) {
    await ctx.auth.authenticateUsing(options.guards, { loginRoute: this.redirectTo })
    return next()
  }
}
```

#### [`guest_middleware.ts`](../app/middleware/guest_middleware.ts)

Das Gegenstück: für Seiten, die nur **nicht** eingeloggte Nutzer sehen sollen (Login, Registrierung). Ist jemand eingeloggt, wird er auf **`/`** umgeleitet. `session.reflash()` sorgt dafür, dass Flash-Meldungen die Weiterleitung überleben.

```ts
// app/middleware/guest_middleware.ts
export default class GuestMiddleware {
  redirectTo = '/'

  async handle(
    ctx: HttpContext,
    next: NextFn,
    options: { guards?: (keyof Authenticators)[] } = {}
  ) {
    for (let guard of options.guards || [ctx.auth.defaultGuard]) {
      if (await ctx.auth.use(guard).check()) {
        ctx.session.reflash()
        return ctx.response.redirect(this.redirectTo, true)
      }
    }

    return next()
  }
}
```

---

### 5.5 Fehlerbehandlung: [`app/exceptions/handler.ts`](../app/exceptions/handler.ts)

Jeder Fehler, der in Middleware oder Controller geworfen und nicht abgefangen wird, landet hier.

- `debug = !app.inProduction`: Im Dev-Modus gibt es eine ausführliche Fehlerseite mit Stacktrace.
- `renderStatusPages = app.inProduction`: Nur in Produktion werden eigene Fehlerseiten angezeigt:
  - `404` → `pages/errors/not_found.edge`
  - `500..599` → `pages/errors/server_error.edge`

```ts
// app/exceptions/handler.ts
export default class HttpExceptionHandler extends ExceptionHandler {
  protected debug = !app.inProduction

  protected renderStatusPages = app.inProduction

  protected statusPages: Record<StatusPageRange, StatusPageRenderer> = {
    '404': (error, { view }) => {
      return view.render('pages/errors/not_found', { error })
    },
    '500..599': (error, { view }) => {
      return view.render('pages/errors/server_error', { error })
    },
  }
  // …
}
```

- `handle()` erzeugt die Antwort, `report()` schreibt den Fehler ins Log. Beide rufen aktuell nur das Standardverhalten auf (`super`).

```ts
// app/exceptions/handler.ts
async handle(error: unknown, ctx: HttpContext) {
  return super.handle(error, ctx)
}

async report(error: unknown, ctx: HttpContext) {
  return super.report(error, ctx)
}
```

Validierungsfehler werden hier ebenfalls behandelt: Bei Formularen leitet AdonisJS zurück und legt die Fehler in die Session (`flashMessages`). Im Template werden sie dann so ausgelesen:

```edge
{{-- resources/views/components/field/root.edge --}}
errors: flashMessages.get('inputErrorsBag', {})[fieldKey],
hasErrors: fieldKey in flashMessages.get('inputErrorsBag', {}),
```

---

### 5.6 Controller: `app/controllers/`

Controller enthalten die Logik hinter den Routen. Jede Methode bekommt den `HttpContext` (z. B. `request`, `response`, `auth`, `session`, `view`) und gibt eine Antwort zurück. Man holt sich per Destructuring nur die Teile, die man braucht:

```ts
// app/controllers/profile_controller.ts
async update({ auth, request, response, session }: HttpContext) {
```

**Alle Datenbankzugriffe stehen direkt in den Controllern** und laufen über den Lucid Query Builder `db` (`import db from '@adonisjs/lucid/services/db'`). Es gibt **keine Models**. Wie die Queries aufgebaut sind und worauf man dabei achten muss, steht in [5.8](#58-datenbankzugriff-ohne-models-lucid-queries-und-appauth).

**Wichtig:** Jede Datei in diesem Ordner wird automatisch in `#generated/controllers` aufgenommen (siehe 5.13). Eine leere oder fehlerhafte Datei verhindert den Start der App.

#### [`new_account_controller.ts`](../app/controllers/new_account_controller.ts): Registrierung

| Methode | Route | Was passiert |
|---|---|---|
| `create` | `GET /signup` | rendert `pages/auth/signup` |
| `store` | `POST /signup` | prüft mit `signupValidator`, legt den User an, loggt ihn ein, leitet auf `/dashboard` weiter |

Ablauf von `store`:

1. `request.validateUsing(signupValidator)` prüft Anzeigename, E-Mail und Passwort (siehe 5.7). Bei Fehlern geht es automatisch zurück zum Formular. Die alten Eingaben bleiben erhalten (außer Passwörtern).
2. `db.table('users').insert({...})` legt den User an. **Das Passwort wird vorher mit `hash.make()` gehasht**, es landet nie im Klartext in der Datenbank. `created_at` setzt die Datenbank selbst (Standardwert aus der Migration), `updated_at` wird mit `db.raw('CURRENT_TIMESTAMP')` gesetzt. SQLite gibt beim Insert die ID der neuen Zeile zurück.
3. Der neue User wird mit `db.from('users').where('id', userId).firstOrFail()` geladen und mit `auth.use('web').login(user)` direkt eingeloggt. Die Session merkt sich dabei nur die ID.

```ts
// app/controllers/new_account_controller.ts
async store({ request, response, auth }: HttpContext) {
  const { displayName, email, password } = await request.validateUsing(signupValidator)  // 1.

  const [userId] = await db.table('users').insert({                                     // 2.
    display_name: displayName,
    email,
    password: await hash.make(password),
    updated_at: db.raw('CURRENT_TIMESTAMP'),
  })

  const user = await db.from('users').where('id', userId).firstOrFail()                  // 3.
  await auth.use('web').login(user)

  return response.redirect().toRoute('dashboard')
}
```

#### [`session_controller.ts`](../app/controllers/session_controller.ts): Login und Logout

| Methode | Route | Was passiert |
|---|---|---|
| `create` | `GET /login` | rendert `pages/auth/login` |
| `store` | `POST /login` | prüft E-Mail/Passwort mit Begrenzung der Fehlversuche, loggt ein, leitet auf `/dashboard` weiter |
| `destroy` | `POST /logout` | beendet die Session, leitet auf `/login` weiter |

**Begrenzung der Login-Versuche** in `store`:

1. `loginValidator` prüft, dass E-Mail und Passwort vorhanden sind.
2. `limiter.use({ requests: 5, duration: '1 min', blockDuration: '15 mins' })` legt die Regel fest: **5 Fehlversuche pro Minute**, danach **15 Minuten gesperrt**.
3. Der Schlüssel `login_<IP>_<E-Mail>` bestimmt, wer gezählt wird. Gezählt wird pro Kombination aus IP-Adresse und E-Mail.
4. `loginLimiter.penalize(key, () => this.verifyCredentials(email, password))` führt die Prüfung aus. **Nur Fehlversuche** zählen, also Fälle, in denen die Funktion einen Fehler wirft. Das Ergebnis ist ein Paar `[error, user]`.
5. Ist der Fehler `E_TOO_MANY_REQUESTS`, erscheint die Flash-Meldung „Zu viele Fehlversuche. Bitte warte 15 Minuten.“ Andere Fehler (falsches Passwort) werden weitergeworfen, und AdonisJS zeigt die normale Fehlermeldung am Formular.
6. Die Zähler stehen in der Tabelle `rate_limits` (weil `LIMITER_STORE=database`).

Weil es zwei Pakete mit einem `errors`-Export gibt, werden sie beim Import umbenannt: `limiterErrors` (Sperre) und `authErrors` (falsche Anmeldedaten).

```ts
// app/controllers/session_controller.ts
async store({ request, auth, response, session }: HttpContext) {
  const { email, password } = await request.validateUsing(loginValidator)        // 1.

  const loginLimiter = limiter.use({                                             // 2.
    requests: 5,
    duration: '1 min',
    blockDuration: '15 mins',
  })

  const key = `login_${request.ip()}_${email}`                                   // 3.

  const [error, user] = await loginLimiter.penalize(key, () =>                   // 4.
    this.verifyCredentials(email, password)
  )

  if (error) {                                                                   // 5.
    if (error instanceof limiterErrors.E_TOO_MANY_REQUESTS) {
      session.flash('error', 'Zu viele Fehlversuche. Bitte warte 15 Minuten.')
      return response.redirect().back()
    }
    throw error
  }

  await auth.use('web').login(user!)
  return response.redirect().toRoute('dashboard')
}
```

Für Schritt 6 sorgt die Konfiguration in `config/limiter.ts`:

```ts
// config/limiter.ts (Auszug)
default: env.get('LIMITER_STORE'),            // 'database' laut .env
stores: {
  database: stores.database({
    tableName: 'rate_limits'
  }),
  // …
},
```

**`verifyCredentials`** ist eine private Hilfsmethode im Controller. Sie sucht den User per Query und vergleicht das eingegebene Passwort mit `hash.verify()` mit dem gespeicherten Hash. Stimmt etwas nicht, wirft sie `E_INVALID_CREDENTIALS`. AdonisJS zeigt dann die Meldung „Invalid user credentials“ am Formular an.

**Schutz vor Timing-Angriffen:** Gibt es die E-Mail nicht, wird trotzdem einmal `hash.make(password)` ausgeführt. Hashen dauert absichtlich lange. Ohne diese Zeile wäre die Antwort bei unbekannter E-Mail viel schneller als bei falschem Passwort, und ein Angreifer könnte an der Antwortzeit erkennen, welche E-Mails registriert sind.

```ts
// app/controllers/session_controller.ts
private async verifyCredentials(email: string, password: string) {
  const user = await db.from('users').where('email', email).first()

  if (!user) {
    await hash.make(password)          // gleich lange rechnen wie bei falschem Passwort
    throw new authErrors.E_INVALID_CREDENTIALS('Invalid user credentials')
  }

  const isValid = await hash.verify(user.password, password)
  if (!isValid) {
    throw new authErrors.E_INVALID_CREDENTIALS('Invalid user credentials')
  }

  return user
}
```

**Logout** ist bewusst ein **POST** (Button im Header in `layouts/app.edge`), damit fremde Seiten niemanden per Link ausloggen können.

```ts
// app/controllers/session_controller.ts
async destroy({ auth, response }: HttpContext) {
  await auth.use('web').logout()
  return response.redirect().toRoute('session.create')
}
```

```edge
{{-- resources/views/components/layouts/app.edge --}}
@form({ route: 'session.destroy', method: 'POST' })
  <button type="submit" class="btn btn--secondary btn--sm">
    @svg('lucide:log-out', { width: 15, height: 15 })
    Abmelden
  </button>
@end
```

#### [`profile_controller.ts`](../app/controllers/profile_controller.ts): eigenes Profil

| Methode | Route | Was passiert |
|---|---|---|
| `show` | `GET /profile` | rendert `pages/profile/show` mit dem eingeloggten User und seinen Initialen |
| `edit` | `GET /profile/edit` | rendert `pages/profile/edit` (drei Formulare: Foto, Daten, Passwort) |
| `update` | `POST /profile` | ändert Anzeigename, Bio und E-Mail |
| `updatePassword` | `POST /profile/password` | ändert das Passwort |
| `updateAvatar` | `POST /profile/avatar` | lädt ein neues Profilbild hoch |

`auth.getUserOrFail()` liefert den eingeloggten User als einfaches Objekt mit den Spalten der Tabelle `users` in **snake_case** (`user.display_name`, `user.avatar_url`). Das Passwort ist absichtlich nicht enthalten (siehe 5.8).

`show` und `edit` holen nur den eingeloggten User und rendern die View. Für den Ersatz-Avatar berechnet `show` zusätzlich die Initialen mit der Hilfsfunktion `getInitials` oben in der Datei: Anfangsbuchstaben der ersten beiden Wörter von `display_name` („Ada Lovelace“ → „AL“), bei nur einem Wort die ersten zwei Buchstaben („Ada“ → „AD“). Fehlt der Name, wird der Teil vor dem `@` der E-Mail verwendet.

```ts
// app/controllers/profile_controller.ts
function getInitials(user: AuthUser) {
  const [first, last] = user.display_name ? user.display_name.split(' ') : user.email.split('@')
  if (first && last) {
    return `${first.charAt(0)}${last.charAt(0)}`.toUpperCase()
  }
  return `${first.slice(0, 2)}`.toUpperCase()
}

// …
async show({ auth, view }: HttpContext) {
  const user = auth.getUserOrFail()
  return view.render('pages/profile/show', { user, initials: getInitials(user) })
}

async edit({ auth, view }: HttpContext) {
  return view.render('pages/profile/edit', { user: auth.getUserOrFail() })
}
```

Details:

- **`update`:** Der Validator bekommt `meta: { userId: user.id }`. Damit gilt die eigene E-Mail nicht als „schon vergeben“. Die Query `db.from('users').where('id', user.id).update({...})` ändert **nur** `display_name`, `bio` und `email`, nie andere Felder aus dem Request. Eine leere Bio wird als `null` gespeichert. **Das `where('id', …)` ist Pflicht**: Ohne es würde die Query **alle** User ändern.

```ts
// app/controllers/profile_controller.ts
async update({ auth, request, response, session }: HttpContext) {
  const user = auth.getUserOrFail()

  const data = await request.validateUsing(updateProfileValidator, {
    meta: { userId: user.id },
  })

  await db
    .from('users')
    .where('id', user.id)
    .update({
      display_name: data.displayName,
      bio: data.bio ?? null,
      email: data.email,
      updated_at: db.raw('CURRENT_TIMESTAMP'),
    })

  session.flash('success', 'Profil gespeichert.')
  return response.redirect().toRoute('profile.show')
}
```

- **`updatePassword`:** Der Passwort-Hash steht nicht in `auth.user`, deshalb wird er mit einer eigenen Query geladen. Dann prüft `hash.verify(row.password, currentPassword)`, ob das aktuelle Passwort stimmt. Wenn nicht, wird mit `session.flashErrors({ currentPassword: ... })` ein Fehler direkt am Feld angezeigt. **Das neue Passwort wird mit `hash.make()` gehasht**, bevor es gespeichert wird.

```ts
// app/controllers/profile_controller.ts
async updatePassword({ auth, request, response, session }: HttpContext) {
  const user = auth.getUserOrFail()
  const { currentPassword, password } = await request.validateUsing(changePasswordValidator)

  const row = await db.from('users').select('password').where('id', user.id).firstOrFail()

  const isValid = await hash.verify(row.password, currentPassword)
  if (!isValid) {
    session.flashErrors({ currentPassword: 'Das aktuelle Passwort ist falsch.' })
    return response.redirect().back()
  }

  await db
    .from('users')
    .where('id', user.id)
    .update({
      password: await hash.make(password),   // nie im Klartext speichern!
      updated_at: db.raw('CURRENT_TIMESTAMP'),
    })

  session.flash('success', 'Passwort geändert.')
  return response.redirect().toRoute('profile.show')
}
```

- **`updateAvatar`:**
  1. Das Bild bekommt einen zufälligen Namen `avatars/<uuid>.<endung>` (`randomUUID()` aus Node) und wird mit `moveToDisk` nach `storage/avatars/` verschoben.
  2. Ein vorhandenes altes Bild wird mit `drive.use().delete(...)` gelöscht.
  3. In `users.avatar_url` steht nur der Pfad (z. B. `avatars/1a2b….png`). Im Template wird daraus `/uploads/avatars/1a2b….png`.

```ts
// app/controllers/profile_controller.ts
async updateAvatar({ auth, request, response, session }: HttpContext) {
  const user = auth.getUserOrFail()
  const { avatar } = await request.validateUsing(avatarValidator)

  const key = `avatars/${randomUUID()}.${avatar.extname}`       // 1.
  await avatar.moveToDisk(key)

  if (user.avatar_url) {                                        // 2.
    await drive.use().delete(user.avatar_url)
  }

  await db                                                      // 3.
    .from('users')
    .where('id', user.id)
    .update({
      avatar_url: key,
      updated_at: db.raw('CURRENT_TIMESTAMP'),
    })

  session.flash('success', 'Profilfoto aktualisiert.')
  return response.redirect().back()
}
```

```edge
{{-- resources/views/pages/profile/show.edge --}}
<img src="/uploads/{{ user.avatar_url }}" alt="Profilbild von {{ user.display_name }}" …>
```

#### [`posts_controller.ts`](../app/controllers/posts_controller.ts): Beiträge

| Methode | Route | Was passiert |
|---|---|---|
| `create` | `GET /posts/create` | lädt alle Kategorien alphabetisch (`db.from('categories')…orderBy('name', 'asc')`) und rendert `pages/posts/create` |
| `store` | `POST /posts` | prüft die Eingaben, speichert Bilder und Beitrag, leitet zum Profil weiter |

```ts
// app/controllers/posts_controller.ts
async create({ view }: HttpContext) {
  const categories = await db.from('categories').select('id', 'name').orderBy('name', 'asc')

  return view.render('pages/posts/create', { categories })
}
```

Ablauf von `store`:

1. **Eingeloggten Nutzer holen** mit `auth.getUserOrFail()`. Die Route liegt in der `auth`-Gruppe, deshalb gibt es hier immer einen Nutzer.
2. **Eingaben prüfen** mit `createPostValidator` (siehe 5.7). Bei Fehlern geht es automatisch zurück zum Formular, und der restliche Code läuft nicht.

```ts
// app/controllers/posts_controller.ts
async store({ auth, request, response, session }: HttpContext) {
  const user = auth.getUserOrFail()                                                              // 1.

  const { title, caption, categoryIds, media } = await request.validateUsing(createPostValidator) // 2.
  // …
```

3. **Bilder speichern:** Jede Datei bekommt einen zufälligen Namen (`posts/<uuid>.<endung>`) und wird mit `moveToDisk` nach `storage/posts/` verschoben. Erreichbar ist sie danach unter `/uploads/posts/<uuid>.<endung>`. Als `file_type` wird der MIME-Typ gespeichert, z. B. `image/png`. Alle gespeicherten Dateien werden in `savedFiles` gemerkt. Die Feldnamen entsprechen schon den Spalten von `post_medias`, so kann man sie später direkt einfügen.

```ts
// app/controllers/posts_controller.ts
const savedFiles: { file_url: string; file_type: string }[] = []

try {
  for (const file of media) {
    const key = `posts/${randomUUID()}.${file.extname}`
    await file.moveToDisk(key)
    savedFiles.push({ file_url: key, file_type: `${file.type}/${file.subtype}` }) // z. B. "image/png"
  }
  // …
```

4. **Datenbank in einer Transaktion:**
   - Zeile in `posts` mit `trx.table('posts').insert({...})` anlegen. `user_id` kommt aus der Session. SQLite gibt die neue ID zurück (`postId`).
   - Für jede Kategorie eine Zeile in `post_categories` eintragen (`multiInsert`).
   - Für jedes Bild eine Zeile in `post_medias` eintragen (`multiInsert`).

```ts
// app/controllers/posts_controller.ts
  await db.transaction(async (trx) => {
    const [postId] = await trx.table('posts').insert({
      user_id: user.id,
      title,
      caption: caption ?? null,
      updated_at: db.raw('CURRENT_TIMESTAMP'),
    })

    await trx
      .table('post_categories')
      .multiInsert(
        categoryIds.map((categoryId) => ({ post_id: postId, category_id: categoryId }))
      )

    await trx
      .table('post_medias')
      .multiInsert(savedFiles.map((file) => ({ post_id: postId, ...file })))
  })
```

5. **Erfolgsmeldung** per Flash setzen und zu `profile.show` weiterleiten. Sobald es eine Detailseite gibt, soll dorthin weitergeleitet werden (TODO im Code).

```ts
// app/controllers/posts_controller.ts
session.flash('success', 'Beitrag veröffentlicht.')

// TODO (Schritt 5): auf die Detailseite des Beitrags weiterleiten, sobald es sie gibt
return response.redirect().toRoute('profile.show')
```

**Warum eine Transaktion?** Ein Beitrag verteilt sich auf **drei Tabellen**. Ohne Transaktion könnte z. B. der Post angelegt werden, das Eintragen der Kategorien aber fehlschlagen. Dann gäbe es einen halben Beitrag. Mit `db.transaction(async (trx) => {...})` werden bei Erfolg **alle** Änderungen gespeichert (Commit), bei einem Fehler **alle** verworfen (Rollback).

**Warum `trx` statt `db`?** Innerhalb der Transaktion müssen **alle** Queries über `trx` laufen. Schreibt man dort aus Versehen `db.table('posts')`, läuft diese Query **außerhalb** der Transaktion und wird bei einem Rollback nicht rückgängig gemacht. Das würde nicht einmal als Fehler auffallen. Nur `db.raw('CURRENT_TIMESTAMP')` ist unproblematisch, weil das keine eigene Query ist, sondern nur ein SQL-Ausdruck innerhalb der `trx`-Query.

```ts
// app/controllers/posts_controller.ts
await db.transaction(async (trx) => {
  // RICHTIG: trx.table(...)  → läuft in der Transaktion
  // FALSCH:  db.table(...)   → läuft außerhalb, kein Rollback
})
```

**Aufräumen bei Fehlern:** Dateien auf der Festplatte gehören nicht zur Datenbank-Transaktion. Deshalb löscht der `catch`-Block alle schon gespeicherten Bilder wieder und wirft den Fehler dann weiter (`throw error`), damit AdonisJS die Fehlerseite zeigt und der Fehler im Log landet. `Promise.allSettled` statt `Promise.all`: Schlägt das Löschen einer Datei fehl, werden die anderen trotzdem gelöscht, und der ursprüngliche Fehler bleibt erhalten.

```ts
// app/controllers/posts_controller.ts
} catch (error) {
  await Promise.allSettled(savedFiles.map((file) => drive.use().delete(file.file_url)))
  throw error
}
```

**Sicherheit:** Der Besitzer kommt **immer** aus der Session, nie aus dem Formular. Es werden nur die geprüften Felder aus dem Validator verwendet, nie `request.all()`. Originale Dateinamen werden nicht verwendet, weil sie Sonderzeichen oder Pfadangaben wie `../` enthalten könnten.

```ts
// app/controllers/posts_controller.ts
const user = auth.getUserOrFail()                                   // Besitzer aus der Session
const { title, caption, categoryIds, media } = await request.validateUsing(createPostValidator)  // nur geprüfte Felder
const key = `posts/${randomUUID()}.${file.extname}`                 // zufälliger Name statt Originalname
```

---

### 5.7 Validatoren: `app/validators/`

Validatoren beschreiben mit **VineJS**, wie gültige Formulareingaben aussehen. Im Controller ruft man `await request.validateUsing(validator)` auf. Sind die Daten ungültig, leitet AdonisJS automatisch zurück zum Formular, legt die Fehler in die Session und behält die alten Eingaben. Im Template zeigt `@field.error()` die Fehlermeldung unter dem jeweiligen Feld an. Ist alles gültig, bekommt man ein Objekt mit **genau den geprüften Feldern** in den richtigen Typen.

```ts
// Controller: prüfen und geprüfte Felder entgegennehmen
const { displayName, email, password } = await request.validateUsing(signupValidator)
```

```edge
{{-- resources/views/components/field/error.edge – zeigt die Fehler eines Feldes an --}}
@if($context.hasErrors)
  <span {{ $props.merge({ id: `${$context.id}-error`, class: classes }).toAttrs() }}>
    @each(message in $context.errors)
      {{ message }}
    @end
  </span>
@end
```

#### [`user.ts`](../app/validators/user.ts)

Gemeinsame Regeln: `email()` = gültige E-Mail, max. 254 Zeichen; `password()` = 8–32 Zeichen.

```ts
// app/validators/user.ts
const email = () => vine.string().email().maxLength(254)
const password = () => vine.string().minLength(8).maxLength(32)
```

| Validator | Feld | Regeln |
|---|---|---|
| `signupValidator` | `displayName` | Pflicht, Leerzeichen am Rand entfernen, 2–50 Zeichen |
| | `email` | `email()` + darf in `users.email` noch nicht vorkommen (`unique`) |
| | `password` | `password()` |
| | `passwordConfirmation` | `password()` + muss gleich `password` sein (`sameAs`) |
| `loginValidator` | `email` | `email()` |
| | `password` | Text (beliebige Länge, damit die Prüfung im Controller erfolgt) |

```ts
// app/validators/user.ts
export const signupValidator = vine.create({
  displayName: vine.string().trim().minLength(2).maxLength(50),
  email: email().unique({ table: 'users', column: 'email' }),
  password: password(),
  passwordConfirmation: password().sameAs('password'),
})

export const loginValidator = vine.create({
  email: email(),
  password: vine.string(),
})
```

#### [`profile.ts`](../app/validators/profile.ts)

| Validator | Feld | Regeln |
|---|---|---|
| `updateProfileValidator` | `displayName` | 2–50 Zeichen, getrimmt |
| | `bio` | optional, max. 300 Zeichen |
| | `email` | gültig, normalisiert (`normalizeEmail`), eindeutig **außer dem eigenen Konto** |
| `changePasswordValidator` | `currentPassword` | Pflicht |
| | `password` | 8–64 Zeichen, braucht zusätzlich das Feld `passwordConfirmation` (`confirmed`) |
| `avatarValidator` | `avatar` | Datei, max. 5 MB, nur `jpg`, `jpeg`, `png` |

`updateProfileValidator` wird mit `vine.withMetaData<{ userId: number }>()` gebaut. Der Controller übergibt die ID des eingeloggten Users. Die eigene `unique`-Prüfung sucht dann nach einem **anderen** User mit dieser E-Mail (`whereNot('id', field.meta.userId)`).

```ts
// app/validators/profile.ts
export const updateProfileValidator = vine.withMetaData<{ userId: number }>().compile(
  vine.object({
    displayName: vine.string().trim().minLength(2).maxLength(50),
    bio: vine.string().trim().maxLength(300).optional(),
    email: vine
      .string()
      .trim()
      .email()
      .normalizeEmail()
      .unique(async (db, value, field) => {
        const user = await db
          .from('users')
          .where('email', value)
          .whereNot('id', field.meta.userId)
          .first()
        return !user
      }),
  })
)
```

```ts
// app/validators/profile.ts
export const changePasswordValidator = vine.compile(
  vine.object({
    currentPassword: vine.string().minLength(1),
    password: vine
      .string()
      .minLength(8)
      .maxLength(64)
      .confirmed({ confirmationField: 'passwordConfirmation' }),
  })
)

export const avatarValidator = vine.compile(
  vine.object({
    avatar: vine.file({
      size: '5mb',
      extnames: ['jpg', 'jpeg', 'png'],
    }),
  })
)
```

> Hinweis: Bei der Registrierung sind Passwörter mit max. **32** Zeichen erlaubt, beim Ändern mit max. **64**. Das sollte vereinheitlicht werden.
>
> ```ts
> // app/validators/user.ts
> const password = () => vine.string().minLength(8).maxLength(32)
> // app/validators/profile.ts
> password: vine.string().minLength(8).maxLength(64)
> ```

#### [`post.ts`](../app/validators/post.ts)

`createPostValidator` für das Formular „Beitrag erstellen“:

| Feld | Formularfeld | Regeln | Warum |
|---|---|---|---|
| `title` | `<input name="title">` | Pflicht, 3–100 Zeichen, getrimmt | Die DB-Spalte ist `notNullable`. |
| `caption` | `<textarea name="caption">` | optional, max. 2000 Zeichen | Die Beschreibung ist freiwillig. |
| `categoryIds` | Checkboxen `name="categoryIds[]"` | 1–3 Einträge, jede ID muss in `categories` existieren, keine doppelten (`distinct`) | Beiträge sollen über Kategorien auffindbar sein. Manipulierte IDs werden abgelehnt. |
| `media` | `<input type="file" name="media[]" multiple>` | 1–3 Dateien, je max. 5 MB, nur jpg/jpeg/png/webp | Ein Beitrag braucht mindestens ein Bild. |

```ts
// app/validators/post.ts
export const createPostValidator = vine.compile(
  vine.object({
    title: vine.string().trim().minLength(3).maxLength(100),

    caption: vine.string().trim().maxLength(2000).optional(),

    categoryIds: vine
      .array(vine.number().exists({ table: 'categories', column: 'id' }))
      .minLength(1)
      .maxLength(3)
      .distinct(),

    media: vine
      .array(
        vine.file({
          size: '5mb',
          extnames: ['jpg', 'jpeg', 'png', 'webp'],
        })
      )
      .minLength(1)
      .maxLength(3),
  })
)
```

- **Eckige Klammern `[]` im Feldnamen** sorgen dafür, dass AdonisJS die Werte immer als Array liefert, auch bei nur einer Checkbox oder einer Datei.

```edge
{{-- resources/views/pages/posts/create.edge --}}
@!input.control({ type: 'file', name: 'media[]', multiple: true, … })
```

- **`vine.number()`**: Formulare senden alles als Text (`"2"`). VineJS wandelt das in die Zahl `2` um.
- **`exists({ table: 'categories', column: 'id' })`** prüft für jede ID per Abfrage, ob es die Kategorie gibt. Ohne diese Prüfung könnte jemand im Browser eine erfundene ID schicken.

```ts
// app/validators/post.ts
// Formulare schicken Text ("1"), vine.number() macht daraus die Zahl 1.
// exists prüft, ob es die Kategorie in der Tabelle "categories" wirklich gibt.
vine.number().exists({ table: 'categories', column: 'id' })
```

- **Datei-Prüfung:** `vine.file()` prüft Größe und Endung. AdonisJS prüft zusätzlich den Inhalt (MIME-Typ).

```ts
// app/validators/post.ts
vine.file({
  size: '5mb',
  extnames: ['jpg', 'jpeg', 'png', 'webp'],
})
```

- **Upload-Limit:** In [config/bodyparser.ts](../config/bodyparser.ts) ist `multipart.limit` auf `20mb` gesetzt. Das gilt für die **gesamte** Anfrage. Deshalb sind höchstens 3 Bilder à 5 MB erlaubt. Wer mehr erlauben will, muss beide Werte gemeinsam anpassen.

```ts
// config/bodyparser.ts (Auszug)
multipart: {
  autoProcess: true,
  // …
  limit: '20mb',
},
```

---

### 5.8 Datenbankzugriff ohne Models: Lucid Queries und `app/auth/`

Das Projekt verwendet **keine Lucid-Models**. Alle Lese- und Schreibzugriffe stehen direkt in den **Controllern** und laufen über den **Query Builder** von Lucid:

```ts
import db from '@adonisjs/lucid/services/db'
```

Der Query Builder baut aus JavaScript-Methoden eine SQL-Abfrage. Die Ergebnisse sind **einfache Objekte** mit den Spalten der Tabelle, keine Model-Instanzen.

#### Die wichtigsten Bausteine

| Code | SQL | Wofür |
|---|---|---|
| `db.from('users')` | `SELECT … FROM users` | Abfrage starten (auch für `update` und `delete`) |
| `.select('id', 'name')` | `SELECT id, name` | nur bestimmte Spalten laden |
| `.where('id', 5)` | `WHERE id = 5` | filtern |
| `.whereNot('id', 5)` / `.whereIn('id', [1, 2])` | `WHERE id != 5` / `WHERE id IN (1, 2)` | weitere Filter |
| `.orderBy('name', 'asc')` | `ORDER BY name ASC` | sortieren |
| `.first()` | `LIMIT 1` | eine Zeile oder `null` |
| `.firstOrFail()` | `LIMIT 1` | eine Zeile, sonst Fehler (404) |
| `.update({...})` | `UPDATE … SET …` | Zeilen ändern (immer mit `where`!) |
| `.delete()` | `DELETE FROM …` | Zeilen löschen (immer mit `where`!) |
| `db.table('users').insert({...})` | `INSERT INTO users …` | eine Zeile einfügen, gibt bei SQLite `[neueId]` zurück |
| `db.table('x').multiInsert([...])` | `INSERT INTO x … VALUES (…), (…)` | mehrere Zeilen auf einmal |
| `db.transaction(async (trx) => {...})` | `BEGIN … COMMIT/ROLLBACK` | mehrere Queries: alle oder keine |
| `db.raw('CURRENT_TIMESTAMP')` | `CURRENT_TIMESTAMP` | SQL-Ausdruck als Wert, z. B. für Zeitstempel |

Im Dev-Modus steht jede ausgeführte SQL-Abfrage formatiert im Terminal (`debug: app.inDev` in `config/database.ts`). So sieht man genau, was der Query Builder erzeugt.

#### Was man selbst erledigen muss

Ein Model hat einige Dinge automatisch gemacht. Ohne Model steht das jetzt selbst im Controller:

| Thema | So wird es gemacht |
|---|---|
| **Passwort hashen** | Vor jedem `insert`/`update` selbst `await hash.make(password)` aufrufen. **Sonst steht das Passwort im Klartext in der Datenbank.** Prüfen mit `hash.verify(hash, eingabe)`. |
| **Zeitstempel** | `created_at` hat bei `users`, `posts` usw. einen Standardwert in der Migration und muss beim Einfügen nicht gesetzt werden. `updated_at` wird mit `db.raw('CURRENT_TIMESTAMP')` gesetzt. Bei `categories` gibt es keinen Standardwert, dort setzt der Seeder beide Spalten. Die Zeiten sind in **UTC** gespeichert. |
| **Spaltennamen** | Immer wie in der Datenbank in **snake_case**: `display_name`, `user_id`, `avatar_url`. Das gilt für Queries **und** für die Views (`{{ user.display_name }}`). Nur die Formularfelder und Validatoren verwenden camelCase (`displayName`). |
| **Beziehungen** | Statt `post.related('categories')` oder `preload` schreibt man einen `join` oder eine zweite Query mit `whereIn` (Beispiele unten). |
| **Verbindungstabellen** | `post_categories`, `likes` und `follows` werden direkt mit `insert`/`delete` beschrieben. |
| **Berechnete Werte** | Was früher ein Getter im Model war (z. B. die Initialen), steht als kleine Funktion im Controller und wird der View übergeben. |
| **`where` bei `update`/`delete`** | Pflicht! `db.from('users').update({...})` ohne `where` ändert **alle** Zeilen der Tabelle. |

#### [`app/auth/db_user_provider.ts`](../app/auth/db_user_provider.ts): Login ohne User-Model

Der Session-Guard von AdonisJS braucht einen **User-Provider**: Er speichert beim Login nur die **ID** des Users in der Session und fragt bei jeder weiteren Anfrage den Provider nach dem passenden User. Der mitgelieferte Provider (`sessionUserProvider`) funktioniert nur mit einem Model. Deshalb gibt es einen **eigenen Provider**, der den User per Query lädt.

Er braucht zwei Methoden:

- **`createUserForGuard(user)`**: verpackt den User so, dass der Guard an die ID kommt (`getId`) und an das ursprüngliche Objekt (`getOriginal`). Wird beim Login aufgerufen.
- **`findById(id)`**: lädt den User mit der ID aus der Session. Wird bei jeder Anfrage von `auth.check()` bzw. `auth.authenticate()` aufgerufen. Gibt `null` zurück, wenn es den User nicht mehr gibt.

Der Typ **`AuthUser`** beschreibt, wie `auth.user` und `auth.getUserOrFail()` aussehen. **Das Passwort ist absichtlich nicht dabei**: `findById` lädt nur die Spalten aus `AUTH_USER_COLUMNS`. So kann der Hash nie versehentlich in einer View landen. Wo das Passwort gebraucht wird (Login, Passwort ändern), lädt der Controller es mit einer eigenen Query.

```ts
// app/auth/db_user_provider.ts
export type AuthUser = {
  id: number
  email: string
  display_name: string
  avatar_url: string | null
  bio: string | null
  created_at: string
  updated_at: string | null
}

const AUTH_USER_COLUMNS = ['id', 'email', 'display_name', 'avatar_url', 'bio', 'created_at', 'updated_at']

export class DbUserProvider implements SessionUserProviderContract<AuthUser> {
  /** Nur für TypeScript: sagt AdonisJS, welchen Typ auth.user hat */
  declare [symbols.PROVIDER_REAL_USER]: AuthUser

  async createUserForGuard(user: AuthUser): Promise<SessionGuardUser<AuthUser>> {
    return {
      getId: () => user.id,
      getOriginal: () => user,
    }
  }

  async findById(identifier: string | number | bigint) {
    const user = await db
      .from('users')
      .select(AUTH_USER_COLUMNS)
      .where('id', Number(identifier))
      .first()

    if (!user) {
      return null
    }

    return this.createUserForGuard(user)
  }
}
```

Eingetragen wird der Provider in [`config/auth.ts`](../config/auth.ts) (siehe 5.10). Die Prüfung von E-Mail und Passwort beim Login macht **nicht** der Provider, sondern der `SessionController` (siehe 5.6, `verifyCredentials`).

#### Beispiele für die nächsten Funktionen

So kann man die noch fehlenden Funktionen mit Queries umsetzen (dieser Code steht noch nicht im Projekt):

```ts
// Feed: neueste Beiträge mit dem Namen des Autors (join statt Beziehung)
const posts = await db
  .from('posts')
  .join('users', 'users.id', 'posts.user_id')
  .select('posts.id', 'posts.title', 'posts.created_at', 'users.display_name')
  .orderBy('posts.created_at', 'desc')
  .limit(20)

// Bilder zu diesen Beiträgen: zweite Query mit whereIn (statt preload)
const media = await db.from('post_medias').whereIn('post_id', posts.map((post) => post.id))

// Kommentar schreiben (created_at setzt die Datenbank)
await db.table('comments').insert({ post_id: postId, user_id: user.id, content: 'Tolles Bild!' })

// Like setzen und wieder entfernen
await db.table('likes').insert({ user_id: user.id, post_id: postId })
await db.from('likes').where({ user_id: user.id, post_id: postId }).delete()

// Anzahl Likes eines Beitrags
const result = await db.from('likes').where('post_id', postId).count('* as total').first()
const likeCount = Number(result.total)

// Einem anderen User folgen
await db.table('follows').insert({ follower_id: user.id, followed_id: otherUserId })
```

---

### 5.9 Datenbank-Scripts: `database/`

Die Datenbank wird in **zwei Schritten** verwendet:

```
database/migrations/*.ts   ──node ace migration:run──►   Tabellen in tmp/db.sqlite3
                                                                ▲
                                                                │ Lucid Queries (db.from / db.table)
                                                        app/controllers/*.ts
                                                        app/auth/db_user_provider.ts
```

Am Beispiel `posts`:

```ts
// 1. database/migrations/1794570480731_create_posts_table.ts – Tabelle anlegen
table.string('title').notNullable()

// 2. app/controllers/posts_controller.ts – per Query beschreiben
await trx.table('posts').insert({ user_id: user.id, title, … })
```

**Keine Schema-Generierung:** Lucid kann nach jeder Migration automatisch eine Datei `database/schema.ts` mit Model-Klassen für alle Tabellen erzeugen. Weil das Projekt ohne Models arbeitet, ist das in `config/database.ts` ausgeschaltet (`schemaGeneration: { enabled: false }`, siehe 5.10). Die Dateien `database/schema.ts` und `database/schema_rules.ts` gibt es deshalb nicht mehr.

#### Migrations: [`database/migrations/`](../database/migrations/)


Jede Migration ist eine Klasse mit `tableName`, `up()` (Tabelle anlegen) und `down()` (Tabelle löschen, für `migration:rollback`). Sie laufen in der Reihenfolge des **Zeitstempels im Dateinamen**. Das ist wichtig für Fremdschlüssel: `posts` muss vor `post_medias` angelegt werden.

```ts
// database/migrations/1794570481701_create_post_medias_table.ts
export default class extends BaseSchema {
  protected tableName = 'post_medias'

  async up() {
    this.schema.createTable(this.tableName, (table) => {
      table.increments('id')
      table.integer('post_id').unsigned().notNullable()
        .references('id').inTable('posts').onDelete('CASCADE')   // posts muss schon existieren
      table.string('file_url').notNullable()
      table.string('file_type').notNullable()
    })
  }

  async down() {
    this.schema.dropTable(this.tableName)
  }
}
```

| Datei | Tabelle | Wichtige Punkte |
|---|---|---|
| `1758943358073_create_users_table.ts` | `users` | `email` eindeutig, `created_at` Standard „jetzt“ |
| `1794570479466_create_categories_table.ts` | `categories` | `name` eindeutig |
| `1794570480731_create_posts_table.ts` | `posts` | `user_id` → `users`, CASCADE |
| `1794570481701_create_post_medias_table.ts` | `post_medias` | `post_id` → `posts`, CASCADE |
| `1794570482502_create_post_categories_table.ts` | `post_categories` | zusammengesetzter Primärschlüssel (`post_id`, `category_id`) |
| `1794570483305_create_likes_table.ts` | `likes` | Primärschlüssel (`user_id`, `post_id`) |
| `1794570484133_create_follows_table.ts` | `follows` | Primärschlüssel (`follower_id`, `followed_id`) |
| `1794570484927_create_comments_table.ts` | `comments` | `post_id` und `user_id`, beide CASCADE |
| `1794570485737_create_notifications_table.ts` | `notifications` | `actor_id`, optionale `post_id`/`comment_id` |
| `1794757770303_create_rate_limits_table.ts` | `rate_limits` | Speicher für den Limiter: `key` (Primärschlüssel), `points` (Anzahl Versuche), `expire` (Ablaufzeit) |

Der Code jeder Migration steht in [Abschnitt 7](#7-datenbank-tabellen-und-beziehungen) bei der jeweiligen Tabelle.

**Regel:** Eine Migration, die schon gelaufen ist, ändert man **nicht** mehr, wenn andere schon damit arbeiten. Stattdessen legt man eine neue an (`node ace make:migration`). Während der Entwicklung geht es auch so: bestehende Migration ändern und `node ace migration:fresh --seed` ausführen. Dabei gehen alle Daten verloren.

```bash
node ace make:migration add_location_to_posts   # neue Migration statt alte ändern
node ace migration:run
```

#### Seeder: [`database/seeders/category_seeder.ts`](../database/seeders/category_seeder.ts)

Legt die Startkategorien **Fotografie**, **Illustration** und **Design** mit einem einzigen `multiInsert` an. Die Tabelle `categories` hat keinen Standardwert für die Zeitstempel, deshalb setzt der Seeder `created_at` und `updated_at` selbst. Ausführen mit `node ace db:seed`. Zweimal ausführen führt zu einem Fehler, weil `categories.name` eindeutig sein muss. Zum Zurücksetzen `node ace migration:fresh --seed` verwenden.

```ts
// database/seeders/category_seeder.ts
export default class CategorySeeder extends BaseSeeder {
  async run() {
    const now = db.raw('CURRENT_TIMESTAMP')

    await db.table('categories').multiInsert([
      { name: 'Fotografie', created_at: now, updated_at: now },
      { name: 'Illustration', created_at: now, updated_at: now },
      { name: 'Design', created_at: now, updated_at: now },
    ])
  }
}
```

```ts
// database/migrations/1794570479466_create_categories_table.ts – deshalb Fehler beim zweiten Lauf
table.string('name').notNullable().unique()
```

---

### 5.10 Konfiguration der Pakete: `config/`

Jede Datei konfiguriert ein Paket. Sie werden beim Start von den Providern gelesen.

| Datei | Inhalt |
|---|---|
| [app.ts](../config/app.ts) | `APP_KEY`, HTTP-Einstellungen: Request-IDs, Method Spoofing (`_method` in Formularen für PUT/DELETE), Cookie-Standards |
| [auth.ts](../config/auth.ts) | Guard `web` (Session), lädt den User über den eigenen `DbUserProvider` per Query |
| [bodyparser.ts](../config/bodyparser.ts) | Verarbeitung von Formularen, JSON und Datei-Uploads. `multipart.autoProcess: true` (Dateien werden automatisch in einen temporären Ordner geschrieben), `multipart.limit: '20mb'` |
| [database.ts](../config/database.ts) | Verbindung `sqlite`, Datei `tmp/db.sqlite3`. Schema-Generierung ausgeschaltet (keine Models). Im Dev-Modus werden alle SQL-Abfragen formatiert ins Terminal geschrieben (`debug: app.inDev`). Vorlagen für PostgreSQL, MySQL usw. sind auskommentiert enthalten. |
| [drive.ts](../config/drive.ts) | Datei-Speicher `fs`: Dateien liegen in `storage/` und werden unter **`/uploads`** öffentlich ausgeliefert (`serveFiles: true`, `routeBasePath: '/uploads'`). Ein Pfad `posts/abc.png` ist also unter `/uploads/posts/abc.png` erreichbar. |
| [encryption.ts](../config/encryption.ts) | Verschlüsselung mit `APP_KEY` |
| [hash.ts](../config/hash.ts) | Passwort-Hashing mit **scrypt** |
| [limiter.ts](../config/limiter.ts) | Speicher für Rate Limiting: `database` (Tabelle `rate_limits`) oder `memory`. Ausgewählt über `LIMITER_STORE`. |
| [logger.ts](../config/logger.ts) | Logging. Im Dev-Modus formatiert mit `pino-pretty`. |
| [session.ts](../config/session.ts) | Session-Cookie `adonis-session`, 2 Stunden gültig, `httpOnly`, `sameSite: lax` |
| [shield.ts](../config/shield.ts) | CSRF, X-Frame-Options, HSTS, Schutz vor Content-Type-Sniffing. CSP ist ausgeschaltet. |
| [static.ts](../config/static.ts) | Auslieferung statischer Dateien aus `public/` |
| [vite.ts](../config/vite.ts) | Wo die gebündelten Assets liegen (`public/assets`) |

Die wichtigen Stellen der einzelnen Dateien:

**`app.ts`**: Basis-URL, Request-IDs, Method Spoofing und Cookie-Standards. Der `APP_KEY` selbst wird in `encryption.ts` verwendet.

```ts
// config/app.ts (Auszug)
export const appUrl = env.get('APP_URL')

export const http = defineConfig({
  generateRequestId: true,
  allowMethodSpoofing: true,
  // …
  cookie: {
    domain: '',
    path: '/',
    maxAge: '2h',
    httpOnly: true,
    secure: app.inProduction,
    sameSite: 'lax',
  },
})
```

**`auth.ts`**: ein Guard `web`, der den User aus der Session über den eigenen `DbUserProvider` lädt (siehe 5.8). Statt `sessionUserProvider({ model: ... })` wird einfach eine Instanz des eigenen Providers eingetragen.

```ts
// config/auth.ts (Auszug)
const authConfig = defineConfig({
  default: 'web',
  guards: {
    web: sessionGuard({
      useRememberMeTokens: false,
      provider: new DbUserProvider(),     // import { DbUserProvider } from '#auth/db_user_provider'
    }),
  },
})
```

**`bodyparser.ts`**: leere Formularfelder werden zu `null`, Leerzeichen am Rand werden entfernt, Uploads automatisch verarbeitet, max. 20 MB pro Anfrage.

```ts
// config/bodyparser.ts (Auszug)
form: {
  convertEmptyStringsToNull: true,
  trimWhitespaces: true,
  types: ['application/x-www-form-urlencoded'],
},
// …
multipart: {
  autoProcess: true,
  convertEmptyStringsToNull: true,
  trimWhitespaces: true,
  processManually: [],
  limit: '20mb',
  types: ['multipart/form-data'],
},
```

**`database.ts`**: SQLite-Datei in `tmp/`, Migrations-Ordner, Schema-Generierung **aus**, SQL-Log im Dev-Modus.

```ts
// config/database.ts (Auszug)
const dbConfig = defineConfig({
  connection: 'sqlite',
  prettyPrintDebugQueries: true,
  connections: {
    sqlite: {
      client: 'better-sqlite3',
      connection: {
        filename: app.tmpPath('db.sqlite3'),
      },
      useNullAsDefault: true,
      migrations: {
        naturalSort: true,
        paths: ['database/migrations'],
      },
      schemaGeneration: {
        enabled: false,       // keine database/schema.ts mit Model-Klassen erzeugen
      },
      debug: app.inDev,
    },
    // pg: { … }, mysql: { … }, mssql: { … }, libsql: { … }  (auskommentiert)
  },
})
```

**`drive.ts`**: Dateien in `storage/`, öffentlich unter `/uploads`.

```ts
// config/drive.ts
const driveConfig = defineConfig({
  default: env.get('DRIVE_DISK'),
  services: {
    fs: services.fs({
      location: app.makePath('storage'),
      serveFiles: true,
      routeBasePath: '/uploads',
      visibility: 'public',
    }),
  },
})
```

**`encryption.ts`**: AES-256-GCM mit dem `APP_KEY`.

```ts
// config/encryption.ts (Auszug)
const encryptionConfig = defineConfig({
  default: 'gcm',
  list: {
    gcm: drivers.aes256gcm({
      keys: [env.get('APP_KEY')],
      id: 'gcm',
    }),
  },
})
```

**`hash.ts`**: scrypt mit den empfohlenen Standardwerten.

```ts
// config/hash.ts (Auszug)
const hashConfig = defineConfig({
  default: 'scrypt',
  list: {
    scrypt: drivers.scrypt({
      cost: 16384,
      blockSize: 8,
      parallelization: 1,
      maxMemory: 33554432,
    }),
  },
})
```

**`limiter.ts`**: zwei Speicher, ausgewählt über `LIMITER_STORE`.

```ts
// config/limiter.ts
const limiterConfig = defineConfig({
  default: env.get('LIMITER_STORE'),
  stores: {
    database: stores.database({
      tableName: 'rate_limits'
    }),
    memory: stores.memory({})
  },
})
```

**`logger.ts`**: Log-Level aus der `.env`, Ausgabe auf die Konsole (`destination: 1` = stdout). `pino-pretty` ist als Dev-Abhängigkeit installiert und formatiert die Ausgabe im Dev-Modus.

```ts
// config/logger.ts (Auszug)
app: {
  enabled: true,
  name: env.get('APP_NAME'),
  level: env.get('LOG_LEVEL'),
  destination: !app.inProduction ? await syncDestination() : undefined,
  transport: {
    targets: [targets.file({ destination: 1 })],
  },
},
```

**`session.ts`**: Cookie-Name, Laufzeit 2 Stunden, sichere Cookie-Einstellungen, Speicher aus `SESSION_DRIVER`.

```ts
// config/session.ts (Auszug)
const sessionConfig = defineConfig({
  enabled: true,
  cookieName: 'adonis-session',
  clearWithBrowser: false,
  age: '2h',
  cookie: {
    path: '/',
    httpOnly: true,
    secure: app.inProduction,
    sameSite: 'lax',
  },
  store: env.get('SESSION_DRIVER'),
  stores: {
    cookie: stores.cookie(),
    database: stores.database(),
  },
})
```

**`shield.ts`**: CSP aus, CSRF an, Einbetten in iframes verboten, HSTS, kein Content-Type-Sniffing.

```ts
// config/shield.ts (Auszug)
const shieldConfig = defineConfig({
  csp: {
    enabled: false,
    directives: {},
    reportOnly: false,
  },
  csrf: {
    enabled: true,
    exceptRoutes: [],
    enableXsrfCookie: false,
    methods: ['POST', 'PUT', 'PATCH', 'DELETE'],
  },
  xFrame: {
    enabled: true,
    action: 'DENY',
  },
  hsts: {
    enabled: true,
    maxAge: '180 days',
  },
  contentTypeSniffing: {
    enabled: true,
  },
})
```

**`static.ts`**: Dateien aus `public/` mit Caching-Headern, versteckte Dateien (`.xyz`) werden ignoriert.

```ts
// config/static.ts (Auszug)
const staticServerConfig = defineConfig({
  enabled: true,
  etag: true,
  lastModified: true,
  dotFiles: 'ignore',
})
```

**`vite.ts`**: Wohin der Build schreibt und unter welcher URL die Dateien erreichbar sind.

```ts
// config/vite.ts (Auszug)
const viteBackendConfig = defineConfig({
  buildDirectory: 'public/assets',
  manifestFile: 'public/assets/.vite/manifest.json',
  assetsUrl: '/assets',
  scriptAttributes: {
    defer: true,
  },
})
```

Die `declare module`-Blöcke am Ende von `drive.ts` und `limiter.ts` machen TypeScript die konfigurierten Speicher bekannt. So gibt es Autovervollständigung und Fehler bei Tippfehlern.

```ts
// config/drive.ts
declare module '@adonisjs/drive/types' {
  export interface DriveDisks extends InferDriveDisks<typeof driveConfig> {}
}

// config/limiter.ts
declare module '@adonisjs/limiter/types' {
  export interface LimitersList extends InferLimiters<typeof limiterConfig> {}
}
```

---

### 5.11 Frontend-Script: [`resources/js/app.js`](../resources/js/app.js)

Das einzige Script, das im **Browser** läuft. Es wird von Vite gebündelt und über `@vite(['resources/js/app.js'])` im Layout eingebunden. Es registriert zwei **Alpine.js-Komponenten** und startet Alpine.

```js
// resources/js/app.js
import Alpine from 'alpinejs'

Alpine.data('alert', function () { /* … */ })
Alpine.data('themeToggle', function () { /* … */ })

Alpine.start()
```

| Komponente | Verwendet in | Funktion |
|---|---|---|
| `alert` | `components/alert/root.edge` (Flash-Meldungen) | `init()` blendet die Meldung nach 80 ms ein (für die Animation) und nach 5 s automatisch aus. `dismiss()` blendet sie aus. Sie wird aktuell nur vom Timer aufgerufen, einen Schließen-Button gibt es noch nicht. |
| `themeToggle` | `components/theme_toggle.edge` | `init()` liest das Start-Theme aus `data-initial-theme`. `toggle()` wechselt zwischen `light` und `dark`, setzt `data-theme` am `<html>`-Tag und speichert die Wahl im Cookie `app_theme` (1 Jahr gültig). |

```js
// resources/js/app.js
Alpine.data('alert', function () {
  return {
    isVisible: false,
    dismiss() {
      this.isVisible = false
    },
    init() {
      setTimeout(() => {
        this.isVisible = true
      }, 80)
      setTimeout(() => {
        this.dismiss()
      }, 5000)
    },
  }
})

Alpine.data('themeToggle', function () {
  return {
    theme: 'light',
    init() {
      this.theme = this.$el.dataset.initialTheme || 'light'
    },
    toggle() {
      const next = this.theme === 'dark' ? 'light' : 'dark'
      this.theme = next
      document.documentElement.setAttribute('data-theme', next)
      document.cookie = `app_theme=${next}; path=/; max-age=${60 * 60 * 24 * 365}; samesite=lax`
    },
  }
})
```

Das Theme wird in einem **Cookie** statt im `localStorage` gespeichert. So kann der Server es schon beim Rendern lesen, und die Seite lädt gleich im richtigen Modus ohne kurzes Aufblitzen:

```edge
{{-- resources/views/components/layouts/marketing.edge --}}
<html
  lang="en-us"
  data-theme="{{
    request.plainCookie('app_theme', {
      defaultValue: 'light',
      encoded: false,
    })
  }}"
>
```

Das gilt aktuell nur für das Layout `marketing.edge` (Startseite). `app.edge` und `auth.edge` haben `data-theme="light"` fest eingetragen und lesen das Cookie nicht.

Im Template werden die Komponenten so verwendet:

```edge
{{-- resources/views/components/alert/root.edge --}}
<div {{
  $props
    .except(['variant', 'autoDismiss'])
    .merge({
      role: 'alert',
      class: classes,
      'x-data': 'alert',
      'x-show': 'isVisible',
      'x-cloak': true,
    })
    .toAttrs()
}}>

{{-- resources/views/components/theme_toggle.edge --}}
<button
  type="button"
  class="iconbtn"
  data-initial-theme="{{ currentTheme }}"
  x-data="themeToggle"
  x-on:click="toggle"
>
```

`x-cloak` versteckt das Element, bis Alpine geladen ist. So blitzt die Meldung nicht kurz auf, bevor die Animation startet.

---

### 5.12 Tests: [`tests/bootstrap.ts`](../tests/bootstrap.ts)

Wird von `bin/test.ts` geladen und richtet Japa ein.

- **`plugins`:**
  - `assert()`: Prüfungen wie `assert.equal(...)`
  - `pluginAdonisJS(app)`: Zugriff auf die App in Tests
  - `dbAssertions(app)`: Prüfungen auf die Datenbank, z. B. `assert.dbHas('posts', {...})`
  - `browserClient`: echter Browser (Playwright), nur in der Suite `browser`
  - `sessionBrowserClient`, `authBrowserClient`: Session-Werte setzen bzw. als User eingeloggt testen

```ts
// tests/bootstrap.ts
export const plugins: Config['plugins'] = [
  assert(),
  pluginAdonisJS(app),
  dbAssertions(app),
  browserClient({ runInSuites: ['browser'] }),
  sessionBrowserClient(app),
  authBrowserClient(app),
]
```

- **`runnerHooks`:** Funktionen vor/nach allen Tests (aktuell leer).
- **`configureSuite`:** Für die Suites `browser`, `functional` und `e2e` wird vor den Tests der HTTP-Server gestartet.

```ts
// tests/bootstrap.ts
export const runnerHooks: Required<Pick<Config, 'setup' | 'teardown'>> = {
  setup: [],
  teardown: [],
}

export const configureSuite: Config['configureSuite'] = (suite) => {
  if (['browser', 'functional', 'e2e'].includes(suite.name)) {
    return suite.setup(() => testUtils.httpServer().start())
  }
}
```

**Es gibt noch keine Tests.** Neuen Test anlegen:

```bash
node ace make:test <name> --suite=functional
```

---

### 5.13 Generierte Dateien: `.adonisjs/server/`

Diese Dateien erzeugt AdonisJS selbst. **Nicht von Hand bearbeiten.**

| Datei | Inhalt |
|---|---|
| `controllers.ts` | Liste aller Controller als `controllers.NewAccount`, `controllers.Posts`, `controllers.Profile`, `controllers.Session`. Wird beim Start durch `indexEntities()` aus `app/controllers/` erzeugt. Jeder Eintrag lädt den Controller erst bei Bedarf (`() => import(...)`). |
| `routes.d.ts` | Typen für alle Routennamen. Dadurch meldet TypeScript Tippfehler in `toRoute('...')`. |
| `events.ts`, `listeners.ts` | Index für Events und Listener (im Projekt noch nicht genutzt) |

```ts
// .adonisjs/server/controllers.ts
/**
 * This file is automatically generated.
 * DO NOT EDIT manually
 */

export const controllers = {
  NewAccount: () => import('#controllers/new_account_controller'),
  Posts: () => import('#controllers/posts_controller'),
  Profile: () => import('#controllers/profile_controller'),
  Session: () => import('#controllers/session_controller'),
}
```

```ts
// .adonisjs/server/routes.d.ts (Auszug)
export type ScannedRoutes = {
  ALL: {
    'drive.fs.serve': { paramsTuple: [...ParamValue[]]; params: {'*': ParamValue[]} }
    'home': { paramsTuple?: []; params?: {} }
    'new_account.create': { paramsTuple?: []; params?: {} }
    // …
    'posts.create': { paramsTuple?: []; params?: {} }
    'posts.store': { paramsTuple?: []; params?: {} }
  }
  // …
}
```

Erzeugt werden sie durch den Hook in `adonisrc.ts`:

```ts
// adonisrc.ts
hooks: {
  init: [indexEntities()],
  // …
},
```

Neue Controller tauchen dort automatisch auf, sobald der Dev-Server läuft oder ein Ace-Befehl ausgeführt wird.

---

## 6. Routen

Definiert in [start/routes.ts](../start/routes.ts). Anzeigen mit `node ace list:routes`.

| Methode | URL | Name | Ziel | Middleware |
|---|---|---|---|---|
| GET | `/` | `home` | rendert `pages/home` | – |
| GET | `/signup` | `new_account.create` | `NewAccountController.create` | `guest` |
| POST | `/signup` | `new_account.store` | `NewAccountController.store` | `guest` |
| GET | `/login` | `session.create` | `SessionController.create` | `guest` |
| POST | `/login` | `session.store` | `SessionController.store` | `guest` |
| GET | `/dashboard` | `dashboard` | rendert `pages/dashboard` | `auth` |
| POST | `/logout` | `session.destroy` | `SessionController.destroy` | `auth` |
| GET | `/profile` | `profile.show` | `ProfileController.show` | `auth` |
| GET | `/profile/edit` | `profile.edit` | `ProfileController.edit` | `auth` |
| POST | `/profile` | `profile.update` | `ProfileController.update` | `auth` |
| POST | `/profile/password` | `profile.password` | `ProfileController.updatePassword` | `auth` |
| POST | `/profile/avatar` | `profile.avatar` | `ProfileController.updateAvatar` | `auth` |
| GET | `/posts/create` | `posts.create` | `PostsController.create` | `auth` |
| POST | `/posts` | `posts.store` | `PostsController.store` | `auth` |
| GET | `/uploads/*` | – | Auslieferung von `storage/` durch Drive (`config/drive.ts`) | – |

Die ganze Datei:

```ts
// start/routes.ts
import { middleware } from '#start/kernel'
import { controllers } from '#generated/controllers'
import router from '@adonisjs/core/services/router'

router.on('/').render('pages/home').as('home')

router
  .group(() => {
    router.get('signup', [controllers.NewAccount, 'create'])
    router.post('signup', [controllers.NewAccount, 'store'])

    router.get('login', [controllers.Session, 'create'])
    router.post('login', [controllers.Session, 'store'])
  })
  .use(middleware.guest())

router
  .group(() => {
    router.on('/dashboard').render('pages/dashboard').as('dashboard')
    router.post('logout', [controllers.Session, 'destroy'])

    // NEU: Profil
    router.get('profile', [controllers.Profile, 'show']).as('profile.show')
    router.get('profile/edit', [controllers.Profile, 'edit']).as('profile.edit')
    router.post('profile', [controllers.Profile, 'update']).as('profile.update')
    router.post('profile/password', [controllers.Profile, 'updatePassword']).as('profile.password')
    router.post('profile/avatar', [controllers.Profile, 'updateAvatar']).as('profile.avatar')

    // NEU: Beiträge
    router.get('posts/create', [controllers.Posts, 'create']).as('posts.create')
    router.post('posts', [controllers.Posts, 'store']).as('posts.store')
  })
  .use(middleware.auth())
```

Die Route `/uploads/*` steht nicht in `routes.ts`. Sie wird von Drive selbst angelegt, weil in `config/drive.ts` `serveFiles: true` gesetzt ist:

```ts
// config/drive.ts (Auszug)
serveFiles: true,
routeBasePath: '/uploads',
```

In Templates und Controllern verweist man über den **Namen** auf Routen statt über die URL. Ändert sich eine URL, muss man nur `routes.ts` anpassen:

```edge
{{-- resources/views/pages/profile/show.edge --}}
@link({ route: 'profile.edit' })
  Profil bearbeiten
@end

{{-- resources/views/pages/posts/create.edge --}}
@form({ route: 'posts.store', method: 'POST', enctype: 'multipart/form-data' })
```
```ts
// app/controllers/new_account_controller.ts
return response.redirect().toRoute('dashboard')
```

**Warum je eine GET- und eine POST-Route?** GET zeigt nur eine Seite und verändert keine Daten, man kann sie neu laden oder als Lesezeichen speichern. POST verändert Daten und wird von Shield auf ein gültiges CSRF-Token geprüft.

```ts
// start/routes.ts
router.get('profile/edit', [controllers.Profile, 'edit']).as('profile.edit')   // nur anzeigen
router.post('profile', [controllers.Profile, 'update']).as('profile.update')   // speichern

// config/shield.ts
csrf: {
  enabled: true,
  methods: ['POST', 'PUT', 'PATCH', 'DELETE'],
  // …
},
```

**Warum `posts/create` und `posts`?** REST-Konvention: `/posts` steht für die Sammlung aller Beiträge, ein POST darauf fügt einen hinzu. `/posts/create` ist die Seite mit dem Formular. Kommt später `GET /posts/:id` für die Detailseite dazu, muss `posts/create` **vorher** stehen, sonst liest AdonisJS `create` als `:id`.

```ts
// start/routes.ts – so sollte es später aussehen
router.get('posts/create', [controllers.Posts, 'create']).as('posts.create')   // zuerst
router.get('posts/:id', [controllers.Posts, 'show']).as('posts.show')          // danach (noch nicht vorhanden)
router.post('posts', [controllers.Posts, 'store']).as('posts.store')
```

---

## 7. Datenbank: Tabellen und Beziehungen

- **Datenbank:** SQLite, Datei `tmp/db.sqlite3`
- **Konfiguration:** [config/database.ts](../config/database.ts)

```ts
// config/database.ts (Auszug)
connection: 'sqlite',
connections: {
  sqlite: {
    client: 'better-sqlite3',
    connection: {
      filename: app.tmpPath('db.sqlite3'),
    },
    // …
  },
},
```

### 7.1 Tabellen

#### `users` – Benutzerkonten

| Spalte | Typ | Eigenschaften |
|---|---|---|
| `id` | integer | Primärschlüssel, auto-increment |
| `email` | string | Pflicht, **eindeutig** |
| `password` | string | Pflicht, scrypt-Hash (`hash.make()` im Controller). Wird nicht in `auth.user` geladen |
| `display_name` | string | Pflicht, öffentlicher Anzeigename |
| `avatar_url` | string | optional, Pfad des Profilbilds in `storage/` (z. B. `avatars/<uuid>.png`) |
| `bio` | text | optional, Profilbeschreibung |
| `created_at` | timestamp | Pflicht, Standard: jetzt |
| `updated_at` | timestamp | optional, wird von den Controllern bei jeder Änderung mit `db.raw('CURRENT_TIMESTAMP')` gesetzt |

```ts
// database/migrations/1758943358073_create_users_table.ts
this.schema.createTable(this.tableName, (table) => {
  table.increments('id')
  table.string('email').notNullable().unique()
  table.string('password').notNullable()
  table.string('display_name').notNullable()
  table.string('avatar_url').nullable()
  table.text('bio').nullable()
  table.timestamp('created_at').notNullable().defaultTo(this.now())
  table.timestamp('updated_at').nullable()
})
```

Dass das Passwort nie ausgegeben wird, sorgt der User-Provider: Er lädt die Spalte `password` gar nicht erst (siehe 5.8).

```ts
// app/auth/db_user_provider.ts
const AUTH_USER_COLUMNS = ['id', 'email', 'display_name', 'avatar_url', 'bio', 'created_at', 'updated_at']
```

#### `posts` – Beiträge

| Spalte | Typ | Eigenschaften |
|---|---|---|
| `id` | integer | Primärschlüssel |
| `user_id` | integer | Pflicht, → `users.id`, **CASCADE** |
| `title` | string | Pflicht |
| `caption` | text | optional, Beschreibung |
| `created_at` / `updated_at` | timestamp | wie bei `users` |

```ts
// database/migrations/1794570480731_create_posts_table.ts
this.schema.createTable(this.tableName, (table) => {
  table.increments('id')
  table.integer('user_id').unsigned().notNullable()
    .references('id').inTable('users').onDelete('CASCADE')
  table.string('title').notNullable()
  table.text('caption').nullable()
  table.timestamp('created_at').notNullable().defaultTo(this.now())
  table.timestamp('updated_at').nullable()
})
```

#### `post_medias` – Bilder eines Beitrags

| Spalte | Typ | Eigenschaften |
|---|---|---|
| `id` | integer | Primärschlüssel |
| `post_id` | integer | Pflicht, → `posts.id`, CASCADE |
| `file_url` | string | Pflicht, Pfad in `storage/` (z. B. `posts/<uuid>.jpg`) |
| `file_type` | string | Pflicht, MIME-Typ, z. B. `image/jpeg` |

```ts
// database/migrations/1794570481701_create_post_medias_table.ts
this.schema.createTable(this.tableName, (table) => {
  table.increments('id')
  table.integer('post_id').unsigned().notNullable()
    .references('id').inTable('posts').onDelete('CASCADE')
  table.string('file_url').notNullable()
  table.string('file_type').notNullable()
})
```

#### `categories` – Kategorien

| Spalte | Typ | Eigenschaften |
|---|---|---|
| `id` | integer | Primärschlüssel |
| `name` | string | Pflicht, **eindeutig** |
| `icon` | string | optional, z. B. ein Lucide-Iconname |
| `created_at` / `updated_at` | timestamp | optional |

```ts
// database/migrations/1794570479466_create_categories_table.ts
this.schema.createTable(this.tableName, (table) => {
  table.increments('id')
  table.string('name').notNullable().unique()
  table.string('icon').nullable()
  table.timestamp('created_at')
  table.timestamp('updated_at')
})
```

#### `post_categories` – Beitrag ↔ Kategorie (n:m)

| Spalte | Typ | Eigenschaften |
|---|---|---|
| `post_id` | integer | → `posts.id`, CASCADE |
| `category_id` | integer | → `categories.id`, CASCADE |

Primärschlüssel: (`post_id`, `category_id`). Ein Beitrag kann einer Kategorie nur einmal zugeordnet sein.

```ts
// database/migrations/1794570482502_create_post_categories_table.ts
this.schema.createTable(this.tableName, (table) => {
  table.integer('post_id').unsigned().notNullable()
    .references('id').inTable('posts').onDelete('CASCADE')
  table.integer('category_id').unsigned().notNullable()
    .references('id').inTable('categories').onDelete('CASCADE')
  table.primary(['post_id', 'category_id'])
})
```

#### `likes` – User liked Beitrag (n:m)

| Spalte | Typ | Eigenschaften |
|---|---|---|
| `user_id` | integer | → `users.id`, CASCADE |
| `post_id` | integer | → `posts.id`, CASCADE |
| `created_at` | timestamp | Pflicht, Standard: jetzt |

Primärschlüssel: (`user_id`, `post_id`). Jeder User kann einen Beitrag nur einmal liken.

```ts
// database/migrations/1794570483305_create_likes_table.ts
this.schema.createTable(this.tableName, (table) => {
  table.integer('user_id').unsigned().notNullable()
    .references('id').inTable('users').onDelete('CASCADE')
  table.integer('post_id').unsigned().notNullable()
    .references('id').inTable('posts').onDelete('CASCADE')
  table.timestamp('created_at').notNullable().defaultTo(this.now())
  table.primary(['user_id', 'post_id'])
})
```

#### `follows` – User folgt User

| Spalte | Typ | Eigenschaften |
|---|---|---|
| `follower_id` | integer | → `users.id`, CASCADE (wer folgt) |
| `followed_id` | integer | → `users.id`, CASCADE (wem gefolgt wird) |
| `created_at` | timestamp | Pflicht, Standard: jetzt |

Primärschlüssel: (`follower_id`, `followed_id`).

```ts
// database/migrations/1794570484133_create_follows_table.ts
this.schema.createTable(this.tableName, (table) => {
  table.integer('follower_id').unsigned().notNullable()
    .references('id').inTable('users').onDelete('CASCADE')
  table.integer('followed_id').unsigned().notNullable()
    .references('id').inTable('users').onDelete('CASCADE')
  table.timestamp('created_at').notNullable().defaultTo(this.now())
  table.primary(['follower_id', 'followed_id'])
})
```

#### `comments` – Kommentare

| Spalte | Typ | Eigenschaften |
|---|---|---|
| `id` | integer | Primärschlüssel |
| `post_id` | integer | Pflicht, → `posts.id`, CASCADE |
| `user_id` | integer | Pflicht, → `users.id`, CASCADE |
| `content` | text | Pflicht |
| `created_at` | timestamp | Pflicht, Standard: jetzt |

```ts
// database/migrations/1794570484927_create_comments_table.ts
this.schema.createTable(this.tableName, (table) => {
  table.increments('id')
  table.integer('post_id').unsigned().notNullable()
    .references('id').inTable('posts').onDelete('CASCADE')
  table.integer('user_id').unsigned().notNullable()
    .references('id').inTable('users').onDelete('CASCADE')
  table.text('content').notNullable()
  table.timestamp('created_at').notNullable().defaultTo(this.now())
})
```

#### `notifications` – Benachrichtigungen

| Spalte | Typ | Eigenschaften |
|---|---|---|
| `id` | integer | Primärschlüssel |
| `user_id` | integer | Pflicht, → `users.id`: **wer** die Benachrichtigung bekommt |
| `actor_id` | integer | Pflicht, → `users.id`: **wer** die Aktion ausgelöst hat |
| `type` | string | Pflicht: `'like'`, `'comment'` oder `'follow'` |
| `post_id` | integer | optional, → `posts.id` (bei like/comment) |
| `comment_id` | integer | optional, → `comments.id` (bei comment) |
| `is_read` | boolean | Pflicht, Standard: `false` |
| `created_at` | timestamp | Pflicht, Standard: jetzt |

```ts
// database/migrations/1794570485737_create_notifications_table.ts
this.schema.createTable(this.tableName, (table) => {
  table.increments('id')
  table.integer('user_id').unsigned().notNullable()
    .references('id').inTable('users').onDelete('CASCADE')
  table.integer('actor_id').unsigned().notNullable()
    .references('id').inTable('users').onDelete('CASCADE')
  table.string('type').notNullable() // 'like', 'comment' oder 'follow'
  table.integer('post_id').unsigned().nullable()
    .references('id').inTable('posts').onDelete('CASCADE')
  table.integer('comment_id').unsigned().nullable()
    .references('id').inTable('comments').onDelete('CASCADE')
  table.boolean('is_read').notNullable().defaultTo(false)
  table.timestamp('created_at').notNullable().defaultTo(this.now())
})
```

Beispiel: Anna liked einen Beitrag von Ben → `user_id = Ben`, `actor_id = Anna`, `type = 'like'`, `post_id = <Beitrag>`.

```ts
// so würde die Zeile später angelegt (noch nicht im Projekt)
await Notification.create({ userId: ben.id, actorId: anna.id, type: 'like', postId: post.id })
```

#### `rate_limits` – Zähler des Limiters

| Spalte | Typ | Eigenschaften |
|---|---|---|
| `key` | string(255) | Primärschlüssel, z. B. `login_127.0.0.1_anna@example.com` |
| `points` | integer | Anzahl der gezählten Versuche |
| `expire` | bigint | Zeitpunkt, an dem der Zähler abläuft |

```ts
// database/migrations/1794757770303_create_rate_limits_table.ts
this.schema.createTable(this.tableName, (table) => {
  table.string('key', 255).notNullable().primary()
  table.integer('points', 9).notNullable().defaultTo(0)
  table.bigint('expire').unsigned()
})
```

Wird nur vom Paket `@adonisjs/limiter` beschrieben und gelesen, nie direkt im eigenen Code. Der Schlüssel kommt aus dem `SessionController`:

```ts
// app/controllers/session_controller.ts
const key = `login_${request.ip()}_${email}`
```

### 7.2 Beziehungsdiagramm

```mermaid
erDiagram
    users ||--o{ posts : "schreibt"
    users ||--o{ comments : "schreibt"
    users ||--o{ notifications : "erhält (user_id)"
    users ||--o{ notifications : "löst aus (actor_id)"
    users ||--o{ likes : ""
    users ||--o{ follows : "follower_id"
    users ||--o{ follows : "followed_id"
    posts ||--o{ post_medias : "hat"
    posts ||--o{ comments : "hat"
    posts ||--o{ likes : ""
    posts ||--o{ post_categories : ""
    categories ||--o{ post_categories : ""
    posts |o--o{ notifications : "optional"
    comments |o--o{ notifications : "optional"
```

### 7.3 Löschverhalten (CASCADE)

Alle Fremdschlüssel haben `onDelete('CASCADE')`. Wird ein Eintrag gelöscht, löscht die Datenbank alles, was daran hängt, automatisch mit:

```ts
// database/migrations/1794570480731_create_posts_table.ts
table.integer('user_id').unsigned().notNullable()
  .references('id').inTable('users').onDelete('CASCADE')
```

- **User löschen** → seine Posts (und damit deren Medien, Kommentare, Likes, Kategoriezuordnungen), seine Kommentare, Likes, Follows und Benachrichtigungen
- **Post löschen** → Medien, Kommentare, Likes, Kategoriezuordnungen, zugehörige Benachrichtigungen
- **Kommentar löschen** → zugehörige Benachrichtigungen

**Achtung:** CASCADE löscht nur Zeilen in der Datenbank, nicht die Bilddateien in `storage/`. Wer später das Löschen von Beiträgen oder Konten einbaut, muss die Dateien selbst mit `drive.use().delete(...)` entfernen. So wird es heute schon beim Profilbild gemacht:

```ts
// app/controllers/profile_controller.ts
if (user.avatar_url) {
  await drive.use().delete(user.avatar_url)
}
```

---

## 8. Frontend: Views, Komponenten, CSS

### 8.1 Seiten (`resources/views/pages/`)

| Datei | Gerendert von | Beschreibung |
|---|---|---|
| `home.edge` | Route `/` | Startseite (noch die Willkommensseite aus dem Starter-Kit) |
| `dashboard.edge` | Route `/dashboard` | Dashboard nach dem Login (noch leer) |
| `auth/signup.edge` | `NewAccountController.create` | Registrierung (Anzeigename, E-Mail, Passwort, Passwort bestätigen) |
| `auth/login.edge` | `SessionController.create` | Login |
| `profile/show.edge` | `ProfileController.show` | Eigenes Profil: Profilbild oder Initialen, Name, Bio, Link „Profil bearbeiten“ |
| `profile/edit.edge` | `ProfileController.edit` | Drei Formulare: Profilbild (`profile.avatar`), Name/E-Mail/Bio (`profile.update`), Passwort (`profile.password`) |
| `posts/create.edge` | `PostsController.create` | Formular „Beitrag erstellen“ (Bilder, Titel, Beschreibung, Kategorien) |
| `errors/not_found.edge` | Exception-Handler | 404-Seite (nur in Produktion) |
| `errors/server_error.edge` | Exception-Handler | 500-Seite (nur in Produktion) |

Der Pfad der View ergibt sich aus dem Aufruf von `render`:

```ts
// app/controllers/profile_controller.ts
return view.render('pages/profile/show', { user, initials: getInitials(user) })   // → resources/views/pages/profile/show.edge
```

Die drei Formulare in `profile/edit.edge`:

```edge
{{-- resources/views/pages/profile/edit.edge (Auszug) --}}
@form({ route: 'profile.avatar', method: 'POST', enctype: 'multipart/form-data' })
  {{-- … Profilfoto --}}
@end

@form({ route: 'profile.update', method: 'POST' })
  {{-- … Anzeigename, E-Mail, Bio --}}
@end

@form({ route: 'profile.password', method: 'POST' })
  {{-- … aktuelles Passwort, neues Passwort, Wiederholung --}}
@end
```

Hochgeladene Bilder werden im Template mit dem Präfix `/uploads/` angezeigt:

```edge
{{-- resources/views/pages/profile/edit.edge --}}
<img src="/uploads/{{ user.avatar_url }}" alt="Aktuelles Profilbild" …>
```

### 8.2 Layouts (`resources/views/components/layouts/`)

Layouts sind das Grundgerüst einer Seite (`<html>`, `<head>`, Header). Eine Seite benutzt ein Layout so:

```edge
{{-- resources/views/pages/dashboard.edge --}}
@layouts.app({ title: 'Dashboard' })
  @page()
    ... Inhalt der Seite ...
  @end
@end
```

Im Layout wird der Inhalt der Seite an der Stelle `$slots.main()` eingesetzt:

```edge
{{-- resources/views/components/layouts/app.edge --}}
<main class="page-content">
  {{{ await $slots.main() }}}
</main>
```

| Layout | Verwendung |
|---|---|
| `app.edge` | Seiten für eingeloggte Nutzer: Header mit Logo und Logout-Button, Navigation (Sidebar bzw. Leiste auf dem Handy). Beide Menüs werden aus der Liste `nav` oben in der Datei gebaut. Einträge mit `route: null` sind noch nicht klickbar. |
| `auth.edge` | Login/Registrierung: Logo, zwei Reiter „Anmelden“/„Registrieren“, darunter das Formular |
| `marketing.edge` | Öffentliche Seiten wie die Startseite. Enthält als einziges Layout den Theme-Umschalter. |
| `settings.edge` | Vorlage für Einstellungsseiten (noch nicht verwendet) |

Die Liste `nav` und wie daraus die Menüpunkte werden:

```edge
{{-- resources/views/components/layouts/app.edge --}}
@let(nav = [
  { label: 'Startseite', route: 'dashboard', icon: 'lucide:house' },
  { label: 'Beitrag erstellen', route: 'posts.create', icon: 'lucide:plus' },
  { label: 'Benachrichtigungen', route: null, icon: 'lucide:bell' },
  { label: 'Kalender', route: null, icon: 'lucide:calendar' },
  { label: 'Profil', route: null, icon: 'lucide:user' },
])

{{-- … --}}
@each(item in nav)
  @if(item.route)
    @navLink({ route: item.route, class: 'sidebar__item' })
      @svg(item.icon, { width: 20, height: 20 })
      <span>{{ item.label }}</span>
    @end
  @else
    <span class="sidebar__item is-disabled">
      @svg(item.icon, { width: 20, height: 20 })
      <span>{{ item.label }}</span>
    </span>
  @end
@end
```

Die Reiter in `auth.edge`:

```edge
{{-- resources/views/components/layouts/auth.edge --}}
<nav class="auth-tabs" aria-label="Anmelden oder Registrieren">
  @navLink({ route: 'session.create', class: 'auth-tab' })
    Anmelden
  @end
  @navLink({ route: 'new_account.create', class: 'auth-tab' })
    Registrieren
  @end
</nav>
```

Der Theme-Umschalter in `marketing.edge`:

```edge
{{-- resources/views/components/layouts/marketing.edge --}}
<div class="header__right">
  @!themeToggle()
  {{-- … --}}
</div>
```

### 8.3 Komponenten (`resources/views/components/`)

Wiederverwendbare Bausteine. Der Dateipfad ergibt den Namen: `components/field/label.edge` → `@field.label()`. Das `!` in `@!komponente()` bedeutet, dass die Komponente keinen Inhalt zwischen Start- und End-Tag hat.

```edge
@!field.label({ text: 'E-Mail' })          {{-- ohne Inhalt, kein @end --}}

@link({ route: 'profile.edit' })           {{-- mit Inhalt, braucht @end --}}
  Profil bearbeiten
@end
```

| Komponente | Zweck |
|---|---|
| `@form({ route, method })` | Formular. Fügt automatisch das **CSRF-Token** ein und baut die URL aus dem Routennamen. |
| `@field.root({ name })` | Umschließt ein Formularfeld und gibt Name, ID, alten Wert und Fehler an die enthaltenen Komponenten weiter |
| `@field.label`, `@field.error` | Beschriftung bzw. Fehlermeldung eines Feldes |
| `@input.control`, `@textarea.control`, `@select.control` | Eingabefelder. Nach einem Validierungsfehler wird der alte Wert automatisch wieder eingesetzt (außer bei Passwörtern). |
| `@checkbox.*`, `@radio.*` | Checkboxen und Radio-Buttons inkl. Gruppen |
| `@button({ text, variant, size, block })` | Button (`variant`: z. B. `primary`, `secondary`) |
| `@link({ route })` | Link über einen Routennamen |
| `@navLink({ route })` | Navigationslink, wird automatisch als aktiv markiert (`aria-current`) |
| `@alert.root/.title/.description` | Hinweisboxen (nutzt die Alpine-Komponente `alert`) |
| `@avatar({ src, initials })` | Profilbild oder ersatzweise die Initialen |
| `@logo`, `@themeToggle`, `@page`, `@section` | Logo, Hell/Dunkel-Umschalter (nutzt `themeToggle`), Seiten- und Abschnittscontainer |

**`@form`** baut die Attribute aus dem Routennamen und fügt bei allem außer GET das CSRF-Feld ein:

```edge
{{-- resources/views/components/form/index.edge --}}
@let(formProps = $props.get('route')
  ? formAttributes($props.get('route'), $props.get('routeParams'), $props.get('routeOptions'))
  : {
      method: $props.get('method'),
      action: $props.get('action'),
    })
<form {{
  $props
    .except(['action', 'method', 'route', 'routeParams', 'routeOptions'])
    .merge(formProps)
    .toAttrs()
}}>
  @if(formProps.method !== 'GET')
    {{ csrfField() }}
  @end
  {{{ await $slots.main() }}}
</form>
```

**`@field.root`** gibt Name, ID, alten Wert und Fehler an die Kinder weiter (`@inject`):

```edge
{{-- resources/views/components/field/root.edge (Auszug) --}}
@let(fieldKey = $props.get('name'))
@inject({
  name: fieldKey,
  id: $props.get('id') ?? fieldKey,
  oldValue: old(fieldKey) || '',
  errors: flashMessages.get('inputErrorsBag', {})[fieldKey],
  hasErrors: fieldKey in flashMessages.get('inputErrorsBag', {}),
})
```

**`@input.control`** setzt den alten Wert wieder ein, außer bei Passwort, Datei, Checkbox und Radio:

```edge
{{-- resources/views/components/input/control.edge (Auszug) --}}
@let(useOldValue = !['password', 'file', 'checkbox', 'radio'].includes($props.get('type')))
@let(inputValue = useOldValue
  ? $context.oldValue || $props.get('value') || ''
  : $props.get('value') || '')
```

**`@button`** setzt die CSS-Klassen aus `variant`, `size` und `block`:

```edge
{{-- resources/views/components/button.edge (Auszug) --}}
@let(variant = $props.get('variant', 'primary'))
@let(sizeMod = $props.get('size') === 'sm' ? 'btn--sm' : '')
@let(block = $props.get('block') ? 'btn--block' : '')
@let(classes = ['btn', `btn--${variant}`, sizeMod, block].filter(Boolean))
```

**`@link`** baut die URL aus dem Routennamen:

```edge
{{-- resources/views/components/link.edge (Auszug) --}}
@let(linkHref = $props.has('href')
  ? $props.get('href')
  : $props.get('route')
    ? urlFor($props.get('route'), $props.get('routeParams'), $props.get('routeOptions'))
    : undefined)
```

**`@navLink`** markiert sich selbst als aktiv, wenn die aktuelle URL passt:

```edge
{{-- resources/views/components/nav_link.edge (Auszug) --}}
@let(linkHref = urlFor($props.get('route')))
@let(currentPath = request.url())
@let(isActive = $props.get('exact')
  ? currentPath === linkHref
  : currentPath === linkHref || currentPath.startsWith(`${linkHref}/`))

<a {{
  $props
    .except(['route', 'exact'])
    .merge({ href: linkHref, 'aria-current': isActive ? 'page' : false })
    .toAttrs()
}}>
```

**`@avatar`** zeigt das Bild oder ersatzweise die Initialen:

```edge
{{-- resources/views/components/avatar.edge --}}
@if($props.get('src'))
  <img {{ $props.except(['initials', 'name']).merge({ class: classes }).toAttrs() }} />
@elseif(nameInitials)
  <span …>
    {{ nameInitials.toUpperCase() }}
  </span>
@end
```

Typisches Formularfeld:

```edge
{{-- resources/views/pages/profile/edit.edge --}}
@field.root({ name: 'email' })
  @!field.label({ text: 'E-Mail' })
  @!input.control({ type: 'email', value: user.email, autocomplete: 'email' })
  @!field.error()
@end
```

**Korrektur in `components/field/root.edge`:** Dort stand früher `@if($context.groupCounter)`. Checkbox- und Radio-Gruppen starten den Zähler bei `0`, und `0` gilt in JavaScript als „falsch“. Dadurch bekamen Checkboxen kein `name`, keine `id` und kein `checked` und wurden nicht mitgeschickt. Jetzt steht dort `@if($context.groupCounter !== undefined)`.

```edge
{{-- resources/views/components/checkbox/group.edge – Zähler startet bei 0 --}}
@inject({
  name: `${fieldKey}[]`,
  id: $props.get('id') ?? fieldKey,
  groupCounter: 0,
  // …
})

{{-- resources/views/components/field/root.edge – korrigierte Prüfung --}}
@if($context.groupCounter !== undefined)
  @assign($context.groupCounter = $context.groupCounter + 1)
  @inject({
    ...$context,
    id: `${$context.id}_${$context.groupCounter}`,
  })
@else
  {{-- … --}}
@end
```

### 8.4 Seite „Beitrag erstellen“ (`pages/posts/create.edge`)

- **`enctype: 'multipart/form-data'`** ist Pflicht. Ohne diese Angabe schickt der Browser nur die Dateinamen statt der Dateien.

```edge
{{-- resources/views/pages/posts/create.edge --}}
@form({ route: 'posts.store', method: 'POST', enctype: 'multipart/form-data' })
```

- `accept` am Dateifeld und `maxlength`/`required` am Titel sind nur Komfort im Browser. Die echte Prüfung macht der Validator.

```edge
{{-- resources/views/pages/posts/create.edge --}}
@!input.control({
  type: 'file',
  name: 'media[]',
  multiple: true,
  accept: 'image/jpeg,image/png,image/webp',
})
{{-- … --}}
@!input.control({ maxlength: 100, required: true })
```

- **`@field.root({ name: 'media' })` mit `name: 'media[]'` am Eingabefeld:** `field.root` braucht den Namen ohne `[]`, um die Fehlermeldungen zu finden. Das Eingabefeld braucht ihn mit `[]`, damit AdonisJS die Dateien immer als Array liefert.

```edge
{{-- resources/views/pages/posts/create.edge --}}
@field.root({ name: 'media' })
  @!field.label({ text: 'Bilder' })
  @!input.control({ type: 'file', name: 'media[]', multiple: true, … })
  @!field.error()
  {{-- … --}}
@end
```

- **Fehler zu einzelnen Dateien:** Ist z. B. das zweite Bild zu groß, meldet VineJS den Fehler unter `media.1`. Die Seite sammelt alle Fehler, deren Schlüssel mit `media.` beginnt, und zeigt sie unter dem Feld an.

```edge
{{-- resources/views/pages/posts/create.edge --}}
@let(errorsBag = flashMessages.get('inputErrorsBag', {}))
@let(fileErrors = Object.keys(errorsBag)
  .filter((key) => key.startsWith('media.'))
  .flatMap((key) => errorsBag[key]))
@if(fileErrors.length)
  <span class="field__error">
    @each(message in fileErrors)
      {{ message }}
    @end
  </span>
@end
```

- **Checkboxen und alte Werte:** `old('categoryIds')` liefert die angehakten IDs als Text (`['1', '3']`). Deshalb bekommt jede Checkbox `value: String(category.id)`, sonst wären die Haken nach einem Fehler weg.

```edge
{{-- resources/views/pages/posts/create.edge --}}
@checkbox.group({ name: 'categoryIds' })
  @each(category in categories)
    @field.root()
      @!checkbox.control({ value: String(category.id) })
      @!field.label({ text: category.name })
    @end
  @end
  <p class="field__hint">Wähle 1–3 Kategorien.</p>
  @!field.error()
@end
```

```edge
{{-- resources/views/components/checkbox/control.edge – Vergleich mit dem alten Wert --}}
checked: $context.oldValue && $context.oldValue.includes($props.get('value')),
```

- **Bilder nach einem Fehler** müssen neu ausgewählt werden. Browser erlauben nicht, ein Dateifeld vorzubefüllen. Deshalb ist `file` von der Wiederherstellung ausgenommen:

```edge
{{-- resources/views/components/input/control.edge --}}
@let(useOldValue = !['password', 'file', 'checkbox', 'radio'].includes($props.get('type')))
```

### 8.5 Flash-Messages

[partials/flash_alerts.edge](../resources/views/partials/flash_alerts.edge) zeigt Meldungen an, die ein Controller vor einer Weiterleitung setzt:

```ts
// app/controllers/posts_controller.ts
session.flash('success', 'Beitrag veröffentlicht.')

// app/controllers/session_controller.ts
session.flash('error', 'Zu viele Fehlversuche. Bitte warte 15 Minuten.')
```

```edge
{{-- resources/views/partials/flash_alerts.edge --}}
<div class="flash-container">
  @if(flashMessages?.has('error'))
    @alert.root({ variant: 'destructive', autoDismiss: true })
      @!alert.title({ text: flashMessages.get('error') })
    @end
  @end
  @if(flashMessages?.has('success'))
    @alert.root({ variant: 'success', autoDismiss: true })
      @!alert.title({ text: flashMessages.get('success') })
    @end
  @end
</div>
```

Eingebunden wird die Datei am Ende der Layouts:

```edge
{{-- resources/views/components/layouts/app.edge --}}
@include('partials/flash_alerts')
```

### 8.6 CSS

- **[app.css](../resources/css/app.css):** Basis-Styling und Komponenten, CSS-Variablen für Hell- und Dunkelmodus (`data-theme` am `<html>`-Tag). Bindet die beiden anderen Dateien mit `@import` ein.

```css
/* resources/css/app.css (Auszug) */
@import './layout.css';
@import './auth.css';

:root {
  --paper: #f5f5f6;
  --card: #ffffff;
  --ink: #0a0a0b;
  /* … */
}

:root[data-theme='dark'] {
  --paper: #08080a;
  --card: #111114;
  --ink: #ededee;
  /* … */
}
```

- **[layout.css](../resources/css/layout.css):** Seitenlayout von creativo (Header, Sidebar, Inhalt). Mobile first: zuerst die Regeln fürs Handy, ab 768 px Breite die Regeln für größere Bildschirme.

```css
/* resources/css/layout.css (Auszug) */
.topbar {
  display: flex;                    /* Logo und Button nebeneinander */
  justify-content: space-between;   /* Logo links, Button rechts */
  align-items: center;              /* vertikal mittig */
  /* … */
}

/* ---------- Ab 768 px Breite (Tablet, Laptop) ---------- */
@media (min-width: 768px) {
  /* Leiste unten ausblenden */
  .bottom-nav {
    display: none;
  }

  /* Seitenleiste und Inhalt nebeneinander */
  .app-shell {
    display: flex;
    gap: 24px;
    /* … */
  }
}
```

- **[auth.css](../resources/css/auth.css):** Gestaltung der Seiten Anmelden und Registrieren (Karte in der Mitte auf grauem Hintergrund).

```css
/* resources/css/auth.css (Auszug) */
.auth-page {
  min-height: 100vh;
  display: flex;
  justify-content: center;        /* waagerecht mittig */
  align-items: center;            /* senkrecht mittig */
  background: #f5f7fb;
  /* … */
}

.auth-card {
  width: 100%;
  max-width: 400px;               /* nicht breiter als 400 px */
  background: white;
  border-radius: 16px;
  /* … */
}
```

---

## 9. Sicherheit

Aktive Schutzmaßnahmen:

- **Passwörter** werden mit scrypt gehasht und nie im Klartext gespeichert. Ohne Model passiert das nicht automatisch: **Jeder Controller, der ein Passwort speichert, ruft selbst `hash.make()` auf.** Der eingeloggte User (`auth.user`) enthält den Hash gar nicht erst. Beim Login wird bei unbekannter E-Mail trotzdem gehasht, damit man an der Antwortzeit nicht erkennt, welche E-Mails registriert sind (siehe 5.6).

```ts
// app/controllers/new_account_controller.ts
password: await hash.make(password),

// app/controllers/session_controller.ts
const isValid = await hash.verify(user.password, password)

// app/auth/db_user_provider.ts – "password" fehlt absichtlich
const AUTH_USER_COLUMNS = ['id', 'email', 'display_name', 'avatar_url', 'bio', 'created_at', 'updated_at']

// config/hash.ts
default: 'scrypt',
```

- **Begrenzung der Login-Versuche:** 5 Fehlversuche pro Minute je IP und E-Mail, danach 15 Minuten Sperre (siehe 5.6).

```ts
// app/controllers/session_controller.ts
const loginLimiter = limiter.use({ requests: 5, duration: '1 min', blockDuration: '15 mins' })
const key = `login_${request.ip()}_${email}`
```

- **CSRF-Schutz:** Jedes POST/PUT/PATCH/DELETE-Formular braucht ein gültiges `_csrf`-Token. `@form` fügt es automatisch ein. Eigene `<form>`-Tags brauchen `{{ csrfField() }}`.

```edge
{{-- resources/views/components/form/index.edge --}}
@if(formProps.method !== 'GET')
  {{ csrfField() }}
@end
```

- **Session-Cookies** sind `httpOnly`, in Produktion nur über HTTPS (`secure`) und mit `sameSite: lax` versehen.

```ts
// config/session.ts
cookie: {
  path: '/',
  httpOnly: true,
  secure: app.inProduction,
  sameSite: 'lax',
},
```

- **Clickjacking-Schutz:** Die Seite darf nicht in einem iframe eingebettet werden (`X-Frame-Options: DENY`).

```ts
// config/shield.ts
xFrame: {
  enabled: true,
  action: 'DENY',
},
```

- **Uploads:** Größe und Dateityp werden geprüft, Dateien bekommen zufällige Namen, Originalnamen werden nie verwendet.

```ts
// app/validators/post.ts
vine.file({ size: '5mb', extnames: ['jpg', 'jpeg', 'png', 'webp'] })

// app/controllers/posts_controller.ts
const key = `posts/${randomUUID()}.${file.extname}`
```

- **Mass Assignment:** Controller übernehmen nur ausdrücklich genannte, geprüfte Felder. Der Besitzer eines Beitrags kommt immer aus der Session.

```ts
// app/controllers/profile_controller.ts
await db
  .from('users')
  .where('id', user.id)            // nur der eigene Datensatz
  .update({
    display_name: data.displayName,
    bio: data.bio ?? null,
    email: data.email,
    updated_at: db.raw('CURRENT_TIMESTAMP'),
  })

// app/controllers/posts_controller.ts
const [postId] = await trx.table('posts').insert({
  user_id: user.id,                // Besitzer aus der Session, nie aus dem Formular
  title,
  caption: caption ?? null,
  updated_at: db.raw('CURRENT_TIMESTAMP'),
})
```

- **SQL-Injection:** Der Query Builder setzt alle Werte als Parameter in die Abfrage ein (`where('email', email)` wird zu `WHERE email = ?`). Nutzereingaben werden nie direkt in den SQL-Text geschrieben. `db.raw(...)` wird nur mit festem Text wie `'CURRENT_TIMESTAMP'` verwendet, **nie mit Nutzereingaben**.

- **Edge escaped Ausgaben** mit `{{ }}` automatisch (Schutz vor XSS). `{{{ }}}` gibt Inhalt ungefiltert aus und darf **nie für Nutzereingaben** wie Kommentare oder Bio-Texte verwendet werden.

```edge
{{-- resources/views/pages/profile/show.edge – Nutzereingabe: escaped --}}
<p>{{ user.bio }}</p>

{{-- resources/views/components/layouts/app.edge – eigenes HTML der Seite: ungefiltert erlaubt --}}
{{{ await $slots.main() }}}
```

Offene Punkte:

- **Content Security Policy** ist ausgeschaltet (`csp.enabled: false` in `config/shield.ts`).

```ts
// config/shield.ts
csp: {
  enabled: false,
  directives: {},
  reportOnly: false,
},
```

- **`.env` mit `APP_KEY` ist im Repository eingecheckt.** Wer den Schlüssel kennt, kann Session-Cookies fälschen. Vor einem echten Einsatz `.env` wieder in `.gitignore` aufnehmen und einen neuen Schlüssel erzeugen (`node ace generate:key`).

```gitignore
# .gitignore – so sollte es aussehen (aktuell auskommentiert)
tmp/*
!tmp/.gitkeep

.env
```

```bash
git rm --cached .env tmp/db.sqlite3   # Dateien aus Git entfernen, lokal behalten
node ace generate:key                 # neuen APP_KEY erzeugen
```

---

## 10. Wichtige Befehle

| Befehl | Wirkung |
|---|---|
| `npm run dev` | Dev-Server mit Hot Reload |
| `npm run build` / `npm start` | Production-Build erstellen bzw. starten |
| `npm run lint` / `npm run format` | ESLint / Prettier |
| `npm run typecheck` | TypeScript-Typprüfung |
| `npm test` | Tests ausführen |
| `node ace migration:run` | Neue Migrations ausführen |
| `node ace migration:rollback` | Letzten Migrationslauf rückgängig machen |
| `node ace migration:fresh --seed` | Alle Tabellen löschen, neu anlegen, Seeder ausführen (**alle Daten weg**) |
| `node ace migration:status` | Zeigt, welche Migrations schon gelaufen sind |
| `node ace db:seed` | Seeder ausführen |
| `node ace make:migration <name>` | Neue Migration anlegen |
| `node ace make:controller <name>` | Neuen Controller anlegen |
| `node ace make:validator <name>` | Neuen Validator anlegen |
| `node ace make:seeder <name>` | Neuen Seeder anlegen |
| `node ace make:test <name> --suite=functional` | Neuen Test anlegen |
| `node ace list:routes` | Alle Routen anzeigen |
| `node ace repl` | Interaktive Konsole (z. B. Queries ausprobieren) |
| `node ace generate:key` | Neuen `APP_KEY` in `.env` schreiben |

### Ablauf: Neue Funktion hinzufügen (Beispiel „Beitrag erstellen“)

1. **Datenbank:** Tabelle existiert schon (`posts`). Sonst `node ace make:migration`, Spalten eintragen, `node ace migration:run`.

```ts
// database/migrations/1794570480731_create_posts_table.ts
table.string('title').notNullable()
table.text('caption').nullable()
```

2. **Validator:** `node ace make:validator post` → Regeln für `title`, `caption` usw.

```ts
// app/validators/post.ts
title: vine.string().trim().minLength(3).maxLength(100),
caption: vine.string().trim().maxLength(2000).optional(),
```

3. **Controller:** `node ace make:controller posts` → Methoden `create` (Formular anzeigen) und `store` (speichern). Die Datenbankzugriffe schreibt man dort direkt als Lucid Queries mit `db` (siehe 5.8), es wird **kein Model** angelegt.

```ts
// app/controllers/posts_controller.ts
export default class PostsController {
  async create({ view }: HttpContext) { /* … */ }
  async store({ auth, request, response, session }: HttpContext) { /* … */ }
}
```

4. **Routen** in `start/routes.ts` in der `auth`-Gruppe eintragen:

```ts
// start/routes.ts
router.get('posts/create', [controllers.Posts, 'create']).as('posts.create')
router.post('posts', [controllers.Posts, 'store']).as('posts.store')
```

5. **View** `resources/views/pages/posts/create.edge` mit `@layouts.app` und `@form`-Komponenten anlegen.

```edge
{{-- resources/views/pages/posts/create.edge --}}
@layouts.app({ title: 'Beitrag erstellen' })
  @page({ title: 'Beitrag erstellen', description: 'Teile deine Arbeit mit der Community.' })
    @form({ route: 'posts.store', method: 'POST', enctype: 'multipart/form-data' })
      {{-- … Felder --}}
      @!button({ text: 'Veröffentlichen', type: 'submit' })
    @end
  @end
@end
```

6. Falls nötig einen Menüpunkt in der Liste `nav` in `layouts/app.edge` ergänzen.

```edge
{{-- resources/views/components/layouts/app.edge --}}
{ label: 'Beitrag erstellen', route: 'posts.create', icon: 'lucide:plus' },
```

---

## 11. Was fehlt noch / nächste Schritte

**Fertig:**
- Projektgrundgerüst mit Layouts, Komponenten und Theme-Umschalter
- Registrierung, Login (mit Begrenzung der Fehlversuche) und Logout
- Datenbankschema (9 Tabellen + `rate_limits`); Zugriff komplett über Lucid Queries in den Controllern, ohne Models (eigener User-Provider für den Login)
- Seeder für Kategorien
- Eigenes Profil anzeigen und bearbeiten (Name, E-Mail, Bio, Passwort, Profilbild)
- Datei-Uploads über `@adonisjs/drive` nach `storage/`, ausgeliefert unter `/uploads`
- Beitrag erstellen (Bilder, Titel, Beschreibung, Kategorien) mit Transaktion und Aufräumen bei Fehlern

**Offen:**
- Beiträge **anzeigen** (Detailseite `GET /posts/:id`), **Feed**, **bearbeiten** und **löschen** (beim Löschen auch die Dateien in `storage/` entfernen)
- **Likes, Kommentare, Folgen** inkl. Erstellen der Benachrichtigungen
- **Benachrichtigungsseite** (ungelesene anzeigen, als gelesen markieren)
- Beitragskacheln und Follower-Zahlen auf der Profilseite; öffentliche Profile anderer Nutzer
- Menüpunkt „Profil“ in `layouts/app.edge` hat noch `route: null`, obwohl `profile.show` existiert
- Theme-Umschalter auch in `layouts/app.edge` einbauen (dort ist `data-theme="light"` fest eingetragen)
- **Kategorienfilter** im Feed
- Startseite und Dashboard mit eigenen Inhalten statt der Starter-Kit-Texte
- Prüfen, dass nur der Autor seine Beiträge bearbeiten/löschen darf (z. B. mit `@adonisjs/bouncer`)
- Verhindern, dass ein User sich selbst folgt (`follower_id ≠ followed_id`)
- Maximale Passwortlänge bei Registrierung (32) und Passwortänderung (64) vereinheitlichen
- `.env` und `tmp/` wieder in `.gitignore` aufnehmen (siehe Abschnitt 2 und 9)
- `start/limiter.ts` (`throttle`) entweder verwenden oder entfernen
- Tests schreiben
