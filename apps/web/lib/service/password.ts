// 비밀번호 해시(node:crypto scrypt + 무작위 salt) 와 아이디·비밀번호 규칙.
import { randomBytes, scrypt as scryptCb, timingSafeEqual } from 'node:crypto';
import { promisify } from 'node:util';

const scrypt = promisify(scryptCb) as (password: string, salt: Buffer, keylen: number) => Promise<Buffer>;
const KEYLEN = 64;
export const MIN_PASSWORD_LENGTH = 8;

/** 저장 형식: scrypt$<salt base64>$<hash base64> */
export async function hashPassword(password: string): Promise<string> {
  const salt = randomBytes(16);
  const hash = await scrypt(password, salt, KEYLEN);
  return `scrypt$${salt.toString('base64')}$${hash.toString('base64')}`;
}

export async function verifyPassword(password: string, stored: string): Promise<boolean> {
  const [algo, saltB64, hashB64] = stored.split('$');
  if (algo !== 'scrypt' || !saltB64 || !hashB64) return false;
  const expected = Buffer.from(hashB64, 'base64');
  const actual = await scrypt(password, Buffer.from(saltB64, 'base64'), expected.length);
  return expected.length === actual.length && timingSafeEqual(expected, actual);
}

/** 아이디 규칙: 영문 소문자·숫자 4~20자. 틀리면 한국어 문장, 맞으면 null. */
export function loginIdProblem(id: unknown): string | null {
  if (typeof id !== 'string' || !/^[a-z0-9]{4,20}$/.test(id)) return '아이디는 영문 소문자와 숫자로 4~20자 적어 주세요.';
  return null;
}

/** 비밀번호 규칙: 최소 8자. 틀리면 한국어 문장, 맞으면 null. */
export function passwordProblem(password: unknown): string | null {
  if (typeof password !== 'string' || password.length < MIN_PASSWORD_LENGTH) return `비밀번호는 ${MIN_PASSWORD_LENGTH}자 이상 적어 주세요.`;
  return null;
}
