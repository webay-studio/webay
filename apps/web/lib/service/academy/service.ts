// 내 학원 관리: 기본 정보·문구·사진·공지·상담·비밀번호.
// 자료는 모두 AcademyRepo(저장소 한 곳)를 거친다. 함수는 세션에서 얻은 사용자 id(u)만 받는다.
// 바뀐 내용은 편집 내용(사이트·학원 json)과 사진 모음에 바로 저장되고, '공개하기'를 누르면 공개 사이트에 반영된다.
import path from 'node:path';
import { randomUUID } from 'node:crypto';
import { buildSchema, checkProject } from '@webay/site-builder';
import { ApiError } from '../errors';
import { IMAGE_EXT, MAX_UPLOAD_BYTES, isSafeFileName } from '../files';
import { hashPassword, passwordProblem, verifyPassword } from '../password';
import { PREVIEW_BASE } from '../sites';
import { shrinkImage } from './image';
import type { AcademyRepo } from './repository';
import type { Inquiry, Notice, Photo, PhotoUsage, Profile, TextField } from './types';

type Doc = Record<string, unknown>;
type Input = { label?: string; type?: string; default?: unknown };
type BlockDef = { type: string; label?: string; inputs?: Record<string, Input> };
type Section = { type?: string; props?: Record<string, unknown>; show?: boolean };
type Page = { id: string; 제목: string; 섹션: Section[] };

const isObj = (v: unknown): v is Doc => !!v && typeof v === 'object' && !Array.isArray(v);
const pagesOf = (site: Doc): Page[] => (Array.isArray(site.페이지) ? (site.페이지 as Page[]) : []);
const sectionsOf = (p: Page): Section[] => (Array.isArray(p?.섹션) ? p.섹션 : []);

let blockCache: Map<string, BlockDef> | undefined;
function blocks(): Map<string, BlockDef> {
  if (!blockCache) blockCache = new Map((buildSchema().blocks as BlockDef[]).map((b) => [b.type, b]));
  return blockCache;
}

/** 저장 전 검사. 문제가 있으면 첫 문장으로 400. */
function mustBeValid(site: Doc, academy: Doc): void {
  let errors: string[];
  try {
    errors = checkProject(site, academy) as string[];
  } catch {
    errors = ['내용을 확인하지 못했어요. 값을 다시 살펴 주세요.'];
  }
  if (errors.length) throw new ApiError(400, `저장하지 못했어요: ${errors[0]}`);
}

function text(v: unknown, label: string, max: number, required = false): string {
  if (v === undefined || v === null) v = '';
  if (typeof v !== 'string') throw new ApiError(400, `${label}은(는) 글자로 적어 주세요.`);
  const s = v.trim();
  if (required && !s) throw new ApiError(400, `${label}을(를) 적어 주세요.`);
  if (s.length > max) throw new ApiError(400, `${label}은(는) ${max}자 안으로 적어 주세요.`);
  return s;
}

const imagePath = (name: string) => `images/${name}`;
const nameOfPath = (p: unknown): string | null => {
  if (typeof p !== 'string' || !p.startsWith('images/')) return null;
  const n = p.slice('images/'.length);
  return isSafeFileName(n) ? n : null;
};

// ───────── 기본 정보 ─────────

const PROFILE_LIMITS = { 이름: 60, 전화: 30, 주소: 200, 운영시간: 200 } as const;

function profileOf(academy: Doc): Profile {
  const s = (k: string) => (typeof academy[k] === 'string' ? (academy[k] as string) : '');
  return { 이름: s('이름'), 전화: s('전화'), 주소: s('주소'), 운영시간: s('운영시간'), 로고: nameOfPath(academy.로고) };
}

export async function getProfile(repo: AcademyRepo, u: string): Promise<Profile> {
  return profileOf((await repo.loadDocs(u)).academy);
}

/** 보낸 항목만 바꾼다. 로고는 사진 모음에 있는 사진 id 또는 null(지우기). */
export async function updateProfile(repo: AcademyRepo, u: string, body: Doc): Promise<Profile> {
  const { site, academy } = await repo.loadDocs(u); // 먼저 불러야 예시 사진이 깔린 뒤 로고를 확인한다
  const next = { ...academy };
  for (const [k, max] of Object.entries(PROFILE_LIMITS)) {
    if (!(k in body)) continue;
    const v = text(body[k], k, max, k !== '운영시간');
    if (v) next[k] = v;
    else delete next[k];
  }
  if ('로고' in body) {
    const logo = body.로고;
    if (logo === null || logo === '') delete next.로고;
    else {
      if (typeof logo !== 'string' || !isSafeFileName(logo) || !(await repo.getImage(u, logo))) throw new ApiError(400, '로고로 쓸 사진을 사진 모음에서 골라 주세요.');
      next.로고 = imagePath(logo);
    }
  }
  mustBeValid(site, next);
  await repo.saveAcademy(u, next);
  return profileOf(next);
}

// ───────── 문구 ─────────

const TEXT_TYPES = new Set(['text', 'longtext']);
const MAX_TEXT = 5000;

function fill(template: unknown, academy: Doc): string {
  if (typeof template !== 'string') return '';
  return template.replace(/\{\s*학원\.([^}\s]+)\s*\}/g, (_m, k: string) => (typeof academy[k] === 'string' ? (academy[k] as string) : ''));
}

function textFieldsOf(site: Doc, academy: Doc): TextField[] {
  const out: TextField[] = [];
  for (const page of pagesOf(site)) {
    out.push({
      id: `${page.id}/제목`, pageId: page.id, pageTitle: page.제목, section: null, block: null, blockLabel: null,
      key: '제목', label: '페이지 이름(메뉴에 보이는 이름)', type: 'text', value: page.제목, default: null, shown: page.제목, hidden: false,
    });
    sectionsOf(page).forEach((sec, si) => {
      const def = sec?.type ? blocks().get(sec.type) : undefined;
      if (!def?.inputs) return;
      for (const [key, inp] of Object.entries(def.inputs)) {
        if (!TEXT_TYPES.has(inp.type ?? '')) continue;
        const raw = sec.props?.[key];
        const value = typeof raw === 'string' ? raw : null;
        const dflt = typeof inp.default === 'string' ? inp.default : null;
        out.push({
          id: `${page.id}/${si}/${key}`, pageId: page.id, pageTitle: page.제목, section: si, block: def.type, blockLabel: def.label ?? def.type,
          key, label: inp.label ?? key, type: inp.type as 'text' | 'longtext', value, default: dflt,
          shown: fill(value ?? dflt, academy), hidden: sec.show === false,
        });
      }
    });
  }
  return out;
}

export async function listTexts(repo: AcademyRepo, u: string): Promise<{ fields: TextField[] }> {
  const { site, academy } = await repo.loadDocs(u);
  return { fields: textFieldsOf(site, academy) };
}

/** changes: [{id, value}] — value 가 null 이거나 빈 글이면 블록 기본값으로 되돌린다 (페이지 이름은 비울 수 없음). */
export async function updateTexts(repo: AcademyRepo, u: string, changes: unknown): Promise<{ fields: TextField[] }> {
  if (!Array.isArray(changes) || changes.length === 0) throw new ApiError(400, '바꿀 문구를 보내 주세요.');
  if (changes.length > 500) throw new ApiError(400, '한 번에 너무 많이 바꾸려고 해요.');
  const { site, academy } = await repo.loadDocs(u);
  const next = structuredClone(site);
  const pages = pagesOf(next);
  for (const c of changes) {
    if (!isObj(c) || typeof c.id !== 'string') throw new ApiError(400, '바꿀 문구의 id 가 필요해요.');
    const value = c.value;
    if (value !== null && value !== undefined && typeof value !== 'string') throw new ApiError(400, '문구는 글자로 보내 주세요.');
    if (typeof value === 'string' && value.length > MAX_TEXT) throw new ApiError(400, `문구는 ${MAX_TEXT}자 안으로 적어 주세요.`);
    const parts = c.id.split('/');
    const page = pages.find((p) => p.id === parts[0]);
    if (!page) throw new ApiError(404, `없는 문구예요: ${c.id}`);
    if (parts.length === 2 && parts[1] === '제목') {
      const t = text(value, '페이지 이름', 40, true);
      page.제목 = t;
      continue;
    }
    if (parts.length !== 3 || !/^\d+$/.test(parts[1]!)) throw new ApiError(404, `없는 문구예요: ${c.id}`);
    const sec = sectionsOf(page)[Number(parts[1])];
    const key = parts[2]!;
    const inp = sec?.type ? blocks().get(sec.type)?.inputs?.[key] : undefined;
    if (!sec || !inp || !TEXT_TYPES.has(inp.type ?? '')) throw new ApiError(404, `없는 문구예요: ${c.id}`);
    if (value === null || value === undefined || !value.trim()) {
      if (sec.props) {
        delete sec.props[key];
        if (!Object.keys(sec.props).length) delete sec.props;
      }
    } else sec.props = { ...(sec.props ?? {}), [key]: value };
  }
  mustBeValid(next, academy);
  await repo.saveSite(u, next);
  return { fields: textFieldsOf(next, academy) };
}

// ───────── 사진 모음 ─────────

function collectImages(value: unknown, found: Set<string>): void {
  if (typeof value === 'string') {
    const n = nameOfPath(value);
    if (n) found.add(n);
  } else if (Array.isArray(value)) value.forEach((v) => collectImages(v, found));
  else if (isObj(value)) Object.values(value).forEach((v) => collectImages(v, found));
}

const ACADEMY_LABEL: Record<string, string> = { 로고: '로고', 사진: '시설·수업 사진', 강사: '강사 소개' };

/** 사진 이름 → 쓰인 곳 목록 */
export function photoUsage(site: Doc, academy: Doc): Map<string, PhotoUsage[]> {
  const map = new Map<string, PhotoUsage[]>();
  const add = (name: string, u: PhotoUsage) => map.set(name, [...(map.get(name) ?? []), u]);
  // 학원 자료 (로고, 사진 목록, 강사 사진 등)
  const byField = new Map<string, Set<string>>();
  for (const [k, v] of Object.entries(academy)) {
    const found = new Set<string>();
    collectImages(v, found);
    if (!found.size) continue;
    byField.set(k, found);
    for (const n of found) add(n, { pageId: null, pageTitle: null, section: null, block: null, label: `학원 정보 › ${ACADEMY_LABEL[k] ?? k}` });
  }
  // 페이지의 블록: 직접 넣은 사진 + 기본값으로 학원 자료({학원.사진} 등)를 가져다 쓰는 경우
  for (const page of pagesOf(site)) {
    sectionsOf(page).forEach((sec, si) => {
      const def = sec?.type ? blocks().get(sec.type) : undefined;
      const where = `${page.제목} › ${def?.label ?? sec?.type ?? '블록'}`;
      const base = { pageId: page.id, pageTitle: page.제목, section: si, block: sec?.type ?? null };
      for (const [key, val] of Object.entries(sec?.props ?? {})) {
        const found = new Set<string>();
        collectImages(val, found);
        const label = `${where} › ${def?.inputs?.[key]?.label ?? key}`;
        for (const n of found) add(n, { ...base, label });
      }
      for (const [key, inp] of Object.entries(def?.inputs ?? {})) {
        if (sec.props && key in sec.props) continue;
        const m = typeof inp.default === 'string' ? /^\{\s*학원\.([^}\s]+)\s*\}$/.exec(inp.default) : null;
        const names = m ? byField.get(m[1]!) : undefined;
        for (const n of names ?? []) add(n, { ...base, label: `${where} › ${inp.label ?? key}`, via: `학원.${m![1]}` });
      }
    });
  }
  return map;
}

const photoUrl = (name: string) => `${PREVIEW_BASE}images/${encodeURIComponent(name)}`;

export async function listPhotos(repo: AcademyRepo, u: string): Promise<{ photos: Photo[] }> {
  const { site, academy } = await repo.loadDocs(u);
  const usage = photoUsage(site, academy);
  const photos: Photo[] = [];
  for (const name of (await repo.listImages(u)).sort()) {
    const bytes = await repo.getImage(u, name);
    photos.push({ id: name, path: imagePath(name), url: photoUrl(name), bytes: bytes?.byteLength ?? 0, usage: usage.get(name) ?? [] });
  }
  return { photos };
}

function checkUpload(rawName: string, bytes: Uint8Array): string {
  const ext = path.extname(rawName).toLowerCase();
  if (!(IMAGE_EXT as readonly string[]).includes(ext)) throw new ApiError(400, '사진 파일(png, jpg, webp, gif, svg)만 올릴 수 있어요.');
  if (bytes.byteLength === 0) throw new ApiError(400, '빈 파일이에요. 다른 사진을 골라 주세요.');
  if (bytes.byteLength > MAX_UPLOAD_BYTES) throw new ApiError(413, '사진이 너무 커요. 25MB 이하로 올려 주세요.');
  return ext;
}

async function onePhoto(repo: AcademyRepo, u: string, name: string, size: number): Promise<Photo> {
  const { site, academy } = await repo.loadDocs(u);
  return { id: name, path: imagePath(name), url: photoUrl(name), bytes: size, usage: photoUsage(site, academy).get(name) ?? [] };
}

/** 올리기: 긴 변 1600px 로 줄여 저장. 같은 이름이 있으면 뒤에 번호를 붙인다. */
export async function uploadPhoto(repo: AcademyRepo, u: string, rawName: string, raw: Uint8Array): Promise<{ photo: Photo; resized: boolean }> {
  const ext = checkUpload(rawName, raw);
  await repo.loadDocs(u); // 처음 쓰는 사용자면 예시 사진이 먼저 깔린다 (뒤에 깔리면 올린 사진이 지워짐)
  const img = await shrinkImage(raw, ext);
  const base = path.basename(rawName, path.extname(rawName)).replace(/[^0-9A-Za-z가-힣_-]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 40) || 'image';
  for (let n = 1; n < 1000; n++) {
    const name = n === 1 ? `${base}${ext}` : `${base}-${n}${ext}`;
    if (await repo.addImage(u, name, img.bytes)) return { photo: await onePhoto(repo, u, name, img.bytes.byteLength), resized: img.resized };
  }
  throw new ApiError(409, '같은 이름의 사진이 너무 많아요. 이름을 바꿔 올려 주세요.');
}

/** 바꾸기: 같은 id(이름)에 새 사진을 넣는다 → 쓰인 곳은 그대로 새 사진으로 보인다. */
export async function replacePhoto(repo: AcademyRepo, u: string, id: string, rawName: string, raw: Uint8Array): Promise<{ photo: Photo; resized: boolean }> {
  await repo.loadDocs(u);
  if (!isSafeFileName(id) || !(await repo.getImage(u, id))) throw new ApiError(404, '없는 사진이에요.');
  const ext = checkUpload(rawName, raw);
  const img = await shrinkImage(raw, ext, path.extname(id).toLowerCase());
  await repo.putImage(u, id, img.bytes);
  return { photo: await onePhoto(repo, u, id, img.bytes.byteLength), resized: img.resized };
}

/** 지우기: 어딘가 쓰이고 있으면 409 (어디에 쓰였는지 알려 준다). */
export async function deletePhoto(repo: AcademyRepo, u: string, id: string): Promise<{ ok: true }> {
  const { site, academy } = await repo.loadDocs(u);
  if (!isSafeFileName(id) || !(await repo.getImage(u, id))) throw new ApiError(404, '없는 사진이에요.');
  const used = photoUsage(site, academy).get(id) ?? [];
  if (used.length) throw new ApiError(409, `이 사진은 ${used.length}곳에 쓰이고 있어요 (${used.slice(0, 3).map((x) => x.label).join(', ')}). 다른 사진으로 바꾼 뒤 지워 주세요.`);
  await repo.delImage(u, id);
  return { ok: true };
}

// ───────── 공지·소식 ─────────

const today = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Seoul' }).format(new Date()).replaceAll('-', '.');
const DATE = /^\d{4}\.\d{2}\.\d{2}$/;

function sortNotices(list: Notice[]): Notice[] {
  return [...list].sort((a, b) => Number(b.고정) - Number(a.고정) || b.날짜.localeCompare(a.날짜) || b.createdAt.localeCompare(a.createdAt));
}

/** 공지 원본. 처음이면 편집 내용의 학원.공지에서 가져온다. */
async function loadNotices(repo: AcademyRepo, u: string): Promise<Notice[]> {
  const saved = await repo.getNotices(u);
  if (saved) return saved;
  const { academy } = await repo.loadDocs(u);
  const now = new Date().toISOString();
  const list = (Array.isArray(academy.공지) ? academy.공지 : []).filter(isObj).map((n) => ({
    id: randomUUID().slice(0, 12),
    날짜: typeof n.날짜 === 'string' && DATE.test(n.날짜) ? n.날짜 : today(),
    제목: typeof n.제목 === 'string' ? n.제목 : '',
    글: typeof n.글 === 'string' ? n.글 : '',
    고정: n.고정 === true,
    createdAt: now,
    updatedAt: now,
  }));
  return sortNotices(list);
}

/** 공지 원본을 저장하고, 공개 사이트가 그리는 학원.공지에도 같은 내용을 넣는다. */
async function saveNotices(repo: AcademyRepo, u: string, list: Notice[]): Promise<Notice[]> {
  const sorted = sortNotices(list);
  const { site, academy } = await repo.loadDocs(u);
  const next = { ...academy, 공지: sorted.map((n) => ({ 날짜: n.날짜, 제목: n.제목, ...(n.글 ? { 글: n.글 } : {}), ...(n.고정 ? { 고정: true } : {}) })) };
  mustBeValid(site, next);
  await repo.putNotices(u, sorted);
  await repo.saveAcademy(u, next);
  return sorted;
}

function noticeInput(body: Doc, prev?: Notice): Pick<Notice, '날짜' | '제목' | '글' | '고정'> {
  const 제목 = '제목' in body || !prev ? text(body.제목, '제목', 100, true) : prev.제목;
  const 글 = '글' in body || !prev ? text(body.글, '글', 5000) : prev.글;
  let 날짜 = prev?.날짜 ?? today();
  if ('날짜' in body && body.날짜 !== null && body.날짜 !== '') {
    if (typeof body.날짜 !== 'string' || !DATE.test(body.날짜)) throw new ApiError(400, '날짜는 2026.12.01 모양으로 적어 주세요.');
    날짜 = body.날짜;
  }
  let 고정 = prev?.고정 ?? false;
  if ('고정' in body) {
    if (typeof body.고정 !== 'boolean') throw new ApiError(400, '고정은 true 또는 false 로 보내 주세요.');
    고정 = body.고정;
  }
  return { 날짜, 제목, 글, 고정 };
}

export async function listNotices(repo: AcademyRepo, u: string): Promise<{ notices: Notice[] }> {
  return { notices: await loadNotices(repo, u) };
}

export async function createNotice(repo: AcademyRepo, u: string, body: Doc): Promise<{ notice: Notice }> {
  const list = await loadNotices(repo, u);
  if (list.length >= 300) throw new ApiError(400, '공지가 너무 많아요. 오래된 공지를 지운 뒤 써 주세요.');
  const now = new Date().toISOString();
  const notice: Notice = { id: randomUUID().slice(0, 12), ...noticeInput(body), createdAt: now, updatedAt: now };
  await saveNotices(repo, u, [...list, notice]);
  return { notice };
}

export async function updateNotice(repo: AcademyRepo, u: string, id: string, body: Doc): Promise<{ notice: Notice }> {
  const list = await loadNotices(repo, u);
  const prev = list.find((n) => n.id === id);
  if (!prev) throw new ApiError(404, '없는 공지예요.');
  const notice: Notice = { ...prev, ...noticeInput(body, prev), updatedAt: new Date().toISOString() };
  await saveNotices(repo, u, list.map((n) => (n.id === id ? notice : n)));
  return { notice };
}

export async function deleteNotice(repo: AcademyRepo, u: string, id: string): Promise<{ ok: true }> {
  const list = await loadNotices(repo, u);
  if (!list.some((n) => n.id === id)) throw new ApiError(404, '없는 공지예요.');
  await saveNotices(repo, u, list.filter((n) => n.id !== id));
  return { ok: true };
}

// ───────── 상담 신청 (관리자) ─────────

export async function listInquiries(repo: AcademyRepo, u: string): Promise<{ inquiries: Inquiry[]; unread: number }> {
  const all = (await repo.listInquiries(u)).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  return { inquiries: all, unread: all.filter((x) => !x.read).length };
}

export async function markInquiry(repo: AcademyRepo, u: string, id: string, read: unknown): Promise<{ inquiry: Inquiry }> {
  if (typeof read !== 'boolean') throw new ApiError(400, 'read 는 true 또는 false 로 보내 주세요.');
  const inq = await repo.getInquiry(u, id);
  if (!inq) throw new ApiError(404, '없는 상담 신청이에요.');
  const next: Inquiry = { ...inq, read, readAt: read ? new Date().toISOString() : null };
  await repo.putInquiry(u, next);
  return { inquiry: next };
}

// ───────── 계정 ─────────

export async function changePassword(repo: AcademyRepo, u: string, current: unknown, next: unknown): Promise<{ ok: true }> {
  if (typeof current !== 'string' || !current) throw new ApiError(400, '지금 비밀번호를 적어 주세요.');
  const problem = passwordProblem(next);
  if (problem) throw new ApiError(400, problem);
  const rec = await repo.getUser(u);
  if (!rec) throw new ApiError(401, '로그인이 필요해요.');
  if (!(await verifyPassword(current, rec.hash))) throw new ApiError(400, '지금 비밀번호가 맞지 않아요.');
  if (current === next) throw new ApiError(400, '새 비밀번호가 지금 비밀번호와 같아요.');
  await repo.putUser(u, { ...rec, hash: await hashPassword(next as string) });
  return { ok: true };
}
