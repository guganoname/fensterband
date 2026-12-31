import subprocess,base64,re,sys
t=sys.argv[1] if len(sys.argv)>1 else 'es2017'
subprocess.check_call(['npx','esbuild','src/main.js','--bundle','--format=iife','--loader:.bin=binary','--loader:.jpg=dataurl','--outfile=build/main.js','--log-level=warning','--target='+t,'--charset=utf8']+(['--minify'] if '--min' in sys.argv else []))
h=open('src/template.html').read(); b=lambda p:'data:font/woff2;base64,'+base64.b64encode(open(p,'rb').read()).decode()
js=open('build/main.js').read().replace('</script','<\\/script')
pages='--pages' in sys.argv
if pages: h=re.sub(r'<meta name="claude:search"[^>]*>','<meta name="description" content="Kümmere dich um die Border-Collie-Hündin Lucy und entdecke mit ihr 30 Minispiele.">',h)
sw=open('src/pages/register.html').read() if pages else ''
try: ic='<link rel="apple-touch-icon" sizes="180x180" href="apple-touch-icon.png">\n<link rel="icon" type="image/png" sizes="192x192" href="icon-192.png">\n<link rel="manifest" href="manifest.webmanifest">' if pages else '<link rel="apple-touch-icon" href="data:image/png;base64,%s">\n<link rel="icon" href="data:image/png;base64,%s">'%((base64.b64encode(open('src/gen/icon.png','rb').read()).decode(),)*2)
except Exception: ic=''
for k,v in (('/*KAVOON*/',b('src/gen/kavoon.woff2')),('/*SHANTELL*/',b('src/gen/shantell.woff2')),('/*ICON*/',ic),('/*CODE*/',js),('/*SW*/',sw)): h=h.replace(k,v)
open('pages.html' if pages else 'lucy.html','w').write(h); print(len(h)//1024,'KB')
