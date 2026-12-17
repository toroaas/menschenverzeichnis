import { useMemo, useRef, useState, type FormEvent, type ReactNode } from 'react';
import { AlertCircle, Hash, HeartHandshake, LoaderCircle, Sparkles, UserRound, X } from 'lucide-react';
import type { Person, PersonDraft } from '../lib/types';
import { cleanDraft, EMPTY_DRAFT, toDraft } from '../lib/types';
import { isValidEmail, uniqueValues } from '../lib/utils';
import { Modal } from './Modal';
import { TagField } from './TagField';

type PersonFormProps = {
  person: Person | null;
  people: Person[];
  onClose: () => void;
  onSubmit: (draft: PersonDraft) => Promise<void>;
};

function FormSection({
  title,
  description,
  icon,
  children,
}: {
  title: string;
  description: string;
  icon: ReactNode;
  children: ReactNode;
}) {
  return (
    <section className="form-section">
      <div className="form-section-head">
        <span className="form-section-icon" aria-hidden="true">
          {icon}
        </span>
        <div>
          <h3>{title}</h3>
          <p>{description}</p>
        </div>
      </div>
      <div className="form-grid">{children}</div>
    </section>
  );
}

export function PersonForm({ person, people, onClose, onSubmit }: PersonFormProps) {
  const [draft, setDraft] = useState<PersonDraft>(() =>
    person ? toDraft(person) : { ...EMPTY_DRAFT, categories: [], topics: [], skills: [] },
  );
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const nameRef = useRef<HTMLInputElement>(null);
  const emailRef = useRef<HTMLInputElement>(null);
  const websiteRef = useRef<HTMLInputElement>(null);

  const categorySuggestions = useMemo(() => uniqueValues(people, 'categories'), [people]);
  const topicSuggestions = useMemo(() => uniqueValues(people, 'topics'), [people]);
  const skillSuggestions = useMemo(() => uniqueValues(people, 'skills'), [people]);

  function setField<K extends keyof PersonDraft>(key: K, value: PersonDraft[K]) {
    setDraft((current) => ({ ...current, [key]: value }));
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (saving) return;

    const cleaned = cleanDraft(draft);

    if (!cleaned.name) {
      setError('Bitte gib einen Namen ein.');
      nameRef.current?.focus();
      return;
    }
    if (cleaned.email && !isValidEmail(cleaned.email)) {
      setError('Die E-Mail-Adresse sieht nicht gültig aus. Bitte prüfe sie.');
      emailRef.current?.focus();
      return;
    }
    if (cleaned.website && /\s/.test(cleaned.website)) {
      setError('Die Website-Adresse darf keine Leerzeichen enthalten.');
      websiteRef.current?.focus();
      return;
    }

    setSaving(true);
    setError(null);

    try {
      await onSubmit(cleaned);
    } catch (submitError) {
      setError(
        submitError instanceof Error
          ? submitError.message
          : 'Speichern hat nicht geklappt. Bitte versuche es erneut.',
      );
      setSaving(false);
    }
  }

  const isEditing = Boolean(person);

  return (
    <Modal
      onClose={onClose}
      labelledBy="person-form-title"
      className="modal-card-form"
      dismissible={!saving}
    >
      <div className="modal-head">
        <div>
          <p className="eyebrow">{isEditing ? 'Profil bearbeiten' : 'Neue Person'}</p>
          <h2 id="person-form-title" className="modal-title">
            {isEditing ? person?.name : 'Person hinzufügen'}
          </h2>
        </div>
        <button
          type="button"
          className="icon-btn"
          onClick={onClose}
          aria-label="Formular schließen"
          disabled={saving}
        >
          <X size={19} />
        </button>
      </div>

      <form className="person-form" onSubmit={handleSubmit} noValidate>
        <div className="modal-body form-body">
          {error && (
            <div className="form-error" role="alert">
              <AlertCircle size={17} aria-hidden="true" />
              <span>{error}</span>
            </div>
          )}

          <FormSection
            title="Über die Person"
            description="Wer ist das – und wie würdest du sie beschreiben?"
            icon={<UserRound size={17} />}
          >
            <div className="field">
              <label className="field-label" htmlFor="person-name">
                Name <span className="field-required">*</span>
              </label>
              <input
                id="person-name"
                ref={nameRef}
                className="field-input"
                value={draft.name}
                onChange={(event) => setField('name', event.target.value)}
                placeholder="Vor- und Nachname"
                maxLength={120}
                autoComplete="off"
                autoFocus
                required
              />
            </div>

            <div className="field">
              <label className="field-label" htmlFor="person-nickname">
                Spitzname
              </label>
              <input
                id="person-nickname"
                className="field-input"
                value={draft.nickname}
                onChange={(event) => setField('nickname', event.target.value)}
                placeholder="z. B. Tobi"
                maxLength={80}
                autoComplete="off"
              />
            </div>

            <div className="field span-2">
              <label className="field-label" htmlFor="person-role">
                Rolle / Beruf
              </label>
              <input
                id="person-role"
                className="field-input"
                value={draft.role}
                onChange={(event) => setField('role', event.target.value)}
                placeholder="z. B. YouTuber, Lehrerin, Klassenkamerad"
                maxLength={160}
                autoComplete="off"
              />
            </div>

            <div className="field span-2">
              <TagField
                id="person-categories"
                label="Kategorie"
                value={draft.categories}
                onChange={(next) => setField('categories', next)}
                suggestions={categorySuggestions}
                placeholder="Kategorie hinzufügen …"
                hint="Mehrere möglich – z. B. Freund, Familie oder YouTuber. Mit Enter bestätigen."
                tone="sky"
              />
            </div>

            <div className="field span-2">
              <label className="field-label" htmlFor="person-location">
                Ort
              </label>
              <input
                id="person-location"
                className="field-input"
                value={draft.location}
                onChange={(event) => setField('location', event.target.value)}
                placeholder="Stadt oder Region"
                maxLength={120}
                autoComplete="off"
              />
            </div>
          </FormSection>

          <FormSection
            title="Themen & Fähigkeiten"
            description="Wofür kannst du diese Person ansprechen?"
            icon={<Hash size={17} />}
          >
            <div className="field span-2">
              <TagField
                id="person-topics"
                label="Themen & Interessen"
                value={draft.topics}
                onChange={(next) => setField('topics', next)}
                suggestions={topicSuggestions}
                placeholder="z. B. Formel 1, KI oder Speedcubing …"
                hint="Mit Komma oder Enter hinzufügen."
                tone="sage"
              />
            </div>

            <div className="field span-2">
              <TagField
                id="person-skills"
                label="Fähigkeiten"
                value={draft.skills}
                onChange={(next) => setField('skills', next)}
                suggestions={skillSuggestions}
                placeholder="z. B. Programmieren, Fotografie oder Klavier …"
                hint="Was kann die Person besonders gut?"
                tone="peach"
              />
            </div>
          </FormSection>

          <FormSection
            title="Kontakt"
            description="Alles optional – fülle aus, was du weißt."
            icon={<HeartHandshake size={17} />}
          >
            <div className="field">
              <label className="field-label" htmlFor="person-email">
                E-Mail
              </label>
              <input
                id="person-email"
                ref={emailRef}
                className="field-input"
                type="email"
                inputMode="email"
                value={draft.email}
                onChange={(event) => setField('email', event.target.value)}
                placeholder="name@beispiel.de"
                maxLength={200}
                autoComplete="off"
              />
            </div>

            <div className="field">
              <label className="field-label" htmlFor="person-phone">
                Telefon
              </label>
              <input
                id="person-phone"
                className="field-input"
                type="tel"
                inputMode="tel"
                value={draft.phone}
                onChange={(event) => setField('phone', event.target.value)}
                placeholder="+49 170 1234567"
                maxLength={80}
                autoComplete="off"
              />
            </div>

            <div className="field span-2">
              <label className="field-label" htmlFor="person-website">
                Social / Website
              </label>
              <input
                id="person-website"
                ref={websiteRef}
                className="field-input"
                type="url"
                inputMode="url"
                value={draft.website}
                onChange={(event) => setField('website', event.target.value)}
                placeholder="https://instagram.com/… oder youtube.com/@…"
                maxLength={400}
                autoComplete="off"
              />
            </div>

            <div className="field span-2">
              <label className="field-label" htmlFor="person-extra-contacts">
                Weitere Kontakte
              </label>
              <textarea
                id="person-extra-contacts"
                className="field-input field-textarea"
                value={draft.extra_contacts}
                onChange={(event) => setField('extra_contacts', event.target.value)}
                placeholder={'z. B. Instagram, Discord, Anschrift …\nEine Zeile pro Kontakt.'}
                rows={2}
                maxLength={2000}
              />
            </div>
          </FormSection>

          <FormSection
            title="Beziehung & Kontext"
            description="Woher kennst du die Person – und was solltest du nicht vergessen?"
            icon={<Sparkles size={17} />}
          >
            <div className="field span-2">
              <label className="field-label" htmlFor="person-how-met">
                Wie kennengelernt
              </label>
              <input
                id="person-how-met"
                className="field-input"
                value={draft.how_met}
                onChange={(event) => setField('how_met', event.target.value)}
                placeholder="z. B. Schule, Verein, Konzert oder online"
                maxLength={250}
                autoComplete="off"
              />
            </div>

            <div className="field span-2">
              <label className="field-label" htmlFor="person-source">
                Quelle
              </label>
              <input
                id="person-source"
                className="field-input"
                value={draft.source}
                onChange={(event) => setField('source', event.target.value)}
                placeholder="Woher stammt der Eintrag? z. B. Instagram, Empfehlung, Notion"
                maxLength={250}
                autoComplete="off"
              />
            </div>

            <div className="field">
              <label className="field-label" htmlFor="person-birthday">
                Geburtstag
              </label>
              <input
                id="person-birthday"
                className="field-input field-date"
                type="date"
                value={draft.birthday ?? ''}
                onChange={(event) => setField('birthday', event.target.value || null)}
              />
            </div>

            <div className="field">
              <label className="field-label" htmlFor="person-last-contact">
                Zuletzt Kontakt
              </label>
              <input
                id="person-last-contact"
                className="field-input field-date"
                type="date"
                value={draft.last_contact ?? ''}
                onChange={(event) => setField('last_contact', event.target.value || null)}
              />
            </div>

            <div className="field span-2">
              <label className="field-label" htmlFor="person-notes">
                Notizen
              </label>
              <textarea
                id="person-notes"
                className="field-input field-textarea"
                value={draft.notes}
                onChange={(event) => setField('notes', event.target.value)}
                placeholder="Was ist wichtig über diese Person? Z. B. aktuelle Projekte, Gesprächsthemen oder Tipps."
                rows={4}
                maxLength={5000}
              />
            </div>
          </FormSection>
        </div>

        <div className="modal-foot modal-foot-form">
          <span className="form-foot-note">* Pflichtfeld</span>
          <div className="form-foot-actions">
            <button type="button" className="btn btn-secondary" onClick={onClose} disabled={saving}>
              Abbrechen
            </button>
            <button type="submit" className="btn btn-primary" disabled={saving}>
              {saving ? (
                <>
                  <LoaderCircle size={17} className="spin" aria-hidden="true" />
                  Wird gespeichert …
                </>
              ) : isEditing ? (
                'Änderungen speichern'
              ) : (
                'Person hinzufügen'
              )}
            </button>
          </div>
        </div>
      </form>
    </Modal>
  );
}
