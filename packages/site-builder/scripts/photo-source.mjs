// 디자인 예시 사진 출처 표(samples/디자인/사진-출처.md) 읽기·쓰기. fetch-photo.mjs 와 test/examples.test.js 가 같이 쓴다.
// 표 한 줄 = 사진 한 장. 열: 디자인 | 파일 | 원본 | 작성자 | 라이선스 | 크기 | sha256
export const SOURCE_FILE = '사진-출처.md';
export const SOURCE_COLS = ['디자인', '파일', '원본', '작성자', '라이선스', '크기', 'sha256'];
export const SOURCE_HEAD = `| ${SOURCE_COLS.join(' | ')} |\n|${SOURCE_COLS.map(() => '---').join('|')}|`;

/** 표 한 줄 → 글자. 셀 안에 | 를 넣지 않는다(작성자 이름 등) */
export const sourceRow = (r) => `| ${SOURCE_COLS.map((c) => r[c]).join(' | ')} |`;

/** 사진-출처.md 본문 → 행 목록. 머리글·구분선·설명 글은 건너뛴다. 열이 모자라면 그 줄은 무시한다. */
export function parseSourceTable(text) {
  const rows = [];
  for (const line of String(text).split('\n')) {
    if (!line.trim().startsWith('|')) continue;
    const cells = line.trim().replace(/^\|/, '').replace(/\|$/, '').split('|').map((s) => s.trim());
    if (cells[0] === SOURCE_COLS[0] || cells.every((c) => /^-+$/.test(c))) continue;
    if (cells.length !== SOURCE_COLS.length) continue;
    rows.push(Object.fromEntries(SOURCE_COLS.map((c, i) => [c, cells[i]])));
  }
  return rows;
}
