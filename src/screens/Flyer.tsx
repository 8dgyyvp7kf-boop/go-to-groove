// A printable flyer for one date of an event, with a QR code that opens the event page.
// Print it, save it as a PDF from the print window, or download just the QR code.
import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import QRCode from 'qrcode';
import { useStore } from '../state/store';
import { config } from '../lib/config';
import { formatLong, formatTime } from '../lib/dates';
import { Back } from '../components/Icons';
import { Empty } from '../components/ui';
import EventImage from '../components/EventImage';

export default function Flyer() {
  const { key = '' } = useParams();
  const store = useStore();
  const navigate = useNavigate();
  const decoded = decodeURIComponent(key);
  const o = store.occurrence(decoded);
  const url = `${config.siteUrl}/event/${decoded}`;
  const [svg, setSvg] = useState('');
  const [png, setPng] = useState('');

  useEffect(() => store.ensureEvent(decoded), [decoded, store.ensureEvent]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    QRCode.toString(url, { type: 'svg', margin: 1, errorCorrectionLevel: 'M', color: { dark: '#111111', light: '#ffffff' } }).then(setSvg);
    QRCode.toDataURL(url, { width: 1000, margin: 2, errorCorrectionLevel: 'M' }).then(setPng);
  }, [url]);

  if (!o) {
    return (
      <div className="screen">
        <main className="scroll">
          <button type="button" className="icon-btn" aria-label="Back" onClick={() => navigate(-1)}>
            <Back />
          </button>
          <Empty>{store.loading ? 'Loading…' : "This event isn't listed any more."}</Empty>
        </main>
      </div>
    );
  }

  const s = o.series;
  const when = `${formatLong(o.date)} · ${formatTime(s.startTime)}${s.endTime ? ` to ${formatTime(s.endTime)}` : ''}`;
  const price = s.free ? 'Free!' : s.price;
  const fileName = `${s.title.replace(/[^\w]+/g, '-').replace(/^-|-$/g, '').toLowerCase() || 'event'}-qr.png`;

  return (
    <div className="flyer-page">
      <div className="flyer-tools no-print">
        <button type="button" className="icon-btn" aria-label="Back" onClick={() => navigate(-1)}>
          <Back />
        </button>
        <button type="button" className="btn primary" onClick={() => window.print()}>Print or save as PDF</button>
        {png && (
          <a className="btn" href={png} download={fileName}>
            Download QR code
          </a>
        )}
      </div>

      <article className="flyer">
        <EventImage series={s} className="flyer-image" style={{ width: '100%', height: 280 }} />
        <div className="flyer-body">
          <h1>{s.title}</h1>
          <p className="flyer-when">{when}</p>
          <p className="flyer-where">
            <strong>{o.venue.name}</strong>
            <br />
            {o.venue.address}
          </p>
          {price && <p className="flyer-price">{price}</p>}
          <div className="flyer-qr">
            {svg ? <div className="flyer-qr-code" role="img" aria-label="QR code for this event" dangerouslySetInnerHTML={{ __html: svg }} /> : null}
            <div>
              <strong>Scan for details, tickets and directions</strong>
              <span>{url.replace(/^https?:\/\//, '').split('/')[0]}</span>
            </div>
          </div>
        </div>
        <footer className="flyer-foot">Find more events near you on Go to Groove</footer>
      </article>
    </div>
  );
}
