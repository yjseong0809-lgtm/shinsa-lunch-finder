import { NextResponse } from 'next/server';

// 신사스퀘어 좌표
const SINSA_X = '127.0191';
const SINSA_Y = '37.5196';
const MAX_RADIUS = 1200; // 15분 도보 기준

function toWalkingMinutes(meters: number) {
  return Math.round(meters / 80);
}

// 저녁 술집 카테고리 키워드 (카카오 category_name 기준)
const BAR_KEYWORDS = [
  '술집', '호프', '이자카야', '와인바', '칵테일바', '바(BAR)', '포차',
  '막걸리', '동동주', '룸살롱', '단란주점', '유흥주점', '나이트',
  '초밥', '스시',
  '육류,고기', '갈비', '삼겹살', '곱창', '양고기', '스테이크', '고기',
];

function isBar(categoryName: string) {
  return BAR_KEYWORDS.some((kw) => categoryName.includes(kw));
}

async function kakaoCategory(code: 'FD6' | 'CE7') {
  const baseUrl =
    `https://dapi.kakao.com/v2/local/search/category.json` +
    `?category_group_code=${code}&x=${SINSA_X}&y=${SINSA_Y}` +
    `&radius=${MAX_RADIUS}&sort=distance&size=15`;

  const headers = { Authorization: `KakaoAK ${process.env.KAKAO_REST_API_KEY}` };
  const pages = [1, 2, 3, 4, 5, 6, 7, 8, 9];

  const all: KakaoPlace[] = [];
  for (const page of pages) {
    const data = await fetch(`${baseUrl}&page=${page}`, { headers, next: { revalidate: 3600 } })
      .then((r) => r.ok ? r.json() : { documents: [], meta: { is_end: true } })
      .catch(() => ({ documents: [], meta: { is_end: true } }));
    all.push(...(data.documents ?? []));
    if (data.meta?.is_end) break;
  }
  return all;
}

type KakaoPlace = {
  id: string;
  place_name: string;
  category_name: string;
  address_name: string;
  road_address_name: string;
  phone: string;
  distance: string;
  place_url: string;
  x: string; // longitude
  y: string; // latitude
};

export async function GET() {
  try {
    const [restaurants, cafes] = await Promise.all([
      kakaoCategory('FD6'),
      kakaoCategory('CE7'),
    ]);

    const toPlace = (item: KakaoPlace, type: 'restaurant' | 'cafe') => {
      const distanceM = parseInt(item.distance, 10);
      const walkingMinutes = toWalkingMinutes(distanceM);
      const tags = item.category_name
        .split('>')
        .map((s) => s.trim())
        .filter(Boolean)
        .slice(1, 4); // 상위 카테고리("음식점") 제외

      return {
        id: item.id,
        name: item.place_name,
        category: type,
        walkingMinutes,
        distanceM,
        description: item.road_address_name || item.address_name,
        tags,
        phone: item.phone,
        kakaoUrl: item.place_url,
        lat: parseFloat(item.y),
        lng: parseFloat(item.x),
        priceRange: null as number | null,
      };
    };

    const places = [
      ...restaurants.filter((p) => !isBar(p.category_name)).map((p) => toPlace(p, 'restaurant')),
      ...cafes.map((p) => toPlace(p, 'cafe')),
    ].sort((a, b) => a.distanceM - b.distanceM);

    return NextResponse.json(places);
  } catch (err) {
    console.error(err);
    return NextResponse.json({ error: 'API 호출 실패' }, { status: 500 });
  }
}
