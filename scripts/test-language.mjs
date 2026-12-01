import assert from 'node:assert/strict'
import { copy, languageOptions } from '../src/language.js'

const componentKeys = [
  'products', 'technology', 'company', 'contact', 'talk',
  'productLibrary', 'choose', 'surface', 'start',
  'view', 'productDetail', 'specs', 'made', 'perform',
  'back', 'request', 'allFamilies'
]
const verifiedCompany = {
  companyKicker: 'SO-FINE / ESTABLISHED 2005',
  companyTitle: '20 years of industrial expertise.'
}

const resolve = (language, key) => copy[language]?.[key] ?? copy.en[key] ?? key

assert.deepEqual(languageOptions.map(([,code]) => code), ['en', 'zh'])
for (const [, language] of languageOptions) {
  for (const key of componentKeys) {
    assert.ok(resolve(language, key).trim(), `${language}:${key} is blank`)
  }
  if (language === 'en') assert.equal(resolve(language, 'companyKicker'), verifiedCompany.companyKicker)
  if (language === 'en') assert.equal(resolve(language, 'companyTitle'), verifiedCompany.companyTitle)
}

console.log(`Validated ${languageOptions.length} language options and ${componentKeys.length} component keys.`)

const { resolveContent } = await import('../src/language.js');
const { englishSiteContent } = await import('../src/content/site-content.js');
const { chineseSiteContent } = await import('../src/content/site-content.zh.js');
function verifyChinese(base, translated, path='content') {
  if(typeof base === 'string') { assert.equal(typeof translated,'string',path); assert.ok(translated.trim(),path); assert.deepEqual(translated.match(/\b(?:SF|AF)[-A-Z0-9]*\d[A-Z0-9-]*\b/g) || [], base.match(/\b(?:SF|AF)[-A-Z0-9]*\d[A-Z0-9-]*\b/g) || [], `${path}: model numbers`); return; }
  for(const key of Object.keys(base)) verifyChinese(base[key],translated?.[key],`${path}.${key}`);
}
verifyChinese(englishSiteContent,chineseSiteContent);
for(const [,language] of languageOptions) {
 const resolved=resolveContent(language);
 assert.ok(resolved.home.heroSubtitle);
 assert.ok(resolved.contact.sendLabel);
}
assert.equal(resolveContent('zh').products.familyCountLabel,'个系列');
assert.equal(resolveContent('unknown').home.heroTitle,englishSiteContent.home.heroTitle);
assert.equal(resolveContent('zh',{x:'Fallback'},{x:''}).x,'Fallback');
console.log('All Chinese content leaves and recursive English fallback passed');

const { readFile } = await import('node:fs/promises');
const boundary = await readFile(new URL('../src/components/PreviewBoundary.jsx', import.meta.url), 'utf8');
assert.ok(boundary.includes('this.props.copy.error'));
assert.ok(boundary.includes('this.props.copy.reload'));
const printableViewer = await readFile(new URL('../src/components/PrintableWrapViewer.jsx', import.meta.url), 'utf8');
assert.ok(printableViewer.includes('aria-label={copy.printableWrap.viewerLabel}'));
assert.ok(printableViewer.includes('<ViewerBoundary copy={copy}>'));
const { validateArtworkFile, inspectArtworkFile } = await import('../src/printable-wrap-state.js');
const validation = resolveContent('zh').cybertruck.printableWrap.validation;
assert.equal(validateArtworkFile({ type: 'text/plain' }, validation).message, validation.fileType);
assert.equal(validateArtworkFile({ type: 'image/png', size: 13_000_000 }, validation).message, validation.fileSize);
assert.equal((await inspectArtworkFile({}, async () => ({width: 9000, height: 1}), validation)).message, validation.dimensionsError);
assert.equal((await inspectArtworkFile({}, async () => { throw new Error('decode') }, validation)).message, validation.decode);
console.log('Localized preview boundaries, accessible labels and upload failures passed');

const { normalizeLanguage } = await import('../src/language.js');
assert.equal(normalizeLanguage('unsupported'), 'en');
assert.equal(normalizeLanguage(null), 'en');
assert.equal(normalizeLanguage('zh'), 'zh');
assert.equal(resolveContent('en').home.ppfSequence.layers.length, 4);
assert.equal(resolveContent('zh').home.ppfSequence.layers[0], '自修复面涂层');
assert.equal(chineseSiteContent.categories['super-chrome-film'].displayName, 'Super Chrome Film');
for (const [slug, category] of Object.entries(englishSiteContent.categories)) {
  const zhName = chineseSiteContent.categories[slug].displayName;
  if (slug !== 'super-chrome-film') assert.notEqual(zhName, category.displayName, slug + ' displayName should be Chinese');
  assert.ok(zhName.length > 0);
  for (const series of chineseSiteContent.categories[slug].series) {
    assert.ok(!series.description.includes('xx (60)'), slug + ' must not keep the gloss placeholder');
  }
}

const { localizeInquiryError } = await import('../src/inquiry-errors.js');
assert.equal(localizeInquiryError('Please provide a valid email address.', 'zh'), '请输入有效的电子邮箱地址。');
assert.equal(localizeInquiryError('name must be 120 characters or fewer.', 'zh'), '姓名不得超过 120 个字符。');

assert.deepEqual(resolveContent('en').categories.ppf.series.map(item => item.name), ['Premium PPF', 'Standard PPF', 'Colored PPF']);
assert.deepEqual(resolveContent('zh').categories.ppf.series.map(item => item.name), ['卓越PPF', '标准PPF', '彩色PPF']);
assert.equal(resolveContent('en').categories.ppf.series[2].description, 'Solid Color · Metallic Finish · Carbon Fiber');
assert.equal(resolveContent('zh').categories.ppf.series[2].description, '纯色 · 金属效果 · 碳纤维');

const { catalogProducts } = await import('../src/catalog.js');
const { specificationValue, overviewColumns } = await import('../src/product-specs.js');
const colourways = [
  [
    "SF-9010",
    "Perforated White",
    "白色打孔双色膜"
  ],
  [
    "SF-9011",
    "Perforated Regal Red",
    "皇家红打孔双色膜"
  ],
  [
    "SF-9012",
    "Perforated Sultan Blue",
    "苏丹蓝打孔双色膜"
  ],
  [
    "SF-9013",
    "Perforated Holly Green",
    "冬青绿打孔双色膜"
  ],
  [
    "SF-9014",
    "Perforated Gold Nugget",
    "金色打孔双色膜"
  ],
  [
    "SF-9015",
    "Perforated Dark Blue",
    "深蓝打孔双色膜"
  ],
  [
    "SF-9016",
    "Perforated China Red",
    "中国红打孔双色膜"
  ],
  [
    "SF-9017",
    "Perforated Cool Grey",
    "冷灰打孔双色膜"
  ],
  [
    "SF-9019",
    "Perforated Black",
    "黑色打孔双色膜"
  ],
  [
    "SF-9020",
    "Perforated Gold Metallic",
    "茅台金打孔双色膜"
  ],
  [
    "SF-9021",
    "Perforated Deep Brown",
    "棕色打孔双色膜"
  ],
  [
    "SF-9023",
    "Perforated Burgundy",
    "酒红色打孔双色膜"
  ]
];
const sf9000 = catalogProducts.filter(item => item.group === 'SF9000 PERFORATED DUAL-COLOR FILM');
assert.deepEqual(sf9000.map(item => [item.model, item.color]), colourways.map(([code, en]) => [code, en]));
for (const [code, en, zh] of colourways) {
  const item = sf9000.find(item => item.model === code);
  assert.equal(specificationValue(item, 'Color', resolveContent('en').specValues), en);
  assert.equal(specificationValue(item, 'Color', resolveContent('zh').specValues), zh);
}
const expectedSpecs = {
  SF6000: [
    ['Film', '膜材', 'Matte polymeric PVC', '哑光聚合 PVC'],
    ['Film thickness', '膜厚', '3.2 mil (approx. 80 μm)', '约 80 μm（3.2 mil）'],
    ['Maximum width', '最大幅宽', '2.22 m', '2.22 米'],
    ['Liner', '离型膜', '75 μm PET', '75 μm PET']
  ],
  'SF-9010': [
    ['Film', '膜材', 'Dual color polymeric PVC', '聚合双色 PVC'],
    ['Film thickness', '厚度', '180 mic', '180 μm'],
    ['Perforation ratio', '打孔率', '20%', '20%'],
    ['Liner', '底纸', '140 gsm PE coated paper', '140 gsm PE 涂布底纸']
  ]
};
for (const [code, expected] of Object.entries(expectedSpecs)) {
  const item = catalogProducts.find(item => item.model === code);
  assert.equal(item.specs.length, 4);
  for (const [index, [key]] of item.specs.entries()) {
    assert.deepEqual([
      resolveContent('en').specLabels[key], resolveContent('zh').specLabels[key],
      specificationValue(item, key, resolveContent('en').specValues),
      specificationValue(item, key, resolveContent('zh').specValues)
    ], expected[index]);
  }
}
const chrome = catalogProducts.filter(item => item.category === 'super-chrome-film');
assert.deepEqual(overviewColumns(chrome), ['Color']);
for (const group of new Set(chrome.map(item => item.group))) {
  assert.deepEqual(overviewColumns(chrome.filter(item => item.group === group)), group === 'Printable Super Chrome Film'
    ? ['Material', 'Thickness', 'Finish', 'Adhesive', 'Liner', 'Print compatibility']
    : ['Color']);
}
for (const category of new Set(catalogProducts.map(item => item.category))) {
  if (['super-chrome-film', 'translucent-film'].includes(category)) continue;
  const items = catalogProducts.filter(item => item.category === category);
  assert.deepEqual(overviewColumns(items), [...new Set(items.flatMap(item => item.specs.map(([key]) => key)))]);
}
console.log('PASS: contextual film labels, bilingual specifications, 12 ordered colourways and Chrome overview columns');

const printable = catalogProducts.find(item => item.model === 'AF-20100G');
for (const [key, en, zh] of [
  ['Material', 'Printable Super Glossy Chrome Wrap Film', '可打印超亮光电镀车身膜'],
  ['Finish', 'Silver super glossy', '银色超亮光'],
  ['Adhesive', 'Transparent removable', '透明可移胶'],
  ['Liner', 'Embossed Matte PET Liner', '压纹哑光 PET 离型膜'],
  ['Thickness', '100 µm', '100 µm'],
  ['Print compatibility', 'SOL / ESOL / UV / Latex', 'SOL / ESOL / UV / Latex']
]) {
  assert.equal(specificationValue(printable, key, resolveContent('en').specValues), en);
  assert.equal(specificationValue(printable, key, resolveContent('zh').specValues), zh);
}
console.log('PASS: Printable authentic EN/ZH values');

const zhValues = resolveContent('zh').specValues;
const allowedEnglish = /^(?:Acrylic PSA|TPU|PET|PVC|N\/A|SOL \/ ESOL \/ UV(?: \/ Latex)?|\d+(?:\.\d+)?\s*(?:µm|μm|mm|mil|gsm|%|m)|75\s*μm\s*PET)$/;
const leftover = [];
for (const item of catalogProducts) {
  for (const [, value] of item.specs) {
    const textValue = String(value).trim();
    if (!textValue || allowedEnglish.test(textValue) || !/[A-Za-z]{3,}/.test(textValue)) continue;
    const zh = zhValues[textValue];
    if (!zh || zh === textValue) leftover.push(`${item.model}: ${textValue}`);
  }
  if (item.color) {
    const zh = zhValues[item.color];
    if (!zh || zh === item.color) leftover.push(`${item.model} Color: ${item.color}`);
  }
}
assert.deepEqual(leftover, [], `Chinese specValues must cover visible catalog descriptions:\n${leftover.join('\n')}`);
assert.equal(specificationValue(catalogProducts.find(item => item.model === 'AF1831'), 'Material', zhValues), 'TPU');
assert.equal(specificationValue(catalogProducts.find(item => item.model === 'AF1831'), 'Finish', zhValues), '亮面');
assert.equal(specificationValue(catalogProducts.find(item => item.model === 'AF1831'), 'Adhesive', zhValues), '浅灰可移胶');
assert.equal(specificationValue(catalogProducts.find(item => item.model === 'AF1880'), 'Material', zhValues), '高清 TPU 保护膜');
assert.equal(specificationValue(catalogProducts.find(item => item.model === 'AF1880'), 'Liner', zhValues), '哑光 PET 离型膜');
assert.equal(specificationValue(catalogProducts.find(item => item.model === 'AF1880'), 'Adhesive', zhValues), 'Acrylic PSA');
console.log('PASS: remaining catalog descriptions have Chinese specValues');

for (const item of catalogProducts) {
  if (['premium', 'econo', 'colored'].includes(item.group)) continue;
  const seriesNames = englishSiteContent.categories[item.category].series.map(series => series.name);
  assert.ok(seriesNames.includes(item.group), `${item.model} group ${item.group} must match an English series name`);
}

const { readFileSync } = await import('node:fs');
const mainSource = readFileSync(new URL('../src/main.jsx', import.meta.url), 'utf8');
assert.match(mainSource, /brochureSeries\['super-chrome-film'\]\.series\.some\(\(\[name\]\) => name === 'Super Chrome Film classic colours'\)/);
assert.match(mainSource, /specificationValue\(item, column, content\.specValues\)/);
assert.match(mainSource, /series: brochureSeries\[category\.slug\]\.series\.map/);
assert.doesNotMatch(mainSource, /\['translucent-film', 'super-chrome-film'\]\.includes\(item\.category\) \? content\.specValues/);
assert.doesNotMatch(mainSource, /selectedCategory\.info\.series\.some\(\(\[name\]\) => name === 'Super Chrome Film classic colours'\)/);
console.log('PASS: series filter and homepage Cybertruck use language-stable English group keys');
