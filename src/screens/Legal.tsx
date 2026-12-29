import { BottomNav, useGoBack } from '../components/ui';
// DRAFTS. Have a lawyer review both before launch; laws differ by country and state.
// Placeholders in [BRACKETS] come from VITE_COMPANY_NAME and VITE_CONTACT_EMAIL, or need filling in.
import type { ReactNode } from 'react';
import { config } from '../lib/config';
import { Back } from '../components/Icons';

const UPDATED = 'December 26, 2026';

function Page({ title, children }: { title: string; children: ReactNode }) {
  const goBack = useGoBack();
  return (
    <div className="screen">
      <main className="scroll legal" style={{ gap: 14 }}>
        <button type="button" className="icon-btn" aria-label="Back" style={{ marginLeft: -10 }} onClick={goBack}>
          <Back />
        </button>
        <h1>{title}</h1>
        <p className="small">Last updated {UPDATED}</p>
        {children}
      </main>
      <BottomNav />
    </div>
  );
}

export function Privacy() {
  const { companyName: co, contactEmail: email } = config;
  return (
    <Page title="Privacy Policy">
      <p>{co} ("we") runs Go to Groove, an app for finding events near you. This policy explains what we collect, why, and the choices you have.</p>
      <h2>What we collect</h2>
      <ul>
        <li><strong>Account details:</strong> your email address, and the name, username and Instagram username you choose to add.</li>
        <li><strong>Your choices in the app:</strong> genres and event types you like, events you save as Going or Interested, reminders, and your sharing setting.</li>
        <li><strong>Friends:</strong> who you send requests to and who you're friends with. We also keep the times of your most recent friend searches to prevent misuse, but not what you searched for.</li>
        <li><strong>Location:</strong> when you use your current location, your device sends it to our servers to find nearby events. We don't store it with your account or share it with friends. The place you searched from is kept only on your device.</li>
        <li><strong>Organizer details:</strong> if you list events, your organizer name, website, venues and listings, and what you tell us to verify you.</li>
        <li><strong>Reports:</strong> if you report a listing or person, what you reported and why.</li>
      </ul>
      <h2>How we use it</h2>
      <p>To show events near you, save your plans, let your friends see what you share with them, send the reminders you ask for, check organizers, keep the app safe, and answer you when you contact us. We don't sell your personal information and we don't show ads based on it.</p>
      <h2>Who can see what</h2>
      <p>Your saved events are visible only to you, or to friends you've accepted if you choose "Friends". Events you hide are never shown to friends. Organizer listings are public.</p>
      <p>Signed-in members can find you by your name, your full email address or your Instagram username, and see your name, username and picture. Someone who searches for your email or Instagram username learns that it belongs to your profile, but we never show your email address. Turn this off in Account → Privacy; people who know your exact username can still find you. Friends, and people with a friend request between you, can also see the genres you like and your Instagram username.</p>
      <h2>Services we use</h2>
      <ul>
        <li>Supabase, to store accounts and app data and send sign-in emails.</li>
        <li>OpenFreeMap, for maps, and Photon by komoot, for place search. Map views, place searches and, when you use your current location, your position (to name your area) are sent to them, but not who you are.</li>
        <li>Ticketmaster, as a source of public event listings. We don't send them your personal information.</li>
        <li>Apple and Google, if you use the phone apps, under their own policies.</li>
      </ul>
      <h2>Keeping and deleting your data</h2>
      <p>We keep your data while you have an account. You can delete your account at any time in Account → Delete account; this deletes your profile, saved events, friendships and organizer listings. Any backups are deleted within 30 days.</p>
      <h2>Your rights</h2>
      <p>Depending on where you live, you may have the right to see, correct, export or delete your data, and to object to how we use it. Email {email} and we'll respond within 30 days.</p>
      <h2>Children</h2>
      <p>Go to Groove is not for children under 13 (or the minimum age in your country). We don't knowingly collect their data.</p>
      <h2>Changes</h2>
      <p>If we change this policy we'll update the date above, and tell you in the app if the change is significant.</p>
      <h2>Contact</h2>
      <p>{co} · {email} · {config.companyPhone} · 3612 Pacific Ave, Marina del Rey, CA 90292</p>
    </Page>
  );
}

export function Terms() {
  const { companyName: co, contactEmail: email } = config;
  return (
    <Page title="Terms of Use">
      <p>These terms are an agreement between you and {co} about using Go to Groove. By using the app you agree to them.</p>
      <h2>Using Go to Groove</h2>
      <p>You must be at least 13 to use the app. Keep your account to yourself, and tell us if you think someone else is using it.</p>
      <h2>Events are listed by others</h2>
      <p>Organizers and partners list events. We don't run them and can't promise their details are right. Check with the organizer before you go. Tickets are sold by the organizer or ticket seller, under their terms, not ours.</p>
      <h2>Rules for everyone</h2>
      <ul>
        <li>No fake, misleading, illegal or unsafe listings.</li>
        <li>Only list events you run or are allowed to promote.</li>
        <li>No harassment, spam, or attempts to get around blocks or privacy settings.</li>
        <li>Don't copy the app's listings in bulk or interfere with how it works.</li>
      </ul>
      <p>We may remove listings or close accounts that break these rules. You can report a listing on its page, and block anyone from their profile.</p>
      <h2>Organizers</h2>
      <p>You keep ownership of what you post, and you give us permission to show it in the app, on our website and in promotion of the app. You're responsible for your listings being accurate and lawful.</p>
      <h2>No warranty</h2>
      <p>The app is provided as is. As far as the law allows, we're not liable for events, for losses from relying on listings, or for indirect damages. Nothing here limits rights you have by law that can't be limited.</p>
      <h2>Changes and ending</h2>
      <p>We may update these terms and will tell you about significant changes. You can stop using the app and delete your account at any time.</p>
      <h2>Law</h2>
      <p>These terms are governed by the laws of the State of California, USA.</p>
      <h2>Contact</h2>
      <p>{co} · {email} · {config.companyPhone}</p>
    </Page>
  );
}
