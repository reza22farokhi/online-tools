type DesignerPayload = {
 siteName:string; description:string; audience:string; siteType:'business'|'portfolio'|'product'|'landing'|'blog';
 language:'fa'|'en'|'fa-en'; style:'modern'|'minimal'|'bold'|'elegant'|'creative';
 primaryColor:string; accentColor:string; pages:string[]; notes:string;
};
type AiBinding = {run:(model:string,input:Record<string,unknown>)=>Promise<unknown>};
type PagesContext = {request:Request; env:{AI?:AiBinding}};
type GeneratedFile = {path:string;content:string};
// AI inference is provided by the project's Cloudflare Workers AI binding; no external key is required.
const MODEL='@cf/zai-org/glm-4.7-flash';
const ALLOWED_PRODUCTION_HOSTS=new Set(['abzar-tools.ir','www.abzar-tools.ir']);
const ALLOWED_PREVIEW_SUFFIXES=['.online-tools-c2h.pages.dev','.online-tools-swz.pages.dev'];
const MAX_BODY_BYTES=16000, MAX_INPUT_CHARS=5000, MAX_FILES=8, MAX_FILE_CHARS=100000, MAX_TOTAL_FILE_CHARS=180000;
const SITE_TYPES=new Set(['business','portfolio','product','landing','blog']);
const LANGUAGES=new Set(['fa','en','fa-en']);
const STYLES=new Set(['modern','minimal','bold','elegant','creative']);
const PAGES=new Set(['index','about','services','contact','portfolio','faq']);
const SYSTEM_PROMPT=[
'You are a professional web designer. Return ONLY valid JSON with exactly these keys: title, summary, files. files MUST be an array of objects {path,content} containing index.html and styles.css, plus one complete HTML file per requested extra page.',
'Create a polished, concise, accessible, responsive website in the requested language and style. Include a clear header, navigation, hero, three short useful cards or sections, one CTA and footer. Use the supplied palette. Persian must be RTL with lang=fa and dir=rtl; English must be LTR with lang=en and dir=ltr.',
'Every HTML file must be a complete HTML5 document with charset, viewport, title, semantic header/nav/main/footer and local styles.css link. Use exact local filenames for navigation.',
'Use only HTML and CSS. No JavaScript, scripts, forms, event handlers, iframes, external assets, remote fonts/images, tracking, CDN URLs, @import or invented facts. Never invent emails, phone numbers, names or dates; contact links must point to a local #contact section and must not claim to send messages. Keep each file concise; do not add extra sections. Escape JSON strings correctly. Return no Markdown.'
].join('\n');
function outputTokenBudget(pageCount:number):number {
 return Math.min(8192,3200+Math.max(0,pageCount-1)*550);
}
function isAllowedSameOrigin(request:Request):boolean {
 const origin=request.headers.get('Origin');
 if(!origin) return false;
 try {
  const originUrl=new URL(origin), requestUrl=new URL(request.url);
  if(originUrl.protocol!=='https:'||originUrl.origin!==requestUrl.origin) return false;
  const host=originUrl.hostname.toLowerCase();
  return ALLOWED_PRODUCTION_HOSTS.has(host)||ALLOWED_PREVIEW_SUFFIXES.some(suffix=>host.endsWith(suffix));
 } catch {return false;}
}
function json(data:unknown,status=200,extraHeaders:HeadersInit={}):Response {
 return new Response(JSON.stringify(data),{status,headers:{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store, max-age=0','X-Content-Type-Options':'nosniff','Referrer-Policy':'no-referrer',...extraHeaders}});
}
async function readLimitedBody(request:Request,maximumBytes:number):Promise<string|null> {
 if(!request.body) return '';
 const reader=request.body.getReader();
 const chunks:Uint8Array[]=[];
 let total=0;
 try {
  while(true) {
   const {done,value}=await reader.read();
   if(done) break;
   total+=value.byteLength;
   if(total>maximumBytes) {
    await reader.cancel();
    return null;
   }
   chunks.push(value);
  }
 } finally {reader.releaseLock();}
 const bytes=new Uint8Array(total);
 let offset=0;
 for(const chunk of chunks) {bytes.set(chunk,offset);offset+=chunk.byteLength;}
 return new TextDecoder().decode(bytes);
}
function readString(source:Record<string,unknown>,key:string,maximum:number,required=false):string|null {
 const value=source[key]; if(typeof value!=='string') return required?null:'';
 const trimmed=value.trim(); if((required&&!trimmed)||trimmed.length>maximum) return null; return trimmed;
}
function isHexColor(value:string):boolean {return /^#[0-9a-f]{6}$/i.test(value);}
function parsePayload(value:unknown):DesignerPayload|null {
 if(!value||typeof value!=='object'||Array.isArray(value)) return null;
 const source=value as Record<string,unknown>;
 const siteName=readString(source,'siteName',70,true), description=readString(source,'description',1800,true);
 const audience=readString(source,'audience',240), notes=readString(source,'notes',1000);
 const siteType=source.siteType, language=source.language, style=source.style;
 const primaryColor=readString(source,'primaryColor',7,true), accentColor=readString(source,'accentColor',7,true);
 const pages=source.pages;
 if(siteName===null||description===null||audience===null||notes===null||
 typeof siteType!=='string'||!SITE_TYPES.has(siteType)||
 typeof language!=='string'||!LANGUAGES.has(language)||
 typeof style!=='string'||!STYLES.has(style)||
 primaryColor===null||!isHexColor(primaryColor)||accentColor===null||!isHexColor(accentColor)||
 !Array.isArray(pages)||pages.length<1||pages.length>6||
 !pages.every(page=>typeof page==='string'&&PAGES.has(page))||
 !pages.includes('index')||new Set(pages).size!==pages.length) return null;
 if(siteName.length+description.length+audience.length+notes.length>MAX_INPUT_CHARS) return null;
 return {siteName,description,audience,notes,siteType:siteType as DesignerPayload['siteType'],
 language:language as DesignerPayload['language'],style:style as DesignerPayload['style'],
 primaryColor,accentColor,pages:pages as string[]};
}
function parseModelJson(content:string):unknown {
 const trimmed=content.trim();
 const first=trimmed.indexOf('{'), last=trimmed.lastIndexOf('}');
 if(first<0||last<=first) throw new Error('Invalid model response.');
 return JSON.parse(trimmed.slice(first,last+1));
}
function decodeHtmlEntitiesForScan(value:string):string {
 return value.replace(/&#(?:x([0-9a-f]{1,6})|(\d{1,7}));?/gi,(_match,hex,decimal)=>{
  const codePoint=Number.parseInt(hex||decimal,hex?16:10);
  return codePoint>0&&codePoint<=0x10ffff?String.fromCodePoint(codePoint):' ';
 }).replace(/&colon;|&tab;|&newline;|&sol;/gi,entity=>({
  '&colon;':':','&tab;':'\t','&newline;':'\n','&sol;':'/'
 }[entity.toLowerCase()]||' '));
}
function decodeCssEscapesForScan(value:string):string {
 return value.replace(/\\([0-9a-f]{1,6})\s?|\\(.)/gi,(_match,hex,character)=>{
  if(hex) {
   const codePoint=Number.parseInt(hex,16);
   return codePoint>0&&codePoint<=0x10ffff?String.fromCodePoint(codePoint):' ';
  }
  return character||'';
 });
}
function decodeFragment(value:string):string|null {
 try {return decodeURIComponent(value);} catch {return null;}
}
function validateGeneratedFiles(value:unknown,requiredPages:string[]):{title:string;summary:string;files:GeneratedFile[]}|null {
 if(!value||typeof value!=='object'||Array.isArray(value)) return null;
 const record=value as Record<string,unknown>;
 const title=typeof record.title==='string'?record.title.trim().slice(0,100):'';
 const summary=typeof record.summary==='string'?record.summary.trim().slice(0,500):'';
 const rawFiles=record.files;
 let fileEntries:unknown[];
 if(Array.isArray(rawFiles)) fileEntries=rawFiles;
 else if(rawFiles&&typeof rawFiles==='object') {
  fileEntries=Object.entries(rawFiles as Record<string,unknown>).map(([path,content])=>({path,content}));
 } else return null;
 if(fileEntries.length<2||fileEntries.length>MAX_FILES) return null;
 const seen=new Set<string>(), files:GeneratedFile[]=[];
 let totalChars=0;
 for(const entry of fileEntries) {
  if(!entry||typeof entry!=='object'||Array.isArray(entry)) return null;
  const file=entry as Record<string,unknown>;
  if(typeof file.path!=='string'||typeof file.content!=='string') return null;
  const path=file.path.toLowerCase(), content=file.content.trim();
  if(!/^[a-z0-9][a-z0-9-]{0,40}\.(?:html|css)$/.test(path)||seen.has(path)||!content||content.length>MAX_FILE_CHARS) return null;
  if(path.endsWith('.html')) {
   const decoded=decodeHtmlEntitiesForScan(content);
   const normalized=decoded.replace(/[\u0000-\u0020]+/g,' ');
   const normalizedCss=decodeCssEscapesForScan(normalized).replace(/\/\*[\s\S]*?\*\//g,'');
   if(!/<html\b/i.test(content)||/<(?:script|iframe|frame|frameset|object|embed|applet|base|form|portal|fencedframe)\b/i.test(normalized)||
    /\son[a-z][a-z0-9_-]*\s*=/i.test(normalized)||/\bjavascript\s*:/i.test(normalized)||
    /\bdata\s*:\s*text\/html/i.test(normalized)||/<meta\b[^>]*http-equiv\s*=\s*["']?refresh/i.test(normalized)||
    /\b(?:action|formaction)\s*=/i.test(normalized)) return null;
   // Downloaded files must not load remote, local-file, or executable URL schemes.
   const unsafeUrl=/\b(?:https?|ftp|file|data|blob|javascript|vbscript):|(?:^|[\s\"'=(])\/\//i;
   const inlineStyles=[...normalizedCss.matchAll(/<style\b[^>]*>([\s\S]*?)<\/style>/gi)].map(match=>match[1]).join('\n')+
    ' '+[...normalizedCss.matchAll(/\bstyle\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))/gi)]
     .map(match=>match[1]||match[2]||match[3]||'').join('\n');
   const unsafeCss=/@import\b|url\s*\(|expression\s*\(/i;
   if(unsafeUrl.test(normalizedCss)||unsafeCss.test(normalizedCss)||unsafeCss.test(inlineStyles)) return null;
  } else {
   const normalizedCss=decodeCssEscapesForScan(decodeHtmlEntitiesForScan(content)).replace(/\/\*[\s\S]*?\*\//g,'');
   if(/@import\b/i.test(normalizedCss)||/url\s*\(/i.test(normalizedCss)||
    /expression\s*\(/i.test(normalizedCss)||/<\/style/i.test(normalizedCss)) return null;
  }
  seen.add(path); totalChars+=content.length; files.push({path,content});
 }
 if(!seen.has('index.html')||!seen.has('styles.css')||!requiredPages.every(page=>seen.has(page+'.html'))||totalChars>MAX_TOTAL_FILE_CHARS) return null;
 // Resolve every local navigation target against the completed export, including fragments.
 const htmlByPath=new Map(files.filter(file=>file.path.endsWith('.html')).map(file=>[file.path,file.content]));
 for(const [htmlPath,html] of htmlByPath) {
  const source=decodeHtmlEntitiesForScan(html);
  const anchors=new Set([...source.matchAll(/\bid\s*=\s*["']([^"']+)["']/gi)].map(match=>match[1]));
  for(const match of source.matchAll(/\b(href|src)\s*=\s*(?:["']([^"']*)["']|([^\s>]+))/gi)) {
   const attribute=match[1].toLowerCase();
   const target=(match[2]??match[3]??'').trim();
   if(attribute==='src') return null; // This export format contains no image or script assets.
   if(!target) return null;
   if(target.startsWith('#')) {
    const fragment=decodeFragment(target.slice(1));
    if(fragment===null||!anchors.has(fragment)) return null;
    continue;
   }
   if(target.startsWith('./')) {
    // A single ./ prefix is allowed for portable relative links.
   }
   const relative=target.replace(/^\.\//,'');
   if(relative.startsWith('/')||relative.includes('\\')||relative.includes('..')) return null;
   const [fileName,fragment='']=relative.split('#',2);
   const [cleanName,query='']=fileName.split('?',2);
   if(query||!htmlByPath.has(cleanName)&&cleanName!=='styles.css') return null;
   if(fragment) {
    const destination=cleanName==='styles.css'?null:htmlByPath.get(cleanName);
    if(!destination) return null;
    const destinationAnchors=new Set([...decodeHtmlEntitiesForScan(destination).matchAll(/\bid\s*=\s*["']([^"']+)["']/gi)].map(item=>item[1]));
    const decodedFragment=decodeFragment(fragment);
    if(decodedFragment===null||!destinationAnchors.has(decodedFragment)) return null;
   }
  }
  void htmlPath;
 }
 return {title,summary,files};
}
export async function onRequestPost(context:PagesContext):Promise<Response> {
 const {request,env}=context;
 if(!isAllowedSameOrigin(request)) return json({error:'درخواست از مبدأ مجاز ارسال نشده است.'},403);
 if(!request.headers.get('Content-Type')?.toLowerCase().includes('application/json')) return json({error:'فرمت درخواست باید JSON باشد.'},415);
 const declaredLength=Number(request.headers.get('Content-Length')||0);
 if(declaredLength>MAX_BODY_BYTES) return json({error:'حجم درخواست بیش از حد مجاز است.'},413);
 if(!env.AI||typeof env.AI.run!=='function') return json({error:'موتور هوش مصنوعی روی سرور فعال نیست؛ پیکربندی Cloudflare بررسی شود.'},503);
 let payload:unknown;
 try {
  const rawBody=await readLimitedBody(request,MAX_BODY_BYTES);
  if(rawBody===null) return json({error:'حجم درخواست بیش از حد مجاز است.'},413);
  payload=JSON.parse(rawBody);
 } catch {return json({error:'بدنه درخواست معتبر نیست.'},400);}
 const brief=parsePayload(payload);
 if(!brief) return json({error:'مشخصات پروژه ناقص یا نامعتبر است.'},400);
 try {
  const result=await env.AI.run(MODEL,{
   messages:[
    {role:'system',content:SYSTEM_PROMPT},
    {role:'user',content:JSON.stringify(brief)}
   ],
   max_completion_tokens:outputTokenBudget(brief.pages.length),
   temperature:0.25,
   response_format:{type:'json_object'},
   chat_template_kwargs:{enable_thinking:false}
  }) as {choices?:Array<{message?:{content?:unknown};finish_reason?:string}>};
  const content=result.choices?.[0]?.message?.content;
  if(typeof content!=='string'||!content.trim()||content.length>MAX_TOTAL_FILE_CHARS+10000) {
   console.warn('[website-designer] Workers AI returned no usable text',{model:MODEL,finishReason:result.choices?.[0]?.finish_reason||null});
   return json({error:'پاسخ مدل کامل یا قابل پردازش نبود؛ دوباره تلاش کنید.'},502);
  }
  let generated:unknown;
  try {generated=parseModelJson(content);} catch {
   return json({error:'ساختار پاسخ هوش مصنوعی قابل پردازش نیست؛ دوباره تلاش کنید.'},502);
  }
  const output=validateGeneratedFiles(generated,brief.pages);
  if(!output) return json({error:'خروجی تولیدشده از بررسی ساختار و امنیت عبور نکرد؛ دوباره تلاش کنید.'},502);
  return json({...output,model:MODEL});
 } catch(error) {
  const errorName=error instanceof Error?error.name:'UnknownError';
  const detail=error instanceof Error?error.message:'';
  console.warn('[website-designer] Workers AI request failed',{model:MODEL,errorName});
  if(/quota|neuron|capacity|rate.?limit|429/i.test(detail)) {
   return json({error:'ظرفیت رایگان روزانه هوش مصنوعی فعلاً به پایان رسیده است؛ پس از بازنشانی سهمیه روزانه دوباره تلاش کنید.'},503,{'Retry-After':'3600'});
  }
  if(errorName==='TimeoutError'||errorName==='AbortError') {
   return json({error:'زمان پاسخ‌گویی هوش مصنوعی پایان یافت؛ دوباره تلاش کنید.'},504,{'Retry-After':'30'});
  }
  return json({error:'موتور هوش مصنوعی موقتاً پاسخ‌گو نیست؛ کمی بعد دوباره تلاش کنید.'},503,{'Retry-After':'30'});
 }
}
