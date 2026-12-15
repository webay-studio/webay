// 사진 올리기 전 처리: 그림 파일인지 확인하고, 큰 사진은 긴 변 2000px·webp(또는 jpg)로 줄여 보낸다.
// 두 editor 폴더는 같은 파일이어야 한다.

export const MAX_SIDE = 2000;          // 긴 변 최대(px)
const RAW_LIMIT = 30 * 1024 * 1024;    // 원본이 이보다 크면 브라우저가 못 읽을 수 있어 막는다
const KEEP_SIZE = 1.5 * 1024 * 1024;   // 이 아래 크기이고 긴 변이 작으면 손대지 않는다

// 올릴 수 없는 파일이면 쉬운 말 안내를, 괜찮으면 null
export function checkPhotoFile(f) {
  if (!f) return '파일을 고르지 않았어요';
  if (!/^image\//.test(f.type) && !/\.(png|jpe?g|webp|gif|svg)$/i.test(f.name)) return '사진 파일(png·jpg·webp·gif)만 올릴 수 있어요. 한글 문서나 다른 파일은 안 돼요.';
  if (f.size > RAW_LIMIT) return '사진이 너무 커요 (30MB 이하 사진으로 골라 주세요)';
  return null;
}

// 긴 변을 MAX_SIDE 이하로 줄이고 webp(안 되면 jpg)로 다시 쓴다. 그림 파일(svg·gif)이나 작은 사진은 그대로 둔다.
export async function shrinkPhoto(f) {
  if (/svg|gif/.test(f.type) || /\.(svg|gif)$/i.test(f.name)) return f;
  const url = URL.createObjectURL(f);
  try {
    const img = await new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => no(new Error('decode')); i.src = url; });
    const w = img.naturalWidth, h = img.naturalHeight;
    const scale = Math.min(1, MAX_SIDE / Math.max(w, h));
    if (scale === 1 && f.size <= KEEP_SIZE) return f;
    const c = document.createElement('canvas');
    c.width = Math.round(w * scale); c.height = Math.round(h * scale);
    c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
    const base = f.name.replace(/\.[^.]+$/, '') || 'photo';
    let blob = await new Promise((ok) => c.toBlob(ok, 'image/webp', 0.86));
    let ext = '.webp';
    if (!blob || blob.type !== 'image/webp') { blob = await new Promise((ok) => c.toBlob(ok, 'image/jpeg', 0.9)); ext = '.jpg'; }
    if (!blob) return f;
    return new File([blob], base + ext, { type: blob.type });
  } catch {
    throw new Error('사진을 읽지 못했어요. 다른 사진으로 골라 주세요.');
  } finally {
    URL.revokeObjectURL(url);
  }
}
