export type Person = {
  id: string;
  owner_id: string;
  name: string;
  nickname: string;
  categories: string[];
  role: string;
  topics: string[];
  skills: string[];
  location: string;
  how_met: string;
  email: string;
  phone: string;
  website: string;
  extra_contacts: string;
  birthday: string | null;
  last_contact: string | null;
  notes: string;
  source: string;
  created_at: string;
  updated_at: string;
};

export type PersonDraft = Pick<
  Person,
  | 'name'
  | 'nickname'
  | 'categories'
  | 'role'
  | 'topics'
  | 'skills'
  | 'location'
  | 'how_met'
  | 'email'
  | 'phone'
  | 'website'
  | 'extra_contacts'
  | 'birthday'
  | 'last_contact'
  | 'notes'
  | 'source'
>;

export const EMPTY_DRAFT: PersonDraft = {
  name: '',
  nickname: '',
  categories: [],
  role: '',
  topics: [],
  skills: [],
  location: '',
  how_met: '',
  email: '',
  phone: '',
  website: '',
  extra_contacts: '',
  birthday: null,
  last_contact: null,
  notes: '',
  source: '',
};

export function toDraft(person: Person): PersonDraft {
  return {
    name: person.name,
    nickname: person.nickname ?? '',
    categories: person.categories ?? [],
    role: person.role ?? '',
    topics: person.topics ?? [],
    skills: person.skills ?? [],
    location: person.location ?? '',
    how_met: person.how_met ?? '',
    email: person.email ?? '',
    phone: person.phone ?? '',
    website: person.website ?? '',
    extra_contacts: person.extra_contacts ?? '',
    birthday: person.birthday ?? null,
    last_contact: person.last_contact ?? null,
    notes: person.notes ?? '',
    source: person.source ?? '',
  };
}

/** Trimmt alle Felder und entfernt doppelte Tags (ohne Rücksicht auf Groß-/Kleinschreibung). */
export function cleanDraft(draft: PersonDraft): PersonDraft {
  const cleanList = (items: string[]) => {
    const seen = new Set<string>();
    const result: string[] = [];
    for (const raw of items) {
      const value = raw.trim().replace(/^#+/, '').replace(/\s+/g, ' ');
      if (!value) continue;
      const key = value.toLocaleLowerCase('de-DE');
      if (seen.has(key)) continue;
      seen.add(key);
      result.push(value);
    }
    return result;
  };

  return {
    name: draft.name.trim().replace(/\s+/g, ' '),
    nickname: draft.nickname.trim(),
    categories: cleanList(draft.categories),
    role: draft.role.trim(),
    topics: cleanList(draft.topics),
    skills: cleanList(draft.skills),
    location: draft.location.trim(),
    how_met: draft.how_met.trim(),
    email: draft.email.trim(),
    phone: draft.phone.trim(),
    website: draft.website.trim(),
    extra_contacts: draft.extra_contacts.trim(),
    birthday: draft.birthday || null,
    last_contact: draft.last_contact || null,
    notes: draft.notes.trim(),
    source: draft.source.trim(),
  };
}
