# 🗺️ 신사 런치 파인더

신사스퀘어 근처 밥집·카페를 거리·가격 조건으로 즉시 필터링하는 웹앱.

## 필터 조건

- **도보 거리**: 5분 / 10분 / 15분 이내
- **밥집 가격**: 1만원 이하 / 1.2만원 이하
- **카페 아메리카노**: 3천원 / 4천원 / 5천원 이하

## 실행

```bash
npm install
npm run dev
```

브라우저에서 http://localhost:3000 열기.

## 데이터 추가/수정

`data/places.ts` 파일에서 장소를 직접 추가하거나 수정하면 됩니다.

## Getting Started (원본)

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

You can start editing the page by modifying `app/page.tsx`. The page auto-updates as you edit the file.

This project uses [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) to automatically optimize and load [Geist](https://vercel.com/font), a new font family for Vercel.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.
