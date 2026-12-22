// Settings that come from the build environment (.env files). See .env.example.
const env = import.meta.env;

export const config = {
  supabaseUrl: env.VITE_SUPABASE_URL ?? '',
  supabaseAnonKey: env.VITE_SUPABASE_ANON_KEY ?? '',
  maptilerKey: env.VITE_MAPTILER_KEY ?? '',
  /** The public web address, used in share and invite links. */
  siteUrl: (env.VITE_SITE_URL || (typeof location !== 'undefined' ? location.origin + env.BASE_URL : '')).replace(/\/$/, ''),
  contactEmail: env.VITE_CONTACT_EMAIL || 'rob@gotogroove.com',
  companyName: env.VITE_COMPANY_NAME || 'Go to Groove LLC',
  /** Public business phone, shown in the Privacy Policy, Terms and Contact us. */
  companyPhone: '(520) 990-0981',
};

/** With a database configured the app uses real events and accounts. Without one it runs on sample data. */
export const isLive = Boolean(config.supabaseUrl && config.supabaseAnonKey);
