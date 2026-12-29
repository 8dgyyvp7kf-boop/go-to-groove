// For people who came to list their events rather than find one: a prominent way straight to posting.
import { Link } from 'react-router-dom';
import { useStore } from '../state/store';
import { Plus } from './Icons';

export function usePostEventPath(): string {
  const store = useStore();
  return store.organizer || store.state.organizerSignedUp ? '/org/new' : '/org/signup';
}

export default function PostEventCard() {
  const path = usePostEventPath();
  return (
    <div className="post-card">
      <div className="stack" style={{ gap: 2 }}>
        <span style={{ fontWeight: 700, fontSize: 17 }}>Here to post an event?</span>
        <span className="small">Venues, artists and promoters list events for free.</span>
      </div>
      <Link to={path} className="btn primary big" style={{ textDecoration: 'none', gap: 8 }}>
        <Plus size={20} /> Post an event
      </Link>
    </div>
  );
}
