import sys
from playwright.sync_api import sync_playwright
ids=sys.argv[1:]
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--no-sandbox'])
    pg=b.new_page(viewport={'width':390,'height':844}); errs=[]
    pg.on('console',lambda m:None if 'Driver' in m.text else errs.append(m.text[:300])); pg.on('pageerror',lambda e:errs.append('ERR '+str(e)[:300]+(e.stack or '')[:300]))
    pg.add_init_script('window.NOLOOP=1;window.HB=[];'); pg.goto('file://'+__import__('os').path.abspath('lucy.html')+''); pg.wait_for_timeout(500)
    pg.evaluate("()=>{LUCY.S.r.render=()=>{};LUCY.step(.02);LUCY.jump('world');}"); pg.evaluate(open('tests/pilot.js').read())
    if not ids: ids=pg.evaluate("()=>LUCY.world.spots.map(s=>s.id)")
    for g in ids:
        errs.clear(); pg.evaluate(f"()=>{{LUCY.jump('mini','{g}');document.getElementById('modal').innerHTML='';LUCY.INP.on=false;LUCY.mini.begin();}}"); k=0
        while k<14 and pg.evaluate(f"()=>RUNP('{g}',300)")=='play': k+=1; pg.wait_for_timeout(190 if g=='huhn' else 5)
        if g=='huerde': print(pg.evaluate('()=>window.HB'))
        r=pg.evaluate("()=>[LUCY.mini.t.toFixed(1),LUCY.mini.score,LUCY.mini.lives]"); print(g.ljust(13),r,'thr',pg.evaluate("()=>LUCY.mini.def.thr"),errs[:1])
    b.close()
