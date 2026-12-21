import { useNavigate } from 'react-router-dom';
import { useStore } from '../state/store';
import LocationPicker from '../components/LocationPicker';
import { Back } from '../components/Icons';

export default function ChangeLocation() {
  const navigate = useNavigate();
  const { mode } = useStore();
  return (
    <div className="screen">
      <main className="scroll">
        <button type="button" className="icon-btn" aria-label="Back" style={{ marginLeft: -10 }} onClick={() => navigate(-1)}>
          <Back />
        </button>
        {mode === 'demo' ? (
          <p className="muted">Sample events are placed around you wherever you are. Real locations work once the app is connected to its database.</p>
        ) : (
          <LocationPicker onDone={() => navigate('/')} />
        )}
      </main>
    </div>
  );
}
