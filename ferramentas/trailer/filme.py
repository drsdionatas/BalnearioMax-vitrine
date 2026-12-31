# Filma o jogo quadro a quadro: python3 filme.py LARGURA ALTURA pasta roteiro.json   (pede playwright com Chromium)
import sys,time,os,json,threading,http.server
from playwright.sync_api import sync_playwright
W,Ht,out,rot=int(sys.argv[1]),int(sys.argv[2]),sys.argv[3],sys.argv[4];AQUI=os.path.dirname(os.path.abspath(__file__))
class Q(http.server.SimpleHTTPRequestHandler):
    def __init__(s,*a,**k):super().__init__(*a,directory=os.path.join(AQUI,'../../jogar'),**k)
    def log_message(s,*a):pass
srv=http.server.ThreadingHTTPServer(('127.0.0.1',0),Q);threading.Thread(target=srv.serve_forever,daemon=True).start()
os.makedirs(out,exist_ok=True);R=json.load(open(rot))
with sync_playwright() as p:
    b=p.chromium.launch(args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
    pg=b.new_page(viewport={'width':W,'height':Ht});pg.on('pageerror',lambda e:print('ERR',str(e)[:300]))
    pg.add_init_script("localStorage.setItem('mare-q','\"ultra\"');let sd=7;Math.random=()=>{sd=(sd*16807)%2147483647;return sd/2147483647}")
    pg.goto(f'http://127.0.0.1:{srv.server_port}/');pg.wait_for_function("document.body.dataset.s=='menu'",timeout=120000)
    pg.evaluate("window.__hold=1;window.__perto=1;document.querySelectorAll('#hud,.scr').forEach(e=>e.style.visibility='hidden')");time.sleep(1)
    pg.evaluate(open(os.path.join(AQUI,'camera.js')).read());n=0;t0=time.time()
    for c in R:
        pg.evaluate("c=>D.ini(c)",c)
        for i in range(c['n']):
            pg.evaluate("([i,n])=>D.q(i,n)",[i,c['n']]);pg.locator('#c').screenshot(path=f'{out}/{n:04d}.jpg',type='jpeg',quality=95);n+=1
        print(c['cena'],n,round(time.time()-t0),flush=True)
