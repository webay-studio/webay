// 학원 관리 자료 모양 (API 응답과 저장 모양이 같다). ADMIN_API.md 에 같은 내용을 적어 두었다.

export interface Profile {
  이름: string;
  전화: string;
  주소: string;
  운영시간: string;
  /** 사진 id (사진 모음의 이름, 예: logo.svg). 없으면 null */
  로고: string | null;
}

export interface Notice {
  id: string;
  /** YYYY.MM.DD */
  날짜: string;
  제목: string;
  글: string;
  고정: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface Inquiry {
  id: string;
  slug: string;
  이름: string;
  전화: string;
  학년: string;
  문의: string;
  createdAt: string;
  read: boolean;
  readAt: string | null;
}

/** 사진 한 장이 쓰인 곳 */
export interface PhotoUsage {
  /** 페이지 안 블록이면 페이지 id·제목, 학원 기본 자료(학원.json)면 null */
  pageId: string | null;
  pageTitle: string | null;
  /** 페이지 안 블록 순서(0부터). 학원 자료면 null */
  section: number | null;
  block: string | null;
  /** 사람이 읽는 위치 (예: "홈 › 메인 배너 › 배너 사진", "학원 정보 › 로고") */
  label: string;
  /** 블록이 학원 자료를 그대로 가져다 쓰는 경우 그 항목 (예: "학원.사진") */
  via?: string;
}

export interface Photo {
  /** 사진 id = 파일 이름 */
  id: string;
  /** 편집 내용 안에서 쓰는 경로 (images/<id>) */
  path: string;
  /** 로그인한 본인만 볼 수 있는 주소 */
  url: string;
  bytes: number;
  usage: PhotoUsage[];
}

export interface TextField {
  /** "<페이지id>/<블록순서>/<항목>" 또는 페이지 이름이면 "<페이지id>/제목" */
  id: string;
  pageId: string;
  pageTitle: string;
  section: number | null;
  block: string | null;
  blockLabel: string | null;
  key: string;
  label: string;
  type: 'text' | 'longtext';
  /** 직접 적은 값. 비어 있으면 null (기본값을 쓴다) */
  value: string | null;
  /** 블록 기본값 (예: "{학원.이름}") */
  default: string | null;
  /** 지금 사이트에 보이는 글 (기본값의 {학원.xxx} 를 채운 값) */
  shown: string;
  /** 꺼 둔 블록이면 true (공개 사이트에 안 보임) */
  hidden: boolean;
}
