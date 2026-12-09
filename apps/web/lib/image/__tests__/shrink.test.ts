import sharp from 'sharp';
import { describe, expect, it } from 'vitest';
import { fitSize, mimeOf, outputTypes, renameFor, shrinkForUpload, type ImageKit, MAX_EDGE } from '../shrink';

// 브라우저 canvas 대신 sharp 로 같은 일을 하는 도구 (실제 바이트 크기를 재기 위해)
function sharpKit(opts: { webp?: boolean } = {}): ImageKit & { encoded: string[] } {
  const encoded: string[] = [];
  return {
    encoded,
    async decode(file) {
      const src = Buffer.from(await file.arrayBuffer());
      const meta = await sharp(src).metadata();
      return {
        width: meta.width!,
        height: meta.height!,
        draw(width, height) {
          const raw = sharp(src).resize(width, height, { fit: 'fill' }).ensureAlpha().raw().toBuffer();
          return {
            hasAlpha: () => {
              throw new Error('동기 검사는 아래 asyncAlpha 로');
            },
            async toBlob(type, quality) {
              const q = Math.round(quality * 100);
              const base = sharp(await raw, { raw: { width, height, channels: 4 } });
              const real = type === 'image/webp' && opts.webp === false ? 'image/png' : type; // WebP 못 만드는 브라우저 흉내
              encoded.push(real);
              const buf = real === 'image/webp' ? await base.webp({ quality: q }).toBuffer()
                : real === 'image/jpeg' ? await base.flatten({ background: '#000' }).jpeg({ quality: q }).toBuffer()
                : await base.png().toBuffer();
              return new Blob([new Uint8Array(buf)], { type: real });
            },
          };
        },
      };
    },
  };
}

// hasAlpha 를 동기로 답하려고 미리 알아 둔다
async function withAlpha(kit: ImageKit, file: File): Promise<ImageKit> {
  const { isOpaque } = await sharp(Buffer.from(await file.arrayBuffer())).stats();
  return {
    async decode(f) {
      const img = await kit.decode(f);
      return { ...img, draw: (w, h) => ({ ...img.draw(w, h), hasAlpha: () => !isOpaque }) };
    },
  };
}

const asFile = (buf: Buffer, name: string, type: string) => new File([new Uint8Array(buf)], name, { type });

/** 잡음 많은 큰 사진 (압축이 잘 안 돼 파일이 큼) */
async function bigPhoto(w = 4000, h = 3000): Promise<File> {
  const noise = Buffer.alloc(w * h * 3);
  for (let i = 0; i < noise.length; i++) noise[i] = (i * 2654435761) >>> 24;
  // 부드러운 사진처럼 살짝 흐리게 (실제 사진 정도의 크기가 되게)
  const buf = await sharp(noise, { raw: { width: w, height: h, channels: 3 } }).blur(0.9).jpeg({ quality: 95 }).toBuffer();
  return asFile(buf, '교실 사진.JPG', 'image/jpeg');
}

/** 가운데 원만 있고 나머지는 투명한 로고 */
async function logoPng(size: number): Promise<File> {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}"><circle cx="${size / 2}" cy="${size / 2}" r="${size / 3}" fill="#e33"/></svg>`;
  return asFile(await sharp(Buffer.from(svg)).png().toBuffer(), 'logo.png', 'image/png');
}

describe('작은 도우미', () => {
  it('fitSize: 긴 변만 1920 에 맞추고 비율은 그대로, 작으면 그대로', () => {
    expect(fitSize(4000, 3000)).toEqual({ width: 1920, height: 1440 });
    expect(fitSize(3000, 4000)).toEqual({ width: 1440, height: 1920 });
    expect(fitSize(800, 600)).toEqual({ width: 800, height: 600 });
    expect(fitSize(1920, 10)).toEqual({ width: 1920, height: 10 });
  });
  it('outputTypes: 투명하면 JPEG 를 쓰지 않는다', () => {
    expect(outputTypes(false)).toEqual(['image/webp', 'image/jpeg']);
    expect(outputTypes(true)).toEqual(['image/webp', 'image/png']);
  });
  it('renameFor / mimeOf', () => {
    expect(renameFor('교실 사진.JPG', 'image/webp')).toBe('교실 사진.webp');
    expect(renameFor('a.b.png', 'image/jpeg')).toBe('a.b.jpg');
    expect(renameFor('noext', 'image/png')).toBe('noext.png');
    expect(mimeOf({ type: '', name: 'x.JPEG' })).toBe('image/jpeg');
    expect(mimeOf({ type: 'image/jpg', name: 'x' })).toBe('image/jpeg');
    expect(mimeOf({ type: '', name: 'x.svg' })).toBe('image/svg+xml');
  });
});

describe('shrinkForUpload', () => {
  it('4000px·5MB 정도 사진 → 긴 변 1920 이하, 1MB 미만 WebP', async () => {
    const file = await bigPhoto();
    expect(file.size).toBeGreaterThan(5 * 1000 * 1000); // 약 5.8MB
    const r = await shrinkForUpload(file, await withAlpha(sharpKit(), file));
    expect(r.changed).toBe(true);
    expect(r.file.type).toBe('image/webp');
    expect(r.file.name).toBe('교실 사진.webp');
    expect(r.file.size).toBeLessThan(1024 * 1024);
    const meta = await sharp(Buffer.from(await r.file.arrayBuffer())).metadata();
    expect(Math.max(meta.width!, meta.height!)).toBeLessThanOrEqual(MAX_EDGE);
    expect(meta.width).toBe(1920);
    expect(meta.height).toBe(1440);
  }, 60_000);

  it('WebP 를 못 만드는 브라우저면 JPEG 로', async () => {
    const file = await bigPhoto(3000, 2000);
    const kit = sharpKit({ webp: false });
    const r = await shrinkForUpload(file, await withAlpha(kit, file));
    expect(r.file.type).toBe('image/jpeg');
    expect(r.file.name).toBe('교실 사진.jpg');
    expect(r.file.size).toBeLessThan(1024 * 1024);
  }, 60_000);

  it('투명 PNG 로고(큰 것): 줄여도 투명이 살아 있다 (WebP)', async () => {
    const file = await logoPng(3000);
    const r = await shrinkForUpload(file, await withAlpha(sharpKit(), file));
    expect(r.changed).toBe(true);
    expect(r.file.type).toBe('image/webp');
    const out = sharp(Buffer.from(await r.file.arrayBuffer()));
    expect((await out.metadata()).hasAlpha).toBe(true);
    expect((await out.stats()).isOpaque).toBe(false);
  }, 60_000);

  it('투명 PNG 로고 + WebP 못 만드는 브라우저: JPEG 가 아니라 PNG 로 (검게 안 됨)', async () => {
    const file = await logoPng(3000);
    const kit = sharpKit({ webp: false });
    const r = await shrinkForUpload(file, await withAlpha(kit, file));
    expect(kit.encoded).not.toContain('image/jpeg');
    expect(r.file.type).toBe('image/png');
    expect(r.file.name).toBe('logo.png');
    const out = sharp(Buffer.from(await r.file.arrayBuffer()));
    expect((await out.stats()).isOpaque).toBe(false);
    expect(Math.max((await out.metadata()).width!, (await out.metadata()).height!)).toBe(1920);
  }, 60_000);

  it('이미 작은 사진은 그대로 (다시 저장하지 않음)', async () => {
    const file = await logoPng(300);
    const kit = sharpKit();
    const r = await shrinkForUpload(file, await withAlpha(kit, file));
    expect(r.changed).toBe(false);
    expect(r.file).toBe(file);
    expect(kit.encoded).toEqual([]);
  });

  it('SVG·GIF 는 손대지 않는다', async () => {
    let called = false;
    const kit: ImageKit = { decode: async () => { called = true; throw new Error('x'); } };
    const svg = new File(['<svg/>'], 'logo.svg', { type: 'image/svg+xml' });
    const gif = new File([new Uint8Array(10)], 'a.gif', { type: 'image/gif' });
    expect((await shrinkForUpload(svg, kit)).file).toBe(svg);
    expect((await shrinkForUpload(gif, kit)).file).toBe(gif);
    expect(called).toBe(false);
  });

  it('읽기 실패·브라우저 아님이면 원본 그대로', async () => {
    const file = new File([new Uint8Array(2_000_000)], 'broken.jpg', { type: 'image/jpeg' });
    const bad: ImageKit = { decode: async () => { throw new Error('깨진 파일'); } };
    expect((await shrinkForUpload(file, bad)).file).toBe(file);
    expect((await shrinkForUpload(file)).file).toBe(file); // node 에는 canvas 가 없음
  });

  it('크기는 그대로인데 다시 저장한 게 더 크면 원본을 쓴다', async () => {
    const file = new File([new Uint8Array(2_000_000)], 'a.jpg', { type: 'image/jpeg' });
    const kit: ImageKit = {
      decode: async () => ({
        width: 1000, height: 800,
        draw: () => ({ hasAlpha: () => false, toBlob: async (type) => new Blob([new Uint8Array(3_000_000)], { type }) }),
      }),
    };
    const r = await shrinkForUpload(file, kit);
    expect(r.changed).toBe(false);
    expect(r.file).toBe(file);
  });
});
