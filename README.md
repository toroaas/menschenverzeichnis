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
- Login und Registrierung mit **Benutzername und Passwort**. Jeder Zugang sieht nur seine eigenen Personen.
- Drei Startpersonen für Tobis Konto: Tobias Huber (Tobi), Niklas Steenfatt und CubeHead.

## Technik

| Bereich | Lösung |
| --- | --- |
| Oberfläche | React 19, TypeScript, Vite |
| Datenbank & Login | Supabase (PostgreSQL, Auth, Row Level Security) |
| Hosting | Cloudflare Pages (statische Auslieferung) |
| Schriften | Inter und Fraunces, lokal gebündelt über Fontsource |

Es gibt keinen eigenen Server und keinen kostenpflichtigen Dienst. Der eingebundene Supabase-Publishable-Key ist ein öffentlicher Browser-Client-Key; der Schutz erfolgt über Login und RLS. Ein `service_role`- oder Secret-Key ist nicht im Projekt enthalten und darf nie im Frontend verwendet werden.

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
VITE_SUPABASE_URL=https://ldwackbexwhihbsibdze.supabase.co
VITE_SUPABASE_PUBLISHABLE_KEY=sb_publishable_…
```

## Datenbank

Das Schema liegt in [`supabase/schema.sql`](supabase/schema.sql): Tabellen `public.people` und `public.profiles`, RLS-Regeln, Index, Trigger und die Funktionen für die Benutzername-Anmeldung.

- `public.people` gehört über `owner_id` jeweils einem Auth-Konto. Jeder angemeldete Nutzer sieht und ändert nur die eigenen Einträge.
- `public.profiles` speichert den eindeutigen Benutzernamen (3–20 Zeichen, Kleinbuchstaben, Zahlen, `.`, `_`, `-`) zu jedem Auth-Konto.
- Bei der Registrierung wird das Profil automatisch per Trigger auf `auth.users` angelegt.
- Für die Anmeldung löst `public.login_email_for_username` den Benutzernamen zu der internen Login-Adresse auf. Neue Konten erhalten intern `<benutzername>@menschen.local`; die E-Mail-Adresse wird nicht abgefragt.
- Die drei Startpersonen gehören zu Tobis Konto mit dem Benutzernamen `user11` (Login-Adresse `user11@gmail.com`).

### Umzug auf die eigene Supabase-Instanz

Die Personen-Datenbank nutzt eine eigene Supabase-Instanz (`ldwackbexwhihbsibdze`, Account von opboxnull), getrennt vom DEL-Trainer-Projekt (`uakioxhypckbhnqciury`). Tobis Konto nutzt denselben Login wie beim DEL-Trainer: E-Mail `user11@gmail.com` (bzw. Benutzername `user11`) mit dem Passwort des DEL-Trainer-Kontos. Die drei Personen hängen an diesem Konto. Das alte Projekt bleibt als Sicherung unverändert erhalten.

## Login und Registrierung

Die App ist privat, aber neue Konten können sich selbst registrieren:

- **Anmelden:** Benutzername oder E-Mail-Adresse und Passwort. Für Tobis Konto funktioniert `user11@gmail.com` (oder der Benutzername `user11`) mit dem Passwort des DEL-Trainer-Kontos.
- **Registrieren:** Benutzername, Passwort (mindestens 8 Zeichen) und Passwort-Wiederholung. Neue Konten starten mit einem leeren eigenen Verzeichnis.
- Das Passwort kann im laufenden Betrieb über das Konto-Menü (Avatar oben rechts → **Passwort ändern**) geändert werden.

## Hosting auf Cloudflare Pages

Der Produktions-Build liegt nach `npm run build` in `dist/` und wird als Direct Upload in das Cloudflare-Pages-Projekt `menschenverzeichnis` hochgeladen. Die Seite ist eine Single-Page-App ohne eigene Routen; es sind keine Functions oder Umgebungsvariablen auf Cloudflare nötig.

## Kosten und Grenzen

- **Cloudflare Pages:** kostenlos für statische Seiten; keine Kreditkarte und kein Abo nötig.
- **Supabase Free:** kostenlose Instanz mit begrenztem Speicher (500 MB Datenbank). Projekte im Free-Tarif können nach längerer Inaktivität pausieren und müssen dann im Supabase-Dashboard reaktiviert werden.
- **Registrierung:** offen über Benutzername und Passwort. Die Startpersonen sind nur für Tobis Konto sichtbar; andere Konten sehen ihre eigenen Einträge.

## Projektstruktur

```text
src/
  App.tsx                 Login-Status und Seitenwechsel
  components/
    Directory.tsx         Suche, Filter, Liste, CRUD-Aktionen, Konto-Menü
    PersonDetail.tsx      Detailansicht
    PersonForm.tsx        Formular zum Anlegen und Bearbeiten
    TagField.tsx          Eingabe für Kategorien, Themen und Fähigkeiten
    Login.tsx             Anmeldung und Registrierung mit Benutzername
    ChangePasswordDialog.tsx
    ConfirmDialog.tsx     Löschbestätigung
  lib/
    supabase.ts           Supabase-Client (öffentliche Konfiguration)
    types.ts              Person, Entwurf, Bereinigung
    utils.ts              Suche, Filter, Facetten, Formatierung
  styles.css              Designsystem und responsive Ansichten
public/                   Favicon, robots.txt
supabase/schema.sql       Datenbankschema, RLS und Auth-Funktionen
```
