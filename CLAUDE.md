# Creativo – Regeln für dieses Projekt

Web-App (Gruppe 07) mit AdonisJS, Edge-Templates, Lucid (SQLite), VineJS und Vite.
Ausführliche Erklärung aller Dateien: [docs/DOKUMENTATION.md](docs/DOKUMENTATION.md).

## Befehle

```bash
npm run dev               # Dev-Server (http://localhost:3333)
npm run typecheck         # TypeScript prüfen – vor jedem Commit
npm run lint              # ESLint
node ace migration:run    # Tabellen anlegen (tmp/db.sqlite3)
node ace db:seed          # Startdaten (Kategorien)
node ace make:migration <name>
```

## Datenbank: keine Models, nur Lucid Queries

- **Keine Lucid-Models anlegen** (`app/models/` gibt es absichtlich nicht, `#models/*` ist entfernt).
  Datenbankzugriff immer im Controller mit `import db from '@adonisjs/lucid/services/db'`.
- Spaltennamen sind snake_case wie in der Tabelle (`display_name`, `avatar_url`, `user_id`),
  auch in Controllern und Views.
- `updated_at` beim Insert/Update selbst setzen: `updated_at: db.raw('CURRENT_TIMESTAMP')`.
  `created_at` setzt die Datenbank (Standardwert in der Migration).
- Mehrere zusammengehörige Schreibzugriffe in `db.transaction(async (trx) => …)`,
  darin immer `trx` statt `db` verwenden.
- Tabellen nur über neue Migrationen in `database/migrations/` ändern, alte Migrationen nicht bearbeiten.

## Login und Passwörter

- Der angemeldete User kommt aus `app/auth/db_user_provider.ts` (Typ `AuthUser`) und
  enthält absichtlich **kein** `password`. Nicht ändern.
- Passwörter immer selbst hashen: `await hash.make(password)`, prüfen mit `hash.verify`.
  Nie im Klartext speichern, den Hash nie an eine View geben.

## Controller, Validierung, Routen

- Eingaben immer mit einem VineJS-Validator aus `app/validators/` prüfen
  (`request.validateUsing(...)`) und nur die validierten Felder in die Datenbank schreiben.
- Jede Route in `start/routes.ts` bekommt einen Namen (`.as('posts.create')`).
  Seiten nur für angemeldete Nutzer gehören in die Gruppe mit `middleware.auth()`.
- Neue Seite im Menü: Eintrag in der Liste `nav` in
  `resources/views/components/layouts/app.edge` (`route: null` = noch nicht klickbar).

## Uploads

- Dateien mit `file.moveToDisk(key)` speichern, Name zufällig: `` `avatars/${randomUUID()}.${file.extname}` ``.
  In der Datenbank steht nur der Pfad, ausgeliefert wird unter `/uploads/<pfad>`.
- Beim Ersetzen die alte Datei mit `drive.use().delete(...)` löschen.

## Views (Edge)

- Ausgaben mit `{{ }}` (escaped, Schutz vor XSS), nicht mit `{{{ }}}`.
- Formulare mit `@form(...)`, damit der CSRF-Schutz drin ist.

## Code-Stil

- Kommentare und Texte in der Oberfläche auf **Deutsch**, einfach erklärt (das Team lernt damit).
- Bei größeren Änderungen `docs/DOKUMENTATION.md` mit aktualisieren.

## Git

- Nicht committen: `tmp/` (lokale Datenbank), `storage/` (Uploads), keine neuen Passwörter/Secrets.
- Dateien in `.adonisjs/` werden automatisch erzeugt, nicht von Hand bearbeiten.
- Features auf eigenen Branches; `main` wird über Pull Requests aktualisiert.
