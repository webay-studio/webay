// 웹 앱(apps/web)이 쓰는 진입점. http 는 없다. 파일은 디자인 예시(samples/디자인) 읽기만 editor/examples.js 가 한다.
export {
  buildSchema, tryRender, checkProject, pageList, oneDoc, thumbDocs, emptySite,
  designsPayload, designPreviews, designApply, RESEARCH_SITES,
  ACADEMY_LISTS, SITE_FILE, ACADEMY_FILE, DEFAULT_PREVIEW_BASE,
  DESIGNS, applyDesign, designList, LayoutWarning,
  SAMPLE_BASE, exampleOf, exampleIds, exampleFilePath, imageRefs, planHeal, matchDesign, pristineSource, academyPristine, FIRST_SCREEN,
} from './editor/core.js';
export { renderSite } from './src/render.js';
export { validateAcademy, validateSite, ACADEMY_KEYS } from './src/validate.js';
export { REGISTRY } from './src/blocks/index.js';
export { SiteError, parseJson } from './src/errors.js';
export { leavesOf, findLeaf, norm, cleanUsage } from './editor/public/data.js';
