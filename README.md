# Menschen – Tobis Personen-Datenbank

Eine durchsuchbare Datenbank für Menschen: Tobi sammelt Personen mit Themen, Fähigkeiten, Kontaktdaten und Notizen. Bei einer Frage, einem Thema oder einer Aufgabe findet er so sofort die passende Person.

- **Live:** https://menschenverzeichnis.pages.dev
- **Repository:** https://github.com/toroaas/menschenverzeichnis

## Funktionen

- Personen anlegen, bearbeiten und löschen – mit allen Feldern der Notion-Datenbank „Personen-Datenbank“:
  Name, Spitzname, Kategorie (mehrere), Rolle/Beruf, Themen & Interessen, Fähigkeiten, Ort, wie kennengelernt, E-Mail, Telefon, Social/Website, weitere Kontakte, Geburtstag, zuletzt Kontakt, Notizen und Quelle.
- Sofortsuche beim Tippen über **alle** Felder (Name, Spitzname, Kategorien, Rolle, Themen, Fähigkeiten, Ort, Kontakt, Datumswerte, Notizen, Quelle …).
- Filter nach Kategorie und Themen/Fähigkeiten. Mehrere Themenfilter werden kombiniert (UND).
- Personenliste und Detailansicht, optimiert für Handy und Desktop.
- Deutsche Oberfläche in dezenter Glas-Optik.
- Dauerhafte Speicherung in Supabase, geschützt durch Login und Row Level Security.
- Drei Startpersonen: Tobias Huber (Tobi), Niklas Steenfatt und CubeHead.

## Technik

| Bereich | Lösung |
| --- | --- |
| Oberfläche | React 19, TypeScript, Vite |
| Datenbank & Login | Supabase (PostgreSQL, Auth, Row Level Security) |
| Hosting | Cloudflare Pages (statische Auslieferung) |
| Schriften | Inter und Fraunces, lokal gebündelt über Fontsource |

Es gibt keinen eigenen Server und keinen kostenpflichtigen Dienst. Der eingebundene Supabase-Publishable-Key ist ein öffentlicher Browser-Client-Key; der Schutz erfolgt über Login und RLS. Ein `service_role`-Key ist nicht im Projekt enthalten und darf nie im Frontend verwendet werden.

## Lokal starten

```bash
npm install
npm run dev
```

Die App läuft dann unter `http://localhost:3000`.

```bash
npm run build     # Typecheck + Produktions-Build nach dist/
npm run preview   # Produktions-Build lokal ansehen
```

## Konfiguration

Die öffentliche Supabase-Konfiguration steht als Standardwert in `src/lib/supabase.ts` und kann über Umgebungsvariablen überschrieben werden (siehe `.env.example`):

```dotenv
VITE_SUPABASE_URL=https://uakioxhypckbhnqciury.supabase.co
VITE_SUPABASE_PUBLISHABLE_KEY=sb_publishable_…
```

## Datenbank

Das Schema liegt in [`supabase/schema.sql`](supabase/schema.sql): Tabelle `public.people`, RLS-Regeln (jeder angemeldete Nutzer sieht und ändert nur eigene Einträge), Index und Trigger für `updated_at`.

- Die drei Startpersonen sind fest in der Supabase-Instanz angelegt.
- Neue Einträge bekommen `owner_id = auth.uid()` automatisch über den Spaltenstandard.
- Anonyme Zugriffe werden von Supabase abgewiesen; die App zeigt ohne Anmeldung nur den Login-Bildschirm.

## Login und Passwort

Die App ist privat. Zugang hat das in Supabase angelegte Konto mit Tobis E-Mail-Adresse. Das Initialpasswort wurde separat übergeben und steht nicht im Repository. Im laufenden Betrieb kann es über das Konto-Menü (Avatar oben rechts → **Passwort ändern**) geändert werden.

## Hosting auf Cloudflare Pages

Der Produktions-Build liegt nach `npm run build` in `dist/` und wird als Direct Upload in das Cloudflare-Pages-Projekt `menschenverzeichnis` hochgeladen. Die Seite ist eine Single-Page-App ohne eigene Routen; es sind keine Functions oder Umgebungsvariablen auf Cloudflare nötig.

## Kosten und Grenzen

- **Cloudflare Pages:** kostenlos für statische Seiten; keine Kreditkarte und kein Abo nötig.
- **Supabase Free:** kostenlose Instanz mit begrenztem Speicher (500 MB Datenbank). Projekte im Free-Tarif können nach längerer Inaktivität pausieren und müssen dann im Supabase-Dashboard reaktiviert werden.
- **Supabase Auth:** E-Mail/Passwort-Login mit dem vorhandenen Konto; öffentliche Registrierung ist nicht Teil der App. Das Projekt wird auch von anderen Apps genutzt, die Tabelle `public.people` ist aber nur für Tobis Konto sichtbar.

## Projektstruktur

```text
src/
  App.tsx                 Login-Status und Seitenwechsel
  components/
    Directory.tsx         Suche, Filter, Liste, CRUD-Aktionen
    PersonDetail.tsx      Detailansicht
    PersonForm.tsx        Formular zum Anlegen und Bearbeiten
    TagField.tsx          Eingabe für Kategorien, Themen und Fähigkeiten
    Login.tsx             Anmeldung
    ChangePasswordDialog.tsx
    ConfirmDialog.tsx     Löschbestätigung
  lib/
    supabase.ts           Supabase-Client (öffentliche Konfiguration)
    types.ts              Person, Entwurf, Bereinigung
    utils.ts              Suche, Filter, Facetten, Formatierung
  styles.css              Designsystem und responsive Ansichten
public/                   Favicon, robots.txt
supabase/schema.sql       Datenbankschema und RLS
```
