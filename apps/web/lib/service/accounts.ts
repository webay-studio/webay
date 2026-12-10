// 학원 계정 기록의 자리표(옛 users/<아이디>.json). 아이디·비밀번호는 더 이상 없다.
// 로그인은 Supabase(구글)가 맡고, 여기서는 academy/repository.ts 가 쓰는 키 이름과 모양만 남겨 둔다.
// 저장 갈래(webay-supabase-data)에서 repository 의 getUser/putUser 를 정리하면 이 파일도 함께 지운다.

export interface UserRecord {
  id: string;
  createdAt: string;
}

export const userKey = (id: string) => `users/${id}.json`;
