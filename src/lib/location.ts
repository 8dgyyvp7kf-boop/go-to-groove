// Finding where the person is, and turning addresses into map positions.
// Positions come from the device (GPS on phones, the browser elsewhere).
// Addresses are looked up with MapTiler's geocoding service when its key is set (VITE_MAPTILER_KEY),
// otherwise with Photon (photon.komoot.io), a free OpenStreetMap search that needs no key.
import { Geolocation } from '@capacitor/geolocation';
import { config } from './config';
import type { Place } from '../types';

export interface Found extends Place {
  /** The full address, for venues. */
  address: string;
}

/** The device's position. Throws a readable message if the person said no or it isn't available. */
export async function currentPosition(): Promise<{ lat: number; lng: number }> {
  try {
    const perm = await Geolocation.checkPermissions().catch(() => null);
    if (perm && perm.location !== 'granted' && perm.coarseLocation !== 'granted') {
      await Geolocation.requestPermissions({ permissions: ['location', 'coarseLocation'] }).catch(() => null);
    }
    const p = await Geolocation.getCurrentPosition({ enableHighAccuracy: false, timeout: 15000, maximumAge: 5 * 60 * 1000 });
    return { lat: p.coords.latitude, lng: p.coords.longitude };
  } catch (e) {
    const text = e instanceof Error ? e.message : String(e);
    if (/denied|permission/i.test(text)) throw new Error('Location is turned off for Go to Groove. Turn it on in your settings, or search for a place instead.');
    throw new Error("We couldn't find your location. Search for a place instead.");
  }
}

/** Place search always works: MapTiler with a key, Photon without one. */
export const canSearchPlaces = () => true;

interface PhotonFeature {
  geometry: { coordinates: [number, number] };
  properties: {
    name?: string; housenumber?: string; street?: string; city?: string; town?: string; village?: string; district?: string;
    locality?: string; state?: string; postcode?: string; country?: string; countrycode?: string;
  };
}

/** A readable one-line address from Photon's parts, like "The Echo, 1822 Sunset Blvd, Los Angeles, California 90026". */
export function photonAddress(p: PhotonFeature['properties']): { label: string; address: string } {
  const street = [p.housenumber, p.street].filter(Boolean).join(' ');
  const name = p.name && p.name !== street ? p.name : '';
  const city = p.city ?? p.town ?? p.village ?? p.district ?? p.locality;
  const region = [p.state, p.postcode].filter(Boolean).join(' ');
  const country = p.countrycode && p.countrycode.toUpperCase() !== 'US' ? p.country : '';
  const address = [name, street, city !== name ? city : '', region, country].filter(Boolean).join(', ');
  return { label: name || street || city || address, address };
}

async function photonRequest(path: 'api' | 'reverse', params: Record<string, string>): Promise<PhotonFeature[]> {
  const res = await fetch(`https://photon.komoot.io/${path}/?${new URLSearchParams({ lang: 'en', ...params })}`);
  if (!res.ok) throw new Error('Place search is not working right now. Try again.');
  return ((await res.json()) as { features?: PhotonFeature[] }).features ?? [];
}

async function photonSearch(text: string, opts: { addresses?: boolean; near?: { lat: number; lng: number } }): Promise<Found[]> {
  const q = new URLSearchParams({ q: text, limit: '6', lang: 'en' });
  if (opts.near) {
    q.set('lat', String(opts.near.lat));
    q.set('lon', String(opts.near.lng));
  }
  if (!opts.addresses) for (const layer of ['city', 'district', 'locality']) q.append('layer', layer);
  const res = await fetch(`https://photon.komoot.io/api/?${q}`);
  if (!res.ok) throw new Error('Place search is not working right now. Try again.');
  const features = ((await res.json()) as { features?: PhotonFeature[] }).features ?? [];
  const seen = new Set<string>();
  return features
    .map((f) => ({ lng: f.geometry.coordinates[0], lat: f.geometry.coordinates[1], ...photonAddress(f.properties) }))
    .filter((f) => f.address && !seen.has(f.address) && seen.add(f.address));
}

interface Feature {
  center: [number, number];
  place_name: string;
  text: string;
  place_type?: string[];
}

async function geocodeRequest(path: string, params: Record<string, string>): Promise<Feature[]> {
  if (!config.maptilerKey) throw new Error('Place search needs a map key (VITE_MAPTILER_KEY).');
  const q = new URLSearchParams({ key: config.maptilerKey, language: 'en', ...params });
  const res = await fetch(`https://api.maptiler.com/geocoding/${path}.json?${q}`);
  if (!res.ok) throw new Error('Place search is not working right now. Try again.');
  return ((await res.json()) as { features?: Feature[] }).features ?? [];
}

/** Places matching what the person typed: cities and neighborhoods, or full addresses for venues. */
export async function searchPlaces(query: string, opts: { addresses?: boolean; near?: { lat: number; lng: number } } = {}): Promise<Found[]> {
  const text = query.trim();
  if (text.length < 2) return [];
  if (!config.maptilerKey) return photonSearch(text, opts);
  const params: Record<string, string> = { limit: '6', autocomplete: 'true' };
  if (!opts.addresses) params.types = 'municipality,municipal_district,locality,neighbourhood,postal_code,region';
  if (opts.near) params.proximity = `${opts.near.lng},${opts.near.lat}`;
  const features = await geocodeRequest(encodeURIComponent(text), params);
  return features.map((f) => ({ lng: f.center[0], lat: f.center[1], label: f.text, address: f.place_name }));
}

/** A short name for a position, like a neighborhood or city. Falls back to "Current location". */
export async function placeName(lat: number, lng: number): Promise<string> {
  if (!config.maptilerKey) {
    try {
      const [f] = await photonRequest('reverse', { lat: String(lat), lon: String(lng), limit: '1' });
      const p = f?.properties;
      return p?.district ?? p?.city ?? p?.town ?? p?.village ?? p?.locality ?? 'Current location';
    } catch {
      return 'Current location';
    }
  }
  try {
    const features = await geocodeRequest(`${lng},${lat}`, { types: 'neighbourhood,municipality,locality', limit: '1' });
    return features[0]?.text ?? 'Current location';
  } catch {
    return 'Current location';
  }
}

/** A link that opens directions in the phone's maps app (Apple Maps on iPhone, Google Maps elsewhere). */
export function directionsUrl(lat: number, lng: number, name: string): string {
  const isApple = typeof navigator !== 'undefined' && /iPhone|iPad|Macintosh/.test(navigator.userAgent);
  return isApple
    ? `https://maps.apple.com/?daddr=${lat},${lng}&q=${encodeURIComponent(name)}`
    : `https://www.google.com/maps/dir/?api=1&destination=${lat},${lng}`;
}
