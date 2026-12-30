"""Regenerate Arabic/English pages and sitemap after editing root index.html.
Run from repo: python3 .github/scripts/generate-locales.py (Python lxml + Node required).
Use only trusted, reviewed repository source. Does not publish or make network requests.
"""
from pathlib import Path
import re,json,html as h, subprocess
from lxml import html
root=Path(__file__).resolve().parent.parent.parent
src=(root/'index.html').read_text()
head,body_script=src.split('</head><body dir="ltr">',1)
body,code=body_script.split('<script>\nconst dict={',1)
code='<script>\nconst dict={'+code
pre=code.split('const dict={',1)[1].split('const FSA_SUPABASE_URL=',1)[0]
post=code.split('dict.fr.stageJoin=',1)[1].split('const select=document.getElementById("language")',1)[0]
# Only evaluate dictionary declarations and translation assignments from the local source, not the page handler.
js='const dict={'+pre+'\ndict.fr.stageJoin='+post+'\nJSON.stringify({dict,localeContent,localePaths})'
result=subprocess.run(['node','-e','const vm=require("vm");const fs=require("fs"); console.log(vm.runInNewContext(fs.readFileSync(0,"utf8"),Object.create(null),{timeout:1000}))'],input=js,text=True,capture_output=True,check=True)
v=json.loads(result.stdout);d=v['dict'];locales=v['localeContent'];paths=v['localePaths']
base='https://www.frenchsocceracademy-maroc.com'
assert paths=={'fr':'/','ar':'/ar.html','en':'/en.html'}
assert set(locales)==set(paths)
for lang in ['ar','en']:
 c=locales[lang];path=paths[lang];hd=head.replace('<html lang="fr" dir="ltr">',f'<html lang="{lang}" dir="{"rtl" if lang=="ar" else "ltr"}">')
 hd=re.sub(r'<title>.*?</title>',f'<title>{h.escape(c["title"])}</title>',hd,count=1)
 hd=hd.replace(f'<link rel="canonical" href="{base}/">',f'<link rel="canonical" href="{base}{path}">',1)
 vals={'description':c['description'],'og:title':c['title'],'og:description':c['description'],'og:url':base+path,'og:locale':c['og'],'og:image:alt':c['imagealt'],'twitter:title':c['title'],'twitter:description':c['description'],'twitter:image:alt':c['sharealt']}
 for key,val in vals.items():
  pattern=r'(<meta (?:property|name)="'+re.escape(key)+r'" content=")[^"]*(">)'
  hd,n=re.subn(pattern,lambda m:m[1]+h.escape(val,quote=True)+m[2],hd);assert n==1,(key,n)
 doc=html.fragment_fromstring(body,create_parent='div')
 for el in doc.xpath('.//*[@data-i]'):
  k=el.get('data-i'); assert k in d[lang],f'Missing translation: {lang}/{k}'
  for child in list(el):el.remove(child)
  el.text=None
  for frag in html.fragments_fromstring(d[lang][k]):
   if isinstance(frag,str):
    if len(el):el[-1].tail=(el[-1].tail or '')+frag
    else:el.text=(el.text or '')+frag
   else:el.append(frag)
 for opt in doc.xpath('.//select[@id="language"]/option'):
  opt.attrib.pop('selected',None)
  if opt.get('value')==lang:opt.set('selected','selected')
 for xp,attr,val in [('.//*[@id="mobile-menu-button"]','aria-label',c['menu']),('.//*[@class="quick-access"]','aria-label',c['quick']),('.//*[@class="fsa-store-filters"]','aria-label',c['filter']),('.//img[@src="./fsa-opening-2027.webp"]','alt',c['poster']),('.//img[@src="./fsa-livre-cover.webp"]','alt',c['book'])]:
  doc.xpath(xp)[0].set(attr,val)
 doc.xpath('.//*[@id="fsa-opening-toggle"]')[0].text=c['play']
 rendered=''.join(html.tostring(ch,encoding='unicode',method='html',with_tail=True) for ch in doc)
 (root/path[1:]).write_text(hd+'</head><body dir="'+('rtl' if lang=='ar' else 'ltr')+'">'+rendered+code)
(root/'sitemap.xml').write_text('<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'+''.join(f'  <url><loc>{base}{p}</loc></url>\n' for p in paths.values())+'</urlset>\n')
print('Generated ar.html, en.html, sitemap.xml from index.html')
