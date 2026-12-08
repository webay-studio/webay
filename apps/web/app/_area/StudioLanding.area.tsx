'use client';

import { useEffect, useState } from 'react';
import Image from 'next/image';
import { ArrowUpRight, ArrowRight, Check, Code2, Globe, Gift, Layers3, MessageSquare, Menu, MousePointerClick, Palette, Smartphone, X, Plus, Minus } from 'lucide-react';

import { designs, type Design } from './designs.data';

// 숫자는 조립기 기준 (T-104): 블록 모양 954가지 · 영역 35종 · 처음 고르는 디자인 59가지 · 조사한 학원 419곳(→ '400여 곳')
const STATS = { designs: designs.length, shapes: 954, areas: 35, academies: '400여' };
// 영역별 모양: 내용이 꽉 찬 부분만 잘라 둔 예시 그림 count장 (public/builder/shapes). total = 조립기에 실제 있는 그 영역 모양 수
const areaShapes = [
  { key: 'banner', name: '메인 배너', count: 10, total: 107 },
  { key: 'nav', name: '상단 메뉴', count: 11, total: 70 },
  { key: 'about', name: '학원 소개', count: 10, total: 34 },
  { key: 'consult', name: '상담 신청', count: 10, total: 42 },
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
            {[['블록 모양', '#shapes'], ['만드는 과정', '#process'], ['디자인 59가지', '#designs'], ['자주 묻는 질문', '#faq']].map(([name, href]) => <a key={href} href={href} onClick={() => setMenuOpen(false)}>{name}</a>)}
          </nav>
          <a href="#designs" className="studio-button header-cta">디자인 보기 <ArrowUpRight size={14} /></a>
          <button className="studio-menu" onClick={() => setMenuOpen(!menuOpen)} aria-label={menuOpen ? '메뉴 닫기' : '메뉴 열기'} aria-expanded={menuOpen}>{menuOpen ? <X /> : <Menu />}</button>
        </header>
        <main id="main-content">
          <section className="studio-hero studio-container">
            <p className="hero-pill"><b>무료</b>학원 400여 곳을 분석한 디자인 59가지</p>
            <h1><span className="studio-nowrap">완전 무료로 만드는</span><br /><span>완성도 높은 <span className="studio-nowrap">학원 홈페이지</span></span></h1>
            <p className="studio-description"><span className="studio-nowrap">디자인 59가지에</span> <span className="studio-nowrap">954가지 모양을</span> <span className="studio-nowrap">마음대로 조합</span> · <b className="studio-free">모두 무료</b><br />시중 맞춤 제작은 10만원부터. webay는 10분이면 우리 학원 홈페이지가 완성됩니다.</p>
            <a href="#designs" className="studio-button">디자인 59가지 살펴보기 <ArrowRight size={15} /></a>
            <ul className="hero-stats" aria-label="webay 숫자">
              <li><strong>{STATS.designs}<small>가지</small></strong><span>처음 고르는 디자인</span></li>
              <li><strong>{STATS.shapes}<small>가지</small></strong><span>블록 모양 ({STATS.areas}개 영역)</span></li>
              <li><strong>{STATS.academies}<small>곳</small></strong><span>분석한 학원 홈페이지</span></li>
              <li><strong>0<small>원</small></strong><span>디자인·모양 모두 무료</span></li>
            </ul>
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
          <div className="design-marquee" aria-label="디자인 59가지 썸네일 흐름">
            {[designs.slice(0, 30), designs.slice(30)].map((row, r) => (
              <div key={r} className={r ? 'design-marquee-track is-reverse' : 'design-marquee-track'}>
                {[...row, ...row].map((d, i) => (
                  <figure key={i} aria-hidden={i >= row.length}>
                    <img src={`/builder/designs/${d.id}.webp`} alt={i < row.length ? `${d.name} 디자인` : ''} width={960} height={600} loading="lazy" decoding="async" />
                    <figcaption>{d.name}</figcaption>
                  </figure>
                ))}
              </div>
            ))}
          </div>
          <section id="process" className="studio-process studio-container studio-section">
            <SectionHeading eyebrow="HOW IT WORKS" title="복잡한 준비 없이, 세 단계로." description="학원 정보는 한 번만 넣으면 모든 페이지에 자동으로 채워집니다." />
            <div className="studio-steps">{[
              { icon: MessageSquare, title: '학원 정보를 넣습니다', description: '학원 이름, 전화, 주소를 한 번만 적으면 모든 페이지에 자동으로 들어갑니다.', color: 'green' },
              { icon: Layers3, title: '디자인을 고릅니다', description: '무료 디자인 59가지 중 하나를 고르면 내용은 그대로 두고 색·글꼴·모양만 바뀝니다.', color: 'blue' },
              { icon: Code2, title: '눌러서 고치고 내보냅니다', description: '글은 눌러서 바로 고치고, 완성한 홈페이지는 파일로 내보내 어디서든 엽니다.', color: 'pink' },
            ].map((step, i) => <article key={step.title}><span className={'step-icon ' + step.color}><step.icon size={24} /></span><span className="step-number">0{i + 1}</span><h3>{step.title}</h3><p>{step.description}</p></article>)}</div>
          </section>
          <figure className="studio-result studio-container"><Image src="/builder/result-home.png" alt="새봄학원 예시 홈페이지 첫 화면" width={1440} height={900} className="result-shot" priority /><figcaption>이것이 실제 결과물입니다. 예시 학원(새봄학원) 홈페이지의 첫 화면.</figcaption></figure>
          <section className="studio-callout"><div className="studio-container"><p className="studio-eyebrow">BLOCKS, NOT TEMPLATES</p><h2><span className="studio-nowrap">35개 영역,</span> <span className="studio-nowrap">954가지 모양을</span><br /><span className="studio-nowrap">마음대로 조합하세요.</span></h2><p>메인 배너·메뉴·학원 소개·상담 신청까지, 영역마다 모양을 그림으로 보고 바꿔 끼웁니다. 모두 무료입니다.</p><a href="#shapes" className="studio-button">블록 모양 보기 <ArrowUpRight size={15} /></a></div></section>
          <section id="shapes" className="studio-work studio-section"><div className="studio-container"><SectionHeading eyebrow="BLOCK SHAPES · 954" title="같은 자리에, 모양만 바꿔 끼우기." description="글과 사진은 그대로 두고 영역 하나의 모양만 갈아 끼웁니다. 35개 영역에 모양 954가지가 있습니다." /><SwapFigure /><AreaShowcase /></div></section>
          <section id="features" className="studio-services studio-section studio-container">
            <SectionHeading eyebrow="WHAT YOU GET" title="색 21가지, 글꼴 6종, 그리고 영역별 모양." description="학원 홈페이지 400여 곳을 분석해 만들었습니다." />
            <div className="studio-service-grid"><div className="studio-design-art" aria-label="학원 홈페이지 편집 화면 캡처"><span className="design-art-label">CLICK, EDIT,<br />DONE.</span><div className="design-orbit" /><div className="design-window"><div className="window-bar"><i /><i /><i /><span>학원 홈페이지 빌더</span></div><div className="window-body"><Image src="/builder/editor-zoom.png" alt="편집 화면에서 제목을 눌러 고치는 모습" width={1200} height={750} className="builder-shot" /></div></div><div className="design-tag"><Code2 size={19} /> 설치할 것 없음</div><span className="design-art-footer">webay · ACADEMY HOMEPAGE BUILDER</span></div><div className="studio-service-copy"><p className="studio-eyebrow">FLEXIBLE. SIMPLE. YOURS.</p><h2>우리 학원에 맞는 모습을,<br />골라 조립하세요.</h2><p>색과 글꼴을 고르면 사이트 전체가 한 번에 바뀝니다.<br />필요한 영역만 골라 넣는 조립식 홈페이지입니다.</p>{[['01', '35개 영역 · 모양 954가지', '메인 배너, 메뉴, 학원 소개, 상담 신청 등 영역마다 그림으로 골라 바꿔 끼웁니다.'], ['02', '색 21가지 · 글꼴 6종', '브랜드 색과 글꼴을 고르면 사이트 전체가 한 번에 바뀝니다.'], ['03', '홈페이지 파일로 내보내기', '완성한 홈페이지는 파일로 내보내 바로 열 수 있습니다.']].map(([num, title, desc]) => <div className="service-line" key={num}><span>{num}</span><div><h3>{title}</h3><p>{desc}</p></div><ArrowUpRight size={18} /></div>)}</div></div>
          </section>
          <section id="designs" className="studio-work studio-section"><div className="studio-container"><SectionHeading eyebrow="59 DESIGNS · ALL FREE" title="디자인 59가지, 모두 무료입니다." description="학원 홈페이지 400여 곳을 분석해 만든 디자인입니다. 내용은 그대로 두고 디자인만 통째로 바꿔 비교하세요." /><DesignShowcase /></div></section>
          <section id="faq" className="studio-faq studio-container studio-section"><div><p className="studio-eyebrow">A LITTLE MORE ABOUT IT</p><h2>궁금한 점부터<br />편하게 풀어볼게요.</h2><p>처음부터 모든 것을 알 필요는 없어요.</p><span className="studio-promise"><Check size={16} /> 눌러서 고치기 · 학원 정보 한 번 · 파일로 내보내기</span></div><div className="faq-list">{questions.map(([q, a], i) => <div className="faq-item" key={q}><button onClick={() => setOpenQuestion(openQuestion === i ? null : i)} aria-expanded={openQuestion === i} aria-controls={'faq-answer-' + i}>{q}{openQuestion === i ? <Minus size={18} /> : <Plus size={18} />}</button><p id={'faq-answer-' + i} hidden={openQuestion !== i}>{a}</p></div>)}</div></section>
          <section className="studio-closing studio-container"><h2>좋은 학원 홈페이지, 오늘 시작하세요.</h2><p>디자인 59가지 · 모양 954가지, 모두 무료. 따로 설치할 것은 없습니다.</p><a className="studio-button" href="#designs">디자인 59가지 살펴보기 <ArrowUpRight size={16} /></a></section>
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
        <p className="area-caption"><b>{current.name}</b> 예시 {shape + 1} / {current.count} · 이 영역 모양은 모두 {current.total}가지 · 같은 내용, 모양만 다릅니다</p>
      </div>
    </div>
  );
}

// 디자인 59가지: 썸네일 격자. 처음엔 12개만, '전체 59가지 보기'로 펼친다. 색 계열·첫 화면 종류 칩으로 거를 수 있다.
const FAMILIES: [string, string][] = [['남색', '#1c2b4a'], ['파랑', '#2563eb'], ['초록·청록', '#14807a'], ['보라', '#7c3aed'], ['빨강·분홍', '#c2375c'], ['주황·노랑·갈색', '#e8a317'], ['검정·회색', '#4b5160']];
// 처음 12개는 색·첫 화면이 고루 섞이게 고른 대표 디자인. 나머지는 조립기 순서대로 뒤에 붙는다.
const FEATURED = ['charcoal', 'black', 'yellow', 'c25', 'mint', 'c13', 'olive', 'c33', 'c37', 'c46', 'c10', 'c21'];
const ordered = [...FEATURED.map(id => designs.find(d => d.id === id)!).filter(Boolean), ...designs.filter(d => !FEATURED.includes(d.id))];
const HEROES = ['사진·영상 크게', '카드·바로가기', '글·제목 중심', '배너 없이 내용부터'];
const FIRST = 12;
function DesignShowcase() {
  const [family, setFamily] = useState<string | null>(null);
  const [hero, setHero] = useState<string | null>(null);
  const [open, setOpen] = useState(false);
  const byFamily = (d: Design) => !family || d.family === family;
  const byHero = (d: Design) => !hero || d.hero === hero;
  const list = ordered.filter(d => byFamily(d) && byHero(d));
  const shown = open ? list : list.slice(0, FIRST);
  const chip = (active: boolean, label: string, n: number, onClick: () => void, dot?: string) => (
    <button key={label} type="button" aria-pressed={active} disabled={!n && !active} className={active ? 'design-chip is-active' : 'design-chip'} onClick={onClick}>
      {dot && <i style={{ background: dot }} />}{label}<em>{n}</em>
    </button>
  );
  return (
    <div className="design-showcase">
      <div className="design-filters">
        <div className="design-picker" role="group" aria-label="색 계열로 거르기">
          <span className="design-filter-label">색 계열</span>
          {chip(!family, '전체', designs.filter(byHero).length, () => setFamily(null))}
          {FAMILIES.map(([f, dot]) => chip(family === f, f, designs.filter(d => d.family === f && byHero(d)).length, () => setFamily(family === f ? null : f), dot))}
        </div>
        <div className="design-picker" role="group" aria-label="첫 화면 종류로 거르기">
          <span className="design-filter-label">첫 화면</span>
          {chip(!hero, '전체', designs.filter(byFamily).length, () => setHero(null))}
          {HEROES.map(h => chip(hero === h, h, designs.filter(d => d.hero === h && byFamily(d)).length, () => setHero(hero === h ? null : h)))}
        </div>
      </div>
      <p className="design-result" aria-live="polite"><b>{list.length}가지</b> 디자인{family || hero ? ` · ${[family, hero].filter(Boolean).join(' · ')}` : ''} · 모두 무료</p>
      <ul className="design-grid">
        {shown.map(d => (
          <li key={d.id} className="design-card">
            <img src={`/builder/designs/${d.id}.webp`} alt={`${d.name} 디자인 첫 화면`} width={960} height={600} loading="lazy" decoding="async" />
            <div><strong><i style={{ background: d.color }} />{d.name}</strong><p>{d.desc}</p></div>
          </li>
        ))}
      </ul>
      {list.length > FIRST && (
        <button type="button" className="design-more" aria-expanded={open} onClick={() => { if (open) document.getElementById('designs')?.scrollIntoView(); setOpen(!open); }}>
          {open ? '접기' : `전체 ${list.length}가지 보기`} {open ? <Minus size={15} /> : <Plus size={15} />}
        </button>
      )}
      <p className="design-caption">고른 디자인은 편집 화면에서 바로 적용 · 마음에 안 들면 언제든 다른 디자인으로 바꿀 수 있습니다</p>
    </div>
  );
}

// '모양 바꿔 끼우기' 그림: 왼쪽 페이지 뼈대의 메인 배너 자리에, 오른쪽 메인 배너 모양 4가지 중 고른 것을 끼운다.
const SWAP = [1, 4, 6, 8];
function SwapFigure() {
  const [pick, setPick] = useState(0);
  return (
    <figure className="swap-figure">
      <div className="swap-page" aria-hidden="true">
        <span className="swap-bar" />
        <div className="swap-slot"><img key={pick} src={`/builder/shapes/banner-${SWAP[pick]}.png`} alt="" /><em>메인 배너 자리</em></div>
        <span className="swap-block" /><span className="swap-block short" /><span className="swap-bar dark" />
      </div>
      <div className="swap-arrow" aria-hidden="true"><ArrowRight size={22} /><span>바꿔 끼우기</span></div>
      <div className="swap-options" role="group" aria-label="메인 배너 모양 고르기">
        {SWAP.map((n, i) => (
          <button key={n} type="button" aria-pressed={i === pick} className={i === pick ? 'swap-option is-active' : 'swap-option'} onClick={() => setPick(i)}>
            <img src={`/builder/shapes/banner-${n}.png`} alt={`메인 배너 모양 ${i + 1}`} loading="lazy" /><span>모양 {String(i + 1).padStart(2, '0')}</span>
          </button>
        ))}
      </div>
      <figcaption>메인 배너 자리 하나에도 모양이 107가지. 골라 끼우면 <span className="studio-nowrap">글·사진은</span> 그대로 두고 모양만 바뀝니다. 다른 영역도 똑같습니다.</figcaption>
    </figure>
  );
}

// 히어로 옆 장점 배지 6개 (무료 · 디자인 · 편집 · 휴대폰 · 주소 · 상담)
const heroBadges = [
  { icon: Gift, title: '완전 무료', sub: '시중 맞춤 제작 10만원부터' },
  { icon: Palette, title: '디자인 59가지', sub: '학원 400여 곳 분석' },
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
