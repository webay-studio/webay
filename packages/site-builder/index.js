// 웹 앱(apps/web)이 쓰는 진입점. 파일시스템·http 없이 쓸 수 있는 것만 내보낸다.
export {
  buildSchema, tryRender, checkProject, pageList, oneDoc, thumbDocs, emptySite,
  designsPayload, designPreviews, designApply, RESEARCH_SITES,
  ACADEMY_LISTS, SITE_FILE, ACADEMY_FILE, DEFAULT_PREVIEW_BASE,
  DESIGNS, applyDesign, designList, LayoutWarning,
} from './editor/core.js';
export { renderSite } from './src/render.js';
export { validateAcademy, validateSite, ACADEMY_KEYS } from './src/validate.js';
export { REGISTRY } from './src/blocks/index.js';
export { SiteError, parseJson } from './src/errors.js';
export { leavesOf, findLeaf, norm, cleanUsage } from './editor/public/data.js';
