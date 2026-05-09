export type Category = 'restaurant' | 'cafe';

export type ApiPlace = {
  id: string;
  name: string;
  category: Category;
  walkingMinutes: number;
  distanceM: number;
  description: string;
  tags: string[];
  phone?: string;
  kakaoUrl?: string;
  lat?: number;
  lng?: number;
  priceRange: number | null;
};

// 하드코딩 데이터용 (places.ts 호환)
export type Place = ApiPlace;
