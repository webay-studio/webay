// 공개하려는 페이지에 예시 학원 이름·전화·주소가 남아 있는지 찾는다.
// T-363 C: 자리만 만들어 둔 것. 주소를 차지하거나 파일을 쓰기 전에 부른다.
import type { Records } from './db';

export interface SampleIssue {
  kind: 'name' | 'phone' | 'address';
  /** 남아 있는 예시 값 */
  value: string;
  /** 글에 보이는지, 링크(전화·지도)에만 있는지 */
  where: 'text' | 'link';
  /** 그 값이 들어 있는 글 (화면에서 찾아갈 때 쓴다) */
  text: string;
}

export const SAMPLE_LEFT_CODE = 'sample-left';
export const SAMPLE_LEFT_MESSAGE = '예시 학원 정보가 남아 있어요. 고친 뒤 다시 공개해 주세요.';

export async function findSampleIssues(_records: Records, _u: string, _html: string): Promise<SampleIssue[]> {
  return [];
}
