// 공개하려는 페이지에 예시 학원 이름·전화·주소가 남아 있는지 찾는다 (T-363 C).
// 주소를 차지하거나 파일을 쓰기 전에 부른다. 판단 규칙은 sample-scan.ts, 예시 값은 sample-values.json (+ 첫 화면 예시 SAMPLE).
import { SAMPLE } from '@/app/editor3/personalize';
import type { Records } from './db';
import { scanSamples, type SampleData, type SampleIssue } from './sample-scan';
import values from './sample-values.json';

export type { SampleIssue } from './sample-scan';

export const SAMPLE_LEFT_CODE = 'sample-left';
export const SAMPLE_LEFT_MESSAGE = '예시 학원 정보가 남아 있어요. 고친 뒤 다시 공개해 주세요.';

/** 디자인별 예시와 레거시 부품의 첫 화면 예시 */
export const SAMPLE_DATA: SampleData = {
  sets: [...values.sets, { name: SAMPLE.name, phones: SAMPLE.phones, addresses: SAMPLE.addresses }],
  aliasLines: values.aliasLines,
};

const text = (v: unknown): string => (typeof v === 'string' ? v.trim() : '');

export async function findSampleIssues(records: Records, u: string, html: string): Promise<SampleIssue[]> {
  // 예시 값 없이 조용히 통과시키지 않는다
  if (!values.sets.length) throw new Error('예시 학원 값(sample-values.json)이 비어 있어요.');
  const academy = (await records.getDocs(u))?.academy as Record<string, unknown> | undefined;
  return scanSamples(html, SAMPLE_DATA, { name: text(academy?.이름), phone: text(academy?.전화), address: text(academy?.주소) });
}
