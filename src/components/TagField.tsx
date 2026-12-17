import { useRef, useState, type KeyboardEvent } from 'react';
import { Plus, X } from 'lucide-react';
import { cn, normalizeText } from '../lib/utils';

type TagFieldProps = {
  id: string;
  label: string;
  value: string[];
  onChange: (next: string[]) => void;
  suggestions: string[];
  placeholder?: string;
  hint?: string;
  tone?: 'sage' | 'peach' | 'sky';
};

export function TagField({
  id,
  label,
  value,
  onChange,
  suggestions,
  placeholder = 'Hinzufügen …',
  hint,
  tone = 'sage',
}: TagFieldProps) {
  const [input, setInput] = useState('');
  const [focused, setFocused] = useState(false);
  const [openSuggestions, setOpenSuggestions] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const valueKeys = new Set(value.map((item) => normalizeText(item)));
  const available = suggestions.filter((item) => !valueKeys.has(normalizeText(item)));
  const query = normalizeText(input);
  const matching = available
    .filter((item) => !query || normalizeText(item).includes(query))
    .slice(0, 8);
  const showSuggestions = focused && openSuggestions && matching.length > 0;

  function addValues(raw: string) {
    const pieces = raw
      .split(/[,;\n]+/)
      .map((piece) => piece.trim().replace(/^#+/, '').replace(/\s+/g, ' '))
      .filter(Boolean);
    if (pieces.length === 0) return;

    const next = [...value];
    const keys = new Set(value.map((item) => normalizeText(item)));
    for (const piece of pieces) {
      const key = normalizeText(piece);
      if (!key || keys.has(key)) continue;
      keys.add(key);
      next.push(piece);
    }
    if (next.length !== value.length) onChange(next);
  }

  function commit(raw: string) {
    addValues(raw);
    setInput('');
    setOpenSuggestions(false);
  }

  function removeAt(index: number) {
    onChange(value.filter((_, itemIndex) => itemIndex !== index));
  }

  function handleKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === 'Enter') {
      if (input.trim()) {
        event.preventDefault();
        commit(input);
      } else if (matching.length > 0) {
        event.preventDefault();
        commit(matching[0]);
      }
      return;
    }

    if (event.key === ',' || event.key === ';') {
      event.preventDefault();
      if (input.trim()) commit(input);
      return;
    }

    if (event.key === 'Backspace' && input === '' && value.length > 0) {
      event.preventDefault();
      removeAt(value.length - 1);
      return;
    }

    if (event.key === 'Escape') {
      event.stopPropagation();
      setFocused(false);
      setOpenSuggestions(false);
      inputRef.current?.blur();
    }
  }

  return (
    <div className="field">
      <label className="field-label" htmlFor={id}>
        {label}
      </label>
      <div
        className={cn('tag-field', `tag-field-${tone}`, focused && 'is-focused')}
        onClick={() => {
          inputRef.current?.focus();
          setOpenSuggestions(true);
        }}
      >
        {value.map((tag, index) => (
          <span key={`${tag}-${index}`} className={cn('tag', `tag-${tone}`, 'tag-removable')}>
            {tag}
            <button
              type="button"
              onClick={(event) => {
                event.stopPropagation();
                removeAt(index);
              }}
              aria-label={`${tag} entfernen`}
              tabIndex={-1}
            >
              <X size={12} aria-hidden="true" />
            </button>
          </span>
        ))}

        <input
          id={id}
          ref={inputRef}
          className="tag-field-input"
          value={input}
          onChange={(event) => {
            setInput(event.target.value);
            setOpenSuggestions(true);
          }}
          onKeyDown={handleKeyDown}
          onFocus={() => {
            setFocused(true);
            setOpenSuggestions(true);
          }}
          onBlur={() => {
            setFocused(false);
            setOpenSuggestions(false);
          }}
          placeholder={value.length === 0 ? placeholder : ''}
          autoComplete="off"
          maxLength={70}
          aria-describedby={hint ? `${id}-hint` : undefined}
          role="combobox"
          aria-expanded={showSuggestions}
          aria-controls={`${id}-suggestions`}
        />

        {showSuggestions && (
          <div className="tag-suggestions" id={`${id}-suggestions`} role="listbox">
            {matching.map((item) => (
              <button
                key={item}
                type="button"
                role="option"
                aria-selected={false}
                className="tag-suggestion"
                onMouseDown={(event) => event.preventDefault()}
                onClick={(event) => {
                  event.stopPropagation();
                  commit(item);
                }}
              >
                <Plus size={14} aria-hidden="true" />
                <span>{item}</span>
              </button>
            ))}
          </div>
        )}
      </div>
      {hint && (
        <p className="field-hint" id={`${id}-hint`}>
          {hint}
        </p>
      )}
    </div>
  );
}
