// 편집 화면에서 보여 줄 블록의 쉬운 이름·설명·묶음. 여기에 없는 새 블록도 정의의 label 로 자동으로 나옵니다.
// (블록 정의에 easyName / desc / group / sample 을 직접 적어도 됩니다. 그쪽이 우선합니다.)
export const BLOCK_INFO = {
  상단메뉴: { name: '맨 위 메뉴', group: '맨 위·맨 아래', desc: '로고와 페이지 이동 메뉴, 전화 버튼이 있는 맨 위 줄' },
  푸터: { name: '맨 아래 정보', group: '맨 위·맨 아래', desc: '주소·전화·운영시간이 들어가는 맨 아래 줄' },
  메인배너: { name: '첫 화면 큰 배너', group: '처음 보이는 곳', desc: '학원 이름과 한마디, 큰 사진과 상담 버튼' },
  학원소개: { name: '학원 소개', group: '학원 알리기', desc: '학원 이야기, 특징, 숫자로 보는 학원' },
  강사소개: { name: '강사 소개', group: '학원 알리기', desc: '선생님 사진과 약력' },
  갤러리: { name: '시설·수업 사진', group: '학원 알리기', desc: '교실·수업 모습 사진 모음' },
  영상: { name: '영상으로 보는 수업', group: '학원 알리기', desc: '유튜브 영상 소개' },
  지도: { name: '오시는 길(지도)', group: '학원 알리기', desc: '주소와 지도 바로가기' },
  합격실적: { name: '합격·수상 실적', group: '믿음 주기', desc: '합격자 수, 수상 내역을 한눈에' },
  후기: { name: '수강 후기', group: '믿음 주기', desc: '학부모·학생 후기' },
  커리큘럼: { name: '커리큘럼(단계별 과정)', group: '수업 안내', desc: '단계별로 무엇을 배우는지' },
  시간표: { name: '수업 시간표', group: '수업 안내', desc: '반별 요일·시간표' },
  수강료: { name: '수강료 안내', group: '수업 안내', desc: '과정별 수강료 표' },
  공지소식: { name: '공지·소식', group: '소식·자료', desc: '새 소식 목록' },
  자료실: { name: '자료실', group: '소식·자료', desc: '내려받을 자료와 게시글', sample: { 항목: [{ 제목: '겨울방학 안내서', 날짜: '2026.12.02' }, { 제목: '학습 계획표 양식', 날짜: '2026.11.15' }] } },
  팝업: { name: '알림 팝업', group: '소식·자료', desc: '들어오면 뜨는 안내창', sample: { 제목: '겨울방학 특강 접수 중', 글: '지금 신청하면 첫 달 혜택이 있어요.' } },
  상담신청: { name: '상담 신청 버튼', group: '상담 받기', desc: '전화·카카오톡으로 바로 연결되는 버튼' },
  카카오상담: { name: '카카오톡 상담', group: '상담 받기', desc: '카카오톡 채널로 이어지는 안내' },
  상담폼: { name: '상담 신청서', group: '상담 받기', desc: '이름·전화번호를 남기는 신청서' },
  제목: { name: '제목 글', group: '작은 조각', desc: '큰 글씨 제목', sample: { 글: '여기를 눌러 제목을 고치세요' } },
  본문: { name: '글 문단', group: '작은 조각', desc: '설명 글', sample: { 글: '여기를 눌러 내용을 고치세요. 줄바꿈도 할 수 있어요.' } },
  사진: { name: '사진 한 장', group: '작은 조각', desc: '사진 하나', sample: { 그림: 'images/banner.svg', 설명: '사진 설명' } },
  버튼: { name: '버튼', group: '작은 조각', desc: '눌러서 이동하는 버튼', sample: { 글자: '자세히 보기', 링크: '#' } },
  전화: { name: '전화번호', group: '작은 조각', desc: '눌러서 전화 걸기' },
  주소: { name: '주소', group: '작은 조각', desc: '학원 주소' },
  로고: { name: '로고', group: '작은 조각', desc: '학원 로고와 이름' },
};
export const GROUP_ORDER = ['처음 보이는 곳', '학원 알리기', '믿음 주기', '수업 안내', '소식·자료', '상담 받기', '맨 위·맨 아래', '작은 조각', '기타'];
export const HIDDEN_INPUTS = { 상단메뉴: ['메뉴'], 상담폼: ['보낼주소'] };

/** 화면에 보일 입력 이름에서 개발자 말투(대괄호 안의 구조, 파일 이름 등)를 걷어 낸다. */
export const cleanLabel = (s) => String(s)
  .replace(/\s*\[.*\]/, '').replace(/\s*\([^)]*(학원\.|json)[^)]*\)/gi, '').replace(/\.\s*접수처.*$/, '').replace(/학원\.json/g, '학원 정보').trim();

export function easyInfo(def) {
  const i = BLOCK_INFO[def.type] ?? {};
  return {
    name: def.easyName ?? i.name ?? def.label ?? def.type,
    desc: def.desc ?? i.desc ?? '',
    group: def.group ?? i.group ?? '기타',
    sample: def.sample ?? i.sample,
  };
}
