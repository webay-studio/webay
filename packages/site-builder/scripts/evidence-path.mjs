// shot-design.mjs --compare 가 근거 캡처 파일을 찾는 규칙 (테스트할 수 있게 따로 둔다).
//   근거 경로(상대)를 design-assets 폴더 아래에서 먼저 찾고, 없으면 design-assets/analysis2/quality/ 아래에서 찾는다.
//   절대 경로면 그대로. 못 찾으면 null 과 찾아본 자리 목록을 돌려준다.
import { existsSync } from 'node:fs';
import { join, isAbsolute } from 'node:path';

/** 근거 경로를 찾아볼 아래 폴더들 (앞에서부터 차례로) */
export const EVIDENCE_SUBDIRS = ['', join('analysis2', 'quality')];

/** bases: 근거 폴더 후보(앞에서부터). 반환 { path: 찾은 파일 또는 null, tried: 찾아본 경로들 } */
export function findEvidence(rel, bases) {
  if (isAbsolute(rel)) return { path: existsSync(rel) ? rel : null, tried: [rel] };
  const tried = [];
  for (const base of bases.filter(Boolean)) {
    for (const sub of EVIDENCE_SUBDIRS) {
      const p = join(base, sub, rel);
      if (tried.includes(p)) continue;
      tried.push(p);
      if (existsSync(p)) return { path: p, tried };
    }
  }
  return { path: null, tried };
}
