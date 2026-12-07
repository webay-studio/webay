import { describe, expect, it } from 'vitest';
import { slugFromHost } from '../host';

describe('Host 에서 주소 이름 뽑기', () => {
  it('서브도메인과 로컬 주소에서 주소 이름을 얻는다', () => {
    expect(slugFromHost('soo.webay.art', 'webay.art')).toBe('soo');
    expect(slugFromHost('soo.localhost:3000', 'webay.art')).toBe('soo');
    expect(slugFromHost('SOO.webay.art:443', 'webay.art')).toBe('soo');
  });

  it('루트·www·메인 도메인은 주소가 없다 (기존 사이트 그대로)', () => {
    expect(slugFromHost('webay.art', 'webay.art')).toBeNull();
    expect(slugFromHost('www.webay.art', 'webay.art')).toBeNull();
    expect(slugFromHost('localhost:3000', 'webay.art')).toBeNull();
    expect(slugFromHost('a.b.webay.art', 'webay.art')).toBeNull();
    expect(slugFromHost(null, 'webay.art')).toBeNull();
  });
});
