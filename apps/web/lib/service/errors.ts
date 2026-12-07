/** 사용자에게 그대로 보여 줄 수 있는 오류 (한국어 문장). 그 밖의 오류는 서버 기록만 남기고 일반 문장으로 바꾼다. */
export class ApiError extends Error {
  constructor(public readonly status: number, message: string) {
    super(message);
    this.name = 'ApiError';
  }
}
