'use client';

import { useEffect, useRef } from 'react';
import Script from 'next/script';
import type { ApiPlace } from '../types';

const SINSA = { lat: 37.52441, lng: 127.02072 };

declare global {
  interface Window {
    kakao: any;
    __mapReady: boolean;
  }
}

type Props = {
  places: ApiPlace[];
  selected: ApiPlace | null;
  onSelect: (place: ApiPlace | null) => void;
};

export default function KakaoMap({ places, selected, onSelect }: Props) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<any>(null);
  const markersRef = useRef<Map<string, any>>(new Map());
  const overlaysRef = useRef<Map<string, any>>(new Map());

  const buildMap = () => {
    if (!containerRef.current || !window.kakao?.maps) return;
    if (mapRef.current) return;

    window.kakao.maps.load(() => {
      const map = new window.kakao.maps.Map(containerRef.current, {
        center: new window.kakao.maps.LatLng(SINSA.lat, SINSA.lng),
        level: 4,
      });
      mapRef.current = map;

      // 신사스퀘어 중심 마커
      const centerImg = new window.kakao.maps.MarkerImage(
        'https://t1.daumcdn.net/localimg/localimages/07/mapapidoc/markerStar.png',
        new window.kakao.maps.Size(24, 35)
      );
      new window.kakao.maps.Marker({
        map,
        position: new window.kakao.maps.LatLng(SINSA.lat, SINSA.lng),
        image: centerImg,
        title: '신사스퀘어',
      });

      renderMarkers(map, places);
    });
  };

  const renderMarkers = (map: any, list: ApiPlace[]) => {
    // 기존 마커 제거
    markersRef.current.forEach((m) => m.setMap(null));
    overlaysRef.current.forEach((o) => o.setMap(null));
    markersRef.current.clear();
    overlaysRef.current.clear();

    list.forEach((place) => {
      if (!place.lat || !place.lng) return;

      const pos = new window.kakao.maps.LatLng(place.lat, place.lng);
      const isRestaurant = place.category === 'restaurant';

      const markerColor = isRestaurant ? '#f97316' : '#3b82f6';
      const content = `
        <div style="
          width:12px;height:12px;border-radius:50%;
          background:${markerColor};
          border:2px solid white;
          box-shadow:0 1px 4px rgba(0,0,0,0.4);
          cursor:pointer;
        "></div>
      `;

      const overlay = new window.kakao.maps.CustomOverlay({
        map,
        position: pos,
        content,
        yAnchor: 0.5,
      });

      const labelContent = `
        <div style="
          background:white;
          border-radius:6px;
          padding:3px 7px;
          font-size:11px;
          font-weight:600;
          color:#111;
          box-shadow:0 1px 4px rgba(0,0,0,0.2);
          white-space:nowrap;
          cursor:pointer;
          border-left:3px solid ${markerColor};
        ">${place.name}</div>
      `;
      const label = new window.kakao.maps.CustomOverlay({
        map,
        position: pos,
        content: labelContent,
        yAnchor: 2.4,
        xAnchor: 0.5,
      });

      const el = overlay.getContent();
      if (typeof el !== 'string') {
        window.kakao.maps.event.addListener(overlay, 'click', () => onSelect(place));
      }

      // DOM 이벤트로 클릭 처리
      overlay.setMap(map);
      label.setMap(map);
      markersRef.current.set(place.id, overlay);
      overlaysRef.current.set(place.id, label);
    });
  };

  // SDK 로드 후 초기화
  useEffect(() => {
    if (window.kakao?.maps) buildMap();
  }, []);

  // places 바뀔 때 마커 업데이트
  useEffect(() => {
    if (!mapRef.current) return;
    renderMarkers(mapRef.current, places);
  }, [places]);

  // selected 바뀔 때 해당 위치로 이동
  useEffect(() => {
    if (!mapRef.current || !selected?.lat) return;
    mapRef.current.panTo(
      new window.kakao.maps.LatLng(selected.lat, selected.lng)
    );
  }, [selected]);

  return (
    <>
      <Script
        src={`//dapi.kakao.com/v2/maps/sdk.js?appkey=${process.env.NEXT_PUBLIC_KAKAO_MAP_KEY}&autoload=false`}
        onLoad={buildMap}
      />
      <div ref={containerRef} className="w-full h-full" />
    </>
  );
}
