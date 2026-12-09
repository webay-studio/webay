import type {Metadata} from 'next';
import './globals.css';

export const metadata: Metadata = {
  metadataBase: new URL('https://www.webay.art'),
  title: 'webay | 학원 홈페이지 빌더, 블록을 골라 10분이면 완성하는 학원 홈페이지',
  description: '수많은 학원 홈페이지 디자인, 전부 무료. 디자인도, 호스팅도 무료이고 10분이면 우리 학원 홈페이지가 생깁니다. 글과 사진은 눌러서 바로 고칩니다.',
  alternates: { canonical: 'https://www.webay.art/' },
  icons: {
    icon: '/webay-symbol.png',
    shortcut: '/webay-symbol.png',
    apple: '/webay-symbol.png',
  },
  openGraph: {
    title: 'webay | 학원 홈페이지 빌더, 블록을 골라 10분이면 완성하는 학원 홈페이지',
    description: '수많은 학원 홈페이지 디자인, 전부 무료. 디자인도, 호스팅도 무료이고 10분이면 우리 학원 홈페이지가 생깁니다. 글과 사진은 눌러서 바로 고칩니다.',
    type: 'website',
    url: 'https://www.webay.art/',
    siteName: 'webay',
    locale: 'ko_KR',
    images: [{ url: '/builder/og.png', width: 1440, height: 900, alt: 'webay 학원 홈페이지 빌더 편집 화면' }],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'webay | 학원 홈페이지 빌더, 블록을 골라 10분이면 완성하는 학원 홈페이지',
    description: '수많은 학원 홈페이지 디자인, 전부 무료. 디자인도, 호스팅도 무료이고 10분이면 우리 학원 홈페이지가 생깁니다. 글과 사진은 눌러서 바로 고칩니다.',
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

