import { describe, expect, it } from 'vitest';
import { MAX_PHOTO_BYTES, moveIndex, photoIn, photoOf, replacePhotoCommands, revealCy, sectionOf, type PageNode } from '../editbar-logic';
import { fitView, viewTop } from '../fit';
import { PHONE_KEY, readPhoneOn, savePhoneOn } from '../phone-pref';
import { FIG_MAX_ASSET_BYTES } from '../../../lib/service/figcraft-upload';

const page: PageNode = {
  id: 1,
  children: [
    { id: 2, name: '상단메뉴', children: [{ id: 5, children: [{ id: 6 }] }] },
    { id: 3, name: '메인배너' },
    { id: 4, name: '' },
  ],
};

describe('고른 것이 속한 영역', () => {
  it('깊이 든 요소도 페이지 틀 바로 아래 영역을 찾는다', () => {
    expect(sectionOf(page, [6])).toEqual({ id: 2, name: '상단메뉴', canUp: false, canDown: true });
    expect(sectionOf(page, ['3'])).toEqual({ id: 3, name: '메인배너', canUp: true, canDown: true });
    expect(sectionOf(page, [4])).toEqual({ id: 4, name: '영역', canUp: true, canDown: false });
  });
  it('페이지 틀·없는 것·두 영역에 걸친 선택은 없음', () => {
    expect(sectionOf(page, [1])).toBeNull();
    expect(sectionOf(page, [99])).toBeNull();
    expect(sectionOf(page, [2, 3])).toBeNull();
    expect(sectionOf(page, [])).toBeNull();
    expect(sectionOf(null, [2])).toBeNull();
    expect(sectionOf(page, [5, 6])?.id).toBe(2);
  });
  it('옮길 자리는 숨긴 영역을 건너뛴다', () => {
    const hidden: PageNode = { id: 1, children: [{ id: 2 }, { id: 3, visible: false }, { id: 4 }] };
    expect(moveIndex(hidden, 2, 1)).toBe(2);
    expect(moveIndex(hidden, 4, -1)).toBe(0);
    expect(moveIndex(hidden, 4, 1)).toBeNull();
    expect(moveIndex(page, 2, -1)).toBeNull();
  });
});

describe('사진 바꾸기', () => {
  it('맨 위에 보이는 사진 채우기를 고른다', () => {
    const fills = [{ type: 'solid' }, { type: 'image', scale_mode: 'fill' }, { type: 'image', visible: false }];
    expect(photoOf({ id: 7, fills })?.index).toBe(1);
    expect(photoOf({ id: 7, fills: [{ type: 'solid' }] })).toBeNull();
    expect(photoOf(null)).toBeNull();
  });
  it('고른 것 안에 보이는 사진이 한 장뿐이면 그 사진, 여러 장이면 없음', () => {
    const image = [{ type: 'image' }];
    const one = { id: 1, children: [{ id: 2, children: [{ id: 3, fills: image }] }, { id: 4, visible: false, fills: image }] };
    expect(photoIn(one)?.id).toBe(3);
    expect(photoIn({ id: 1, children: [{ id: 2, fills: image }, { id: 3, fills: image }] })).toBeNull();
    expect(photoIn({ id: 1, fills: image, children: [{ id: 2, fills: image }] })?.id).toBe(1);
    expect(photoIn(null)).toBeNull();
  });
  it('채움 방식이면 사진만 바꾸고, 아니면 채움으로 함께 바꾼다', () => {
    const fill = replacePhotoCommands({ id: 7, index: 0, paint: { type: 'image', scale_mode: 'fill' } }, 'AAAA');
    expect(fill.map((c) => c.command)).toEqual(['image.replace']);
    const crop = replacePhotoCommands({ id: 7, index: 0, paint: { type: 'image', scale_mode: 'crop', crop: [1], opacity: 0.5 } }, 'AAAA');
    expect(crop.map((c) => c.command)).toEqual(['image.replace', 'fill.set']);
    expect(crop[1].params).toMatchObject({ ids: [7], index: 0, paint: { scale_mode: 'fill', crop: null, opacity: 0.5, image: { $ref: 'photo', field: 'image' } } });
  });
  it('한 장 한도는 서버와 같다', () => {
    expect(MAX_PHOTO_BYTES).toBe(FIG_MAX_ASSET_BYTES);
  });
});

describe('화면 맞추기와 영역 보이기', () => {
  const span = { left: 0, width: 1440, top: 0, height: 3000 };
  it('폭을 맞추고, 페이지 안을 보고 있으면 세로는 그대로', () => {
    const r = fitView({ vw: 752, vh: 800, cy: 1200 }, span);
    expect(r).toEqual({ zoom: 0.5, cx: 720, cy: 1200 });
  });
  it('페이지 밖이면 맨 위로', () => {
    for (const cy of [-500, 0, 5000]) expect(fitView({ vw: 752, vh: 800, cy }, span).cy).toBe((400 - 16) / 0.5);
  });
  it('페이지 틀을 못 읽으면 세로를 건드리지 않는다', () => {
    expect(fitView({ vw: 752, vh: 800, cy: -500 }, { left: 0, width: 1440 }).cy).toBe(-500);
  });
  it('다 보이면 그대로, 작으면 가운데, 크면 맨 위에', () => {
    const view = { cy: 400, vh: 800, zoom: 1 };
    expect(revealCy(view, { y: 100, height: 200 })).toBeNull();
    expect(revealCy(view, { y: 1000, height: 200 })).toBe(1100);
    expect(revealCy(view, { y: 1000, height: 2000 })).toBe(1000 - 16 + 400);
  });
});

describe('휴대폰 칸 켜고 끄기', () => {
  it('폭이 바뀌어도 화면 맨 위에 있던 자리를 지킨다', () => {
    const span = { left: 0, width: 1440, top: 0, height: 4000 };
    const before = { vw: 752, vh: 800, cy: 1000, zoom: 0.5 };
    const after = fitView({ vw: 1472, vh: 800, cy: 1000 }, span, false, viewTop(before));
    expect(after.zoom).toBe(1);
    expect(viewTop({ ...after, vw: 1472, vh: 800 })).toBe(viewTop(before));
  });
  it('기억한 값이 없거나 저장소를 못 읽으면 끔, 켠 기억은 지킨다', () => {
    const data = new Map<string, string>();
    const store = () => ({ getItem: (k: string) => data.get(k) ?? null, setItem: (k: string, v: string) => void data.set(k, v) });
    const broken = () => {
      throw new Error('저장소 막힘');
    };
    expect(readPhoneOn(store)).toBe(false);
    savePhoneOn(false, store);
    expect(data.get(PHONE_KEY)).toBe('off');
    expect(readPhoneOn(store)).toBe(false);
    savePhoneOn(true, store);
    expect(readPhoneOn(store)).toBe(true);
    expect(readPhoneOn(broken)).toBe(false);
    expect(() => savePhoneOn(false, broken)).not.toThrow();
  });
});
