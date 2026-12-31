import sys,random,time
from playwright.sync_api import sync_playwright
ids=sys.argv[1:]
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--no-sandbox'])
    pg=b.new_page(viewport={'width':390,'height':844}); errs=[]
    pg.on('console',lambda m:None if 'Driver' in m.text else errs.append(m.text[:300])); pg.on('pageerror',lambda e:errs.append('ERR '+str(e)[:300]+(e.stack or '')[:300]))
    pg.add_init_script('window.NOLOOP=1;'); pg.goto('file://'+__import__('os').path.abspath('lucy.html')+''); pg.wait_for_timeout(500)
    pg.evaluate("()=>{window.rr=LUCY.S.r.render.bind(LUCY.S.r);LUCY.S.r.render=()=>{};window.run=n=>{for(let i=0;i<n;i++)LUCY.step(1/36)};LUCY.step(.02);LUCY.jump('world');}")
    if not ids: ids=pg.evaluate("()=>LUCY.world.spots.map(s=>s.id)")
    for g in ids:
        errs.clear(); random.seed(3); pg.evaluate(f"()=>{{LUCY.jump('mini','{g}');document.getElementById('modal').innerHTML='';LUCY.mini.begin();run(30)}}")
        st='play'; k=0
        while k<70 and st=='play':
            k+=1; x,y=random.randint(30,360),random.randint(190,760); pg.mouse.move(x,y); pg.mouse.down(); t=random.random()
            if t<.5: pg.evaluate('run(2)')
            else:
                x2,y2=random.randint(30,360),random.randint(190,760)
                for q in range(4): pg.mouse.move(x+(x2-x)*q/3,y+(y2-y)*q/3); pg.evaluate('run(9)')
            pg.mouse.up(); pg.evaluate('run(12)'); st=pg.evaluate('()=>LUCY.mini.state')
        r=pg.evaluate("()=>[LUCY.mini.state,LUCY.mini.t.toFixed(1),LUCY.mini.score,LUCY.mini.lives,LUCY.mini.g.children.length,isNaN(LUCY.L.pos.x+LUCY.L.pos.y+LUCY.L.pos.z)]")
        print(g.ljust(13),r,'thr',pg.evaluate("()=>LUCY.mini.def.thr"),'ERR' if errs else '',errs[:2])
    b.close()
