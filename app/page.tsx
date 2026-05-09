'use client';

import { useState, useMemo, useEffect } from 'react';
import dynamic from 'next/dynamic';
import type { ApiPlace, Category } from './types';

const LeafletMap = dynamic(() => import('./components/LeafletMap'), { ssr: false });

const DIST_OPTIONS = [
  { label: '100m', value: 100 },
  { label: '200m', value: 200 },
  { label: '400m', value: 400 },
];

const FOOD_TYPES = [
  { label: '🍱 일식', tags: ['일식', '일식집', '일본식라면'] },
  { label: '🥢 한식', tags: ['한식', '순대', '불고기,두루치기'] },
  { label: '🍝 양식', tags: ['양식', '햄버거', '멕시칸,브라질', '샌드위치', '패스트푸드'] },
  { label: '🥡 중식', tags: ['중식', '중국요리'] },
];

export default function Home() {
  const [category, setCategory] = useState<Category | 'all'>('all');
  const [distMax, setDistMax] = useState<number | null>(null);
  const [foodType, setFoodType] = useState<string | null>(null);
  const [places, setPlaces] = useState<ApiPlace[]>([]);
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState<ApiPlace | null>(null);
  const [listOpen, setListOpen] = useState(false);
  const [rating, setRating] = useState<{ rating: number | null; count: number | null } | null>(null);

  useEffect(() => {
    fetch('/api/places')
      .then((r) => r.json())
      .then((data) => { if (Array.isArray(data)) setPlaces(data); })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const filtered = useMemo(() => {
    const foodTags = foodType ? FOOD_TYPES.find(f => f.label === foodType)?.tags ?? [] : [];
    return places.filter((p) => {
      if (category !== 'all' && p.category !== category) return false;
      if (distMax !== null && p.distanceM > distMax) return false;
      if (foodType && p.category === 'restaurant') {
        if (!p.tags.some(t => foodTags.includes(t))) return false;
      }
      return true;
    });
  }, [places, category, distMax, foodType]);

  function handleSelect(place: ApiPlace | null) {
    setSelected(place);
    setListOpen(false);
    setRating(null);
    if (place?.lat && place?.lng) {
      fetch(`/api/rating?id=${place.id}`)
        .then(r => r.json())
        .then(setRating)
        .catch(() => {});
    }
  }

  function handleRandomPick() {
    if (filtered.length === 0) return;
    const candidates = filtered.filter(p => p.id !== selected?.id);
    const pool = candidates.length > 0 ? candidates : filtered;
    const pick = pool[Math.floor(Math.random() * pool.length)];
    setSelected(pick);
    setListOpen(false);
  }

  const restaurants = filtered.filter(p => p.category === 'restaurant').length;
  const cafes = filtered.filter(p => p.category === 'cafe').length;

  return (
    <div className="relative w-full h-screen overflow-hidden bg-gray-900">
      {/* 전체화면 지도 */}
      <div className="absolute inset-0">
        {loading && (
          <div className="absolute inset-0 flex items-center justify-center bg-gray-900 z-10">
            <div className="text-center">
              <div className="text-4xl mb-3 animate-bounce">🗺️</div>
              <p className="text-white/60 text-sm">신사 맛집 불러오는 중...</p>
            </div>
          </div>
        )}
        <LeafletMap places={filtered} selected={selected} onSelect={handleSelect} />
      </div>

      {/* 상단 필터 오버레이 */}
      <div className="absolute top-0 left-0 right-0 z-[1000] pointer-events-none">
        <div className="p-3 flex items-center gap-2 flex-wrap pointer-events-auto">
          {/* 타이틀 칩 */}
          <div className="bg-white text-gray-900 px-3 py-1.5 rounded-full text-sm font-bold shadow-lg border border-gray-200">
            📍 신사스퀘어
          </div>

          {/* 카테고리 필터 */}
          <div className="flex gap-1 bg-white rounded-full p-1 shadow-lg border border-gray-200">
            {(['all', 'restaurant', 'cafe'] as const).map((c) => (
              <button key={c} onClick={() => { setCategory(c); setSelected(null); if (c === 'cafe') setFoodType(null); }}
                className={`px-3 py-1 rounded-full text-xs font-semibold transition-all ${
                  category === c
                    ? c === 'all' ? 'bg-gray-900 text-white'
                      : c === 'restaurant' ? 'bg-orange-500 text-white'
                      : 'bg-blue-500 text-white'
                    : 'text-gray-500 hover:text-gray-900'
                }`}>
                {c === 'all' ? '전체' : c === 'restaurant' ? '🍽️ 밥집' : '☕ 카페'}
              </button>
            ))}
          </div>

          {/* 거리 필터 */}
          <div className="flex gap-1 bg-white rounded-full p-1 shadow-lg border border-gray-200">
            {DIST_OPTIONS.map((opt) => (
              <button key={opt.value}
                onClick={() => setDistMax(distMax === opt.value ? null : opt.value)}
                className={`px-3 py-1 rounded-full text-xs font-semibold transition-all ${
                  distMax === opt.value
                    ? 'bg-emerald-500 text-white'
                    : 'text-gray-500 hover:text-gray-900'
                }`}>
                📍{opt.label}
              </button>
            ))}
          </div>

          {/* 음식 종류 필터 (밥집 선택 시 또는 전체일 때 표시) */}
          {category !== 'cafe' && (
            <div className="flex gap-1 bg-white rounded-full p-1 shadow-lg border border-gray-200">
              {FOOD_TYPES.map((ft) => (
                <button key={ft.label}
                  onClick={() => setFoodType(foodType === ft.label ? null : ft.label)}
                  className={`px-3 py-1 rounded-full text-xs font-semibold transition-all ${
                    foodType === ft.label
                      ? 'bg-purple-500 text-white'
                      : 'text-gray-500 hover:text-gray-900'
                  }`}>
                  {ft.label}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* 우측 상단 통계 */}
      {!loading && (
        <div className="absolute top-16 right-3 z-[1000] flex flex-col gap-1">
          <div className="bg-orange-500 text-white text-xs font-bold px-3 py-1.5 rounded-full shadow-lg text-center">
            🍽️ {restaurants}
          </div>
          <div className="bg-blue-500 text-white text-xs font-bold px-3 py-1.5 rounded-full shadow-lg text-center">
            ☕ {cafes}
          </div>
        </div>
      )}

      {/* 하단: 선택된 장소 상세 */}
      {selected && (
        <div className="absolute bottom-0 left-0 right-0 z-[1000]">
          <div className="mx-3 mb-3 bg-white rounded-2xl shadow-2xl overflow-hidden">
            {/* 컬러 상단 바 */}
            <div className={`h-1 ${selected.category === 'restaurant' ? 'bg-orange-400' : 'bg-blue-400'}`} />
            <div className="p-4">
              <div className="flex items-start justify-between gap-3">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-1">
                    <span className="text-xl">{selected.category === 'restaurant' ? '🍽️' : '☕'}</span>
                    <h2 className="font-bold text-gray-900 text-lg leading-tight truncate">{selected.name}</h2>
                    <span className={`text-xs px-2 py-0.5 rounded-full flex-shrink-0 font-medium ${
                      selected.category === 'restaurant'
                        ? 'bg-orange-100 text-orange-600'
                        : 'bg-blue-100 text-blue-600'
                    }`}>
                      {selected.category === 'restaurant' ? '밥집' : '카페'}
                    </span>
                  </div>
                  <p className="text-sm text-gray-500 mb-2 truncate">{selected.description}</p>

                  {/* 태그들 */}
                  {selected.tags.length > 0 && (
                    <div className="flex gap-1.5 flex-wrap mb-2">
                      {selected.tags.slice(0, 4).map((t) => (
                        <span key={t} className="text-xs bg-gray-100 text-gray-600 px-2 py-0.5 rounded-full">{t}</span>
                      ))}
                    </div>
                  )}

                  {/* 별점 */}
                  <div className="flex items-center gap-2 mb-2 h-5">
                    {rating === null ? (
                      <div className="flex gap-0.5">
                        {[1,2,3,4,5].map(i => (
                          <div key={i} className="w-3.5 h-3.5 rounded-full bg-gray-100 animate-pulse" />
                        ))}
                      </div>
                    ) : rating.rating !== null ? (
                      <>
                        <div className="flex items-center gap-0.5">
                          {[1,2,3,4,5].map(i => {
                            const filled = rating.rating! >= i;
                            const half = !filled && rating.rating! >= i - 0.5;
                            return (
                              <span key={i} className="text-base leading-none" style={{
                                color: filled || half ? '#f59e0b' : '#d1d5db'
                              }}>★</span>
                            );
                          })}
                        </div>
                        <span className="text-sm font-bold text-amber-500">{rating.rating.toFixed(1)}</span>
                        {rating.count && (
                          <span className="text-xs text-gray-400">({rating.count.toLocaleString()})</span>
                        )}
                      </>
                    ) : (
                      <span className="text-xs text-gray-300">별점 정보 없음</span>
                    )}
                  </div>

                  {/* 거리/전화 */}
                  <div className="flex items-center gap-3 text-sm">
                    <span className={`font-semibold ${
                      selected.walkingMinutes <= 5 ? 'text-emerald-600' :
                      selected.walkingMinutes <= 10 ? 'text-amber-600' : 'text-red-500'
                    }`}>
                      🚶 {selected.walkingMinutes}분
                    </span>
                    <span className="text-gray-400">{selected.distanceM}m</span>
                    {selected.phone && (
                      <a href={`tel:${selected.phone}`} className="text-gray-500">📞 {selected.phone}</a>
                    )}
                  </div>
                </div>

                <div className="flex flex-col gap-2 items-end flex-shrink-0">
                  <button onClick={() => setSelected(null)}
                    className="text-gray-300 hover:text-gray-500 text-xl leading-none">✕</button>
                  {selected.kakaoUrl && (
                    <a href={selected.kakaoUrl} target="_blank" rel="noopener noreferrer"
                      className="bg-yellow-400 text-gray-900 text-xs font-bold px-3 py-2 rounded-xl whitespace-nowrap shadow">
                      🍽️ 메뉴 보기 →
                    </a>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 하단: 버튼들 (선택 없을 때) */}
      {!selected && !loading && (
        <div className="absolute bottom-4 left-1/2 -translate-x-1/2 z-[1000] flex items-center gap-2">
          <button
            onClick={handleRandomPick}
            className="bg-orange-500 text-white text-sm font-bold px-5 py-2.5 rounded-full shadow-xl flex items-center gap-1.5 active:scale-95 transition-transform">
            🎲 오늘의 랜덤 픽
          </button>
          <button
            onClick={() => setListOpen(v => !v)}
            className="bg-white text-gray-900 text-sm font-semibold px-4 py-2.5 rounded-full shadow-xl border border-gray-200 flex items-center gap-2">
            <span>{listOpen ? '↓' : '☰'}</span>
            <span className="bg-gray-100 rounded-full px-2 py-0.5 text-xs font-bold">{filtered.length}</span>
          </button>
        </div>
      )}

      {/* 슬라이드업 리스트 패널 */}
      {listOpen && !selected && (
        <div className="absolute bottom-0 left-0 right-0 z-[999] max-h-[60vh] flex flex-col">
          <div className="bg-white rounded-t-2xl shadow-2xl flex flex-col overflow-hidden">
            {/* 핸들 */}
            <div className="flex justify-center pt-2 pb-1 flex-shrink-0">
              <div className="w-10 h-1 bg-gray-200 rounded-full" />
            </div>
            <div className="px-4 pb-2 flex-shrink-0">
              <p className="text-xs text-gray-400">{filtered.length}곳 발견</p>
            </div>
            <div className="overflow-y-auto">
              {filtered.map((place) => (
                <div
                  key={place.id}
                  onClick={() => { handleSelect(place); setListOpen(false); }}
                  className="px-4 py-3 border-t border-gray-50 active:bg-gray-50 cursor-pointer"
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2 min-w-0">
                      <span>{place.category === 'restaurant' ? '🍽️' : '☕'}</span>
                      <div className="min-w-0">
                        <p className="font-semibold text-sm text-gray-900 truncate">{place.name}</p>
                        <p className="text-xs text-gray-400 truncate">{place.description}</p>
                      </div>
                    </div>
                    <div className="flex-shrink-0 ml-3 text-right">
                      <span className={`text-sm font-bold ${
                        place.walkingMinutes <= 5 ? 'text-emerald-600' :
                        place.walkingMinutes <= 10 ? 'text-amber-600' : 'text-red-500'
                      }`}>
                        {place.walkingMinutes}분
                      </span>
                      <p className="text-xs text-gray-400">{place.distanceM}m</p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
