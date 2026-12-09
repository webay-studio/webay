// 사진을 올리기 전에 브라우저에서 줄인다 (canvas).
// - 긴 변이 MAX_EDGE(1920px)보다 크거나 파일이 SMALL_BYTES(1MB)보다 크면 다시 그려 저장한다.
// - 저장 형식: WebP(품질 0.8) 먼저, 브라우저가 WebP 를 못 만들면 JPEG.
//   단, 투명한 부분이 있는 사진(로고 PNG 등)은 JPEG 로 바꾸지 않는다 (투명 → 검정이 되므로). WebP 가 안 되면 PNG 그대로 줄인다.
// - SVG·GIF(움직이는 그림)·모르는 형식은 손대지 않는다. 이미 작으면 그대로 둔다.
// - 줄인 결과가 원본보다 크거나, 읽기에 실패하면 원본을 그대로 보낸다 (최종 검사는 서버 sharp 가 한다).

export const MAX_EDGE = 1920;
export const QUALITY = 0.8;
/** 이보다 작고 긴 변도 MAX_EDGE 이하면 다시 저장하지 않는다 */
export const SMALL_BYTES = 1024 * 1024;

const RASTER = new Set(['image/jpeg', 'image/png', 'image/webp']);
const EXT: Record<string, string> = { 'image/jpeg': '.jpg', 'image/png': '.png', 'image/webp': '.webp' };

/** 파일 종류: type 이 비어 있으면 이름의 확장자로 짐작한다 */
export function mimeOf(file: { type: string; name: string }): string {
  if (file.type) return file.type === 'image/jpg' ? 'image/jpeg' : file.type;
  const ext = file.name.toLowerCase().split('.').pop();
  return ext === 'jpg' || ext === 'jpeg' ? 'image/jpeg' : ext === 'png' ? 'image/png' : ext === 'webp' ? 'image/webp'
    : ext === 'svg' ? 'image/svg+xml' : ext === 'gif' ? 'image/gif' : '';
}

/** 긴 변을 max 이하로 맞춘 크기 (비율 유지, 키우지 않음) */
export function fitSize(width: number, height: number, max = MAX_EDGE): { width: number; height: number } {
  const long = Math.max(width, height);
  if (long <= max) return { width, height };
  const k = max / long;
  return { width: Math.max(1, Math.round(width * k)), height: Math.max(1, Math.round(height * k)) };
}

/** 시도할 저장 형식 순서. 투명한 사진은 JPEG 를 쓰지 않는다 */
export function outputTypes(hasAlpha: boolean): string[] {
  return hasAlpha ? ['image/webp', 'image/png'] : ['image/webp', 'image/jpeg'];
}

/** 이름의 확장자를 저장 형식에 맞게 바꾼다 (교실.JPG + webp → 교실.webp) */
export function renameFor(name: string, mime: string): string {
  const ext = EXT[mime];
  if (!ext) return name;
  const dot = name.lastIndexOf('.');
  const base = dot > 0 ? name.slice(0, dot) : name || 'image';
  return base + ext;
}

/** 다시 그린 그림 한 장 */
export interface Drawn {
  /** 투명한 픽셀이 하나라도 있나 */
  hasAlpha(): boolean;
  /** 이 형식으로 저장. 브라우저가 그 형식을 못 만들면 다른 type 의 Blob 이나 null */
  toBlob(type: string, quality: number): Promise<Blob | null>;
}

/** 사진을 읽고 그리는 부분 (브라우저 canvas / 테스트용 가짜) */
export interface ImageKit {
  decode(file: Blob): Promise<{ width: number; height: number; draw(width: number, height: number): Drawn; close?(): void }>;
}

export interface ShrinkResult {
  file: File;
  /** 다시 저장했나 (false 면 원본 그대로) */
  changed: boolean;
  width?: number;
  height?: number;
}

/** 올리기 전에 사진을 줄인다. 실패해도 던지지 않고 원본을 돌려준다. */
export async function shrinkForUpload(file: File, kit: ImageKit | null = browserKit()): Promise<ShrinkResult> {
  const same: ShrinkResult = { file, changed: false };
  const mime = mimeOf(file);
  if (!kit || !RASTER.has(mime)) return same;
  let img: Awaited<ReturnType<ImageKit['decode']>> | undefined;
  try {
    img = await kit.decode(file);
    const { width, height } = img;
    if (!width || !height) return same;
    const size = fitSize(width, height);
    const resized = size.width !== width || size.height !== height;
    if (!resized && file.size <= SMALL_BYTES) return { ...same, width, height };
    const drawn = img.draw(size.width, size.height);
    // PNG·WebP 만 투명할 수 있다 (JPEG 는 검사할 필요 없음)
    const alpha = mime !== 'image/jpeg' && drawn.hasAlpha();
    for (const type of outputTypes(alpha)) {
      const blob = await drawn.toBlob(type, QUALITY);
      if (!blob || blob.type !== type) continue; // 이 형식은 못 만듦 → 다음 형식
      if (!resized && blob.size >= file.size) return { ...same, width, height }; // 줄여도 이득 없음
      const out = new File([blob], renameFor(file.name, type), { type, lastModified: file.lastModified });
      return { file: out, changed: true, width: size.width, height: size.height };
    }
    return same;
  } catch {
    return same;
  } finally {
    img?.close?.();
  }
}

/** 브라우저 canvas 로 읽고 그린다. 브라우저가 아니면 null */
export function browserKit(): ImageKit | null {
  if (typeof document === 'undefined' || typeof createImageBitmap === 'undefined') return null;
  return {
    async decode(file) {
      // 휴대폰 사진의 회전 정보(EXIF)를 반영해서 읽는다
      const bmp = await createImageBitmap(file, { imageOrientation: 'from-image' });
      return {
        width: bmp.width,
        height: bmp.height,
        close: () => bmp.close(),
        draw(width, height) {
          const canvas = document.createElement('canvas');
          canvas.width = width;
          canvas.height = height;
          const ctx = canvas.getContext('2d', { willReadFrequently: true });
          if (!ctx) throw new Error('canvas 2d 없음');
          ctx.imageSmoothingEnabled = true;
          ctx.imageSmoothingQuality = 'high';
          ctx.drawImage(bmp, 0, 0, width, height);
          return {
            hasAlpha() {
              const data = ctx.getImageData(0, 0, width, height).data;
              for (let i = 3; i < data.length; i += 4) if (data[i]! < 255) return true;
              return false;
            },
            toBlob: (type, quality) => new Promise((done) => canvas.toBlob(done, type, quality)),
          };
        },
      };
    },
  };
}
