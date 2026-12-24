// A street map with one numbered pin per venue. Uses MapLibre with free OpenFreeMap tiles (or MapTiler's, if a key is set).
import { useEffect, useRef } from 'react';
import * as maplibregl from 'maplibre-gl';
import 'maplibre-gl/dist/maplibre-gl.css';
// The map draws streets in a background helper file; tell MapLibre where the build put it.
import workerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?url';
import { config } from '../lib/config';
import { categoryInfo } from '../data/catalog';
import type { Occurrence, Place } from '../types';

maplibregl.setWorkerUrl(workerUrl);

interface Props {
  center: Place;
  maxMiles: number;
  /** Zoom to fit the pins instead of the distance circle (for name searches, which reach further). */
  fitPins?: boolean;
  pins: Occurrence[];
  selected: number;
  onPick: (i: number) => void;
}

export default function RealMap({ center, maxMiles, fitPins, pins, selected, onPick }: Props) {
  const box = useRef<HTMLDivElement>(null);
  const map = useRef<maplibregl.Map | null>(null);
  const markers = useRef<maplibregl.Marker[]>([]);
  const pick = useRef(onPick);
  pick.current = onPick;

  // Create the map once.
  useEffect(() => {
    if (!box.current) return;
    const m = new maplibregl.Map({
      container: box.current,
      // MapTiler when a key is set; otherwise OpenFreeMap: free street maps from OpenStreetMap data, no key or usage fees.
      style: config.maptilerKey
        ? `https://api.maptiler.com/maps/streets-v2/style.json?key=${encodeURIComponent(config.maptilerKey)}`
        : 'https://tiles.openfreemap.org/styles/liberty',
      center: [center.lng, center.lat],
      zoom: 12,
      attributionControl: { compact: true },
    });
    const me = document.createElement('div');
    me.className = 'me';
    me.setAttribute('role', 'img');
    me.setAttribute('aria-label', 'You are here');
    new maplibregl.Marker({ element: me }).setLngLat([center.lng, center.lat]).addTo(m);
    map.current = m;
    return () => {
      m.remove();
      map.current = null;
    };
    // The map is rebuilt only when the search location changes.
  }, [center.lat, center.lng]);

  // Show the whole search radius, or for a name search every result.
  const pinSpots = pins.filter((o) => o.venue.lat !== undefined && o.venue.lng !== undefined).map((o) => [o.venue.lng!, o.venue.lat!] as [number, number]);
  const pinKey = fitPins ? pinSpots.map((p) => p.join(',')).join(';') : '';
  useEffect(() => {
    const m = map.current;
    if (!m) return;
    if (fitPins && pinSpots.length) {
      const lngs = pinSpots.map((p) => p[0]);
      const lats = pinSpots.map((p) => p[1]);
      m.fitBounds([[Math.min(...lngs), Math.min(...lats)], [Math.max(...lngs), Math.max(...lats)]], { padding: { top: 130, bottom: 70, left: 50, right: 60 }, maxZoom: 14, duration: 0 });
      return;
    }
    const dLat = maxMiles / 69;
    const dLng = maxMiles / (69 * Math.cos((center.lat * Math.PI) / 180));
    m.fitBounds([[center.lng - dLng, center.lat - dLat], [center.lng + dLng, center.lat + dLat]], { padding: { top: 80, bottom: 40, left: 20, right: 20 }, duration: 0 });
  }, [center.lat, center.lng, maxMiles, fitPins, pinKey]); // eslint-disable-line react-hooks/exhaustive-deps

  // Pins.
  useEffect(() => {
    const m = map.current;
    if (!m) return;
    markers.current.forEach((mk) => mk.remove());
    markers.current = pins
      .filter((o) => o.venue.lat !== undefined && o.venue.lng !== undefined)
      .map((o) => {
        const i = pins.indexOf(o);
        const on = i === selected;
        const el = document.createElement('button');
        el.type = 'button';
        el.className = `pin${on ? ' on' : ''}`;
        el.setAttribute('aria-label', `${i + 1}. ${o.series.title}, ${o.miles.toFixed(1)} miles`);
        el.setAttribute('aria-pressed', String(on));
        const dot = document.createElement('span');
        const size = on ? 40 : 30;
        Object.assign(dot.style, { width: `${size}px`, height: `${size}px`, background: categoryInfo(o.series.category).color });
        dot.textContent = String(i + 1);
        el.appendChild(dot);
        el.addEventListener('click', (e) => {
          e.stopPropagation();
          pick.current(i);
        });
        return new maplibregl.Marker({ element: el }).setLngLat([o.venue.lng!, o.venue.lat!]).addTo(m);
      });
  }, [pins, selected]);

  return <div ref={box} style={{ position: 'absolute', inset: 0 }} />;
}
