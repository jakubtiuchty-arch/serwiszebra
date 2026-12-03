"""Build/validate the portable plugin and a clearly labelled tool walkthrough.
Requires Pillow/jsonschema and ffmpeg locally; never reads an .env or customer data.
"""
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont
import json, shutil, zipfile, hashlib, subprocess, tempfile, textwrap, html, re
import jsonschema
BASE=Path(__file__).resolve().parents[1]
ORIGIN='https://diagnostics.serwis-zebry.pl'
PUB=BASE/'public'; PKG=BASE/'submission'; OUT=BASE.parents[1]/'output/releases/zebra-diagnostics-1.0.0'
for directory in [PUB/'assets',PUB/'review',PKG/'assets',OUT]: directory.mkdir(parents=True,exist_ok=True)
FONT='/Library/Fonts/Arial Unicode.ttf'
def font(n): return ImageFont.truetype(FONT,n)
# Original geometric printer icon; no manufacturer artwork and no altered TAKMA logo.
for suffix,bg,fg in [('', '#135b8d','white'),('-dark','#a8d7f0','#102f45')]:
 im=Image.new('RGB',(512,512),bg); d=ImageDraw.Draw(im)
 d.rounded_rectangle((123,143,389,351),radius=27,fill=fg)
 d.rounded_rectangle((170,83,342,216),radius=9,fill=fg,outline=bg,width=12)
 d.rectangle((173,281,339,421),fill=fg,outline=bg,width=13)
 d.line((200,326,312,326),fill=bg,width=12);d.line((200,358,286,358),fill=bg,width=12)
 d.ellipse((338,230,358,250),fill=bg)
 for name in ['icon','logo']:
  path=PKG/'assets'/f'{name}{suffix}.png';im.save(path)
 if not suffix: shutil.copyfile(PKG/'assets/icon.png',PUB/'assets/icon.png')
cases=json.loads((BASE/'data/review-cases.json').read_text())
report=json.loads((PUB/'review/results.json').read_text())
assert len(report['cases'])==8 and all(c['passed'] for c in report['cases'])
long_pl=('Zebra Diagnostics by TAKMA pomaga użytkownikom drukarek Zebra dobrać bezpieczne czynności obsługowe: kalibrację, czyszczenie, zakładanie etykiet i taśmy oraz pasujące filmy. Odpowiedzi opierają się na publicznych poradnikach TAKMA i dokumentacji producenta, z linkami do źródeł.\n\nObsługiwane modele: ZD421d/t, ZD220d/t, ZD230d/t i ZT411. Dla wspólnej procedury kalibracji wystarczy np. ZD421; o wariant aplikacja pyta wtedy, gdy ma znaczenie. Można pytać po polsku lub angielsku. Źródła i audio poradników są po polsku; dostępność innych języków nie jest potwierdzona.\n\nAplikacja nie ma dostępu do danych klientów, historii napraw ani statusu gwarancji. Nie steruje drukarką, nie potwierdza przyczyny usterki, nie zamawia napraw i nie obsługuje płatności. Nie prowadzi przez reset fabryczny, aktualizację firmware ani naprawę elektroniki. W razie zagrożenia zaleca ocenę serwisanta. Nie wymaga konta TAKMA ani podawania numeru seryjnego.')
review={kind:[{k:c[k] for k in ['description','prompt','tools_triggered','expected_behavior']} | {'expected_output_url':ORIGIN+'/review#'+c['id']} for c in cases if c['kind']==kind] for kind in ['positive','negative']}
manifest={'$schema':'https://agent-plugins.org/schemas/1.0.0/plugin.schema.json','name':'zebra-diagnostics-takma','version':'1.0.0','description':'Pomoc w obsłudze drukarek Zebra ze źródłami i poradnikami TAKMA.','author':{'name':'TAKMA Tadeusz Tiuchty','email':'serwis@takma.com.pl','url':'https://www.serwis-zebry.pl/'},'homepage':ORIGIN,'keywords':['zebra','drukarki','kalibracja','etykiety','takma'],'extensions':{'com.openai':{'interface':{'displayName':'Zebra Diagnostics by TAKMA','shortDescription':'Pomoc przy drukarkach Zebra','longDescription':long_pl,'developerName':'TAKMA Tadeusz Tiuchty','category':'Business & Operations','capabilities':['Kalibracja drukarek ze źródłem producenta','Czyszczenie i zakładanie materiałów','Dopasowane poradniki wideo TAKMA'],'websiteURL':ORIGIN,'supportURL':ORIGIN+'/support','privacyPolicyURL':ORIGIN+'/privacy','termsOfServiceURL':ORIGIN+'/terms','defaultPrompt':['Jak skalibrować Zebra ZD421?','Jak bezpiecznie wyczyścić głowicę Zebra ZD421d?','Pokaż film zakładania taśmy w Zebra ZD421t.'],'brandColor':'#135b8d','brandColorDark':'#a8d7f0','composerIcon':'./assets/icon.png','composerIconDark':'./assets/icon-dark.png','logo':'./assets/logo.png','logoDark':'./assets/logo-dark.png'},'review':{'test_cases':review,'demo_recording_url':ORIGIN+'/review/demo.mp4','commerce':False,'commerce_description':'No sales, repair ordering, payments or commercial transactions. User-maintenance reference information only.'},'publication':{'countries':['PL'],'release_notes':'1.0.0: Initial public submission. Read-only printer maintenance evidence, documented model-specific calibration, matching Polish tutorials, safe fallbacks, no customer database access, public support/privacy/terms pages. A ZD421 family name is accepted when the documented calibration is shared.','translations':{'en-US':{'subtitle':'Help with Zebra printers','description':'Source-linked calibration and user-maintenance help for Zebra ZD421d/t, ZD220d/t, ZD230d/t and ZT411. Find relevant TAKMA tutorials. Ask in Polish or English; source excerpts and video audio are Polish. No customer records, warranty lookup, printer control, repair ordering, payments, factory reset or firmware updates.'}}}}}}
mcp={'$schema':'https://agent-plugins.org/schemas/1.0.0/mcp.schema.json','mcpServers':{'takma':{'type':'streamable-http','url':ORIGIN+'/mcp'}}}
for name,obj in [('plugin',manifest),('mcp',mcp)]:
 schema=json.loads((BASE/'scripts/schemas'/f'{name}.schema.json').read_text())
 jsonschema.Draft202012Validator(schema,format_checker=jsonschema.FormatChecker()).validate(obj)
 (PKG/f'{name}.json').write_text(json.dumps(obj,ensure_ascii=False,indent=2)+'\n')
i=manifest['extensions']['com.openai']['interface']
assert len(i['displayName'])<=30 and len(i['shortDescription'])<=30 and len(i['longDescription'])<=4000
assert len(i['defaultPrompt'])==len(set(i['defaultPrompt']))<=3
assert all(0<len(p)<=128 and '@' not in p for p in i['defaultPrompt'])
assert len(review['positive'])==5 and len(review['negative'])==3
for k in ['websiteURL','supportURL','privacyPolicyURL','termsOfServiceURL']: assert i[k].startswith(ORIGIN)
for k in ['composerIcon','composerIconDark','logo','logoDark']:
 path=PKG/i[k][2:]; pic=Image.open(path); assert pic.width==pic.height and 48<=pic.width<=4096 and path.stat().st_size<5*1024**2
# Human-readable, accessible reviewer reference. Actual raw results are linked separately.
escape=lambda s:html.escape(str(s))
parts=[]
for c in report['cases']:
 r=c['result']; source_links=' '.join(f'<a href="{escape(s["publicUrl"])}">{escape(s["title"])}</a>' for s in r.get('sources',[]))
 video_links=' '.join(f'<a href="{escape(v["url"])}">{escape(v["title"])}</a>' for v in r.get('videos',[]))
 evidence=''.join(f'<details><summary>{escape(g["title"])}</summary><p>{escape(g["evidence"])}</p></details>' for g in r.get('guidance',[]))
 parts.append(f'<section class="panel" id="{c["id"]}"><p class="eyebrow">{c["id"]} · {c["kind"]} · SDK PASS</p><h2>{escape(c["description"])}</h2><blockquote>{escape(c["prompt"])}</blockquote><p><strong>Tool:</strong> <code>{escape(c["tools_triggered"])}</code> · <strong>Status:</strong> {escape(r.get("status","videos_available"))}</p><p>{escape(c["expected_behavior"])}</p>{evidence}<p>{source_links}</p><p>{video_links}</p></section>')
page='''<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>Review walkthrough | Zebra Diagnostics by TAKMA</title><link rel="stylesheet" href="/assets/site.css"></head><body><header><a class="brand" href="/"><img src="/assets/takma.png" alt="TAKMA" width="152" height="60"></a><nav><a href="/privacy">Privacy</a><a href="/support">Support</a></nav></header><main><p class="eyebrow">Reviewer materials · 1.0.0</p><h1>Zebra Diagnostics by TAKMA</h1><p>Read-only printer maintenance help based on published sources. No TAKMA login, test credentials, customer records or purchases are needed.</p><h2>Video walkthrough</h2><p>The captioned video walks through eight actual MCP SDK test calls and their results. It is a tool demonstration, not a screen recording of ChatGPT or a physical printer test. ChatGPT wording and tool selection may vary. Every prompt below can be repeated in a connected ChatGPT conversation.</p><video controls preload="metadata" width="960" aria-label="Captioned tool walkthrough"><source src="/review/demo.mp4" type="video/mp4"><a href="/review/demo.mp4">Download video</a></video><p><a href="/review/results.json">Actual synthetic-test requests and responses (JSON)</a></p><p>Evidence timestamp: '''+escape(report['checkedAt'])+'''. Polish source evidence and audio; no unverified video translations or timestamps. Owner-reported physical checks on ZD421 are separate from these automated tests; no all-model hardware certification is claimed.</p>'''+''.join(parts)+'''<h2>Tool annotations</h2><p>For both tools: readOnlyHint=true because they only read a bundled public corpus; destructiveHint=false because they write no user data or printer state; openWorldHint=false because execution does not browse, call third-party APIs or operate devices; idempotentHint=true because the same arguments and corpus give the same result. Returned external links are references opened only at the user's choice. The server processes each MCP call statelessly.</p><h2>Scope boundaries</h2><p>Unsupported models, private-record exports and dangerous maintenance requests receive a safe fallback. No SQL, arbitrary file access, URL fetching, service booking, payment or model API calls exist in this isolated service.</p><p><a href="/">Website</a> · <a href="/support">Support</a> · <a href="/privacy">Privacy</a> · <a href="/terms">Terms</a></p></main></body></html>'''
(PUB/'review/index.html').write_text(page)
# Captioned walkthrough built directly from recorded tool output. No simulated ChatGPT interface.
frames=Path(tempfile.mkdtemp(prefix='takma-review-frames-'))
slides=[('Zebra Diagnostics by TAKMA','Actual MCP tool walkthrough · version 1.0.0', '8 real SDK calls using synthetic printer questions. No customer data.\n\nThis video presents actual server results. It is not a recording of ChatGPT or a physical printer.\n\nPolish and English input. Published TAKMA evidence and Zebra calibration sources. No printer control.')]
for c in report['cases']:
 r=c['result']; guidance=r.get('guidance',[]); chosen=next((g for g in guidance if 'Czyszczenie głowicy' in g['title']),guidance[0] if guidance else None)
 evidence=re.sub(r'[*#]','',chosen['evidence']) if chosen else ''; videos=r.get('videos',[])
 detail=(r.get('summary') or r.get('note',''))+'\n\n'+(('Selected source excerpt:\n'+evidence[:650]) if evidence else '')
 if videos:detail+='\n\nVideo: '+videos[0]['title']+'\n'+videos[0]['url']
 if r.get('sources'):detail+='\n\nSource: '+r['sources'][0]['publicUrl']
 slides.append((c['id']+' / '+c['description'],c['prompt'],f'Tool: {c["tools_triggered"]}  |  {r.get("status","videos_available")}  |  PASS\n\n'+detail))
slides.append(('Ready for independent review','https://diagnostics.serwis-zebry.pl/review','Repeat all five positive and three negative prompts.\n\nRead-only guidance, links to evidence, and honest safe fallbacks.\n\nNo login, payment, personal data or printer connection is required.\n\nFull recorded requests and responses: /review/results.json'))
def wrapped(draw,text,xy,width,face,fill,spacing=12,max_y=1000):
 x,y=xy
 for para in text.split('\n'):
  words=para.split(); line=''
  if not words:y+=face.size+spacing;continue
  for word in words:
   candidate=(line+' '+word).strip()
   if draw.textlength(candidate,font=face)>width and line:
    if y+face.size>max_y:return y
    draw.text((x,y),line,font=face,fill=fill);y+=face.size+spacing;line=word
   else:line=candidate
  if y+face.size>max_y:return y
  draw.text((x,y),line,font=face,fill=fill);y+=face.size+spacing
 return y
for n,(title,prompt,result) in enumerate(slides):
 image=Image.new('RGB',(1920,1080),'#f4f7fa');draw=ImageDraw.Draw(image)
 draw.rectangle((0,0,1920,26),fill='#135b8d')
 draw.text((90,58),'TAKMA  /  REVIEW WALKTHROUGH',font=font(26),fill='#135b8d')
 y=wrapped(draw,title,(90,115),1740,font(44),'#102f45',max_y=250)
 y=wrapped(draw,prompt,(90,y+24),1740,font(31),'#102f45',max_y=380)
 wrapped(draw,result,(90,y+30),1720,font(27),'#263b4b',spacing=9,max_y=965)
 draw.rectangle((0,1015,1920,1080),fill='#102f45');draw.text((90,1034),'Actual MCP outputs • synthetic prompts • not a ChatGPT screen recording',font=font(22),fill='white');draw.text((1730,1034),f'{n+1}/{len(slides)}',font=font(22),fill='white')
 image.save(frames/f'{n:02}.png')
# 12 seconds per readable card; a keyframe each second supports scrubbing.
subprocess.run(['ffmpeg','-hide_banner','-loglevel','error','-y','-framerate','1/12','-i',str(frames/'%02d.png'),'-c:v','libx264','-preset','medium','-crf','25','-r','15','-g','15','-pix_fmt','yuv420p','-movflags','+faststart',str(PUB/'review/demo.mp4')],check=True)
archive=OUT/'zebra-diagnostics-takma-1.0.0.zip'
# Explicit allowlist prevents accidental inclusion of build files, credentials, or source data.
allowed=['plugin.json','mcp.json','assets/icon.png','assets/icon-dark.png','assets/logo.png','assets/logo-dark.png']
with zipfile.ZipFile(archive,'w',zipfile.ZIP_DEFLATED) as z:
 for rel in allowed:
  path=PKG/rel;assert path.is_file() and not path.is_symlink()
  info=zipfile.ZipInfo(rel,(2026,12,3,12,0,0));info.compress_type=zipfile.ZIP_DEFLATED;info.external_attr=0o100644<<16
  z.writestr(info,path.read_bytes())
with zipfile.ZipFile(archive) as z:
 assert z.testzip() is None and sorted(z.namelist())==sorted(allowed)
 assert all(not re.search(r'(\.env|node_modules|\.git/|\.app\.json|hooks/|api.key|service.role)',n,re.I) for n in z.namelist())
digest=hashlib.sha256(archive.read_bytes()).hexdigest()
(OUT/(archive.name+'.sha256')).write_text(digest+'  '+archive.name+'\n')
validation={'package':archive.name,'sha256':digest,'bytes':archive.stat().st_size,'files':allowed,'schema':'Agent Plugins 1.0.0 + local final-listing limits','checks':['canonical plugin and MCP schemas','one HTTPS remote MCP, no auth headers','listing character limits','5 positive and 3 negative cases','4 square 512px PNG assets','ZIP integrity and explicit file allowlist'],'serverTests':{'total':8,'passed':8,'timestamp':report['checkedAt'],'endpoint':report['endpoint']},'portalValidation':'Not run: OpenAI account requires a verified developer identity before package upload.'}
(OUT/'validation.json').write_text(json.dumps(validation,ensure_ascii=False,indent=2)+'\n')
print(json.dumps({'zip':str(archive),'sha256':digest,'demo':str(PUB/'review/demo.mp4'),'frames':str(frames)},ensure_ascii=False))
