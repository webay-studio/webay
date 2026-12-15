import { test } from 'node:test';
import assert from 'node:assert/strict';
import { sanitizeRich, plainOf, hasRichTags } from '../src/rich.js';
import { esc } from '../src/util.js';

test('예전 평문은 예전과 똑같이 이스케이프된다', () => {
  assert.equal(esc('a & b'), 'a &amp; b');
  assert.equal(esc('"quote" \'x\''), '&quot;quote&quot; &#39;x&#39;');
  assert.equal(esc('5 > 3'), '5 &gt; 3');
  assert.equal(esc('첫 줄\n둘째 줄'), '첫 줄\n둘째 줄');
  assert.equal(plainOf('안녕 &amp; 반가워'), '안녕 &amp; 반가워'); // 평문은 손대지 않는다
});

test('굵게·기울임·줄바꿈은 살린다', () => {
  assert.equal(esc('<b>굵게</b> 그리고 <i>기울임</i><br>다음 줄'), '<b>굵게</b> 그리고 <i>기울임</i><br>다음 줄');
  assert.equal(esc('a <strong>b</strong> <em>c</em>'), 'a <b>b</b> <i>c</i>');
});

test('허용하지 않은 태그와 속성은 지우고 글은 남긴다', () => {
  assert.equal(sanitizeRich('<span style="color:red" onclick="x()">글</span>'), '글');
  assert.equal(sanitizeRich('<img src=x onerror=alert(1)>사진'), '사진');
  assert.equal(sanitizeRich('<script>alert(1)</script>끝'), 'alert(1)끝');
  assert.ok(!/<script|onerror|onclick|<img|<span/i.test(sanitizeRich('<div onmouseover="a">x</div><script>y</script>')));
});

test('링크 주소는 http·https·tel·mailto만 허용', () => {
  assert.equal(sanitizeRich('<a href="https://a.kr/?x=1&amp;y=2">링크</a>'), '<a href="https://a.kr/?x=1&amp;y=2">링크</a>');
  assert.equal(sanitizeRich('<a href="tel:010-1234-5678">전화</a>'), '<a href="tel:010-1234-5678">전화</a>');
  assert.equal(sanitizeRich('<a href="mailto:a@b.kr">메일</a>'), '<a href="mailto:a@b.kr">메일</a>');
  assert.equal(sanitizeRich('<a href="javascript:alert(1)">나쁜</a>'), '나쁜');
  assert.equal(sanitizeRich('<a href="#상담">앵커</a>'), '앵커');
  assert.equal(sanitizeRich('<a href="https://a.kr">바깥<a href="https://b.kr">안</a></a>'), '<a href="https://a.kr">바깥안</a>');
});

test('속성 안의 따옴표로 빠져나갈 수 없다', () => {
  const out = esc('<a href="https://a.kr&quot;onmouseover=&quot;x">글</a>');
  assert.ok(!/onmouseover="/.test(out));
});

test('plainOf 는 태그와 엔티티를 떼어 화면 글자만 준다', () => {
  assert.equal(plainOf('<b>굵게</b> &amp; <i>x</i>'), '굵게 & x');
  assert.equal(plainOf('a<br>b'), 'a\nb');
  assert.equal(hasRichTags('그냥 글'), false);
  assert.equal(hasRichTags('<b>x</b>'), true);
});
