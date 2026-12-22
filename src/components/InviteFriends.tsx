import { useState } from 'react';
import { config } from '../lib/config';
import { People } from './Icons';

type PickedContact = { name?: string[]; tel?: string[] };
type ContactsApi = { select: (props: string[], opts: { multiple: boolean }) => Promise<PickedContact[]> };

/** Contact Picker: only some Android browsers have it. iPhones never let websites read contacts. */
const contactsApi = (): ContactsApi | null => {
  const c = (navigator as unknown as { contacts?: ContactsApi }).contacts;
  return c && typeof c.select === 'function' ? c : null;
};

/** Invite friends with your personal link: from your contacts, by text, email or a copied link. */
export default function InviteFriends({ handle }: { handle?: string }) {
  const [note, setNote] = useState('');
  const url = handle ? `${config.siteUrl}/add/${handle}` : config.siteUrl;
  const message = `Come find events near you with me on Go to Groove: ${url}`;
  const smsTo = (numbers: string[]) => `sms:${numbers.join(',')}?&body=${encodeURIComponent(message)}`;

  const fromContacts = async () => {
    setNote('');
    const api = contactsApi();
    try {
      if (api) {
        const picked = await api.select(['name', 'tel'], { multiple: true });
        const numbers = picked.map((p) => p.tel?.[0]).filter((n): n is string => Boolean(n)).map((n) => n.replace(/[^\d+]/g, ''));
        if (numbers.length) window.location.href = smsTo(numbers);
        return;
      }
      if (navigator.share) {
        await navigator.share({ title: 'Go to Groove', text: 'Come find events near you with me on Go to Groove', url });
        return;
      }
      await navigator.clipboard?.writeText(url);
      setNote('Invite link copied. Paste it into a message to your friends.');
    } catch {
      // The person closed the picker or share sheet: nothing to do.
    }
  };
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(url);
      setNote('Invite link copied.');
    } catch {
      setNote(url);
    }
  };

  return (
    <div className="card stack" style={{ gap: 12 }}>
      <div className="stack" style={{ gap: 4 }}>
        <span style={{ fontSize: 17, fontWeight: 700 }}>Invite friends</span>
        <span className="small" style={{ lineHeight: 1.5 }}>
          Send your personal link. When a friend opens it and signs in, they send you a friend request.
        </span>
      </div>
      <button type="button" className="btn primary big" style={{ gap: 8 }} onClick={fromContacts}>
        <People size={20} /> Invite from your contacts
      </button>
      <div className="grid3">
        <a className="btn" href={smsTo([])} style={{ textDecoration: 'none' }}>Text</a>
        <a className="btn" href={`mailto:?subject=${encodeURIComponent('Join me on Go to Groove')}&body=${encodeURIComponent(message)}`} style={{ textDecoration: 'none' }}>Email</a>
        <button type="button" className="btn" onClick={copy}>Copy link</button>
      </div>
      {note && <span className="small" role="status" style={{ wordBreak: 'break-all' }}>{note}</span>}
    </div>
  );
}
