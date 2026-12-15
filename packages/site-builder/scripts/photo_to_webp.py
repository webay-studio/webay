# 사진 한 장을 webp 로 줄인다 (fetch-photo.mjs 가 부른다. 표준 입력 → 표준 출력).
#   사용: python3 -I photo_to_webp.py <최대 긴 변(px)> <품질>
#   - 긴 변이 최대 px 를 넘으면 줄이고, 작으면 그대로 둔다(키우지 않음). 방향(EXIF)은 바로 세운다.
#   - 크기(가로×세로)는 표준 오류(stderr)로 알려 준다.
# 개발서버(Pillow 설치됨, WebP 지원)에서 돌린다. 맥에서 무거운 일을 하지 않도록 이 파일만 옮겨 쓴다.
import io
import sys

from PIL import Image, ImageOps

max_side = int(sys.argv[1]) if len(sys.argv) > 1 else 1600
quality = int(sys.argv[2]) if len(sys.argv) > 2 else 80

im = Image.open(io.BytesIO(sys.stdin.buffer.read()))
im = ImageOps.exif_transpose(im).convert("RGB")
w, h = im.size
scale = min(1.0, max_side / max(w, h))
if scale < 1.0:
    im = im.resize((round(w * scale), round(h * scale)), Image.LANCZOS)

out = io.BytesIO()
im.save(out, "WEBP", quality=quality, method=6)
sys.stdout.buffer.write(out.getvalue())
sys.stderr.write(f"{im.size[0]}x{im.size[1]}\n")
