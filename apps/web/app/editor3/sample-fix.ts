// 공개가 '예시 학원 정보가 남아 있어요'로 거절됐을 때: 서버가 알려 준 값이 편집 화면의 어느 글·단추에 있는지 찾아
// 골라 보여 주고, 편집 화면에서 고칠 수 없는 단추의 전화·지도 링크는 여기서 바꾼다.
import { decodeEntities, flatText, type SampleIssue, type SampleKind } from '@/lib/service/sample-scan';
import type { NodeId } from './editbar-logic';
import { moveView } from './fit';
import { findPageFrame } from './one-step';
import { getPageFrameId } from './parts-io';
import { loadStart } from './start-info';

type Figcraft = { execute(cmd: string, params?: unknown): Promise<any>; request(method: string, params?: unknown): Promise<any> };

export type EditorNode = {
  id: NodeId;
  type?: string;
  visible?: boolean;
  characters?: string;
  interactions?: { actions?: { type?: string; url?: string }[] }[];
  styledRuns?: { start: number; end: number; style?: { link?: string | null } }[];
  children?: EditorNode[];
};

/** 링크를 바꿀 곳: 도형·틀에 건 링크(interaction) 또는 글자에 건 링크(range) */
export type LinkSpot = { id: NodeId; href: string; range?: [number, number] };
/** 고칠 곳 한 자리 (글 마디 또는 단추) */
export type Place = { id: NodeId | null; label: string; inText: boolean; link: LinkSpot | null };
/** 같은 예시 값이 있는 자리 묶음 */
export type Group = { kind: SampleKind; value: string; places: Place[] };

export type SampleHelper = {
  locate(issues: SampleIssue[]): Promise<Group[]>;
  /** 그 글·단추를 고르고 화면에 보이게 한다 */
  go(id: NodeId): Promise<void>;
  /** 링크를 새 주소로 바꾼다 (null 이면 뺀다) */
  changeLinks(spots: LinkSpot[], href: string | null): Promise<void>;
  /** 입력칸에 미리 넣어 줄 내 학원 값 (없으면 빈 글) */
  suggest(kind: SampleKind): Promise<string>;
};

/** 화면에서 적은 새 값 → 링크 주소. 쓸 수 없는 값이면 null */
export function linkFor(kind: SampleKind, value: string): string | null {
  const v = value.trim();
  if (kind === 'phone') {
    const digits = v.replace(/\D/g, '');
    return digits.length >= 8 && digits.length <= 14 ? `tel:${digits}` : null;
  }
  return kind === 'address' && v ? `https://map.naver.com/p/search/${encodeURIComponent(v)}` : null;
}

const opens = (n: EditorNode, href: string) => (n.interactions ?? []).some((i) => i.actions?.some((a) => a.type === 'openUrl' && a.url?.trim() === href));

/** HTML 의 글자에 걸린 링크(<a href> 뒤에 class 가 없는 것)에 이 주소가 있는지 */
const hasWordLink = (html: string, href: string) => [...html.matchAll(/<a href="([^"]*)">/g)].some((m) => decodeEntities(m[1]) === href);

/** 글에서 링크가 걸렸던 글의 자리 (글자 수). 못 찾으면 글 전체 */
function rangeOf(characters: string, linked: string): [number, number] {
  const at = linked ? characters.indexOf(linked) : -1;
  const count = (s: string) => [...s].length;
  return at < 0 ? [0, count(characters)] : [count(characters.slice(0, at)), count(characters.slice(0, at + linked.length))];
}

type Found = { node: EditorNode; parent: NodeId | null; underLink: Set<string> };

function walk(root: EditorNode): Found[] {
  const out: Found[] = [];
  const visit = (node: EditorNode, parent: NodeId | null, above: Set<string>) => {
    if (node.visible === false) return;
    out.push({ node, parent, underLink: above });
    const own = (node.interactions ?? []).flatMap((i) => i.actions ?? []).filter((a) => a.type === 'openUrl' && a.url).map((a) => a.url!.trim());
    const below = own.length ? new Set([...above, ...own]) : above;
    node.children?.forEach((c) => visit(c, node.id, below));
  };
  visit(root, null, new Set());
  return out;
}

const firstText = (n: EditorNode): string => (n.characters ?? '') || (n.children ?? []).map(firstText).find(Boolean) || '';

/**
 * 서버가 알려 준 것(issues)을 편집 화면의 마디에 맞춘다. wordLinked 는 '이 틀 안의 글자에 이 링크가 걸려 있나'
 * (글 전체에 건 링크는 node.get 에 나오지 않아 그 틀을 내보내 본다).
 */
export async function groupIssues(
  page: EditorNode | null,
  issues: SampleIssue[],
  wordLinked: (frame: NodeId, href: string) => Promise<boolean>,
): Promise<Group[]> {
  const nodes = page ? walk(page) : [];
  const texts = nodes.filter((f) => typeof f.node.characters === 'string');
  const groups = new Map<string, { group: Group; places: Map<string, Place> }>();
  for (const issue of issues) {
    const key = `${issue.kind} ${issue.value}`;
    let g = groups.get(key);
    if (!g) groups.set(key, (g = { group: { kind: issue.kind, value: issue.value, places: [] }, places: new Map() }));
    const add = (id: NodeId | null, label: string, what: { inText?: true; link?: LinkSpot }) => {
      const k = id === null ? `? ${label}` : String(id);
      const place = g.places.get(k) ?? { id, label, inText: false, link: null };
      if (what.inText) place.inText = true;
      if (what.link) place.link = what.link;
      g.places.set(k, place);
    };
    const want = flatText(issue.text);

    if (issue.where === 'text') {
      let hits = texts.filter((f) => flatText(f.node.characters!) === want);
      if (!hits.length) hits = texts.filter((f) => flatText(f.node.characters!).includes(flatText(issue.value)));
      for (const f of hits) add(f.node.id, f.node.characters!, { inText: true });
      if (!hits.length) add(null, issue.text, { inText: true });
      continue;
    }

    const href = issue.href ?? '';
    let found = false;
    for (const f of nodes) {
      if (opens(f.node, href)) {
        add(f.node.id, firstText(f.node), { link: { id: f.node.id, href } });
        found = true;
      }
    }
    for (const f of texts) {
      const characters = f.node.characters!;
      const runs = (f.node.styledRuns ?? []).filter((r) => r.style?.link?.trim() === href);
      if (runs.length) {
        for (const r of runs) add(f.node.id, characters, { link: { id: f.node.id, href, range: [r.start, r.end] } });
        found = true;
        continue;
      }
      // 링크가 걸린 틀 안의 글은 그 틀(단추)에서 바꾼다
      if (!want || f.parent === null || f.underLink.has(href) || !flatText(characters).includes(want)) continue;
      if (await wordLinked(f.parent, href)) {
        add(f.node.id, characters, { link: { id: f.node.id, href, range: rangeOf(characters, issue.text) } });
        found = true;
      }
    }
    if (!found) add(null, issue.text, {});
  }
  return [...groups.values()].map(({ group, places }) => ({ ...group, places: [...places.values()] }));
}

/** 링크를 바꾸는 명령 묶음 */
export function linkCommands(spots: LinkSpot[], nodes: Map<string, EditorNode>, href: string | null): { command: string; params: unknown }[] {
  return spots.flatMap((spot): { command: string; params: unknown }[] => {
    if (spot.range) return [{ command: 'text.style', params: { id: spot.id, start: spot.range[0], end: spot.range[1], hyperlink: href } }];
    const list = nodes.get(String(spot.id))?.interactions ?? [];
    return list
      .map((i, index) => ({ index, action: i.actions?.[0] }))
      .filter((x) => x.action?.type === 'openUrl' && x.action.url?.trim() === spot.href)
      .reverse() // 빼는 경우 뒤에서부터
      .map(({ index }) =>
        href === null
          ? { command: 'proto.interaction.remove', params: { id: spot.id, index } }
          : { command: 'proto.interaction.set', params: { id: spot.id, index, action: { type: 'openUrl', url: href, openInNewTab: true } } },
      );
  });
}

/** 그 상자가 화면 가운데 오는 자리. 화면보다 크면 맨 위가 보이게 */
export function centerCy(view: { vh: number; zoom: number }, box: { y: number; height: number }): number {
  const half = view.vh / 2 / view.zoom;
  return box.height < 2 * half ? box.y + box.height / 2 : box.y + half - 16 / view.zoom;
}

export function sampleHelper(getFigcraft: () => Figcraft | null): SampleHelper {
  const editor = () => {
    const fc = getFigcraft();
    if (!fc) throw new Error('편집 화면이 아직 준비되지 않았어요.');
    return fc;
  };
  const readPage = async (fc: Figcraft): Promise<EditorNode | null> => {
    const id = await findPageFrame(fc, getPageFrameId());
    if (id === null) return null;
    return fc.execute('node.get', { id, depth: 64, fields: ['type', 'visible', 'characters', 'interactions', 'styledRuns'] });
  };
  return {
    async locate(issues) {
      const fc = editor();
      const exported = new Map<string, Promise<string>>();
      return groupIssues(await readPage(fc), issues, async (frame, href) => {
        let html = exported.get(String(frame));
        if (!html) exported.set(String(frame), (html = fc.execute('file.exportSiteHtml', { id: frame }).then((o) => o.html as string, () => '')));
        return hasWordLink(await html, href);
      });
    },
    async go(id) {
      const fc = editor();
      await fc.execute('select.set', { ids: [id] });
      // 늘 가운데로 옮긴다: 보이는지만 따지면, 막 바뀐 창 크기의 배율이 늦게 반영될 때 화면 밖에 남는다
      await moveView(fc, async () => {
        const [node, view] = await Promise.all([fc.execute('node.get', { id, depth: 0, fields: ['absoluteBounds'] }), fc.execute('view.get')]);
        const box = node?.absoluteBounds;
        if (box && view.zoom > 0) await fc.execute('view.set', { cy: centerCy(view, box) });
      });
    },
    async changeLinks(spots, href) {
      const fc = editor();
      const nodes = new Map<string, EditorNode>();
      const page = await readPage(fc);
      for (const f of page ? walk(page) : []) nodes.set(String(f.node.id), f.node);
      const commands = linkCommands(spots, nodes, href);
      if (!commands.length) throw new Error('바꿀 링크를 찾지 못했어요.');
      await fc.execute('command.batch', { label: '링크 바꾸기', commands });
    },
    async suggest(kind) {
      const fill = (await loadStart().catch(() => null))?.fill;
      if (!fill || fill.example) return '';
      return kind === 'phone' ? fill.phone : kind === 'address' ? fill.address : '';
    },
  };
}
