'use client';

import { useEffect, useRef } from 'react';
import type { ApiPlace } from '../types';

const SINSA = { lat: 37.5196, lng: 127.0191 };

// 도보 속도 80m/min → 반지름(m)
const WALK_RINGS = [
  { minutes: 5, color: '#10b981', label: '5분' },
  { minutes: 10, color: '#f59e0b', label: '10분' },
  { minutes: 15, color: '#ef4444', label: '15분' },
];

type Props = {
  places: ApiPlace[];
  selected: ApiPlace | null;
  onSelect: (place: ApiPlace | null) => void;
};

export default function LeafletMap({ places, selected, onSelect }: Props) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<any>(null);
  const ringsRef = useRef<any[]>([]);

  useEffect(() => {
    if (!containerRef.current) return;

    import('leaflet').then((L) => {
      if (mapRef.current) return;

      delete (L.Icon.Default.prototype as any)._getIconUrl;

      const map = L.map(containerRef.current!, {
        center: [SINSA.lat, SINSA.lng],
        zoom: 16,
        zoomControl: false,
        attributionControl: false,
      });

      L.tileLayer('https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png', {
        attribution: '© OpenStreetMap © CARTO',
        maxZoom: 19,
      }).addTo(map);

      // 작은 attribution
      L.control.attribution({ position: 'bottomleft', prefix: false }).addTo(map);

      // 줌 버튼
      L.control.zoom({ position: 'bottomright' }).addTo(map);

      // 도보 거리 원
      WALK_RINGS.forEach(({ minutes, color, label }) => {
        const radiusM = minutes * 80;
        const circle = L.circle([SINSA.lat, SINSA.lng], {
          radius: radiusM,
          color,
          weight: 2,
          opacity: 0.7,
          fill: true,
          fillColor: color,
          fillOpacity: 0.07,
          dashArray: '6 4',
        }).addTo(map);
        ringsRef.current.push(circle);

        const labelLat = SINSA.lat + (radiusM / 111320);
        L.marker([labelLat, SINSA.lng], {
          icon: L.divIcon({
            html: `<div style="
              background:${color};color:white;
              padding:2px 8px;border-radius:10px;
              font-size:10px;font-weight:700;
              box-shadow:0 1px 4px rgba(0,0,0,0.25);
              white-space:nowrap;
            ">${label}</div>`,
            className: '',
            iconAnchor: [22, 8],
          }),
          interactive: false,
        }).addTo(map);
      });

      // 신사스퀘어 중심 마커
      L.marker([SINSA.lat, SINSA.lng], {
        icon: L.divIcon({
          html: `<div style="
            display:flex;align-items:center;gap:6px;
            background:linear-gradient(135deg,#6366f1,#8b5cf6);
            color:white;
            padding:7px 14px;
            border-radius:24px;
            font-size:12px;font-weight:800;
            white-space:nowrap;
            box-shadow:0 4px 16px rgba(99,102,241,0.5);
            border:2.5px solid white;
            letter-spacing:-0.2px;
          ">
            <span style="font-size:15px">🏢</span>
            <span>신사스퀘어</span>
          </div>`,
          className: '',
          iconAnchor: [65, 18],
        }),
        zIndexOffset: 2000,
        interactive: false,
      }).addTo(map);

      mapRef.current = map;
      renderMarkers(L, map, places, selected, onSelect);
    });
  }, []);

  useEffect(() => {
    if (!mapRef.current) return;
    import('leaflet').then((L) => {
      renderMarkers(L, mapRef.current, places, selected, onSelect);
    });
  }, [places, selected]);

  useEffect(() => {
    if (!mapRef.current || !selected?.lat) return;
    mapRef.current.panTo([selected.lat, selected.lng], { animate: true, duration: 0.5 });
  }, [selected]);

  return (
    <>
      <link rel="stylesheet" href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css" />
      <div ref={containerRef} className="w-full h-full" />
    </>
  );
}

function renderMarkers(
  L: any,
  map: any,
  places: ApiPlace[],
  selected: ApiPlace | null,
  onSelect: (p: ApiPlace | null) => void
) {
  map.eachLayer((layer: any) => {
    if (layer._isPlaceMarker) map.removeLayer(layer);
  });

  // 거리 기준 색상
  function walkColor(minutes: number) {
    if (minutes <= 5) return '#10b981';
    if (minutes <= 10) return '#f59e0b';
    return '#ef4444';
  }

  places.forEach((place) => {
    if (!place.lat || !place.lng) return;

    const isRestaurant = place.category === 'restaurant';
    const isSelected = selected?.id === place.id;
    const catColor = isRestaurant ? '#f97316' : '#60a5fa';
    const wColor = walkColor(place.walkingMinutes);
    const icon = isRestaurant ? '🍽️' : '☕';

    const html = isSelected
      ? `<div style="
          display:flex;align-items:center;gap:5px;
          background:${catColor};
          color:white;
          border:3px solid white;
          border-radius:24px;
          padding:7px 13px;
          font-size:13px;font-weight:800;
          white-space:nowrap;
          box-shadow:0 4px 20px rgba(0,0,0,0.35);
          cursor:pointer;
          transform:scale(1.1);
        ">
          <span style="font-size:15px">${icon}</span>
          <span>${place.name}</span>
          <span style="
            background:rgba(255,255,255,0.3);
            border-radius:12px;
            padding:1px 7px;
            font-size:11px;
          ">${place.walkingMinutes}분</span>
        </div>`
      : `<div style="
          display:flex;align-items:center;gap:4px;
          background:white;
          color:#111;
          border:2px solid ${catColor};
          border-radius:20px;
          padding:5px 10px;
          font-size:12px;font-weight:700;
          white-space:nowrap;
          box-shadow:0 2px 10px rgba(0,0,0,0.18);
          cursor:pointer;
        ">
          <span style="font-size:11px">${icon}</span>
          <span>${place.name}</span>
          <span style="
            color:${wColor};
            font-size:10px;font-weight:800;
          ">${place.walkingMinutes}분</span>
        </div>`;

    const marker = L.marker([place.lat, place.lng], {
      icon: L.divIcon({
        html,
        className: '',
        iconAnchor: [0, 14],
      }),
      zIndexOffset: isSelected ? 999 : 0,
    });

    marker._isPlaceMarker = true;
    marker.on('click', () => onSelect(isSelected ? null : place));
    marker.addTo(map);
  });
}
