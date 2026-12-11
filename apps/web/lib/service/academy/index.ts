// 내 학원 관리 모듈 입구. API 계약은 apps/web/ADMIN_API.md.
export * from './types';
export * from './service';
export { repoFor, AcademyRepository, type AcademyRepo } from './repository';
export { submitInquiry, inquirySink, setInquirySink, LocalInquirySink, type InquirySink } from './inquiries';
export { prepareForPublish, consultAction } from './publicize';
export { shrinkImage, MAX_EDGE } from './image';
export { adminApi, assertSameOrigin } from './http';
