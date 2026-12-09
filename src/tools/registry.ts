import { meta as dateConverterMeta } from './date/date-converter/meta';
import { meta as passwordGeneratorMeta } from './code/password-generator/meta';
import { meta as passwordStrengthCheckerMeta } from './code/password-strength-checker/meta';
import { meta as qrCodeMeta } from './image/qr-code-generator/meta';
import type { ToolMeta, ToolCategory, CategoryMeta, RegisteredToolMeta } from './types';
import { meta as wordCounterMeta } from './text/word-counter/meta';
import { meta as caseConverterMeta } from './text/case-converter/meta';
import { meta as removeExtraSpacesMeta } from './text/remove-extra-spaces/meta';
import { meta as lineSorterMeta } from './text/line-sorter/meta';
import { meta as removeDuplicatesMeta } from './text/remove-duplicates/meta';
import { meta as slugGeneratorMeta } from './text/slug-generator/meta';
import { meta as jsonFormatterMeta } from './code/json-formatter/meta';
import { meta as xmlFormatterMeta } from './code/xml-formatter/meta';
import { meta as jsonToTypeScriptMeta } from './code/json-to-typescript/meta';
import { meta as jsonSchemaValidatorMeta } from './code/json-schema-validator/meta';
import { meta as jsonDiffMeta } from './code/json-diff/meta';
import { meta as yamlJsonConverterMeta } from './code/yaml-json-converter/meta';
import { meta as base64Meta } from './code/base64/meta';
import { meta as htmlEscapeMeta } from './code/html-escape/meta';
import { meta as urlEncoderMeta } from './code/url-encoder/meta';
import { meta as uuidGeneratorMeta } from './code/uuid-generator/meta';
import { meta as hashGeneratorMeta } from './code/hash-generator/meta';
import { meta as regexTesterMeta } from './code/regex-tester/meta';
import { meta as jwtDecoderMeta } from './code/jwt-decoder/meta';
import { meta as percentageMeta } from './calc/percentage/meta';
import { meta as ageMeta } from './calc/age/meta';
import { meta as dateDiffMeta } from './calc/date-diff/meta';
import { meta as unitConverterMeta } from './calc/unit-converter/meta';
import { meta as metaTagMeta } from './seo/meta-tag-generator/meta';
import { meta as serpPreviewMeta } from './seo/serp-preview/meta';
import { meta as robotsTxtMeta } from './seo/robots-txt-generator/meta';
import { meta as ogPreviewMeta } from './seo/og-preview/meta';
import { meta as imageResizerMeta } from './image/image-resizer/meta';
import { meta as backgroundRemoverMeta } from './image/background-remover/meta';
import { meta as imageCompressorMeta } from './image/image-compressor/meta';
import { meta as formatConverterMeta } from './image/format-converter/meta';
import { meta as colorPickerMeta } from './image/color-picker/meta';
import { meta as fileInfoMeta } from './file/file-info/meta';
import { meta as pdfMergerMeta } from './file/pdf-merger/meta';
import { meta as pdfSplitterMeta } from './file/pdf-splitter/meta';
import { meta as fileToBase64Meta } from './file/file-to-base64/meta';
import { meta as paletteGeneratorMeta } from './color/palette-generator/meta';
import { meta as gradientGeneratorMeta } from './color/gradient-generator/meta';
import { meta as contrastCheckerMeta } from './color/contrast-checker/meta';
import { meta as boxShadowMeta } from './color/box-shadow/meta';
import { meta as multiCalendarMeta } from './date/multi-calendar-converter/meta';
import { meta as unixTimestampMeta } from './date/unix-timestamp/meta';
import { meta as dateCalculatorMeta } from './date/date-calculator/meta';
import { meta as dateInfoMeta } from './date/date-info/meta';
import { meta as csvJsonMeta } from './file/csv-json-converter/meta';
import { meta as csvAnalyzerMeta } from './file/csv-analyzer/meta';
import { meta as textDiffMeta } from './text/text-diff/meta';
import { meta as persianTextRefinerMeta } from './text/persian-text-refiner/meta';
import { meta as videoConverterMeta } from './video/video-converter/meta';
import { meta as sqlFormatterMeta } from './code/sql-formatter/meta';
import { meta as cronExpressionBuilderMeta } from './code/cron-expression-builder/meta';
import { meta as textToSpeechMeta } from './text/text-to-speech/meta';
import { meta as urlParserMeta } from './code/url-parser/meta';
import { meta as invoiceGeneratorMeta } from './calc/invoice-generator/meta';
import { meta as loanCalculatorMeta } from './calc/loan-calculator/meta';
import { meta as ipv4SubnetCalculatorMeta } from './code/ipv4-subnet-calculator/meta';
import { meta as aiWebsiteDesignerMeta } from './code/ai-website-designer/meta';
import { meta as jsonPathExplorerMeta } from './code/jsonpath-explorer/meta';
import { meta as openApiInspectorMeta } from './code/openapi-inspector/meta';
import { meta as jsonSchemaGeneratorMeta } from './code/json-schema-generator/meta';
export const categories: CategoryMeta[] = [
  { slug: 'text', fa: 'متن', en: 'Text', icon: '📝' },
  { slug: 'code', fa: 'برنامه‌نویسی', en: 'Code', icon: '💻' },
  { slug: 'calc', fa: 'محاسبات', en: 'Calculators', icon: '🧮' },
  { slug: 'seo', fa: 'سئو', en: 'SEO', icon: '📈' },
  { slug: 'image', fa: 'تصویر', en: 'Image', icon: '🖼️' },
  { slug: 'color', fa: 'رنگ و طراحی', en: 'Color & Design', icon: '🎨' },
  { slug: 'date', fa: 'تاریخ و زمان', en: 'Date & Time', icon: '📅' },
  { slug: 'file', fa: 'فایل', en: 'File', icon: '📁' },
  { slug: 'vip', fa: 'آزمایشگاه VIP', en: 'VIP Lab', icon: '✦' }
];
const registeredTools: Omit<ToolMeta, 'qaProfile'>[] = [
  dateConverterMeta, passwordGeneratorMeta, passwordStrengthCheckerMeta, qrCodeMeta,
  wordCounterMeta, caseConverterMeta, removeExtraSpacesMeta, lineSorterMeta,
  removeDuplicatesMeta, slugGeneratorMeta,
  jsonFormatterMeta, xmlFormatterMeta, jsonToTypeScriptMeta, jsonSchemaValidatorMeta, jsonDiffMeta, yamlJsonConverterMeta, base64Meta, htmlEscapeMeta, urlEncoderMeta,
  uuidGeneratorMeta, hashGeneratorMeta, regexTesterMeta, jwtDecoderMeta,
  percentageMeta, ageMeta, dateDiffMeta, unitConverterMeta,
  metaTagMeta, serpPreviewMeta, robotsTxtMeta, ogPreviewMeta,
  imageResizerMeta, backgroundRemoverMeta, imageCompressorMeta, formatConverterMeta, colorPickerMeta,
  paletteGeneratorMeta, gradientGeneratorMeta, contrastCheckerMeta, boxShadowMeta,
  fileInfoMeta, pdfMergerMeta, pdfSplitterMeta, fileToBase64Meta, multiCalendarMeta, unixTimestampMeta,
  dateCalculatorMeta, dateInfoMeta, csvJsonMeta, csvAnalyzerMeta, textDiffMeta, persianTextRefinerMeta, videoConverterMeta, sqlFormatterMeta, cronExpressionBuilderMeta, textToSpeechMeta, urlParserMeta, invoiceGeneratorMeta, loanCalculatorMeta, ipv4SubnetCalculatorMeta, aiWebsiteDesignerMeta, jsonPathExplorerMeta, openApiInspectorMeta, jsonSchemaGeneratorMeta
];

const QA_PROFILE_BY_CATEGORY: Record<ToolCategory, RegisteredToolMeta['qaProfile']> = {
  text: 'text',
  code: 'structured-data',
  calc: 'calculator',
  seo: 'seo-generator',
  image: 'image',
  file: 'file',
  color: 'color',
  date: 'date'
};

/** Single source of truth: newly registered tools inherit a typed QA profile automatically. */
export const registry: RegisteredToolMeta[] = registeredTools.map(tool => ({
  ...tool,
  qaProfile: QA_PROFILE_BY_CATEGORY[tool.category]
}));

export function getToolBySlug(slug: string): ToolMeta | undefined { return registry.find(t => t.slug === slug); }
export function getToolsByCategory(category: ToolCategory): ToolMeta[] { return registry.filter(t => t.category === category); }
export function getVipTools(): ToolMeta[] { return registry.filter(t => t.vip === true); }
export function getPopular(): ToolMeta[] { return registry.filter(t => t.popular); }
export function getCategoryMeta(slug: ToolCategory): CategoryMeta | undefined { return categories.find(c => c.slug === slug); }
export function getRelated(slug: string): ToolMeta[] {
  const tool = getToolBySlug(slug);
  if (!tool?.related?.length) return [];
  return tool.related.map(getToolBySlug).filter((x): x is ToolMeta => Boolean(x));
}
export function getAllSlugs(): string[] { return registry.map(t => t.slug); }
