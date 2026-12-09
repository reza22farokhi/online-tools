import DateConverterTool from './date/date-converter/Tool.astro';
import PasswordGeneratorTool from './code/password-generator/Tool.astro';
import PasswordStrengthCheckerTool from './code/password-strength-checker/Tool.astro';
import QrCodeGeneratorTool from './image/qr-code-generator/Tool.astro';
import type { AstroComponentFactory } from 'astro/runtime/server/index.js';
import WordCounterTool from './text/word-counter/Tool.astro';
import CaseConverterTool from './text/case-converter/Tool.astro';
import RemoveExtraSpacesTool from './text/remove-extra-spaces/Tool.astro';
import LineSorterTool from './text/line-sorter/Tool.astro';
import RemoveDuplicatesTool from './text/remove-duplicates/Tool.astro';
import SlugGeneratorTool from './text/slug-generator/Tool.astro';
import JsonFormatterTool from './code/json-formatter/Tool.astro';
import XmlFormatterTool from './code/xml-formatter/Tool.astro';
import JsonToTypeScriptTool from './code/json-to-typescript/Tool.astro';
import JsonSchemaValidatorTool from './code/json-schema-validator/Tool.astro';
import JsonDiffTool from './code/json-diff/Tool.astro';
import YamlJsonConverterTool from './code/yaml-json-converter/Tool.astro';
import Base64Tool from './code/base64/Tool.astro';
import HtmlEscapeTool from './code/html-escape/Tool.astro';
import UrlEncoderTool from './code/url-encoder/Tool.astro';
import UuidGeneratorTool from './code/uuid-generator/Tool.astro';
import HashGeneratorTool from './code/hash-generator/Tool.astro';
import RegexTesterTool from './code/regex-tester/Tool.astro';
import JwtDecoderTool from './code/jwt-decoder/Tool.astro';
import PercentageTool from './calc/percentage/Tool.astro';
import AgeTool from './calc/age/Tool.astro';
import DateDiffTool from './calc/date-diff/Tool.astro';
import UnitConverterTool from './calc/unit-converter/Tool.astro';
import MetaTagTool from './seo/meta-tag-generator/Tool.astro';
import SerpPreviewTool from './seo/serp-preview/Tool.astro';
import RobotsTxtTool from './seo/robots-txt-generator/Tool.astro';
import OgPreviewTool from './seo/og-preview/Tool.astro';
import ImageResizerTool from './image/image-resizer/Tool.astro';
import BackgroundRemoverTool from './image/background-remover/Tool.astro';
import ImageCompressorTool from './image/image-compressor/Tool.astro';
import FormatConverterTool from './image/format-converter/Tool.astro';
import ColorPickerTool from './image/color-picker/Tool.astro';
import FileInfoTool from './file/file-info/Tool.astro';
import PdfMergerTool from './file/pdf-merger/Tool.astro';
import PdfSplitterTool from './file/pdf-splitter/Tool.astro';
import FileToBase64Tool from './file/file-to-base64/Tool.astro';
import PaletteGeneratorTool from './color/palette-generator/Tool.astro';
import GradientGeneratorTool from './color/gradient-generator/Tool.astro';
import ContrastCheckerTool from './color/contrast-checker/Tool.astro';
import BoxShadowTool from './color/box-shadow/Tool.astro';
import MultiCalendarTool from './date/multi-calendar-converter/Tool.astro';
import UnixTimestampTool from './date/unix-timestamp/Tool.astro';
import DateCalculatorTool from './date/date-calculator/Tool.astro';
import DateInfoTool from './date/date-info/Tool.astro';
import CsvJsonTool from './file/csv-json-converter/Tool.astro';
import CsvAnalyzerTool from './file/csv-analyzer/Tool.astro';
import TextDiffTool from './text/text-diff/Tool.astro';
import PersianTextRefinerTool from './text/persian-text-refiner/Tool.astro';
import VideoConverterTool from './video/video-converter/Tool.astro';
import SqlFormatterTool from './code/sql-formatter/Tool.astro';
import CronExpressionBuilderTool from './code/cron-expression-builder/Tool.astro';
import TextToSpeechTool from './text/text-to-speech/Tool.astro';
import UrlParserTool from './code/url-parser/Tool.astro';
import InvoiceGeneratorTool from './calc/invoice-generator/Tool.astro';
import LoanCalculatorTool from './calc/loan-calculator/Tool.astro';
import IPv4SubnetCalculatorTool from './code/ipv4-subnet-calculator/Tool.astro';
import AiWebsiteDesignerTool from './code/ai-website-designer/Tool.astro';
import JsonPathExplorerTool from './code/jsonpath-explorer/Tool.astro';
import OpenApiInspectorTool from './code/openapi-inspector/Tool.astro';
import JsonSchemaGeneratorTool from './code/json-schema-generator/Tool.astro';
export const toolComponents: Record<string, AstroComponentFactory> = {
  'word-counter': WordCounterTool, 'case-converter': CaseConverterTool,
  'remove-extra-spaces': RemoveExtraSpacesTool, 'line-sorter': LineSorterTool,
  'remove-duplicates': RemoveDuplicatesTool, 'slug-generator': SlugGeneratorTool,
  'json-formatter': JsonFormatterTool, 'xml-formatter': XmlFormatterTool, 'json-to-typescript': JsonToTypeScriptTool, 'json-schema-validator': JsonSchemaValidatorTool, 'json-diff': JsonDiffTool, 'yaml-json-converter': YamlJsonConverterTool,
  'base64': Base64Tool, 'html-escape': HtmlEscapeTool, 'url-encoder': UrlEncoderTool,
  'uuid-generator': UuidGeneratorTool, 'hash-generator': HashGeneratorTool,
  'regex-tester': RegexTesterTool, 'jwt-decoder': JwtDecoderTool,
  'percentage': PercentageTool, 'age': AgeTool, 'date-diff': DateDiffTool,
  'unit-converter': UnitConverterTool, 'meta-tag-generator': MetaTagTool,
  'serp-preview': SerpPreviewTool, 'robots-txt-generator': RobotsTxtTool,
  'og-preview': OgPreviewTool, 'image-resizer': ImageResizerTool,
  'background-remover': BackgroundRemoverTool,
  'image-compressor': ImageCompressorTool, 'format-converter': FormatConverterTool,
  'qr-code-generator': QrCodeGeneratorTool, 'date-converter': DateConverterTool,
  'password-generator': PasswordGeneratorTool, 'password-strength-checker': PasswordStrengthCheckerTool, 'color-picker': ColorPickerTool,
  'file-info': FileInfoTool, 'pdf-merger': PdfMergerTool, 'pdf-splitter': PdfSplitterTool, 'file-to-base64': FileToBase64Tool,
  'palette-generator': PaletteGeneratorTool, 'gradient-generator': GradientGeneratorTool,
  'contrast-checker': ContrastCheckerTool, 'box-shadow': BoxShadowTool,
  'multi-calendar-converter': MultiCalendarTool, 'unix-timestamp': UnixTimestampTool,
  'date-calculator': DateCalculatorTool, 'date-info': DateInfoTool,
  'csv-json-converter': CsvJsonTool, 'csv-analyzer': CsvAnalyzerTool, 'text-diff': TextDiffTool,
  'persian-text-refiner': PersianTextRefinerTool,
  'video-converter': VideoConverterTool, 'sql-formatter': SqlFormatterTool,
  'cron-expression-builder': CronExpressionBuilderTool, 'text-to-speech': TextToSpeechTool, 'url-parser': UrlParserTool, 'invoice-generator': InvoiceGeneratorTool, 'loan-calculator': LoanCalculatorTool, 'ipv4-subnet-calculator': IPv4SubnetCalculatorTool, 'ai-website-designer': AiWebsiteDesignerTool, 'jsonpath-explorer': JsonPathExplorerTool, 'openapi-inspector': OpenApiInspectorTool, 'json-schema-generator': JsonSchemaGeneratorTool
};
export function getToolComponent(slug: string): AstroComponentFactory | null { return toolComponents[slug] ?? null; }
