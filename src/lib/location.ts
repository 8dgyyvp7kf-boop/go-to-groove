// Finding where the person is, and turning addresses into map positions.
// Positions come from the device (GPS on phones, the browser elsewhere).
// Addresses are looked up with MapTiler's geocoding service (key in VITE_MAPTILER_KEY).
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

export const canSearchPlaces = () => Boolean(config.maptilerKey);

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
  const params: Record<string, string> = { limit: '6', autocomplete: 'true' };
  if (!opts.addresses) params.types = 'municipality,municipal_district,locality,neighbourhood,postal_code,region';
  if (opts.near) params.proximity = `${opts.near.lng},${opts.near.lat}`;
  const features = await geocodeRequest(encodeURIComponent(text), params);
  return features.map((f) => ({ lng: f.center[0], lat: f.center[1], label: f.text, address: f.place_name }));
}

/** A short name for a position, like a neighborhood or city. Falls back to "Current location". */
export async function placeName(lat: number, lng: number): Promise<string> {
  if (!config.maptilerKey) return 'Current location';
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
