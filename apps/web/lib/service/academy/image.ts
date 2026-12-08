// 사진 크기 줄이기: 긴 변이 MAX_EDGE 보다 크면 줄인다 (sharp). svg·gif 는 그대로 둔다.
import { ApiError } from '../errors';

export const MAX_EDGE = 1600;
const RASTER = new Set(['.png', '.jpg', '.jpeg', '.webp']);
type Fmt = 'png' | 'jpeg' | 'webp';
const fmtOf = (ext: string): Fmt => (ext === '.png' ? 'png' : ext === '.webp' ? 'webp' : 'jpeg');

export const isRaster = (ext: string) => RASTER.has(ext);

export interface Shrunk {
  bytes: Uint8Array;
  width: number | null;
  height: number | null;
  resized: boolean;
}

type SharpFn = (typeof import('sharp'))['default'];
let sharpMod: Promise<SharpFn> | undefined;
// 처음 쓸 때만 불러온다 (사진을 다루지 않는 요청은 sharp 를 읽지 않음)
const loadSharp = () => (sharpMod ??= import('sharp').then((m) => m.default));

/**
 * 사진을 저장할 모양으로 바꾼다.
 * - png/jpg/webp: 사진을 읽어 보고(깨진 파일은 400), 긴 변이 1600px 넘으면 줄인다. 휴대폰 사진 회전 정보도 반영한다.
 * - targetExt 가 다르면 그 형식으로 바꿔 저장한다 (사진 바꾸기에서 이름을 그대로 두기 위해).
 * - svg/gif: 그대로 (줄이지 않음).
 */
export async function shrinkImage(bytes: Uint8Array, ext: string, targetExt = ext): Promise<Shrunk> {
  if (!isRaster(ext) || !isRaster(targetExt)) {
    if (ext !== targetExt && !(isJpeg(ext) && isJpeg(targetExt))) throw new ApiError(400, '이 사진은 같은 종류의 파일로만 바꿀 수 있어요.');
    return { bytes, width: null, height: null, resized: false };
  }
  const sharp = await loadSharp();
  let meta;
  try {
    meta = await sharp(bytes).metadata();
  } catch {
    throw new ApiError(400, '사진 파일을 읽지 못했어요. 다른 사진을 골라 주세요.');
  }
  const w = meta.autoOrient?.width ?? meta.width ?? 0;
  const h = meta.autoOrient?.height ?? meta.height ?? 0;
  const tooBig = Math.max(w, h) > MAX_EDGE;
  const sameFmt = fmtOf(ext) === fmtOf(targetExt);
  if (!tooBig && sameFmt && !meta.orientation) return { bytes, width: w || null, height: h || null, resized: false };
  let img = sharp(bytes).rotate();
  if (tooBig) img = img.resize({ width: MAX_EDGE, height: MAX_EDGE, fit: 'inside', withoutEnlargement: true });
  const fmt = fmtOf(targetExt);
  img = fmt === 'jpeg' ? img.jpeg({ quality: 85, mozjpeg: true }) : fmt === 'webp' ? img.webp({ quality: 85 }) : img.png({ compressionLevel: 9 });
  const { data, info } = await img.toBuffer({ resolveWithObject: true });
  return { bytes: new Uint8Array(data), width: info.width, height: info.height, resized: tooBig };
}

const isJpeg = (ext: string) => ext === '.jpg' || ext === '.jpeg';
