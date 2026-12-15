'use client';

import { useState } from 'react';
import Image from 'next/image';
import { ArrowUpRight, ArrowRight, Check, ClipboardList, Code2, Layers3, MessageSquare, Menu, MousePointerClick, Smartphone, X, Plus, Minus, type LucideIcon } from 'lucide-react';

import { designs, type Design } from './designs.data';

// 소개 화면 강점은 세 가지만 (T-164): 많은 디자인 · 전부 무료 · 호스팅도 무료. 디자인 개수·분석한 학원 수 같은 숫자는 화면에 쓰지 않는다.
const STRENGTHS = [
  { title: '많은 디자인', sub: '골라서 바로 적용' },
  { title: '전부 무료', sub: '디자인·모양 모두' },
  { title: '호스팅도 무료', sub: '우리학원.webay.art로 공개' },
];
const questions = [
  ['홈페이지를 만들 줄 몰라도 되나요?', '네. 예시 화면에서 글을 눌러 고치고, 사진을 눌러 내 컴퓨터의 사진으로 바꾸기만 하면 됩니다.'],
  ['디자인을 바꾸면 내용이 사라지지 않나요?', '아니요. 디자인을 바꿔도 글과 사진은 그대로 두고 색·글꼴·모양만 바뀝니다. 되돌리기도 언제든 가능합니다.'],
  ['만든 홈페이지는 어디에 올리나요?', 'webay가 우리학원.webay.art 같은 주소로 무료로 올려 둡니다(호스팅 무료). 원하면 홈페이지 파일로 내보내 다른 곳에 올릴 수도 있습니다.'],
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
            {[['블록 모양', '#shapes'], ['만드는 과정', '#process'], ['디자인', '#designs'], ['자주 묻는 질문', '#faq']].map(([name, href]) => <a key={href} href={href} onClick={() => setMenuOpen(false)}>{name}</a>)}
          </nav>
          <div className="header-actions"><a href="/login" className="header-login">로그인</a><a href="/signup" className="studio-button header-cta">무료로 시작하기 <ArrowUpRight size={14} /></a></div>
          <button className="studio-menu" onClick={() => setMenuOpen(!menuOpen)} aria-label={menuOpen ? '메뉴 닫기' : '메뉴 열기'} aria-expanded={menuOpen}>{menuOpen ? <X /> : <Menu />}</button>
        </header>
        <main id="main-content">
          <section className="studio-hero studio-container">
            <p className="hero-tag">학원 홈페이지를 무료로 만드는 곳</p>
            <h1><span className="studio-nowrap">수많은 디자인,</span><br /><span className="studio-nowrap">전부 무료</span></h1>
            <p className="studio-description"><span className="studio-nowrap">디자인도, 호스팅도 무료.</span> <span className="studio-nowrap">금방 우리 학원</span> <span className="studio-nowrap">홈페이지가 생겨요.</span></p>
            <a href="#designs" className="studio-button">디자인 살펴보기 <ArrowRight size={15} /></a>
            <div className="hero-stage">
              <ul className="hero-badges" aria-label="webay 장점">
                {heroBadges.slice(0, 2).map(b => <HeroBadge key={b.title} {...b} />)}
              </ul>
              <div className="hero-mock" aria-label="webay로 만든 학원 홈페이지 미리보기">
                <div className="mock-screen"><Image src="/builder/result-home.png" alt="새봄학원 예시 홈페이지 (노트북 화면)" width={1440} height={900} priority className="mock-image" /></div>
                <div className="mock-base" />
                <div className="mock-phone">
                  <div className="mock-phone-screen">
                    <div className="mock-status" aria-hidden="true">
                      <span className="mock-time">9:41</span>
                      <i className="mock-island" />
                      <span className="mock-sys">
                        <svg viewBox="0 0 18 12" aria-hidden="true"><rect x="0" y="8" width="3" height="4" rx="0.8" /><rect x="5" y="5.5" width="3" height="6.5" rx="0.8" /><rect x="10" y="3" width="3" height="9" rx="0.8" /><rect x="15" y="0" width="3" height="12" rx="0.8" /></svg>
                        <svg viewBox="0 0 16 12" aria-hidden="true"><path d="M8 2.6c2.2 0 4.2.8 5.7 2.2l1.1-1.1C12.9 2.2 10.5 1.2 8 1.2S3.1 2.2 1.2 3.7l1.1 1.1C3.8 3.4 5.8 2.6 8 2.6zm0 3.4c1.3 0 2.5.5 3.4 1.3l1.1-1.1C11.2 5.1 9.7 4.5 8 4.5s-3.2.6-4.5 1.7l1.1 1.1C5.5 6.5 6.7 6 8 6zm0 3.4 1.5-1.5C9.1 7.5 8.6 7.3 8 7.3s-1.1.2-1.5.6L8 9.4z" /></svg>
                        <svg viewBox="0 0 26 12" aria-hidden="true"><rect x="0.5" y="0.5" width="22" height="11" rx="3" fill="none" stroke="currentColor" strokeOpacity="0.45" /><rect x="2" y="2" width="17" height="8" rx="1.8" /><rect x="23.5" y="4" width="1.8" height="4" rx="0.8" fillOpacity="0.5" /></svg>
                      </span>
                    </div>
                    <Image src="/builder/phone-home.png" alt="새봄학원 예시 홈페이지 (휴대폰 화면)" width={780} height={1688} className="mock-image mock-phone-image" />
                    <div className="mock-home" aria-hidden="true"><i className="mock-homebar" /></div>
                  </div>
                </div>
              </div>
              <ul className="hero-badges" aria-label="webay 장점 (계속)">
                {heroBadges.slice(2).map(b => <HeroBadge key={b.title} {...b} />)}
              </ul>
            </div>
            <ul className="hero-stats" aria-label="webay 강점">
              {STRENGTHS.map(s => <li key={s.title}><strong><Check size={16} />{s.title}</strong><span>{s.sub}</span></li>)}
            </ul>
          </section>
          <div className="design-marquee" aria-label="디자인 썸네일 흐름">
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
              { icon: Layers3, title: '디자인을 고릅니다', description: '무료 디자인 중 하나를 고르면 내용은 그대로 두고 색·글꼴·모양만 바뀝니다.', color: 'blue' },
              { icon: Code2, title: '눌러서 고치고 공개합니다', description: '글은 눌러서 바로 고치고, 완성한 홈페이지는 무료 주소로 바로 공개합니다.', color: 'pink' },
            ].map((step, i) => <article key={step.title}><span className={'step-icon ' + step.color}><step.icon size={24} /></span><span className="step-number">0{i + 1}</span><h3>{step.title}</h3><p>{step.description}</p></article>)}</div>
          </section>
          <figure className="studio-result studio-container"><Image src="/builder/result-home.png" alt="새봄학원 예시 홈페이지 첫 화면" width={1440} height={900} className="result-shot" priority /><figcaption>이것이 실제 결과물입니다. 예시 학원(새봄학원) 홈페이지의 첫 화면.</figcaption></figure>
          <section className="studio-callout"><div className="studio-container"><p className="studio-eyebrow">BLOCKS, NOT TEMPLATES</p><h2><span className="studio-nowrap">영역마다 모양을</span><br /><span className="studio-nowrap">마음대로 조합하세요.</span></h2><p>메인 배너·메뉴·학원 소개·상담 신청까지, 영역마다 모양을 그림으로 보고 바꿔 끼웁니다. 모두 무료입니다.</p><a href="#shapes" className="studio-button">블록 모양 보기 <ArrowUpRight size={15} /></a></div></section>
          <section id="shapes" className="studio-work studio-section"><div className="studio-container"><SectionHeading eyebrow="TRY IT" title="누르면 모양이 바뀌어요." /><ShapePicker /></div></section>
          <section id="features" className="studio-services studio-section studio-container">
            <SectionHeading eyebrow="WHAT YOU GET" title="색과 글꼴, 그리고 영역별 모양." description="고르고 바꾸기만 하면 우리 학원다운 홈페이지가 됩니다." />
            <div className="studio-service-grid"><div className="studio-design-art" aria-label="학원 홈페이지 편집 화면 캡처"><span className="design-art-label">CLICK, EDIT,<br />DONE.</span><div className="design-orbit" /><div className="design-window"><div className="window-bar"><i /><i /><i /><span>학원 홈페이지 빌더</span></div><div className="window-body"><Image src="/builder/editor-zoom.png" alt="편집 화면에서 제목을 눌러 고치는 모습" width={1200} height={750} className="builder-shot" /></div></div><div className="design-tag"><Code2 size={19} /> 설치할 것 없음</div><span className="design-art-footer">webay · ACADEMY HOMEPAGE BUILDER</span></div><div className="studio-service-copy"><p className="studio-eyebrow">FLEXIBLE. SIMPLE. YOURS.</p><h2>우리 학원에 맞는 모습을,<br />골라 조립하세요.</h2><p>색과 글꼴을 고르면 사이트 전체가 한 번에 바뀝니다.<br />필요한 영역만 골라 넣는 조립식 홈페이지입니다.</p>{[['01', '영역마다 모양 골라 끼우기', '메인 배너, 메뉴, 학원 소개, 상담 신청 등 영역마다 그림으로 골라 바꿔 끼웁니다.'], ['02', '색·글꼴 한 번에 바꾸기', '브랜드 색과 글꼴을 고르면 사이트 전체가 한 번에 바뀝니다.'], ['03', '무료로 바로 공개', '우리학원.webay.art 주소로 무료로 올려 두고, 원하면 파일로 내보낼 수도 있습니다.']].map(([num, title, desc]) => <div className="service-line" key={num}><span>{num}</span><div><h3>{title}</h3><p>{desc}</p></div><ArrowUpRight size={18} /></div>)}</div></div>
          </section>
          <section id="designs" className="studio-work studio-section"><div className="studio-container"><SectionHeading eyebrow="DESIGNS · ALL FREE" title="수많은 디자인, 모두 무료입니다." description="내용은 그대로 두고 디자인만 통째로 바꿔 비교하세요." /><DesignShowcase /></div></section>
          <section id="faq" className="studio-faq studio-container studio-section"><div><p className="studio-eyebrow">A LITTLE MORE ABOUT IT</p><h2>궁금한 점부터<br />편하게 풀어볼게요.</h2><p>처음부터 모든 것을 알 필요는 없어요.</p><span className="studio-promise"><Check size={16} /> 눌러서 고치기 · 학원 정보 한 번 · 무료로 공개</span></div><div className="faq-list">{questions.map(([q, a], i) => <div className="faq-item" key={q}><button onClick={() => setOpenQuestion(openQuestion === i ? null : i)} aria-expanded={openQuestion === i} aria-controls={'faq-answer-' + i}>{q}{openQuestion === i ? <Minus size={18} /> : <Plus size={18} />}</button><p id={'faq-answer-' + i} hidden={openQuestion !== i}>{a}</p></div>)}</div></section>
          <section className="studio-closing studio-container"><h2>좋은 학원 홈페이지, 오늘 시작하세요.</h2><p>디자인도, 호스팅도 무료. 따로 설치할 것은 없습니다.</p><a className="studio-button" href="#designs">디자인 살펴보기 <ArrowUpRight size={16} /></a></section>
        </main>
      </div>
      <footer className="studio-footer"><div className="studio-container"><a href="#" className="footer-wordmark">webay.</a><span>webay가 만든 학원 홈페이지 빌더 · 블록을 골라 눌러서 고치는 학원 홈페이지</span><nav aria-label="하단 메뉴"><a href="#shapes">블록 모양</a><a href="#process">만드는 과정</a><a href="#faq">FAQ</a></nav><small>© {new Date().getFullYear()} webay</small><a href="#" aria-label="맨 위로">↑</a></div></footer>
    </div>
  );
}

// 디자인 목록: 썸네일 격자. 처음엔 12개만, '디자인 더 보기'로 펼친다. 개수 숫자는 보여 주지 않는다(T-164). 색 계열·첫 화면 종류 칩으로 거를 수 있다.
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
      {dot && <i style={{ background: dot }} />}{label}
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
      <p className="design-result" aria-live="polite"><b>{family || hero ? [family, hero].filter(Boolean).join(' · ') : '모든'}</b> 디자인 · 모두 무료</p>
      <ul className="design-grid">
        {shown.map(d => (
          <li key={d.id} className="design-card">
            <img src={`/builder/designs/${d.id}.webp`} alt={`${d.name} 디자인 첫 화면`} width={960} height={600} loading="lazy" decoding="async" />
            <div><strong>{d.name}</strong><p>{d.desc}</p></div>
          </li>
        ))}
      </ul>
      {list.length > FIRST && (
        <button type="button" className="design-more" aria-expanded={open} onClick={() => { if (open) document.getElementById('designs')?.scrollIntoView(); setOpen(!open); }}>
          {open ? '접기' : '디자인 더 보기'} {open ? <Minus size={15} /> : <Plus size={15} />}
        </button>
      )}
      <p className="design-caption">고른 디자인은 편집 화면에서 바로 적용 · 마음에 안 들면 언제든 다른 디자인으로 바꿀 수 있습니다</p>
    </div>
  );
}

// 모양 바꿔 보기 (T-164): 미리보기 하나 + 확실히 다른 메인 배너 모양 4개. 숫자·설명 문장 없이 눌러 보기만.
// 그림: public/builder/shapes/swap-1~4.webp (조립기 메인배너 1·2·8·38번, 과목 사진은 tools/site-builder/samples/과목사진)
const SHAPES = ['사진 가득', '글·사진 두 칸', '가운데 상자', '카드 두 장'];
function ShapePicker() {
  const [pick, setPick] = useState(0);
  return (
    <div className="shape-try">
      <div className="shape-preview"><img key={pick} src={`/builder/shapes/swap-${pick + 1}.webp`} alt={`메인 배너 모양: ${SHAPES[pick]}`} width={1200} height={427} /></div>
      <div className="shape-picks" role="group" aria-label="모양 고르기">
        {SHAPES.map((name, i) => (
          <button key={name} type="button" aria-pressed={i === pick} className={i === pick ? 'shape-pick is-active' : 'shape-pick'} onClick={() => setPick(i)}>
            <img src={`/builder/shapes/swap-${i + 1}.webp`} alt="" loading="lazy" width={1200} height={427} /><span>{name}</span>
          </button>
        ))}
      </div>
    </div>
  );
}

// 히어로 옆 장점 배지 4개 — 위 강점(디자인·무료·호스팅)과 겹치지 않는 쓰임새만 (편집 · 휴대폰 · 상담 · 학원 정보)
const heroBadges = [
  { icon: MousePointerClick, title: '눌러서 바로 고치기', sub: '보이는 그대로 편집' },
  { icon: Smartphone, title: '휴대폰 자동 대응', sub: '따로 만들 필요 없음' },
  { icon: MessageSquare, title: '상담 신청 바로 받기', sub: '상담 신청 폼 기본 포함' },
  { icon: ClipboardList, title: '학원 정보 한 번만', sub: '모든 페이지에 자동으로' },
];

function HeroBadge({ icon: Icon, title, sub }: { icon: LucideIcon; title: string; sub: string }) {
  return <li className="hero-badge"><span className="badge-icon"><Icon size={16} /></span><span><strong>{title}</strong><small>{sub}</small></span></li>;
}

function SectionHeading({ eyebrow, title, description }: { eyebrow: string; title: string; description?: string }) {
  return <div className="studio-section-heading"><p className="studio-eyebrow">{eyebrow}</p><h2>{title}</h2>{description && <p>{description}</p>}</div>;
}
