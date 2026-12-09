import type { ToolFaqItem } from './faqs/types';
export type { ToolFaqItem };

import { faqs as word_counter } from './faqs/word-counter';
import { faqs as case_converter } from './faqs/case-converter';
import { faqs as remove_extra_spaces } from './faqs/remove-extra-spaces';
import { faqs as line_sorter } from './faqs/line-sorter';
import { faqs as remove_duplicates } from './faqs/remove-duplicates';
import { faqs as slug_generator } from './faqs/slug-generator';
import { faqs as json_formatter } from './faqs/json-formatter';
import { faqs as xml_formatter } from './faqs/xml-formatter';
import { faqs as json_to_typescript } from './faqs/json-to-typescript';
import { faqs as json_schema_validator } from './faqs/json-schema-validator';
import { faqs as json_diff } from './faqs/json-diff';
import { faqs as yaml_json_converter } from './faqs/yaml-json-converter';
import { faqs as base64 } from './faqs/base64';
import { faqs as html_escape } from './faqs/html-escape';
import { faqs as url_encoder } from './faqs/url-encoder';
import { faqs as url_parser } from './faqs/url-parser';
import { faqs as uuid_generator } from './faqs/uuid-generator';
import { faqs as hash_generator } from './faqs/hash-generator';
import { faqs as regex_tester } from './faqs/regex-tester';
import { faqs as jwt_decoder } from './faqs/jwt-decoder';
import { faqs as percentage } from './faqs/percentage';
import { faqs as age } from './faqs/age';
import { faqs as date_diff } from './faqs/date-diff';
import { faqs as unit_converter } from './faqs/unit-converter';
import { faqs as meta_tag_generator } from './faqs/meta-tag-generator';
import { faqs as serp_preview } from './faqs/serp-preview';
import { faqs as robots_txt_generator } from './faqs/robots-txt-generator';
import { faqs as og_preview } from './faqs/og-preview';
import { faqs as image_resizer } from './faqs/image-resizer';
import { faqs as background_remover } from './faqs/background-remover';
import { faqs as image_compressor } from './faqs/image-compressor';
import { faqs as format_converter } from './faqs/format-converter';
import { faqs as color_picker } from './faqs/color-picker';
import { faqs as palette_generator } from './faqs/palette-generator';
import { faqs as gradient_generator } from './faqs/gradient-generator';
import { faqs as contrast_checker } from './faqs/contrast-checker';
import { faqs as box_shadow } from './faqs/box-shadow';
import { faqs as multi_calendar_converter } from './faqs/multi-calendar-converter';
import { faqs as unix_timestamp } from './faqs/unix-timestamp';
import { faqs as date_calculator } from './faqs/date-calculator';
import { faqs as date_info } from './faqs/date-info';
import { faqs as file_info } from './faqs/file-info';
import { faqs as pdf_merger } from './faqs/pdf-merger';
import { faqs as pdf_splitter } from './faqs/pdf-splitter';
import { faqs as file_to_base64 } from './faqs/file-to-base64';
import { faqs as csv_json_converter } from './faqs/csv-json-converter';
import { faqs as csv_analyzer } from './faqs/csv-analyzer';
import { faqs as qr_code_generator } from './faqs/qr-code-generator';
import { faqs as password_generator } from './faqs/password-generator';
import { faqs as password_strength_checker } from './faqs/password-strength-checker';
import { faqs as date_converter } from './faqs/date-converter';
import { faqs as text_diff } from './faqs/text-diff';
import { faqs as persian_text_refiner } from './faqs/persian-text-refiner';
import { faqs as video_converter } from './faqs/video-converter';
import { faqs as sql_formatter } from './faqs/sql-formatter';
import { faqs as cron_expression_builder } from './faqs/cron-expression-builder';
import { faqs as text_to_speech } from './faqs/text-to-speech';
import { faqs as invoice_generator } from './faqs/invoice-generator';
import { faqs as loan_calculator } from './faqs/loan-calculator';
import { faqs as ipv4_subnet_calculator } from './faqs/ipv4-subnet-calculator';
import { faqs as ai_website_designer } from './faqs/ai-website-designer';
import { faqs as jsonpath_explorer } from './faqs/jsonpath-explorer';
import { faqs as openapi_inspector } from './faqs/openapi-inspector';
import { faqs as json_schema_generator } from './faqs/json-schema-generator';

export const TOOL_FAQS: Record<string, ToolFaqItem[]> = {
  'word-counter': word_counter,
  'case-converter': case_converter,
  'remove-extra-spaces': remove_extra_spaces,
  'line-sorter': line_sorter,
  'remove-duplicates': remove_duplicates,
  'slug-generator': slug_generator,
  'json-formatter': json_formatter,
  'xml-formatter': xml_formatter,
  'json-to-typescript': json_to_typescript,
  'json-schema-validator': json_schema_validator,
  'json-diff': json_diff,
  'yaml-json-converter': yaml_json_converter,
  'base64': base64,
  'html-escape': html_escape,
  'url-encoder': url_encoder,
  'url-parser': url_parser,
  'uuid-generator': uuid_generator,
  'hash-generator': hash_generator,
  'regex-tester': regex_tester,
  'jwt-decoder': jwt_decoder,
  'percentage': percentage,
  'age': age,
  'date-diff': date_diff,
  'unit-converter': unit_converter,
  'meta-tag-generator': meta_tag_generator,
  'serp-preview': serp_preview,
  'robots-txt-generator': robots_txt_generator,
  'og-preview': og_preview,
  'image-resizer': image_resizer,
  'background-remover': background_remover,
  'image-compressor': image_compressor,
  'format-converter': format_converter,
  'color-picker': color_picker,
  'palette-generator': palette_generator,
  'gradient-generator': gradient_generator,
  'contrast-checker': contrast_checker,
  'box-shadow': box_shadow,
  'multi-calendar-converter': multi_calendar_converter,
  'unix-timestamp': unix_timestamp,
  'date-calculator': date_calculator,
  'date-info': date_info,
  'file-info': file_info,
  'pdf-merger': pdf_merger,
  'pdf-splitter': pdf_splitter,
  'file-to-base64': file_to_base64,
  'csv-json-converter': csv_json_converter,
  'csv-analyzer': csv_analyzer,
  'qr-code-generator': qr_code_generator,
  'password-generator': password_generator,
  'password-strength-checker': password_strength_checker,
  'date-converter': date_converter,
  'text-diff': text_diff,
  'persian-text-refiner': persian_text_refiner,
  'video-converter': video_converter,
  'sql-formatter': sql_formatter,
  'cron-expression-builder': cron_expression_builder,
  'text-to-speech': text_to_speech,
  'invoice-generator': invoice_generator,
  'loan-calculator': loan_calculator,
  'ipv4-subnet-calculator': ipv4_subnet_calculator,
  'ai-website-designer': ai_website_designer,
  'jsonpath-explorer': jsonpath_explorer,
  'openapi-inspector': openapi_inspector,
  'json-schema-generator': json_schema_generator,
};

export function getFaqsFor(slug: string): ToolFaqItem[] {
  return TOOL_FAQS[slug] ?? [];
}
