import { describe, expect, it } from 'vitest';
import { errorText } from '../useDraftSave';

// 편집기 명령은 Error 가 아니라 {msg} 객체로 거절된다. 그때도 사유가 글로 나와야 한다.
describe('errorText', () => {
  it('Error 는 메시지를 쓴다', () => {
    expect(errorText(new Error('저장 조각이 빠졌어요.'), '기본')).toBe('저장 조각이 빠졌어요.');
  });
  it('{msg} 객체(편집기 거절)도 사유를 쓴다', () => {
    expect(errorText({ msg: 'Error: not a valid FigCraft file' }, '기본')).toBe('not a valid FigCraft file');
  });
  it('문자열도 쓴다', () => {
    expect(errorText('Error: 깨졌어요', '기본')).toBe('깨졌어요');
  });
  it('읽을 것이 없으면 기본 문장을 쓴다', () => {
    expect(errorText(null, '저장하지 못했어요.')).toBe('저장하지 못했어요.');
    expect(errorText({ code: 1 }, '저장하지 못했어요.')).toBe('저장하지 못했어요.');
  });
});
