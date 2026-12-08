import Image from 'next/image';
import Link from 'next/link';

// 가입·로그인·내 홈페이지 화면 위쪽 막대 (메인 페이지 헤더와 같은 로고·색)
export function ServiceHeaderArea({ right }: { right?: React.ReactNode }) {
  return (
    <header className="studio-header studio-container service-header">
      <Link href="/" className="studio-logo" aria-label="webay 홈">
        <Image src="/webay-logo.png" alt="webay" width={655} height={144} className="studio-logo-image" priority />
      </Link>
      {right ? <div className="service-header-right">{right}</div> : null}
    </header>
  );
}
