import type {Metadata} from 'next';
import './globals.css';

export const metadata: Metadata = {
  metadataBase: new URL('https://www.webay.art'),
  title: '학원 홈페이지 빌더 | 블록을 골라 10분이면 완성하는 학원 홈페이지',
  description: '들어오자마자 예시 학원 홈페이지가 뜨고, 디자인 7종 중 골라 글과 사진을 눌러 바로 고치는 학원 홈페이지 빌더입니다. 색 21가지, 글꼴 6종.',
  alternates: { canonical: 'https://www.webay.art/' },
  icons: {
    icon: '/webay-symbol.png',
    shortcut: '/webay-symbol.png',
    apple: '/webay-symbol.png',
  },
  openGraph: {
    title: '학원 홈페이지 빌더 | 블록을 골라 10분이면 완성하는 학원 홈페이지',
    description: '들어오자마자 예시 학원 홈페이지가 뜨고, 디자인 7종 중 골라 글과 사진을 눌러 바로 고치는 학원 홈페이지 빌더입니다. 색 21가지, 글꼴 6종.',
    type: 'website',
    url: 'https://www.webay.art/',
    siteName: '학원 홈페이지 빌더',
    locale: 'ko_KR',
    images: [{ url: '/builder/og.png', width: 1440, height: 900, alt: '학원 홈페이지 빌더 편집 화면' }],
  },
  twitter: {
    card: 'summary_large_image',
    title: '학원 홈페이지 빌더 | 블록을 골라 10분이면 완성하는 학원 홈페이지',
    description: '들어오자마자 예시 학원 홈페이지가 뜨고, 디자인 7종 중 골라 글과 사진을 눌러 바로 고치는 학원 홈페이지 빌더입니다. 색 21가지, 글꼴 6종.',
    images: ['/builder/og.png'],
  },
};

export default function RootLayout({children}: {children: React.ReactNode}) {
  return (
    <html lang="ko" className="scroll-smooth">
      <body className="bg-[#fcfdfd] text-zinc-900 antialiased selection:bg-blue-500/15 selection:text-blue-950 min-h-screen flex flex-col font-sans" suppressHydrationWarning>
        {children}
      </body>
    </html>
  );
}

