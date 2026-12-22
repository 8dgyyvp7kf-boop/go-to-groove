// ZIP code → map position, for searching "within N miles of a ZIP code".
// Uses public/zip-ca.json: California ZIP code centres from the US Census Bureau's 2024 Gazetteer (public domain).
// The file is small (about 50 KB) and only loads the first time someone types a ZIP code.

import type { Place } from '../types';

let table: Promise<Record<string, [number, number]>> | null = null;

function load() {
  table ??= fetch(`${import.meta.env.BASE_URL}zip-ca.json`).then((r) => {
    if (!r.ok) throw new Error("ZIP codes couldn't be loaded. Try again.");
    return r.json();
  });
  return table;
}

/** A 5-digit ZIP code, or null when the text isn't one. */
export function cleanZip(text: string): string | null {
  const z = text.trim().slice(0, 5);
  return /^\d{5}$/.test(z) ? z : null;
}

/** Where a California ZIP code is, as a place to search from. Throws a plain-language error if it can't be found. */
export async function placeForZip(text: string): Promise<Place> {
  const zip = cleanZip(text);
  if (!zip) throw new Error('Enter a 5-digit ZIP code.');
  const at = (await load())[zip];
  if (!at) throw new Error(zip < '90000' || zip > '96199' ? 'Only California ZIP codes for now.' : `We couldn't find ZIP code ${zip}.`);
  return { lat: at[0], lng: at[1], label: `ZIP ${zip}` };
}
