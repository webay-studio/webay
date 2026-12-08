import { ATOMS } from './atoms.js';
import { SECTIONS } from './sections.js';
import { TRUST } from './trust.js';
import { INFO } from './info.js';
import { EXTRA } from './extra.js';

// 새 블록을 추가하려면: 블록 정의 한 개를 만들고 아래 목록에 넣으면 끝.
export const REGISTRY = new Map([...ATOMS, ...SECTIONS, ...TRUST, ...INFO, ...EXTRA].map((b) => [b.type, b]));
export const blockTypes = (kind) => [...REGISTRY.values()].filter((b) => !kind || b.kind === kind).map((b) => b.type);
