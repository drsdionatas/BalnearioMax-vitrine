# Filma o jogo: python3 filme.py LARGURA ALTURA pasta roteiro.json todas   (playwright com Chromium)
import sys,time,os,json,threading,http.server
from playwright.sync_api import sync_playwright
A=sys.argv[1:];W,Ht=int(A[0]),int(A[1]);AQUI=os.path.dirname(os.path.abspath(__file__))
class Q(http.server.SimpleHTTPRequestHandler):
    def __init__(s,*a,**k):super().__init__(*a,directory=os.path.join(AQUI,'../../jogar'),**k)
    def log_message(s,*a):pass
srv=http.server.ThreadingHTTPServer(('127.0.0.1',0),Q);threading.Thread(target=srv.serve_forever,daemon=True).start()
R=json.load(open(A[3]));am=int(A[5]) if len(A)>5 else 0
with sync_playwright() as p:
    b=p.chromium.launch(args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
    pg=b.new_page(viewport={'width':W,'height':Ht});pg.on('pageerror',lambda e:print('ERR',str(e)[:300]))
    pg.add_init_script("localStorage.setItem('mare-q','\"ultra\"');let sd=7;Math.random=()=>{sd=(sd*16807)%2147483647;return sd/2147483647}")
    pg.route('**/fonts.g*/**',lambda r:r.abort());pg.goto(f'http://127.0.0.1:{srv.server_port}/');pg.wait_for_function("document.body.dataset.s=='menu'",timeout=120000)
    pg.evaluate("window.__hold=1;window.__perto=1;const s=document.createElement('style');s.textContent='#hud,.scr{visibility:hidden!important}';document.head.append(s)");time.sleep(1)
    pg.evaluate(open(os.path.join(AQUI,'diretor.js')).read())
    for c in R:
        if A[4]!='todas' and c['cena'] not in A[4].split(','):continue
        d=f"{A[2]}/{c['cena']}";os.makedirs(d,exist_ok=True);t0=time.time();pg.evaluate("c=>D.ini(c)",c);n=c['n'];S=set(round(j*(n-1)/(am-1)) for j in range(am)) if am else None
        for i in range(n):
            if S is not None and i not in S:
                pg.evaluate("([i,n])=>{const d=__g.draw;__g.draw=()=>{};D.q(i,n);__g.draw=d}",[i,n]);continue
            pg.evaluate("([i,n])=>D.q(i,n)",[i,n]);pg.locator('#c').screenshot(path=f'{d}/{i:04d}.jpg',type='jpeg',quality=94)
        print(c['cena'],round(time.time()-t0),flush=True)
