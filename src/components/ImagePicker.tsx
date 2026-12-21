import { useRef, useState } from 'react';
import { useStore } from '../state/store';

/** The event's one main image: pick, preview, change or remove. */
export default function ImagePicker({ value, onChange, onBusy }: { value?: string; onChange: (url: string | undefined) => void; onBusy?: (busy: boolean) => void }) {
  const store = useStore();
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const pick = async (file: File | undefined) => {
    if (!file) return;
    setError('');
    setBusy(true);
    onBusy?.(true);
    try {
      onChange(await store.uploadEventImage(file));
    } catch (e) {
      setError(e instanceof Error ? e.message : "That image didn't upload. Try again.");
    } finally {
      setBusy(false);
      onBusy?.(false);
      if (input.current) input.current.value = '';
    }
  };

  return (
    <div className="stack" style={{ gap: 8 }}>
      <span className="label">Main image</span>
      <button
        type="button"
        onClick={() => input.current?.click()}
        disabled={busy}
        aria-label={value ? 'Change the main image' : 'Add a main image'}
        style={{
          position: 'relative', width: '100%', aspectRatio: '16 / 9', borderRadius: 14, overflow: 'hidden', padding: 0, cursor: 'pointer',
          border: value ? '1px solid var(--line)' : '2px dashed var(--line)', background: 'var(--well)', color: 'inherit', font: 'inherit',
        }}
      >
        {value ? (
          <img src={value} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }} />
        ) : (
          <span className="stack" style={{ gap: 4, alignItems: 'center', justifyContent: 'center', height: '100%' }}>
            <span style={{ fontWeight: 600 }}>{busy ? 'Uploading…' : 'Add a photo or poster'}</span>
            <span className="small">JPG, PNG or WebP · wide images look best</span>
          </span>
        )}
        {value && busy && (
          <span style={{ position: 'absolute', inset: 0, display: 'grid', placeItems: 'center', background: 'rgba(255,255,255,.7)', fontWeight: 600 }}>Uploading…</span>
        )}
      </button>
      {value && (
        <div className="row" style={{ gap: 8 }}>
          <button type="button" className="btn quiet" disabled={busy} onClick={() => input.current?.click()}>Change image</button>
          <button type="button" className="btn quiet" disabled={busy} onClick={() => onChange(undefined)}>Remove</button>
        </div>
      )}
      <span className="small">One image per event. Only use a photo you took or have permission to use.</span>
      <input ref={input} type="file" accept="image/jpeg,image/png,image/webp,image/heic,image/heif" hidden onChange={(e) => pick(e.target.files?.[0])} />
      {error && <div role="alert" className="info" style={{ background: 'var(--danger-bg)', color: 'var(--danger)' }}>{error}</div>}
    </div>
  );
}
