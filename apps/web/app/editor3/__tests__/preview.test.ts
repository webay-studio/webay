import { describe, expect, it } from 'vitest';
import { assetMime, bindAssetUrls } from '../preview';

const assets = [
  { path: 'assets/abc123.png', data: 'AAAA' },
  { path: 'assets/def456.jpg', data: 'BBBB' },
];
const toUrl = (a: { path: string }) => `blob:${a.path.replace('assets/', '')}`;

describe('assetMime', () => {
  it('확장자로 종류를 정한다', () => {
    expect(assetMime('assets/a.png')).toBe('image/png');
    expect(assetMime('assets/a.JPG')).toBe('image/jpeg');
    expect(assetMime('assets/a.jpeg')).toBe('image/jpeg');
    expect(assetMime('assets/a.webp')).toBe('image/webp');
    expect(assetMime('assets/a.gif')).toBe('image/gif');
  });
  it('모르는 확장자는 null', () => {
    expect(assetMime('assets/a.svg')).toBeNull();
    expect(assetMime('assets/a')).toBeNull();
  });
});

describe('bindAssetUrls', () => {
  it('속성·CSS 안의 사진 주소를 blob 주소로 바꾼다', () => {
    const html = '<img src="assets/abc123.png"><div style="background:url(assets/def456.jpg)"></div>';
    expect(bindAssetUrls(html, assets, toUrl)).toBe('<img src="blob:abc123.png"><div style="background:url(blob:def456.jpg)"></div>');
  });

  it('같은 사진이 여러 번 나와도 모두 바꾼다', () => {
    const html = '<img src="assets/abc123.png"><img src="assets/abc123.png">';
    expect(bindAssetUrls(html, assets, toUrl)).toBe('<img src="blob:abc123.png"><img src="blob:abc123.png">');
  });

  it('목록에 없는 주소와 이름 중간에 낀 주소는 그대로 둔다', () => {
    const html = '<img src="assets/zzz999.png"><img src="myassets/abc123.png">';
    expect(bindAssetUrls(html, assets, toUrl)).toBe(html);
  });

  it('사진이 없으면 HTML 을 그대로 돌려준다', () => {
    const html = '<p>글만 있어요</p>';
    expect(bindAssetUrls(html, [], toUrl)).toBe(html);
  });
});
