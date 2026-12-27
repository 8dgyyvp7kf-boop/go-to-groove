// "Is this your event?" on listings nobody has claimed yet: a prominent invitation for the venue, artist or
// promoter to take over their listings, free and instantly.
import { Link } from 'react-router-dom';
import { useOrganizerCard } from './HostedBy';

export default function ClaimCard({ organizerId, eventKey }: { organizerId: string; eventKey: string }) {
  const org = useOrganizerCard(organizerId);
  if (!org || org.claimed) return null;
  return (
    <div className="claim-card">
      <span className="claim-card-title">Is this your event?</span>
      <span>
        Are you <strong>{org.name}</strong>? Claim your listings for free to edit them, add photos and post more events. It takes a minute.
      </span>
      <Link className="btn primary big" style={{ textDecoration: 'none' }} to={`/claim-event/${organizerId}?from=${encodeURIComponent(eventKey)}`}>
        Claim this event
      </Link>
    </div>
  );
}
