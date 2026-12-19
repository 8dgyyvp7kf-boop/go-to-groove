import type { ReactNode } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { StoreProvider, useStore } from './state/store';
import Discover from './screens/Discover';
import EventDetail from './screens/EventDetail';
import Filters from './screens/Filters';
import FriendList from './screens/FriendList';
import Friends from './screens/Friends';
import MapView from './screens/MapView';
import Onboarding from './screens/Onboarding';
import OrgCreateEvent from './screens/OrgCreateEvent';
import OrgDashboard from './screens/OrgDashboard';
import OrgSignup from './screens/OrgSignup';
import Saved from './screens/Saved';

/** People see the genre picker once, before anything else. */
function NeedsOnboarding({ children }: { children: ReactNode }) {
  const { state } = useStore();
  return state.onboarded ? <>{children}</> : <Navigate to="/welcome" replace />;
}

export default function App() {
  return (
    <StoreProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/welcome" element={<Onboarding />} />
          <Route path="/" element={<NeedsOnboarding><Discover /></NeedsOnboarding>} />
          <Route path="/filters" element={<Filters />} />
          <Route path="/map" element={<NeedsOnboarding><MapView /></NeedsOnboarding>} />
          <Route path="/event/:key" element={<EventDetail />} />
          <Route path="/saved" element={<Saved />} />
          <Route path="/friends" element={<Friends />} />
          <Route path="/friends/:id" element={<FriendList />} />
          <Route path="/org" element={<OrgDashboard />} />
          <Route path="/org/signup" element={<OrgSignup />} />
          <Route path="/org/new" element={<OrgCreateEvent />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </StoreProvider>
  );
}
