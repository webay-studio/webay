/** 사용자에게 그대로 보여 줄 수 있는 오류 (한국어 문장). 그 밖의 오류는 서버 기록만 남기고 일반 문장으로 바꾼다. */
export class ApiError extends Error {
  /** code: 화면이 같은 상태 번호를 나눠 봐야 할 때만 쓴다 (예: 'new-editor'). issues: 고칠 곳 목록 (예: 'sample-left') */
  constructor(public readonly status: number, message: string, public readonly code?: string, public readonly issues?: unknown[]) {
    super(message);
    this.name = 'ApiError';
  }
}
