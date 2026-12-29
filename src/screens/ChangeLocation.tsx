import { useNavigate } from 'react-router-dom';
import { BottomNav, useGoBack } from '../components/ui';
import { useStore } from '../state/store';
import LocationPicker from '../components/LocationPicker';
import { Back, Pin } from '../components/Icons';
import { LA_AREAS } from '../data/losAngeles';

export default function ChangeLocation() {
  const navigate = useNavigate();
  const goBack = useGoBack();
  const { mode, state, setLocation } = useStore();
  const current = state.location?.label ?? LA_AREAS[0].label;
  return (
    <div className="screen">
      <main className="scroll">
        <button type="button" className="icon-btn" aria-label="Back" style={{ marginLeft: -10 }} onClick={goBack}>
          <Back />
        </button>
        {mode === 'demo' ? (
          <div className="stack" style={{ gap: 12 }}>
            <h2 style={{ fontSize: 22 }}>Search from</h2>
            <p className="muted" style={{ margin: 0, lineHeight: 1.5 }}>This preview shows real events in Los Angeles. Pick the area you want them measured from.</p>
            <ul className="stack" style={{ listStyle: 'none', margin: 0, padding: 0, gap: 6 }} aria-label="Areas">
              {LA_AREAS.map((a) => (
                <li key={a.label}>
                  <button
                    type="button"
                    className={`btn ${a.label === current ? 'primary' : 'quiet'}`}
                    style={{ width: '100%', justifyContent: 'flex-start' }}
                    aria-pressed={a.label === current}
                    onClick={() => {
                      setLocation(a);
                      navigate('/');
                    }}
                  >
                    <Pin size={16} /> {a.label}
                  </button>
                </li>
              ))}
            </ul>
          </div>
        ) : (
          <LocationPicker onDone={() => navigate('/')} />
        )}
      </main>
      <BottomNav />
    </div>
  );
}
