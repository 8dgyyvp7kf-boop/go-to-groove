import { useRef, type CSSProperties } from 'react';
import { Close, Search } from './Icons';

/**
 * The search box. Results update as people type; Enter, the keyboard's Search key or the
 * Search button closes the keyboard so the results can be seen, and × clears the text.
 */
export default function SearchBar(props: { value: string; onChange: (v: string) => void; placeholder: string; onSubmit?: () => void; style?: CSSProperties }) {
  const input = useRef<HTMLInputElement>(null);
  const has = props.value.trim().length > 0;
  return (
    <form
      role="search"
      className="search"
      style={{ paddingRight: has ? 6 : undefined, ...props.style }}
      onSubmit={(e) => {
        e.preventDefault();
        input.current?.blur();
        props.onSubmit?.();
      }}
    >
      <Search size={18} />
      <input
        ref={input}
        // A text box, not type="search": browsers add their own × to search boxes, next to ours.
        type="text"
        inputMode="search"
        enterKeyHint="search"
        autoComplete="off"
        aria-label="Search"
        style={{ minWidth: 0 }}
        placeholder={props.placeholder}
        value={props.value}
        onChange={(e) => props.onChange(e.target.value)}
      />
      {has && (
        <>
          <button
            type="button"
            className="icon-btn"
            aria-label="Clear search"
            style={{ width: 36, height: 36, minHeight: 36, color: 'var(--faint)' }}
            onClick={() => {
              props.onChange('');
              input.current?.focus();
            }}
          >
            <Close size={16} />
          </button>
          <button type="submit" className="btn primary" style={{ minHeight: 36, padding: '0 14px', fontSize: 14 }}>
            Search
          </button>
        </>
      )}
    </form>
  );
}
