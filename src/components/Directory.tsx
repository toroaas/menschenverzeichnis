import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type WheelEvent,
} from 'react';
import type { Session } from '@supabase/supabase-js';
import {
  AlertCircle,
  ChevronDown,
  ChevronRight,
  KeyRound,
  LogOut,
  MapPin,
  Plus,
  RefreshCw,
  Search,
  SearchX,
  ShieldCheck,
  Sparkles,
  UserPlus,
  X,
} from 'lucide-react';
import { supabase } from '../lib/supabase';
import type { Person, PersonDraft } from '../lib/types';
import {
  buildCategories,
  buildTags,
  cn,
  filterPeople,
  normalizeText,
  sortPeople,
  uniqueValues,
} from '../lib/utils';
import { Avatar } from './Avatar';
import { Brand } from './Brand';
import { ChangePasswordDialog } from './ChangePasswordDialog';
import { ConfirmDialog } from './ConfirmDialog';
import { DetailPlaceholder, PersonDetail } from './PersonDetail';
import { PersonForm } from './PersonForm';
import { Toast, type ToastState } from './Toast';

type ToastType = 'success' | 'error' | 'info';

function saveErrorMessage(message?: string): string {
  const text = (message ?? '').toLowerCase();
  if (text.includes('failed to fetch') || text.includes('network')) {
    return 'Keine Verbindung zum Server. Bitte prüfe deine Internetverbindung und versuche es erneut.';
  }
  if (
    text.includes('row-level security') ||
    text.includes('permission') ||
    text.includes('jwt') ||
    text.includes('not authenticated')
  ) {
    return 'Das hat nicht geklappt. Deine Anmeldung ist eventuell abgelaufen – bitte melde dich neu an.';
  }
  return 'Speichern hat nicht geklappt. Bitte versuche es erneut.';
}

function deleteErrorMessage(message?: string): string {
  const text = (message ?? '').toLowerCase();
  if (text.includes('failed to fetch') || text.includes('network')) {
    return 'Keine Verbindung zum Server. Bitte prüfe deine Internetverbindung und versuche es erneut.';
  }
  return 'Löschen hat nicht geklappt. Bitte versuche es erneut.';
}

export function Directory({ session }: { session: Session }) {
  const [people, setPeople] = useState<Person[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [retrying, setRetrying] = useState(false);

  const [query, setQuery] = useState('');
  const [activeCategory, setActiveCategory] = useState('');
  const [activeTags, setActiveTags] = useState<string[]>([]);

  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [detailOpen, setDetailOpen] = useState(false);
  const [isDesktop, setIsDesktop] = useState(() =>
    window.matchMedia('(min-width: 960px)').matches,
  );

  const [formState, setFormState] = useState<{ open: boolean; person: Person | null }>({
    open: false,
    person: null,
  });
  const [deleteTarget, setDeleteTarget] = useState<Person | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [passwordOpen, setPasswordOpen] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);
  const [profile, setProfile] = useState<{ username: string; display_name: string } | null>(null);

  const [toast, setToast] = useState<ToastState>(null);

  const searchRef = useRef<HTMLInputElement>(null);
  const accountRef = useRef<HTMLDivElement>(null);
  const toastTimer = useRef<number | null>(null);
  const isMac = useMemo(
    () => /Macintosh|iPhone|iPad|iPod/.test(navigator.userAgent),
    [],
  );

  const showToast = useCallback((message: string, type: ToastType = 'success') => {
    const id = Date.now() + Math.random();
    setToast({ id, type, message });
    if (toastTimer.current) window.clearTimeout(toastTimer.current);
    toastTimer.current = window.setTimeout(() => {
      setToast((current) => (current?.id === id ? null : current));
    }, 3800);
  }, []);

  useEffect(
    () => () => {
      if (toastTimer.current) window.clearTimeout(toastTimer.current);
    },
    [],
  );

  const dismissToast = useCallback(() => setToast(null), []);

  const loadPeople = useCallback(async (silent = false) => {
    if (silent) setRetrying(true);
    else setLoading(true);
    setLoadError(null);

    const { data, error } = await supabase
      .from('people')
      .select('*')
      .order('name', { ascending: true });

    if (error) {
      setLoadError(
        'Die Personen konnten nicht geladen werden. Prüfe deine Verbindung und versuche es erneut.',
      );
      setLoading(false);
      setRetrying(false);
      return;
    }

    const list = sortPeople((data ?? []) as Person[]);
    setPeople(list);
    setSelectedId((current) => {
      if (current && list.some((person) => person.id === current)) return current;
      if (window.matchMedia('(min-width: 960px)').matches) return list[0]?.id ?? null;
      return null;
    });
    setLoading(false);
    setRetrying(false);
  }, []);

  useEffect(() => {
    void loadPeople();
  }, [loadPeople]);

  useEffect(() => {
    let active = true;
    supabase
      .from('profiles')
      .select('username, display_name')
      .eq('id', session.user.id)
      .maybeSingle()
      .then(({ data }) => {
        if (!active || !data) return;
        setProfile(data as { username: string; display_name: string });
      });
    return () => {
      active = false;
    };
  }, [session.user.id]);

  useEffect(() => {
    const media = window.matchMedia('(min-width: 960px)');
    const handleChange = (event: MediaQueryListEvent) => setIsDesktop(event.matches);
    media.addEventListener('change', handleChange);
    return () => media.removeEventListener('change', handleChange);
  }, []);

  useEffect(() => {
    if (!accountOpen) return;
    const handlePointerDown = (event: MouseEvent) => {
      if (accountRef.current && !accountRef.current.contains(event.target as Node)) {
        setAccountOpen(false);
      }
    };
    document.addEventListener('mousedown', handlePointerDown);
    return () => document.removeEventListener('mousedown', handlePointerDown);
  }, [accountOpen]);

  useEffect(() => {
    const anyModalOpen = formState.open || Boolean(deleteTarget) || passwordOpen;
    const handleKeyDown = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      const typing =
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable);

      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        if (anyModalOpen) return;
        event.preventDefault();
        searchRef.current?.focus();
        searchRef.current?.select();
        return;
      }

      if (event.key === '/' && !typing && !anyModalOpen) {
        event.preventDefault();
        searchRef.current?.focus();
        return;
      }

      if (event.key === 'Escape' && !isDesktop && detailOpen && !anyModalOpen) {
        setDetailOpen(false);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [deleteTarget, detailOpen, formState.open, isDesktop, passwordOpen]);

  useEffect(() => {
    if (isDesktop || !detailOpen) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, [detailOpen, isDesktop]);

  const categories = useMemo(() => buildCategories(people), [people]);
  const tags = useMemo(() => buildTags(people), [people]);
  const topicCount = useMemo(() => uniqueValues(people, 'topics').length, [people]);

  const filtered = useMemo(
    () => filterPeople(people, query, activeCategory, activeTags),
    [people, query, activeCategory, activeTags],
  );

  const selected = useMemo(
    () => people.find((person) => person.id === selectedId) ?? null,
    [people, selectedId],
  );

  useEffect(() => {
    if (!isDesktop || loading || loadError) return;
    if (filtered.length === 0) {
      setSelectedId(null);
      return;
    }
    setSelectedId((current) => {
      if (current && filtered.some((person) => person.id === current)) return current;
      return filtered[0].id;
    });
  }, [filtered, isDesktop, loadError, loading]);

  const hasActiveFilters = Boolean(query.trim() || activeCategory || activeTags.length > 0);

  const resetFilters = useCallback(() => {
    setQuery('');
    setActiveCategory('');
    setActiveTags([]);
  }, []);

  function toggleTag(tag: string) {
    const key = normalizeText(tag);
    setActiveTags((current) =>
      current.some((item) => normalizeText(item) === key)
        ? current.filter((item) => normalizeText(item) !== key)
        : [...current, tag],
    );
  }

  function openCreate() {
    setAccountOpen(false);
    setFormState({ open: true, person: null });
  }

  function openEdit() {
    if (!selected) return;
    setFormState({ open: true, person: selected });
  }

  function requestDelete() {
    if (!selected) return;
    setDeleteError(null);
    setDeleteTarget(selected);
  }

  async function handleSave(draft: PersonDraft) {
    if (formState.person) {
      const { data, error } = await supabase
        .from('people')
        .update(draft)
        .eq('id', formState.person.id)
        .select('*')
        .single();

      if (error || !data) throw new Error(saveErrorMessage(error?.message));

      const updated = data as Person;
      setPeople((current) =>
        current.map((person) => (person.id === updated.id ? updated : person)),
      );
      setSelectedId(updated.id);
      setFormState({ open: false, person: null });
      showToast('Änderungen gespeichert');
      return;
    }

    const { data, error } = await supabase.from('people').insert(draft).select('*').single();
    if (error || !data) throw new Error(saveErrorMessage(error?.message));

    const created = data as Person;
    setPeople((current) => [...current, created]);
    setQuery('');
    setActiveCategory('');
    setActiveTags([]);
    setSelectedId(created.id);
    setDetailOpen(true);
    setFormState({ open: false, person: null });
    showToast(`${created.name} wurde hinzugefügt`);
  }

  async function handleDelete() {
    if (!deleteTarget || deleting) return;

    setDeleting(true);
    setDeleteError(null);

    const { data, error } = await supabase
      .from('people')
      .delete()
      .eq('id', deleteTarget.id)
      .select('id');

    if (error || !data || data.length === 0) {
      setDeleteError(deleteErrorMessage(error?.message));
      setDeleting(false);
      return;
    }

    const removed = deleteTarget;
    const remaining = people.filter((person) => person.id !== removed.id);
    const remainingFiltered = filterPeople(remaining, query, activeCategory, activeTags);

    setPeople(remaining);
    setSelectedId((current) => {
      if (current !== removed.id) return current;
      if (!isDesktop) return null;
      return remainingFiltered[0]?.id ?? null;
    });
    setDetailOpen(false);
    setDeleteTarget(null);
    setDeleting(false);
    showToast(`${removed.name} wurde gelöscht`, 'info');
  }

  async function handleLogout() {
    setAccountOpen(false);
    const { error } = await supabase.auth.signOut();
    if (error && !/fetch|network/i.test(error.message)) {
      showToast('Abmelden hat nicht geklappt. Bitte versuche es erneut.', 'error');
    }
  }

  function handleRailWheel(event: WheelEvent<HTMLDivElement>) {
    if (Math.abs(event.deltaY) > Math.abs(event.deltaX)) {
      event.currentTarget.scrollLeft += event.deltaY;
    }
  }

  const metaDisplayName =
    (typeof session.user.user_metadata?.display_name === 'string' &&
      session.user.user_metadata.display_name.trim()) ||
    (typeof session.user.user_metadata?.full_name === 'string' &&
      session.user.user_metadata.full_name.trim()) ||
    '';
  const accountName =
    profile?.display_name?.trim() || metaDisplayName || profile?.username || 'Konto';
  const accountHandle = profile?.username
    ? `@${profile.username}`
    : session.user.email || 'Angemeldet';

  return (
    <div className="directory">
      <header className="topbar">
        <Brand />
        <div className="topbar-actions">
          <button type="button" className="btn btn-primary btn-add" onClick={openCreate}>
            <Plus size={17} aria-hidden="true" />
            <span className="btn-add-long">Person hinzufügen</span>
            <span className="btn-add-short">Neu</span>
          </button>

          <div className="account" ref={accountRef}>
            <button
              type="button"
              className={cn('account-trigger', accountOpen && 'is-open')}
              onClick={() => setAccountOpen((value) => !value)}
              aria-haspopup="menu"
              aria-expanded={accountOpen}
              aria-label="Konto und Einstellungen"
            >
              <Avatar name={accountName} size="sm" />
              <ChevronDown size={15} aria-hidden="true" />
            </button>

            {accountOpen && (
              <div className="account-menu" role="menu" aria-label="Konto">
                <div className="account-menu-head">
                  <Avatar name={accountName} size="md" />
                  <div className="account-menu-user">
                    <strong>{accountName}</strong>
                    <span>{accountHandle}</span>
                  </div>
                </div>
                <div className="account-menu-sep" />
                <button
                  type="button"
                  role="menuitem"
                  className="account-menu-item"
                  onClick={() => {
                    setAccountOpen(false);
                    setPasswordOpen(true);
                  }}
                >
                  <KeyRound size={16} aria-hidden="true" />
                  Passwort ändern
                </button>
                <button
                  type="button"
                  role="menuitem"
                  className="account-menu-item account-menu-item-danger"
                  onClick={() => void handleLogout()}
                >
                  <LogOut size={16} aria-hidden="true" />
                  Abmelden
                </button>
                <p className="account-menu-note">
                  <ShieldCheck size={13} aria-hidden="true" />
                  Privat &amp; nur für dich
                </p>
              </div>
            )}
          </div>
        </div>
      </header>

      <section className="hero" aria-label="Überblick">
        <div className="hero-copy">
          <p className="eyebrow">
            <Sparkles size={13} aria-hidden="true" />
            Dein persönliches Netzwerk
          </p>
          <h1>
            Die richtige Person <em>für jede Frage.</em>
          </h1>
        </div>
        <div className="hero-stats" aria-label="Verzeichnis in Zahlen">
          <div className="hero-stat">
            <strong>{loading ? '–' : people.length}</strong>
            <span>Menschen</span>
          </div>
          <div className="hero-stat">
            <strong>{loading ? '–' : topicCount}</strong>
            <span>Themen</span>
          </div>
          <div className="hero-stat">
            <strong>{loading ? '–' : categories.length}</strong>
            <span>Kategorien</span>
          </div>
        </div>
      </section>

      <main className="workspace">
        <section className="list-pane" aria-label="Personen durchsuchen und filtern" aria-busy={loading}>
          <div className="search-box">
            <Search size={18} className="search-icon" aria-hidden="true" />
            <input
              ref={searchRef}
              type="search"
              className="search-input"
              placeholder="Person, Thema, Ort … suchen"
              aria-label="Personen durchsuchen"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              autoComplete="off"
              spellCheck={false}
              disabled={loading || Boolean(loadError)}
              aria-keyshortcuts="Control+K Meta+K"
            />
            {query ? (
              <button
                type="button"
                className="search-clear"
                onClick={() => {
                  setQuery('');
                  searchRef.current?.focus();
                }}
                aria-label="Suche leeren"
              >
                <X size={15} aria-hidden="true" />
              </button>
            ) : (
              <kbd className="search-kbd" aria-hidden="true">
                {isMac ? '⌘ K' : 'Strg K'}
              </kbd>
            )}
          </div>

          {!loading && !loadError && people.length > 0 && (
            <div className="filters">
              <div className="filter-row">
                <span className="filter-label">Kategorie</span>
                <div className="chip-rail-wrap">
                  <div
                    className="chip-rail"
                    role="group"
                    aria-label="Nach Kategorie filtern"
                    onWheel={handleRailWheel}
                  >
                    <button
                      type="button"
                      className={cn('chip', !activeCategory && 'is-active')}
                      onClick={() => setActiveCategory('')}
                      aria-pressed={!activeCategory}
                    >
                      Alle
                    </button>
                    {categories.map((category) => {
                      const active =
                        normalizeText(activeCategory) === normalizeText(category.label);
                      return (
                        <button
                          key={category.label}
                          type="button"
                          className={cn('chip', active && 'is-active')}
                          onClick={() => setActiveCategory(active ? '' : category.label)}
                          aria-pressed={active}
                        >
                          {category.label}
                          <span className="chip-count">{category.count}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              {tags.length > 0 && (
                <div className="filter-row">
                  <span className="filter-label">Themen</span>
                  <div className="chip-rail-wrap">
                    <div
                      className="chip-rail"
                      role="group"
                      aria-label="Nach Themen und Fähigkeiten filtern"
                      onWheel={handleRailWheel}
                    >
                      {tags.map((tag) => {
                        const active = activeTags.some(
                          (item) => normalizeText(item) === normalizeText(tag.label),
                        );
                        return (
                          <button
                            key={tag.label}
                            type="button"
                            className={cn('chip', 'chip-tag', active && 'is-active')}
                            onClick={() => toggleTag(tag.label)}
                            aria-pressed={active}
                          >
                            <span className="chip-hash" aria-hidden="true">
                              #
                            </span>
                            {tag.label}
                            <span className="chip-count">{tag.count}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}

          {activeTags.length > 0 && !loadError && (
            <div className="active-filter-row" aria-label="Aktive Themenfilter">
              {activeTags.map((tag) => (
                <button
                  key={tag}
                  type="button"
                  className="active-filter"
                  onClick={() => toggleTag(tag)}
                  aria-label={`Filter ${tag} entfernen`}
                >
                  <span className="chip-hash" aria-hidden="true">
                    #
                  </span>
                  {tag}
                  <X size={12} aria-hidden="true" />
                </button>
              ))}
              <button type="button" className="text-btn" onClick={() => setActiveTags([])}>
                Themen löschen
              </button>
            </div>
          )}

          <div className="list-head">
            <p className="list-count">
              {loading ? (
                'Personen werden geladen …'
              ) : loadError ? (
                'Nicht verfügbar'
              ) : (
                <>
                  <strong>{filtered.length}</strong>{' '}
                  {filtered.length === 1 ? 'Person' : 'Personen'}
                  {hasActiveFilters && people.length > 0 ? ' gefunden' : ''}
                </>
              )}
            </p>
            {hasActiveFilters && !loading && !loadError && (
              <button type="button" className="text-btn" onClick={resetFilters}>
                Zurücksetzen
              </button>
            )}
          </div>

          {loading ? (
            <ListSkeleton />
          ) : loadError ? (
            <div className="list-empty">
              <div className="empty-icon empty-icon-error">
                <AlertCircle size={24} aria-hidden="true" />
              </div>
              <h3>Laden nicht möglich</h3>
              <p>{loadError}</p>
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => void loadPeople(true)}
                disabled={retrying}
              >
                <RefreshCw size={15} className={retrying ? 'spin' : undefined} aria-hidden="true" />
                {retrying ? 'Wird versucht …' : 'Erneut versuchen'}
              </button>
            </div>
          ) : filtered.length === 0 ? (
            <div className="list-empty">
              <div className="empty-icon">
                {people.length === 0 ? (
                  <UserPlus size={24} aria-hidden="true" />
                ) : (
                  <SearchX size={24} aria-hidden="true" />
                )}
              </div>
              <h3>{people.length === 0 ? 'Noch niemand hier' : 'Keine Person gefunden'}</h3>
              <p>
                {people.length === 0
                  ? 'Füge die erste Person hinzu und halte fest, wofür du sie später ansprechen kannst.'
                  : 'Versuche einen anderen Suchbegriff oder setze Suche und Filter zurück.'}
              </p>
              {people.length === 0 ? (
                <button type="button" className="btn btn-primary" onClick={openCreate}>
                  <Plus size={17} aria-hidden="true" />
                  Person hinzufügen
                </button>
              ) : (
                <button type="button" className="btn btn-secondary" onClick={resetFilters}>
                  Suche &amp; Filter zurücksetzen
                </button>
              )}
            </div>
          ) : (
            <ul className="people-list" aria-label="Personen">
              {filtered.map((person) => (
                <PersonCard
                  key={person.id}
                  person={person}
                  selected={person.id === selectedId}
                  onSelect={() => {
                    setSelectedId(person.id);
                    setDetailOpen(true);
                  }}
                />
              ))}
            </ul>
          )}
        </section>

        <section
          className={cn('detail-pane', detailOpen && 'is-open')}
          aria-label="Personendetails"
        >
          {selected ? (
            <PersonDetail
              person={selected}
              onBack={() => setDetailOpen(false)}
              onEdit={openEdit}
              onDelete={requestDelete}
            />
          ) : !loading && !loadError && people.length > 0 && filtered.length === 0 ? (
            <div className="detail-placeholder">
              <div className="empty-icon" aria-hidden="true">
                <SearchX size={26} />
              </div>
              <p className="eyebrow">Keine Treffer</p>
              <h2>Keine Person passt dazu</h2>
              <p className="detail-placeholder-text">
                Ändere deine Suche oder setze die Filter zurück, um wieder alle Personen zu
                sehen.
              </p>
              <button type="button" className="btn btn-secondary" onClick={resetFilters}>
                Suche &amp; Filter zurücksetzen
              </button>
            </div>
          ) : (
            <DetailPlaceholder onAdd={openCreate} />
          )}
        </section>
      </main>

      {formState.open && (
        <PersonForm
          person={formState.person}
          people={people}
          onClose={() => setFormState({ open: false, person: null })}
          onSubmit={handleSave}
        />
      )}

      {deleteTarget && (
        <ConfirmDialog
          title="Person löschen?"
          description={
            <>
              <strong>„{deleteTarget.name}“</strong> wird dauerhaft aus deinem Verzeichnis
              entfernt. Das lässt sich nicht rückgängig machen.
            </>
          }
          confirmLabel="Endgültig löschen"
          busy={deleting}
          error={deleteError}
          onConfirm={() => void handleDelete()}
          onClose={() => {
            if (deleting) return;
            setDeleteTarget(null);
            setDeleteError(null);
          }}
        />
      )}

      {passwordOpen && (
        <ChangePasswordDialog
          onClose={() => setPasswordOpen(false)}
          onDone={() => {
            setPasswordOpen(false);
            showToast('Passwort geändert');
          }}
        />
      )}

      <Toast toast={toast} onDismiss={dismissToast} />
    </div>
  );
}

function PersonCard({
  person,
  selected,
  onSelect,
}: {
  person: Person;
  selected: boolean;
  onSelect: () => void;
}) {
  const allTags = [...person.topics, ...person.skills];
  const visibleTags = allTags.slice(0, 3);
  const remaining = allTags.length - visibleTags.length;

  return (
    <li className="person-card-item">
      <button
        type="button"
        className={cn('person-card', selected && 'is-selected')}
        onClick={onSelect}
        aria-current={selected ? 'true' : undefined}
      >
        <Avatar name={person.name} size="md" />
        <span className="person-card-body">
          <span className="person-card-title">
            <span className="person-card-name">{person.name}</span>
            {person.nickname && (
              <span className="person-card-nickname">{person.nickname}</span>
            )}
          </span>
          {person.role && <span className="person-card-role">{person.role}</span>}
          {visibleTags.length > 0 && (
            <span className="person-card-tags">
              {visibleTags.map((tag, index) => (
                <span key={`${tag}-${index}`} className="mini-tag">
                  {tag}
                </span>
              ))}
              {remaining > 0 && (
                <span className="mini-tag mini-tag-more">+{remaining}</span>
              )}
            </span>
          )}
          {(person.location || person.categories.length > 0) && (
            <span className="person-card-meta">
              {person.location && (
                <span className="person-card-location">
                  <MapPin size={12} aria-hidden="true" />
                  {person.location}
                </span>
              )}
              {person.location && person.categories.length > 0 && (
                <span className="meta-sep" aria-hidden="true">
                  ·
                </span>
              )}
              {person.categories.length > 0 && (
                <span className="person-card-category">{person.categories[0]}</span>
              )}
            </span>
          )}
        </span>
        <ChevronRight className="person-card-arrow" size={18} aria-hidden="true" />
      </button>
    </li>
  );
}

function ListSkeleton() {
  return (
    <div className="people-list" aria-hidden="true">
      {[0, 1, 2].map((index) => (
        <div key={index} className="skeleton-card">
          <span className="skeleton skeleton-avatar" />
          <div className="skeleton-lines">
            <span className="skeleton skeleton-line skeleton-line-title" />
            <span className="skeleton skeleton-line skeleton-line-role" />
            <div className="skeleton-pills">
              <span className="skeleton skeleton-pill" />
              <span className="skeleton skeleton-pill skeleton-pill-short" />
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}
