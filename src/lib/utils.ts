import type { Person } from './types';

export function cn(...parts: Array<string | false | null | undefined>): string {
  return parts.filter(Boolean).join(' ');
}

/** Kleinschreibung, Akzente entfernen, Sonderzeichen zu Leerzeichen. */
export function normalizeText(value: string): string {
  return value
    .toLocaleLowerCase('de-DE')
    .replace(/ß/g, 'ss')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim()
    .replace(/\s+/g, ' ');
}

function personName(p: Person): string {
  return normalizeText(`${p.name} ${p.nickname}`);
}

function personHaystack(p: Person): string {
  return normalizeText(
    [
      p.name,
      p.nickname,
      p.categories.join(' '),
      p.role,
      p.topics.join(' '),
      p.skills.join(' '),
      p.location,
      p.how_met,
      p.email,
      p.phone,
      p.website,
      p.extra_contacts,
      p.birthday ?? '',
      p.last_contact ?? '',
      p.notes,
      p.source,
    ].join(' '),
  );
}

export function personHasTag(p: Person, tag: string): boolean {
  const key = normalizeText(tag);
  return [...p.topics, ...p.skills].some((item) => normalizeText(item) === key);
}

export function matchesCategory(p: Person, category: string): boolean {
  if (!category) return true;
  const key = normalizeText(category);
  return p.categories.some((item) => normalizeText(item) === key);
}

function searchScore(p: Person, terms: string[], fullQuery: string): number {
  const name = personName(p);
  const role = normalizeText(p.role);
  const topics = normalizeText([...p.topics, ...p.skills].join(' '));
  const categories = normalizeText(p.categories.join(' '));
  const haystack = personHaystack(p);

  let score = 0;

  if (name === fullQuery) score += 200;
  else if (name.startsWith(fullQuery)) score += 120;
  else if (name.includes(fullQuery)) score += 85;
  if (role.includes(fullQuery)) score += 25;
  if (topics.includes(fullQuery)) score += 28;

  for (const term of terms) {
    if (!haystack.includes(term)) return -1;
    if (name.includes(term)) score += 16;
    if (topics.includes(term)) score += 10;
    if (role.includes(term)) score += 7;
    if (categories.includes(term)) score += 5;
  }

  return score;
}

/** Filtert nach Suche, Kategorie und Tags (alle gewählten Tags müssen passen). */
export function filterPeople(
  people: Person[],
  query: string,
  category: string,
  selectedTags: string[],
): Person[] {
  const fullQuery = normalizeText(query);
  const terms = fullQuery.split(' ').filter(Boolean);

  const scored: Array<{ person: Person; score: number }> = [];

  for (const person of people) {
    if (!matchesCategory(person, category)) continue;
    if (!selectedTags.every((tag) => personHasTag(person, tag))) continue;

    if (terms.length === 0) {
      scored.push({ person, score: 0 });
      continue;
    }

    const score = searchScore(person, terms, fullQuery);
    if (score >= 0) scored.push({ person, score });
  }

  scored.sort((a, b) => {
    if (a.score !== b.score) return b.score - a.score;
    return a.person.name.localeCompare(b.person.name, 'de', { sensitivity: 'base' });
  });

  return scored.map((entry) => entry.person);
}

export function sortPeople(people: Person[]): Person[] {
  return [...people].sort((a, b) =>
    a.name.localeCompare(b.name, 'de', { sensitivity: 'base' }),
  );
}

export type Facet = { label: string; count: number };

function facetFrom(people: Person[], valuesOf: (p: Person) => string[]): Facet[] {
  const map = new Map<string, Facet>();
  for (const person of people) {
    const seen = new Set<string>();
    for (const raw of valuesOf(person)) {
      const label = raw.trim();
      const key = normalizeText(label);
      if (!key || seen.has(key)) continue;
      seen.add(key);
      const current = map.get(key);
      if (current) current.count += 1;
      else map.set(key, { label, count: 1 });
    }
  }
  return [...map.values()].sort((a, b) => a.label.localeCompare(b.label, 'de'));
}

export function buildCategories(people: Person[]): Facet[] {
  return facetFrom(people, (p) => p.categories);
}

/** Themen und Fähigkeiten zusammen, häufigste zuerst. */
export function buildTags(people: Person[]): Facet[] {
  return facetFrom(people, (p) => [...p.topics, ...p.skills]).sort(
    (a, b) => b.count - a.count || a.label.localeCompare(b.label, 'de'),
  );
}

export function uniqueValues(people: Person[], field: 'categories' | 'topics' | 'skills'): string[] {
  const map = new Map<string, string>();
  for (const person of people) {
    for (const raw of person[field]) {
      const label = raw.trim();
      const key = normalizeText(label);
      if (key && !map.has(key)) map.set(key, label);
    }
  }
  return [...map.values()].sort((a, b) => a.localeCompare(b, 'de'));
}

export function initials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return '?';
  if (parts.length === 1) return Array.from(parts[0]).slice(0, 2).join('').toLocaleUpperCase('de-DE');
  const first = Array.from(parts[0])[0] ?? '';
  const last = Array.from(parts[parts.length - 1])[0] ?? '';
  return `${first}${last}`.toLocaleUpperCase('de-DE');
}

const TONES = ['sage', 'peach', 'sky', 'butter', 'rose', 'mint'] as const;

export function avatarTone(name: string): (typeof TONES)[number] {
  let hash = 0;
  for (const char of name) hash = (hash * 31 + char.codePointAt(0)!) % 9973;
  return TONES[hash % TONES.length];
}

export function parseDate(value?: string | null): Date | null {
  if (!value) return null;
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(value);
  if (match) {
    const date = new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
    return Number.isNaN(date.getTime()) ? null : date;
  }
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
}

export function formatDate(value?: string | null): string {
  if (!value) return '';
  const date = parseDate(value);
  if (!date) return value;
  return new Intl.DateTimeFormat('de-DE', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(date);
}

export function relativeFromDate(value?: string | null): string {
  const date = parseDate(value);
  if (!date) return '';
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const target = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  const days = Math.round((today.getTime() - target.getTime()) / 86_400_000);

  if (days < 0) return 'liegt in der Zukunft';
  if (days === 0) return 'heute';
  if (days === 1) return 'gestern';
  if (days < 30) return `vor ${days} Tagen`;

  const months =
    (today.getFullYear() - target.getFullYear()) * 12 + (today.getMonth() - target.getMonth());
  if (months < 12) return months === 1 ? 'vor 1 Monat' : `vor ${months} Monaten`;

  const years = Math.floor(months / 12);
  return years === 1 ? 'vor 1 Jahr' : `vor ${years} Jahren`;
}

export function normalizeUrl(value: string): string {
  const trimmed = value.trim();
  if (!trimmed) return '';
  if (/^(https?:\/\/|mailto:|tel:)/i.test(trimmed)) return trimmed;
  if (trimmed.startsWith('//')) return `https:${trimmed}`;
  return `https://${trimmed.replace(/^\/+/, '')}`;
}

export function displayUrl(value: string): string {
  return value
    .trim()
    .replace(/^https?:\/\//i, '')
    .replace(/^www\./i, '')
    .replace(/\/+$/, '');
}

export function telHref(phone: string): string {
  return `tel:${phone.replace(/[^\d+]/g, '')}`;
}

export function isValidEmail(value: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(value.trim());
}

export function plural(count: number, singular: string, pluralForm: string): string {
  return `${count} ${count === 1 ? singular : pluralForm}`;
}
