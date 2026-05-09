import { NextResponse } from 'next/server';

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const id = searchParams.get('id');
  if (!id) return NextResponse.json({ rating: null, count: null });

  try {
    const res = await fetch(`https://place.map.kakao.com/main/v/${id}`, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36',
        'Referer': 'https://map.kakao.com/',
      },
      next: { revalidate: 3600 },
    });

    if (!res.ok) return NextResponse.json({ rating: null, count: null });

    const data = await res.json();

    // 카카오맵 place detail 응답에서 별점 추출
    const basicInfo = data?.basicInfo;
    const scorecnt = basicInfo?.feedback?.scorecnt ?? 0;
    const scoresum = basicInfo?.feedback?.scoresum ?? 0;

    const rating = scorecnt > 0
      ? parseFloat((scoresum / scorecnt).toFixed(1))
      : null;
    const count = scorecnt > 0 ? scorecnt : null;

    return NextResponse.json({ rating, count });
  } catch {
    return NextResponse.json({ rating: null, count: null });
  }
}
