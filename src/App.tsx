import { lazy, Suspense, type ReactNode } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { StoreProvider, useStore } from './state/store';
import { useReminders } from './lib/reminders';
import Discover from './screens/Discover';
import EventDetail from './screens/EventDetail';
import Filters from './screens/Filters';
import FriendList from './screens/FriendList';
import Friends from './screens/Friends';
import Onboarding from './screens/Onboarding';
import Saved from './screens/Saved';
import SignIn from './screens/SignIn';
import Account from './screens/Account';
import AddFriend from './screens/AddFriend';
import Claim from './screens/Claim';
import ChangeLocation from './screens/ChangeLocation';
import { Privacy, Terms } from './screens/Legal';

// The map and organizer screens load on demand, so the first screen opens faster.
const MapView = lazy(() => import('./screens/MapView'));
const OrgDashboard = lazy(() => import('./screens/OrgDashboard'));
const OrgSignup = lazy(() => import('./screens/OrgSignup'));
const OrgCreateEvent = lazy(() => import('./screens/OrgCreateEvent'));
const Flyer = lazy(() => import('./screens/Flyer'));
const ClaimEvent = lazy(() => import('./screens/ClaimEvent'));

/** People see the genre picker once, before anything else. */
function NeedsOnboarding({ children }: { children: ReactNode }) {
  const { state } = useStore();
  return state.onboarded ? <>{children}</> : <Navigate to="/welcome" replace />;
}

function ErrorBanner() {
  const { error, clearError } = useStore();
  if (!error) return null;
  return (
    <div role="alert" className="error-banner">
      <span style={{ flex: 1 }}>{error}</span>
      <button type="button" className="link-btn" style={{ color: 'inherit' }} onClick={clearError}>Dismiss</button>
    </div>
  );
}

function Background() {
  useReminders();
  return null;
}

export default function App() {
  return (
    <StoreProvider>
      <BrowserRouter basename={import.meta.env.BASE_URL.replace(/\/$/, '')}>
        <Background />
        <ErrorBanner />
        <Suspense fallback={<div className="screen" aria-busy="true" />}>
          <Routes>
            <Route path="/welcome" element={<Onboarding />} />
            <Route path="/" element={<NeedsOnboarding><Discover /></NeedsOnboarding>} />
            <Route path="/filters" element={<Filters />} />
            <Route path="/map" element={<NeedsOnboarding><MapView /></NeedsOnboarding>} />
            <Route path="/event/:key" element={<EventDetail />} />
            <Route path="/flyer/:key" element={<Flyer />} />
            <Route path="/saved" element={<Saved />} />
            <Route path="/friends" element={<Friends />} />
            <Route path="/friends/:id" element={<FriendList />} />
            <Route path="/add/:handle" element={<AddFriend />} />
            <Route path="/claim/:code" element={<Claim />} />
            <Route path="/claim-event/:orgId" element={<ClaimEvent />} />
            <Route path="/signin" element={<SignIn />} />
            <Route path="/account" element={<Account />} />
            <Route path="/location" element={<ChangeLocation />} />
            <Route path="/privacy" element={<Privacy />} />
            <Route path="/terms" element={<Terms />} />
            <Route path="/org" element={<OrgDashboard />} />
            <Route path="/org/signup" element={<OrgSignup />} />
            <Route path="/org/new" element={<OrgCreateEvent />} />
            <Route path="/org/event/:id" element={<OrgCreateEvent />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </Suspense>
      </BrowserRouter>
    </StoreProvider>
  );
}
