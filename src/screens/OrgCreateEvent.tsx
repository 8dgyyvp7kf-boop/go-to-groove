import { useEffect, useRef, useState } from 'react';
import { Navigate, useNavigate, useParams } from 'react-router-dom';
import { useStore } from '../state/store';
import { ART_CATEGORIES, CATEGORIES, FITNESS_CATEGORIES, GENRES, MAX_TYPE_TAGS, MAX_VENUE_TAGS, VENUE_TYPES, categoryInfo } from '../data/catalog';
import VenueForm from '../components/VenueForm';
import ImagePicker from '../components/ImagePicker';
import { addDays, formatMonthDay, today, weekday, WEEKDAY_LONG } from '../lib/dates';
import { withHttps } from '../lib/url';
import { describeRecurrence } from '../lib/recurrence';
import { Chip, Segmented } from '../components/ui';
import { roleLabel } from '../components/HostedBy';
import { Close, Repeat } from '../components/Icons';
import type { Category, EventSeries, Freq, Recurrence } from '../types';

/** The organizer's type as one of the three choices. */
const roleId = (role: string): 'venue' | 'artist' | 'promoter' => {
  const l = roleLabel(role);
  return l === 'event promoter' ? 'promoter' : l;
};

type RepeatChoice = 'none' | Freq | 'multi';
type EndChoice = 'never' | 'date' | 'count';
const UNIT: Record<Freq, string> = { daily: 'day', weekly: 'week', yearly: 'year' };

/** Venue-type buttons in the Where section, apart from the event types under Tags. */
const VENUE_TAG_OPTIONS = VENUE_TYPES;

export default function OrgCreateEvent() {
  const store = useStore();
  const navigate = useNavigate();
  const { id } = useParams();
  const t = today();
  // Editing an existing listing starts from its saved details.
  const ex = id ? store.myEvents.find((e) => e.id === id) : undefined;
  const r = ex?.recurrence;

  const [title, setTitle] = useState(ex?.title ?? '');
  const [genres, setGenres] = useState<string[]>(ex?.genres ?? []);
  // Event types, in the order picked. The first is the event's main type.
  const [types, setTypes] = useState<Category[]>(ex ? [ex.category, ...(ex.extraTypes ?? []).filter((c) => c !== ex.category)] : []);
  const [venueTags, setVenueTags] = useState<string[]>(ex?.venueTags ?? []);
  const typeCount = genres.length + types.length;
  const venueCount = venueTags.length;
  /** Adds or removes one tag, keeping to the limit for its kind. */
  const toggle = <T,>(list: T[], set: (v: T[]) => void, v: T, full: boolean) => {
    if (list.includes(v)) set(list.filter((x) => x !== v));
    else if (!full) set([...list, v]);
  };
  const [venueId, setVenueId] = useState(ex?.venueId ?? store.myVenues[0]?.id ?? '');
  // A chosen venue starts with its own type picked; choosing another venue switches to its type.
  const firstVenue = useRef(true);
  useEffect(() => {
    const v = store.myVenues.find((x) => x.id === venueId);
    const keep = firstVenue.current && venueTags.length > 0; // an edited event keeps its saved venue types
    firstVenue.current = false;
    if (v && !keep) setVenueTags([v.type]);
  }, [venueId]);
  const [addingVenue, setAddingVenue] = useState(store.myVenues.length === 0);
  const [editingVenue, setEditingVenue] = useState(false);
  const [visibility, setVisibility] = useState<'public' | 'private'>(ex?.visibility ?? 'public');
  const [password, setPassword] = useState('');
  const [hasPassword, setHasPassword] = useState(false);
  useEffect(() => {
    if (ex?.visibility === 'private') store.eventHasPassword(ex.id).then(setHasPassword).catch(() => {});
  }, [ex?.id]); // eslint-disable-line react-hooks/exhaustive-deps
  const [date, setDate] = useState(ex?.start ?? t);
  const [startTime, setStartTime] = useState(ex?.startTime ?? '20:00');
  const [endTime, setEndTime] = useState(ex?.endTime ?? '23:00');
  const [repeat, setRepeat] = useState<RepeatChoice>(r ? r.freq : ex?.extraDates?.length ? 'multi' : 'none');
  const [interval, setInterval] = useState(r?.interval ?? 1);
  const [weekdays, setWeekdays] = useState<number[]>(r?.weekdays ?? [weekday(ex?.start ?? t)]);
  const [skipWeekends, setSkipWeekends] = useState(r?.skipWeekends ?? false);
  const [ends, setEnds] = useState<EndChoice>(r?.ends.kind ?? 'never');
  const [until, setUntil] = useState(r?.ends.kind === 'date' ? r.ends.date : addDays(t, 90));
  const [times, setTimes] = useState(r?.ends.kind === 'count' ? r.ends.count : 10);
  const [extraDates, setExtraDates] = useState<string[]>(ex?.extraDates ?? []);
  const [free, setFree] = useState(ex?.free ?? false);
  const [price, setPrice] = useState(ex?.price ?? '');
  const [ticketUrl, setTicketUrl] = useState(ex?.ticketUrl ?? '');
  const [ages, setAges] = useState(ex?.ages ?? 'All ages');
  const [description, setDescription] = useState(ex?.description ?? '');
  const [imageUrl, setImageUrl] = useState<string | undefined>(ex?.imageUrl);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  if (!store.organizer) return <Navigate to="/org/signup" replace />;
  if (id && !ex) return <Navigate to="/org" replace />;

  const recurring = repeat === 'daily' || repeat === 'weekly' || repeat === 'yearly';
  const rule: Recurrence | undefined = recurring
    ? {
        freq: repeat,
        interval,
        weekdays: repeat === 'weekly' ? weekdays : undefined,
        skipWeekends: repeat === 'daily' ? skipWeekends : undefined,
        ends: ends === 'date' ? { kind: 'date', date: until } : ends === 'count' ? { kind: 'count', count: times } : { kind: 'never' },
      }
    : undefined;

  const venueTypePicker = (
    <div className="stack" style={{ gap: 8 }}>
      <div className="between" style={{ alignItems: 'center' }}>
        <span className="label">Type of venue · pick up to {MAX_VENUE_TAGS}</span>
        <span className={`tag-count${venueCount >= MAX_VENUE_TAGS ? ' full' : ''}`}>{venueCount} of {MAX_VENUE_TAGS}</span>
      </div>
      <div className="chips">
        {VENUE_TAG_OPTIONS.map((v) => {
          const on = venueTags.includes(v);
          const full = venueCount >= MAX_VENUE_TAGS;
          return (
            <Chip key={v} on={on} disabled={!on && full} onClick={() => toggle(venueTags, setVenueTags, v, full)}>
              {v}
            </Chip>
          );
        })}
      </div>
      {venueTags.includes('Private residence') && (
        <div className="info" role="note">
          The address is shown to everyone on your event page and map. Only list a home you're comfortable sharing publicly, or use a nearby meeting point.
        </div>
      )}
    </div>
  );

  const save = async (status: 'live' | 'draft') => {
    setError('');
    const ticketLink = withHttps(ticketUrl);
    setTicketUrl(ticketLink);
    if (uploading) return setError('Wait for the image to finish uploading.');
    if (!venueId || addingVenue) return setError('Choose where the event is, or finish adding the venue.');
    if (editingVenue) return setError('Save or cancel your venue changes first.');
    if (visibility === 'private' && password && password.length < 4) return setError('Use a password of at least 4 characters.');
    if (status === 'live' && visibility === 'private' && !password && !hasPassword) return setError('Set a password for your private event.');
    if (status === 'live') {
      if (!title.trim()) return setError('Add an event name.');
      if (!types.length) return setError('Pick at least one event type under Tags.');
      if (!imageUrl) return setError('Add a photo or poster. Every listing needs an image.');
      if (repeat === 'weekly' && weekdays.length === 0) return setError('Pick at least one day of the week.');
      if (recurring && ends === 'date' && until < date) return setError('The last date is before the first one.');
      if (ticketLink && !/^https?:\/\/\S+\.\S+/.test(ticketLink)) return setError('Check the ticket link. It should look like www.yourvenue.com/tickets');
    }
    const series: EventSeries = {
      id: ex?.id ?? 'new',
      title: title.trim() || 'Untitled event',
      // Drafts may not have a type yet; they get one before going live.
      category: types[0] ?? 'community',
      genres,
      extraTypes: types.slice(1),
      venueTags,
      venueId,
      start: date,
      startTime,
      endTime: endTime || undefined,
      recurrence: rule,
      extraDates: repeat === 'multi' ? extraDates.filter(Boolean) : undefined,
      cancelledDates: ex?.cancelledDates,
      free,
      price: free ? undefined : price || undefined,
      ages,
      ticketUrl: ticketLink || undefined,
      description: description.trim(),
      imageUrl,
      organizerId: store.organizer!.id,
      status,
    };
    setBusy(true);
    try {
      const saved = await store.saveEvent(
        // Sent only when private, or when a private event is made public again.
        { ...series, visibility: visibility === 'private' ? 'private' : ex?.visibility === 'private' ? 'public' : undefined },
        !ex,
      );
      if (visibility === 'private' && password) await store.setEventPassword(saved.id, password);
      if (visibility === 'public' && ex?.visibility === 'private') await store.setEventPassword(saved.id, null);
      navigate('/org');
    } catch (e) {
      setError(e instanceof Error ? e.message : "That didn't save. Try again.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="screen">
      <div className="between" style={{ flex: 'none', height: 64, padding: '0 12px', alignItems: 'center', borderBottom: '1px solid var(--line)' }}>
        <button type="button" className="icon-btn" aria-label="Close" onClick={() => navigate('/org')}>
          <Close />
        </button>
        <h1 style={{ fontSize: 20 }}>{ex ? 'Edit event' : 'New event'}</h1>
        <button type="button" className="link-btn" style={{ textDecoration: 'none' }} disabled={busy} onClick={() => save('draft')}>
          Save draft
        </button>
      </div>
      <main className="scroll" style={{ gap: 26, paddingTop: 20 }}>
        <section className="stack" style={{ gap: 8 }}>
          <span className="label">You're posting as a…</span>
          <Segmented
            label="You're posting as a"
            value={roleId(store.organizer.role)}
            onChange={(r) => store.setOrganizerRole(r).catch(() => {})}
            options={[['venue', 'Venue'], ['artist', 'Artist'], ['promoter', 'Event promoter']]}
          />
          <span className="small">Your events say "Added by the {roleLabel(store.organizer.role)}".</span>
        </section>
        <section className="stack" style={{ gap: 14 }}>
          <h2>The basics</h2>
          <label className="lbl">
            Event name
            <input className="field" value={title} onChange={(e) => setTitle(e.target.value)} />
          </label>
          <ImagePicker value={imageUrl} onChange={setImageUrl} onBusy={setUploading} />
          <div className="stack" style={{ gap: 10 }}>
            <div className="tag-counter" role="status" aria-live="polite">
              <b>Tags</b>
              <span className={`tag-count${typeCount >= MAX_TYPE_TAGS ? ' full' : ''}`}>
                {typeCount} of {MAX_TYPE_TAGS} chosen
              </span>
            </div>
            <span className="small">
              Help people find your event. Pick up to {MAX_TYPE_TAGS} from music, art and event types, with at least one art or event type. Your first art or event type is the main one.
            </span>
            {(
              [
                ['Music', GENRES.map((g) => [g, g] as const), genres, setGenres],
                ['Fitness & wellness', FITNESS_CATEGORIES.map((c) => [c, categoryInfo(c).single] as const), types, setTypes],
                ['Art', ART_CATEGORIES.map((c) => [c, categoryInfo(c).single] as const), types, setTypes],
                ['Event type', CATEGORIES.filter((c) => !ART_CATEGORIES.includes(c.id) && !FITNESS_CATEGORIES.includes(c.id)).map((c) => [c.id, c.single] as const), types, setTypes],
              ] as [string, (readonly [string, string])[], string[], (v: string[]) => void][]
            ).map(([group, options, list, set]) => (
              <div key={group} className="stack" style={{ gap: 6 }}>
                <span className="overline">
                  {group}
                </span>
                <div className="chips">
                  {/* Free! is the same as the "Free event" switch under Tickets, and doesn't count toward the limit. */}
                  {group === 'Event type' && (
                    <Chip on={free} onClick={() => setFree(!free)}>
                      Free!
                    </Chip>
                  )}
                  {options.map(([id, label]) => {
                    const on = list.includes(id);
                    const full = typeCount >= MAX_TYPE_TAGS;
                    return (
                      <Chip key={id} on={on} disabled={!on && full} onClick={() => toggle(list, set, id, full)}>
                        {label}
                      </Chip>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        </section>

        <section className="stack" style={{ gap: 10 }}>
          <h2 id="who-sees">Who can see it</h2>
          <div className="chips" role="radiogroup" aria-labelledby="who-sees">
            <Chip role="radio" on={visibility === 'public'} onClick={() => setVisibility('public')}>Public</Chip>
            <Chip role="radio" on={visibility === 'private'} onClick={() => setVisibility('private')}>Private</Chip>
          </div>
          {visibility === 'public' ? (
            <span className="small">Anyone can find it in search and on the map.</span>
          ) : (
            <>
              <span className="small">
                It won't show in search or on the map. Share the event's link and its password with the people you invite.
              </span>
              <label className="lbl">
                {hasPassword ? 'New password (leave empty to keep the current one)' : 'Password'}
                <input className="field" type="text" autoComplete="off" value={password} placeholder={hasPassword ? 'A password is set' : 'At least 4 characters'} onChange={(e) => setPassword(e.target.value)} />
              </label>
            </>
          )}
        </section>

        <section className="stack">
          <h2>Where</h2>
          {store.myVenues.length > 0 && !addingVenue && !editingVenue && (
            <>
              <label className="lbl">
                Venue
                <select className="field" value={venueId} onChange={(e) => setVenueId(e.target.value)}>
                  {store.myVenues.map((v) => (
                    <option key={v.id} value={v.id}>{v.name} · {v.type}</option>
                  ))}
                </select>
              </label>
              {(() => {
                const v = store.venue(venueId);
                return v ? <span className="small">{v.address || 'No address yet'}</span> : null;
              })()}
              <div className="row" style={{ gap: 16, flexWrap: 'wrap' }}>
                {store.venue(venueId) && (
                  <button type="button" className="link-btn" onClick={() => setEditingVenue(true)}>Edit venue details</button>
                )}
                <button type="button" className="link-btn" onClick={() => { setAddingVenue(true); setVenueTags([]); }}>+ Add another venue</button>
              </div>
            </>
          )}
          {editingVenue && store.venue(venueId) && (
            <VenueForm
              key={`edit-${venueId}`}
              initial={store.venue(venueId)}
              typePicker={venueTypePicker}
              venueType={venueTags[0] ?? store.venue(venueId)!.type}
              onCancel={() => setEditingVenue(false)}
              onSaved={(v) => {
                setVenueId(v.id);
                setEditingVenue(false);
              }}
            />
          )}
          {!addingVenue && !editingVenue && venueTypePicker}
          {addingVenue && (
            <VenueForm
              typePicker={venueTypePicker}
              venueType={venueTags[0]}
              onSuggestedType={(t) => setVenueTags([t])}
              onCancel={
                store.myVenues.length
                  ? () => {
                      setAddingVenue(false);
                      const v = store.myVenues.find((x) => x.id === venueId);
                      if (v) setVenueTags([v.type]);
                    }
                  : undefined
              }
              onSaved={(v) => {
                setVenueId(v.id);
                setAddingVenue(false);
              }}
            />
          )}
        </section>

        <section className="stack" style={{ gap: 14 }}>
          <h2>When</h2>
          <label className="lbl">
            {recurring ? 'First date' : 'Date'}
            <input className="field" type="date" value={date} min={t} onChange={(e) => e.target.value && setDate(e.target.value)} />
          </label>
          <div className="grid2" style={{ gap: 10 }}>
            <label className="lbl">Starts<input className="field" type="time" value={startTime} onChange={(e) => setStartTime(e.target.value)} /></label>
            <label className="lbl">Ends<input className="field" type="time" value={endTime} onChange={(e) => setEndTime(e.target.value)} /></label>
          </div>
          <div className="stack" style={{ gap: 8 }}>
            <span className="label" id="repeats">Repeats</span>
            <div className="chips" role="radiogroup" aria-labelledby="repeats" style={{ gap: 6 }}>
              {([['none', 'Once'], ['daily', 'Daily'], ['weekly', 'Weekly'], ['yearly', 'Yearly'], ['multi', 'Several dates']] as [RepeatChoice, string][]).map(([id, label]) => (
                <Chip key={id} role="radio" on={repeat === id} onClick={() => { setRepeat(id); setInterval(1); }}>
                  {label}
                </Chip>
              ))}
            </div>

            {recurring && rule && (
              <div className="card stack" style={{ gap: 14, marginTop: 4 }}>
                <div className="between" style={{ alignItems: 'center' }}>
                  <span id="every" style={{ fontSize: 14, fontWeight: 600 }}>Every</span>
                  <div className="row" role="group" aria-labelledby="every" style={{ gap: 8 }}>
                    <button type="button" className="btn quiet" style={{ width: 44, minHeight: 44, padding: 0, fontSize: 20 }} aria-label="Fewer" onClick={() => setInterval(Math.max(1, interval - 1))}>−</button>
                    <span aria-live="polite" style={{ minWidth: 76, textAlign: 'center', fontWeight: 700 }}>
                      {interval} {UNIT[repeat]}{interval === 1 ? '' : 's'}
                    </span>
                    <button type="button" className="btn quiet" style={{ width: 44, minHeight: 44, padding: 0, fontSize: 20 }} aria-label="More" onClick={() => setInterval(Math.min(30, interval + 1))}>+</button>
                  </div>
                </div>
                {repeat === 'daily' && (
                  <label className="check-row" style={{ fontSize: 14 }}>
                    Skip weekends
                    <input type="checkbox" checked={skipWeekends} onChange={() => setSkipWeekends(!skipWeekends)} />
                  </label>
                )}
                {repeat === 'weekly' && (
                  <div className="stack" style={{ gap: 8 }}>
                    <span className="label">On these days</span>
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, minmax(0, 1fr))', gap: 4 }}>
                      {WEEKDAY_LONG.map((name, i) => {
                        const on = weekdays.includes(i);
                        return (
                          <button key={name} type="button" className={`chip${on ? ' on' : ''}`} style={{ padding: 0, borderRadius: 10, fontWeight: 600, fontSize: 13 }} aria-pressed={on} aria-label={name}
                            onClick={() => setWeekdays(on ? weekdays.filter((x) => x !== i) : [...weekdays, i])}>
                            {name[0]}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}
                {repeat === 'yearly' && (
                  <span style={{ fontSize: 14, color: 'var(--ink-2)' }}>
                    On <strong>{formatMonthDay(date)}</strong>, the first date above. Good for festivals, anniversaries and annual fundraisers.
                  </span>
                )}
                <div className="stack" style={{ gap: 8 }}>
                  <span className="label" id="ends">Ends</span>
                  <div className="chips" role="radiogroup" aria-labelledby="ends" style={{ gap: 6 }}>
                    {([['never', 'Never'], ['date', 'On a date'], ['count', 'After a number of times']] as [EndChoice, string][]).map(([id, label]) => (
                      <Chip key={id} role="radio" on={ends === id} onClick={() => setEnds(id)}>{label}</Chip>
                    ))}
                  </div>
                  {ends === 'date' && (
                    <label className="lbl">Last date<input className="field" type="date" value={until} min={date} onChange={(e) => e.target.value && setUntil(e.target.value)} /></label>
                  )}
                  {ends === 'count' && (
                    <label className="lbl">Number of times<input className="field" type="number" min={2} max={500} value={times} onChange={(e) => setTimes(Math.max(1, Number(e.target.value) || 1))} /></label>
                  )}
                </div>
                <div className="info row" style={{ alignItems: 'flex-start', gap: 8 }}>
                  <Repeat size={16} style={{ flex: 'none', marginTop: 2 }} />
                  <span>
                    <strong>{describeRecurrence(date, rule, startTime)}</strong>
                    <br />
                    Each date shows up in search on its own. You can cancel one date without changing the rest.
                  </span>
                </div>
              </div>
            )}

            {repeat === 'multi' && (
              <div className="stack">
                {extraDates.map((d, i) => (
                  <div key={i} className="row">
                    <label className="lbl" style={{ flex: 1 }}>
                      <span className="sr">Extra date {i + 1}</span>
                      <input className="field" type="date" value={d} min={t} onChange={(e) => setExtraDates(extraDates.map((x, j) => (j === i ? e.target.value : x)))} />
                    </label>
                    <button type="button" className="icon-btn" aria-label={`Remove date ${i + 1}`} onClick={() => setExtraDates(extraDates.filter((_, j) => j !== i))}>
                      <Close size={18} />
                    </button>
                  </div>
                ))}
                <button type="button" className="btn quiet" style={{ borderStyle: 'dashed', fontSize: 14 }} onClick={() => setExtraDates([...extraDates, addDays(extraDates.at(-1) ?? date, 1)])}>
                  + Add another date
                </button>
              </div>
            )}
          </div>
        </section>

        <section className="stack" style={{ gap: 14 }}>
          <h2>Tickets</h2>
          <label className="check-row">
            Free event
            <input type="checkbox" checked={free} onChange={() => setFree(!free)} />
          </label>
          {!free && <label className="lbl">Price<input className="field" value={price} placeholder="For example $15, or $10 to $20" onChange={(e) => setPrice(e.target.value)} /></label>}
          <label className="lbl">Ticket or RSVP link<input className="field" type="url" placeholder="www.yourvenue.com/tickets" value={ticketUrl} onChange={(e) => setTicketUrl(e.target.value)} onBlur={() => setTicketUrl(withHttps(ticketUrl))} /></label>
          <label className="lbl">
            Age limit
            <select className="field" value={ages} onChange={(e) => setAges(e.target.value)}>
              <option>All ages</option>
              <option>18+</option>
              <option>21+</option>
            </select>
          </label>
        </section>

        <section className="stack">
          <h2><label htmlFor="desc">Description</label></h2>
          <textarea id="desc" className="field" rows={5} placeholder="Who's playing, what to expect, dress code" maxLength={5000} value={description} onChange={(e) => setDescription(e.target.value)} />
        </section>
        {error && <div className="info" role="alert" style={{ background: 'var(--danger-bg)', color: 'var(--danger)' }}>{error}</div>}
      </main>
      <div className="footer">
        <button type="button" className="btn big" onClick={() => navigate('/org')}>Cancel</button>
        <button type="button" className="btn primary big" style={{ flex: 1.4 }} disabled={busy} onClick={() => save('live')}>
          {busy ? 'Saving…' : ex?.status === 'live' ? 'Save changes' : 'Publish event'}
        </button>
      </div>
    </div>
  );
}
