// 알아보기 쉬운 오류: 여러 문제를 한꺼번에 모아서 보여 준다.
export class SiteError extends Error {
  constructor(problems, title = '입력 파일에 고칠 곳이 있습니다') {
    const list = Array.isArray(problems) ? problems : [problems];
    super(`${title} (${list.length}곳)\n` + list.map((p, i) => `  ${i + 1}. ${p}`).join('\n'));
    this.name = 'SiteError';
    this.problems = list;
  }
}

/** JSON 문자열을 읽고, 문법 오류면 줄·칸 번호를 알려 준다. */
export function parseJson(text, fileLabel) {
  try {
    return JSON.parse(text);
  } catch (e) {
    let where = '';
    const lc = /line (\d+) column (\d+)/.exec(e.message);
    if (lc) where = ` (${lc[1]}번째 줄, ${lc[2]}번째 칸 근처)`;
    else {
      const pos = errorPosition(text, e.message);
      if (pos >= 0) {
        const before = text.slice(0, pos);
        where = ` (${before.split('\n').length}번째 줄, ${pos - before.lastIndexOf('\n')}번째 칸 근처)`;
      }
    }
    throw new SiteError(
      `${fileLabel}: JSON 문법이 틀렸습니다${where}. 쉼표·따옴표·괄호가 빠지거나 남지 않았는지 확인하세요.\n     원인: ${e.message}`,
      `${fileLabel}을(를) 읽을 수 없습니다`,
    );
  }
}

// Node 버전에 따라 오류 메시지에 위치가 없으므로, 앞에서부터 잘라 읽어 처음 어긋나는 곳을 찾는다.
function errorPosition(text, message) {
  const m = /position (\d+)/.exec(message);
  if (m) return Number(m[1]);
  if (text.length > 200000) return -1;
  for (let i = 1; i <= text.length; i++) {
    try { JSON.parse(text.slice(0, i)); } catch (e) {
      const at = /position (\d+)/.exec(e.message);
      const premature = /end of JSON|Unterminated/.test(e.message) || (at && Number(at[1]) >= i);
      if (!premature) return i - 1;
    }
  }
  return -1;
}
