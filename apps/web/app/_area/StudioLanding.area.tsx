'use client';

import { useEffect, useState } from 'react';
import Image from 'next/image';
import { ArrowUpRight, ArrowRight, Check, Code2, Globe, Gift, Layers3, MessageSquare, Menu, MousePointerClick, Palette, Smartphone, X, Plus, Minus } from 'lucide-react';

// 디자인 11종 (tools/site-builder/editor/designs.js DESIGN_FILES 와 같은 순서·이름·대표색. 굵은 노랑은 대표색이 검정이라 첫 화면 노랑을 점 색으로 쓴다)
const designs = [
  { name: '숫자로 말하기', desc: '성적·실적 숫자를 크게 보여 주는 깔끔한 학원', img: '/builder/design-1.png', color: '#191f28' },
  { name: '신뢰 남색', desc: '남색과 금색으로 단단한 입시 학원 느낌', img: '/builder/design-2.png', color: '#17253a' },
  { name: '딥그린 실사', desc: '사진을 크게 쓴 차분하고 안정적인 분위기', img: '/builder/design-3.png', color: '#1e4738' },
  { name: '후기로 증명', desc: '학부모·학생 후기를 맨 앞에 두는 따뜻한 학원', img: '/builder/design-4.png', color: '#713f44' },
  { name: '클린 블루', desc: '밝고 가벼운 어학·예체능 학원', img: '/builder/design-5.png', color: '#2563eb' },
  { name: '다크 포커스', desc: '어두운 바탕에 보라 포인트, 코딩·입시 학원', img: '/builder/design-6.png', color: '#7c3aed' },
  { name: '포근한 민트', desc: '부드럽고 친근한 유아·초등 학원', img: '/builder/design-7.png', color: '#14807a' },
  { name: '아틀리에', desc: '미색 바탕과 명조 제목, 미술·공방 같은 분위기', img: '/builder/design-8.png', color: '#777a5a' },
  { name: '굵은 노랑', desc: '노란 첫 화면과 굵은 제목으로 눈에 띄는 학원', img: '/builder/design-9.png', color: '#ffe14d' },
  { name: '프로필 모노', desc: '강사 프로필과 실적을 앞세운 흑백 톤', img: '/builder/design-10.png', color: '#222222' },
  { name: '소식·지점 카드', desc: '소식과 지점을 카드로 정리한 여러 지점 학원', img: '/builder/design-11.png', color: '#24313d' },
];
// 영역별 모양: 내용이 꽉 찬 부분만 잘라 둔 그림 (public/builder/shapes)
const areaShapes = [
  { key: 'banner', name: '메인 배너', count: 10 },
  { key: 'nav', name: '상단 메뉴', count: 11 },
  { key: 'about', name: '학원 소개', count: 10 },
  { key: 'consult', name: '상담 신청', count: 10 },
];
const questions = [
  ['홈페이지를 만들 줄 몰라도 되나요?', '네. 예시 화면에서 글을 눌러 고치고, 사진을 눌러 내 컴퓨터의 사진으로 바꾸기만 하면 됩니다.'],
  ['디자인을 바꾸면 내용이 사라지지 않나요?', '아니요. 디자인을 바꿔도 글과 사진은 그대로 두고 색·글꼴·모양만 바뀝니다. 되돌리기도 언제든 가능합니다.'],
  ['만든 홈페이지는 어디에 올리나요?', '📦 홈페이지 파일로 내보내기를 누르면 만든 사이트가 파일로 저장됩니다. 이 파일을 호스팅이나 서버에 올리면 됩니다. 도메인과 서버 비용은 별도입니다.'],
];

export function StudioLanding() {
  const [menuOpen, setMenuOpen] = useState(false);
  const [openQuestion, setOpenQuestion] = useState<number | null>(0);
  return (
    <div className="studio-site">
      <div className="studio-top">
        <header className="studio-header studio-container">
          <a href="#" className="studio-logo" aria-label="webay 홈"><Image src="/webay-logo.png" alt="webay" width={655} height={144} className="studio-logo-image" priority /></a>
          <nav className={menuOpen ? 'studio-nav is-open' : 'studio-nav'} aria-label="주요 메뉴">
            {[['블록 모양', '#shapes'], ['만드는 과정', '#process'], ['디자인 11종', '#designs'], ['자주 묻는 질문', '#faq']].map(([name, href]) => <a key={href} href={href} onClick={() => setMenuOpen(false)}>{name}</a>)}
          </nav>
          <a href="#designs" className="studio-button header-cta">디자인 보기 <ArrowUpRight size={14} /></a>
          <button className="studio-menu" onClick={() => setMenuOpen(!menuOpen)} aria-label={menuOpen ? '메뉴 닫기' : '메뉴 열기'} aria-expanded={menuOpen}>{menuOpen ? <X /> : <Menu />}</button>
        </header>
        <main id="main-content">
          <section className="studio-hero studio-container">
            <p className="studio-eyebrow">학원 홈페이지 빌더 · webay</p>
            <h1><span className="studio-nowrap">완전 무료로 만드는</span><br /><span>완성도 높은 <span className="studio-nowrap">학원 홈페이지</span></span></h1>
            <p className="studio-description">시중 맞춤 제작은 10만원부터. webay는 무료로, 10분이면 우리 학원 홈페이지가 완성됩니다.<br />눌러서 바로 고치고, 휴대폰에서도 자동으로 예쁘게 보입니다.</p>
            <a href="#designs" className="studio-button">디자인 11종 살펴보기 <ArrowRight size={15} /></a>
            <div className="hero-stage">
              <ul className="hero-badges" aria-label="webay 장점">
                {heroBadges.slice(0, 3).map(b => <HeroBadge key={b.title} {...b} />)}
              </ul>
              <div className="hero-mock" aria-label="webay로 만든 학원 홈페이지 미리보기">
                <div className="mock-screen"><Image src="/builder/result-home.png" alt="새봄학원 예시 홈페이지 (노트북 화면)" width={1440} height={900} priority className="mock-image" /></div>
                <div className="mock-base" />
                <div className="mock-phone"><Image src="/builder/phone-home.png" alt="새봄학원 예시 홈페이지 (휴대폰 화면)" width={780} height={1688} className="mock-image" /></div>
              </div>
              <ul className="hero-badges" aria-label="webay 장점 (계속)">
                {heroBadges.slice(3).map(b => <HeroBadge key={b.title} {...b} />)}
              </ul>
            </div>
          </section>
          <div className="design-marquee" aria-label="디자인 11종 썸네일 흐름">
            <div className="design-marquee-track">
              {[...designs, ...designs].map((d, i) => (
                <figure key={i} aria-hidden={i >= designs.length}>
                  <img src={d.img} alt={i < designs.length ? `${d.name} 디자인` : ''} width={1440} height={900} loading="lazy" />
                  <figcaption>{d.name}</figcaption>
                </figure>
              ))}
            </div>
          </div>
          <section id="process" className="studio-process studio-container studio-section">
            <SectionHeading eyebrow="HOW IT WORKS" title="복잡한 준비 없이, 세 단계로." description="학원 정보는 한 번만 넣으면 모든 페이지에 자동으로 채워집니다." />
            <div className="studio-steps">{[
              { icon: MessageSquare, title: '학원 정보를 넣습니다', description: '학원 이름, 전화, 주소를 한 번만 적으면 모든 페이지에 자동으로 들어갑니다.', color: 'green' },
              { icon: Layers3, title: '디자인을 고릅니다', description: '11가지 디자인 중 하나를 고르면 내용은 그대로 두고 색·글꼴·모양만 바뀝니다.', color: 'blue' },
              { icon: Code2, title: '눌러서 고치고 내보냅니다', description: '글은 눌러서 바로 고치고, 완성한 홈페이지는 파일로 내보내 어디서든 엽니다.', color: 'pink' },
            ].map((step, i) => <article key={step.title}><span className={'step-icon ' + step.color}><step.icon size={24} /></span><span className="step-number">0{i + 1}</span><h3>{step.title}</h3><p>{step.description}</p></article>)}</div>
          </section>
          <figure className="studio-result studio-container"><Image src="/builder/result-home.png" alt="새봄학원 예시 홈페이지 첫 화면" width={1440} height={900} className="result-shot" priority /><figcaption>이것이 실제 결과물입니다. 예시 학원(새봄학원) 홈페이지의 첫 화면.</figcaption></figure>
          <section className="studio-callout"><div className="studio-container"><p className="studio-eyebrow">BLOCKS, NOT TEMPLATES</p><h2>영역마다 10~13가지 모양,<br />그림으로 골라 넣으세요.</h2><p>메인 배너·메뉴·학원 소개·상담 신청까지, 필요한 영역을 그림으로 보고 고릅니다.</p><a href="#shapes" className="studio-button">블록 모양 보기 <ArrowUpRight size={15} /></a></div></section>
          <section id="shapes" className="studio-work studio-section"><div className="studio-container"><SectionHeading eyebrow="BLOCK SHAPES" title="영역마다 10~13가지 모양." description="메인 배너·상단 메뉴·학원 소개·상담 신청. 같은 내용을 넣고 모양만 바꾼 그림입니다." /><AreaShowcase /></div></section>
          <section id="features" className="studio-services studio-section studio-container">
            <SectionHeading eyebrow="WHAT YOU GET" title="색 21가지, 글꼴 6종, 그리고 영역별 모양." description="실제 학원 사이트 526곳을 참고해 만들었습니다." />
            <div className="studio-service-grid"><div className="studio-design-art" aria-label="학원 홈페이지 편집 화면 캡처"><span className="design-art-label">CLICK, EDIT,<br />DONE.</span><div className="design-orbit" /><div className="design-window"><div className="window-bar"><i /><i /><i /><span>학원 홈페이지 빌더</span></div><div className="window-body"><Image src="/builder/editor-zoom.png" alt="편집 화면에서 제목을 눌러 고치는 모습" width={1200} height={750} className="builder-shot" /></div></div><div className="design-tag"><Code2 size={19} /> 설치할 것 없음</div><span className="design-art-footer">webay · ACADEMY HOMEPAGE BUILDER</span></div><div className="studio-service-copy"><p className="studio-eyebrow">FLEXIBLE. SIMPLE. YOURS.</p><h2>우리 학원에 맞는 모습을,<br />골라 조립하세요.</h2><p>색과 글꼴을 고르면 사이트 전체가 한 번에 바뀝니다.<br />필요한 영역만 골라 넣는 조립식 홈페이지입니다.</p>{[['01', '영역 모양 10~13가지', '메인 배너, 메뉴, 학원 소개, 상담 신청 등 영역마다 그림으로 골라 넣습니다.'], ['02', '색 21가지 · 글꼴 6종', '브랜드 색과 글꼴을 고르면 사이트 전체가 한 번에 바뀝니다.'], ['03', '홈페이지 파일로 내보내기', '완성한 홈페이지는 파일로 내보내 바로 열 수 있습니다.']].map(([num, title, desc]) => <div className="service-line" key={num}><span>{num}</span><div><h3>{title}</h3><p>{desc}</p></div><ArrowUpRight size={18} /></div>)}</div></div>
          </section>
          <section id="designs" className="studio-work studio-section"><div className="studio-container"><SectionHeading eyebrow="DESIGN 11 STYLES" title="11가지 디자인, 통째로 바꿔 보세요." description="내용은 그대로 두고 디자인만 바꿔 비교할 수 있습니다. 마음에 안 들면 되돌리면 됩니다." /><DesignShowcase /></div></section>
          <section id="faq" className="studio-faq studio-container studio-section"><div><p className="studio-eyebrow">A LITTLE MORE ABOUT IT</p><h2>궁금한 점부터<br />편하게 풀어볼게요.</h2><p>처음부터 모든 것을 알 필요는 없어요.</p><span className="studio-promise"><Check size={16} /> 눌러서 고치기 · 학원 정보 한 번 · 파일로 내보내기</span></div><div className="faq-list">{questions.map(([q, a], i) => <div className="faq-item" key={q}><button onClick={() => setOpenQuestion(openQuestion === i ? null : i)} aria-expanded={openQuestion === i} aria-controls={'faq-answer-' + i}>{q}{openQuestion === i ? <Minus size={18} /> : <Plus size={18} />}</button><p id={'faq-answer-' + i} hidden={openQuestion !== i}>{a}</p></div>)}</div></section>
          <section className="studio-closing studio-container"><h2>좋은 학원 홈페이지, 오늘 시작하세요.</h2><p>예시 화면에서 바로 고쳐 보세요. 따로 설치할 것은 없습니다.</p><a className="studio-button" href="#designs">디자인 살펴보기 <ArrowUpRight size={16} /></a></section>
        </main>
      </div>
      <footer className="studio-footer"><div className="studio-container"><a href="#" className="footer-wordmark">webay.</a><span>webay가 만든 학원 홈페이지 빌더 · 블록을 골라 눌러서 고치는 학원 홈페이지</span><nav aria-label="하단 메뉴"><a href="#shapes">블록 모양</a><a href="#process">만드는 과정</a><a href="#faq">FAQ</a></nav><small>© {new Date().getFullYear()} webay</small><a href="#" aria-label="맨 위로">↑</a></div></footer>
    </div>
  );
}

// 영역 탭 + 큰 미리보기 한 장 + 번호 칩. 번호를 누르거나 4초마다 다음 모양으로 넘어간다.
function AreaShowcase() {
  const [area, setArea] = useState(0);
  const [shape, setShape] = useState(0);
  const [paused, setPaused] = useState(false);
  const current = areaShapes[area];

  useEffect(() => {
    if (paused || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const timer = window.setInterval(() => setShape(s => (s + 1) % current.count), 4000);
    return () => window.clearInterval(timer);
  }, [area, paused, current.count]);

  const pickArea = (i: number) => { setArea(i); setShape(0); };

  return (
    <div className="area-showcase">
      <div className="area-tabs" role="tablist" aria-label="영역 고르기">
        {areaShapes.map((a, i) => (
          <button key={a.key} type="button" role="tab" aria-selected={i === area} className={i === area ? 'area-tab is-active' : 'area-tab'} onClick={() => pickArea(i)}>{a.name}</button>
        ))}
      </div>
      <div className="area-stage" onMouseEnter={() => setPaused(true)} onMouseLeave={() => setPaused(false)}>
        <img key={`${current.key}-${shape}`} src={`/builder/shapes/${current.key}-${shape + 1}.png`} alt={`${current.name} ${shape + 1}번 모양`} className="area-shot" />
      </div>
      <div className="area-controls">
        <div className="area-chips" role="group" aria-label={`${current.name} 모양 번호`}>
          {Array.from({ length: current.count }, (_, i) => (
            <button key={i} type="button" aria-pressed={i === shape} className={i === shape ? 'area-chip is-active' : 'area-chip'} onClick={() => setShape(i)}>{String(i + 1).padStart(2, '0')}</button>
          ))}
        </div>
        <p className="area-caption"><b>{current.name}</b> · {shape + 1} / {current.count}가지 모양 · 같은 내용, 모양만 다릅니다</p>
      </div>
    </div>
  );
}

// 디자인 11종: 큰 미리보기 한 장 + 이름 칩(색 점). 칩을 고르면 미리보기가 바뀐다.
function DesignShowcase() {
  const [active, setActive] = useState(0);
  const design = designs[active];
  return (
    <div className="design-showcase">
      <img key={design.img} src={design.img} alt={`${design.name} 디자인 미리보기`} className="design-shot" />
      <div className="design-picker" role="group" aria-label="디자인 고르기">
        {designs.map((d, i) => (
          <button key={d.name} type="button" aria-pressed={i === active} className={i === active ? 'design-chip is-active' : 'design-chip'} onClick={() => setActive(i)}>
            <i style={{ background: d.color }} />{d.name}
          </button>
        ))}
      </div>
      <p className="design-caption"><b>{design.name}</b> · {design.desc} · 편집 화면에서 바로 적용</p>
    </div>
  );
}

// 히어로 옆 장점 배지 6개 (무료 · 디자인 · 편집 · 휴대폰 · 주소 · 상담)
const heroBadges = [
  { icon: Gift, title: '완전 무료', sub: '시중 맞춤 제작 10만원부터' },
  { icon: Palette, title: '디자인 11종', sub: '학원 사이트 500여 곳 분석' },
  { icon: MousePointerClick, title: '눌러서 바로 고치기', sub: '보이는 그대로 편집' },
  { icon: Smartphone, title: '휴대폰 자동 대응', sub: '따로 만들 필요 없음' },
  { icon: Globe, title: '우리학원.webay.art', sub: '내 주소로 바로 공개' },
  { icon: MessageSquare, title: '상담 신청 바로 받기', sub: '상담 신청 폼 기본 포함' },
];

function HeroBadge({ icon: Icon, title, sub }: { icon: typeof Gift; title: string; sub: string }) {
  return <li className="hero-badge"><span className="badge-icon"><Icon size={16} /></span><span><strong>{title}</strong><small>{sub}</small></span></li>;
}

function SectionHeading({ eyebrow, title, description }: { eyebrow: string; title: string; description: string }) {
  return <div className="studio-section-heading"><p className="studio-eyebrow">{eyebrow}</p><h2>{title}</h2><p>{description}</p></div>;
}
