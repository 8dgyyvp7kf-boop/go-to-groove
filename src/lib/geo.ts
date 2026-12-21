export interface LatLng {
  lat: number;
  lng: number;
}

const EARTH_RADIUS_MILES = 3958.8;

/** Great-circle distance in miles. */
export function milesBetween(a: LatLng, b: LatLng): number {
  const rad = (x: number) => (x * Math.PI) / 180;
  const dLat = rad(b.lat - a.lat);
  const dLng = rad(b.lng - a.lng);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * EARTH_RADIUS_MILES * Math.asin(Math.min(1, Math.sqrt(h)));
}

/** Moves a point by miles east (dx) and north (dy). Used to place sample venues around the person. */
export function offsetMiles(origin: LatLng, dx: number, dy: number): LatLng {
  const lat = origin.lat + dy / 69.0;
  const lng = origin.lng + dx / (69.0 * Math.cos((origin.lat * Math.PI) / 180));
  return { lat, lng };
}

export function walkingMinutes(miles: number): number {
  return Math.max(1, Math.round(miles * 20));
}

/** Miles east (dx) and north (dy) of `origin`: the reverse of offsetMiles. */
export function relativeMiles(origin: LatLng, point: LatLng): { dx: number; dy: number } {
  return {
    dx: (point.lng - origin.lng) * 69.0 * Math.cos((origin.lat * Math.PI) / 180),
    dy: (point.lat - origin.lat) * 69.0,
  };
}
