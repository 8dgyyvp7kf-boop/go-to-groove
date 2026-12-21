import { useRef, useState } from 'react';

/**
 * A round picture with buttons to add, change or remove it.
 * Shows the initials on a colored circle until a picture is added.
 */
export default function PicturePicker({
  value,
  initials,
  color,
  label,
  onPick,
}: {
  value?: string;
  initials: string;
  color: string;
  /** What the picture is, e.g. "profile picture" or "logo". */
  label: string;
  onPick: (file: File | null) => Promise<void>;
}) {
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const run = async (file: File | null) => {
    setError('');
    setBusy(true);
    try {
      await onPick(file);
    } catch (e) {
      setError(e instanceof Error ? e.message : "That didn't work. Try again.");
    } finally {
      setBusy(false);
      if (input.current) input.current.value = '';
    }
  };

  return (
    <div className="stack" style={{ gap: 8 }}>
      <div className="row" style={{ gap: 14, alignItems: 'center' }}>
        <button
          type="button"
          onClick={() => input.current?.click()}
          disabled={busy}
          aria-label={value ? `Change your ${label}` : `Add a ${label}`}
          style={{ padding: 0, border: 0, background: 'none', borderRadius: '50%', position: 'relative', flex: 'none' }}
        >
          {value ? (
            <img src={value} alt="" style={{ width: 72, height: 72, borderRadius: '50%', objectFit: 'cover', display: 'block', border: '1px solid var(--line)' }} />
          ) : (
            <span className="avatar" style={{ width: 72, height: 72, background: color, fontSize: 26 }}>{initials}</span>
          )}
          {busy && (
            <span style={{ position: 'absolute', inset: 0, borderRadius: '50%', display: 'grid', placeItems: 'center', background: 'rgba(255,255,255,.75)', fontSize: 12, fontWeight: 600 }}>
              Uploading…
            </span>
          )}
        </button>
        <div className="stack" style={{ gap: 6 }}>
          <button type="button" className="btn quiet" disabled={busy} onClick={() => input.current?.click()}>
            {value ? `Change ${label}` : `Add a ${label}`}
          </button>
          {value && (
            <button type="button" className="link-btn" style={{ alignSelf: 'flex-start', padding: 0 }} disabled={busy} onClick={() => run(null)}>
              Remove
            </button>
          )}
        </div>
      </div>
      <input ref={input} type="file" accept="image/jpeg,image/png,image/webp,image/heic,image/heif" hidden onChange={(e) => e.target.files?.[0] && run(e.target.files[0])} />
      {error && <div role="alert" className="info" style={{ background: 'var(--danger-bg)', color: 'var(--danger)' }}>{error}</div>}
    </div>
  );
}
