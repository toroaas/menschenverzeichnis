import type { ReactNode } from 'react';
import {
  ArrowLeft,
  BookOpen,
  Cake,
  Clock,
  ExternalLink,
  FileText,
  Globe,
  Handshake,
  Hash,
  Mail,
  MapPin,
  Pencil,
  Phone,
  Plus,
  Sparkles,
  Trash2,
  Wrench,
} from 'lucide-react';
import type { Person } from '../lib/types';
import {
  cn,
  displayUrl,
  formatDate,
  normalizeUrl,
  relativeFromDate,
  telHref,
} from '../lib/utils';
import { Avatar } from './Avatar';

type PersonDetailProps = {
  person: Person;
  onBack: () => void;
  onEdit: () => void;
  onDelete: () => void;
};

function InfoCard({
  title,
  icon,
  children,
  className,
}: {
  title: string;
  icon: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section className={cn('info-card', className)}>
      <h3 className="info-card-title">
        <span className="info-card-icon" aria-hidden="true">
          {icon}
        </span>
        {title}
      </h3>
      {children}
    </section>
  );
}

function InfoRow({
  icon,
  label,
  children,
}: {
  icon: ReactNode;
  label: string;
  children: ReactNode;
}) {
  return (
    <div className="info-row">
      <span className="info-row-icon" aria-hidden="true">
        {icon}
      </span>
      <div className="info-row-body">
        <span className="info-row-label">{label}</span>
        <div className="info-row-value">{children}</div>
      </div>
    </div>
  );
}

export function PersonDetail({ person, onBack, onEdit, onDelete }: PersonDetailProps) {
  const hasContact = Boolean(person.email || person.phone || person.website || person.extra_contacts);
  const hasSteckbrief = Boolean(
    person.location || person.birthday || person.last_contact || person.how_met || person.source,
  );
  const hasTopics = person.topics.length > 0;
  const hasSkills = person.skills.length > 0;
  const hasNotes = Boolean(person.notes);
  const hasAnyCard = hasContact || hasSteckbrief || hasTopics || hasSkills || hasNotes;
  const lastContactRelative = relativeFromDate(person.last_contact);

  return (
    <div className="detail-inner">
      <div className="detail-topbar">
        <button type="button" className="btn btn-quiet detail-back" onClick={onBack}>
          <ArrowLeft size={17} aria-hidden="true" />
          Zurück
        </button>
        <div className="detail-actions">
          <button type="button" className="btn btn-soft" onClick={onEdit}>
            <Pencil size={15} aria-hidden="true" />
            Bearbeiten
          </button>
          <button
            type="button"
            className="btn btn-danger-quiet"
            onClick={onDelete}
            aria-label={`${person.name} löschen`}
          >
            <Trash2 size={15} aria-hidden="true" />
            <span className="detail-delete-label">Löschen</span>
          </button>
        </div>
      </div>

      <div className="detail-scroll">
        <header className="detail-head">
          <Avatar name={person.name} size="xl" />
          <div className="detail-identity">
            <div className="detail-name-row">
              <h2 className="detail-name">{person.name}</h2>
              {person.nickname && <span className="nickname-pill">„{person.nickname}“</span>}
            </div>
            {person.role && <p className="detail-role">{person.role}</p>}
            {person.categories.length > 0 && (
              <div className="detail-categories" aria-label="Kategorien">
                {person.categories.map((category) => (
                  <span key={category} className="category-pill">
                    {category}
                  </span>
                ))}
              </div>
            )}
          </div>
        </header>

        {hasAnyCard ? (
          <div className="detail-grid">
            {hasContact && (
              <InfoCard title="Kontakt" icon={<Mail size={16} />}>
                <div className="info-rows">
                  {person.email && (
                    <InfoRow icon={<Mail size={16} />} label="E-Mail">
                      <a className="contact-link" href={`mailto:${person.email}`}>
                        {person.email}
                      </a>
                    </InfoRow>
                  )}
                  {person.phone && (
                    <InfoRow icon={<Phone size={16} />} label="Telefon">
                      <a className="contact-link" href={telHref(person.phone)}>
                        {person.phone}
                      </a>
                    </InfoRow>
                  )}
                  {person.website && (
                    <InfoRow icon={<Globe size={16} />} label="Social / Website">
                      <a
                        className="contact-link contact-link-external"
                        href={normalizeUrl(person.website)}
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        <span>{displayUrl(person.website)}</span>
                        <ExternalLink size={13} aria-hidden="true" />
                      </a>
                    </InfoRow>
                  )}
                  {person.extra_contacts && (
                    <InfoRow icon={<Mail size={16} />} label="Weitere Kontakte">
                      <span className="preline">{person.extra_contacts}</span>
                    </InfoRow>
                  )}
                </div>
              </InfoCard>
            )}

            {hasTopics && (
              <InfoCard title="Themen & Interessen" icon={<Hash size={16} />}>
                <div className="tag-cloud">
                  {person.topics.map((topic) => (
                    <span key={topic} className="tag tag-sage tag-static">
                      {topic}
                    </span>
                  ))}
                </div>
              </InfoCard>
            )}

            {hasSkills && (
              <InfoCard title="Fähigkeiten" icon={<Wrench size={16} />}>
                <div className="tag-cloud">
                  {person.skills.map((skill) => (
                    <span key={skill} className="tag tag-peach tag-static">
                      {skill}
                    </span>
                  ))}
                </div>
              </InfoCard>
            )}

            {hasSteckbrief && (
              <InfoCard title="Steckbrief" icon={<Sparkles size={16} />}>
                <div className="info-rows">
                  {person.location && (
                    <InfoRow icon={<MapPin size={16} />} label="Ort">
                      {person.location}
                    </InfoRow>
                  )}
                  {person.birthday && (
                    <InfoRow icon={<Cake size={16} />} label="Geburtstag">
                      {formatDate(person.birthday)}
                    </InfoRow>
                  )}
                  {person.last_contact && (
                    <InfoRow icon={<Clock size={16} />} label="Zuletzt Kontakt">
                      <span>{formatDate(person.last_contact)}</span>
                      {lastContactRelative && (
                        <span className="info-relative"> · {lastContactRelative}</span>
                      )}
                    </InfoRow>
                  )}
                  {person.how_met && (
                    <InfoRow icon={<Handshake size={16} />} label="Wie kennengelernt">
                      <span className="preline">{person.how_met}</span>
                    </InfoRow>
                  )}
                  {person.source && (
                    <InfoRow icon={<BookOpen size={16} />} label="Quelle">
                      <span className="preline">{person.source}</span>
                    </InfoRow>
                  )}
                </div>
              </InfoCard>
            )}

            {hasNotes && (
              <InfoCard title="Notizen" icon={<FileText size={16} />} className="info-card-wide">
                <p className="notes-text">{person.notes}</p>
              </InfoCard>
            )}
          </div>
        ) : (
          <div className="detail-blank">
            <p>Für diese Person sind noch keine Details hinterlegt.</p>
            <button type="button" className="btn btn-secondary" onClick={onEdit}>
              <Pencil size={15} aria-hidden="true" />
              Profil ergänzen
            </button>
          </div>
        )}

        <footer className="detail-foot">
          <span>Hinzugefügt am {formatDate(person.created_at)}</span>
          <span className="detail-foot-dot" aria-hidden="true">
            ·
          </span>
          <span>Zuletzt bearbeitet am {formatDate(person.updated_at)}</span>
        </footer>
      </div>
    </div>
  );
}

export function DetailPlaceholder({ onAdd }: { onAdd: () => void }) {
  return (
    <div className="detail-placeholder">
      <div className="placeholder-art" aria-hidden="true">
        <span className="placeholder-card placeholder-card-back" />
        <span className="placeholder-card placeholder-card-mid" />
        <span className="placeholder-card placeholder-card-front">
          <span className="placeholder-avatar" />
          <span className="placeholder-line placeholder-line-lg" />
          <span className="placeholder-line placeholder-line-sm" />
          <span className="placeholder-pills">
            <span />
            <span />
            <span />
          </span>
        </span>
      </div>
      <p className="eyebrow">
        <Sparkles size={13} aria-hidden="true" />
        Bereit, wenn du es bist
      </p>
      <h2>Wähle eine Person aus</h2>
      <p className="detail-placeholder-text">
        Sieh dir Kontaktdaten, Themen und Notizen an – oder füge jemand Neues zu deinem
        Verzeichnis hinzu.
      </p>
      <button type="button" className="btn btn-primary" onClick={onAdd}>
        <Plus size={17} aria-hidden="true" />
        Person hinzufügen
      </button>
    </div>
  );
}
