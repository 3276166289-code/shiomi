import subprocess, pathlib, re, sys, os
d = pathlib.Path(__file__).parent.resolve()
root = d.parents[1]
play = max((root / 'play').glob('V1_*'))
exe = r'C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe'
html = (play / 'Shiomi_V1.html').read_text('utf8')

def run(name, probe, shot=True, budget=12000):
    page = html.replace('<head>', '<head>\n<script>window.__errs=[];window.addEventListener("error",function(e){window.__errs.push(e.message)});</script>', 1)
    page = page.replace('</body>', probe + '</body>', 1)
    f = d / f'_test_{name}.html'
    f.write_text(page, 'utf8')
    args = [exe, '--headless=new', '--no-first-run', '--no-default-browser-check',
            '--user-data-dir=' + str(d / 'profile'), '--enable-unsafe-swiftshader', '--use-angle=swiftshader',
            '--window-size=1400,900', '--virtual-time-budget=' + str(budget), '--dump-dom', f.as_uri()]
    r = subprocess.run(args, capture_output=True, timeout=480, creationflags=subprocess.CREATE_NO_WINDOW)
    out = r.stdout.decode('utf8', 'ignore')
    m = re.search(r'<title>(.*?)</title>', out)
    print(name, '->', m.group(1) if m else 'none')
    if shot:
        r2 = subprocess.run([exe, '--headless=new', '--no-first-run', '--no-default-browser-check',
                             '--user-data-dir=' + str(d / 'profile'), '--enable-unsafe-swiftshader', '--use-angle=swiftshader',
                             '--window-size=1400,900', '--virtual-time-budget=' + str(budget),
                             '--screenshot=' + str(root / 'review' / (name + '.png')), f.as_uri()],
                            timeout=480, creationflags=subprocess.CREATE_NO_WINDOW)
    f.unlink(missing_ok=True)

walk_probe = '''<script>setTimeout(function(){try{var r=window.__walk?window.__walk():null;document.title='OK '+(window.__gameReady?'ready':'notready')+' '+(r?JSON.stringify(r):'')+' errs='+(window.__errs||[]).length+' '+((window.__errs||[]).slice(0,2).join('|'))}catch(e){document.title='ERR '+e.message+' errs='+window.__errs.length}},2500)</script>'''
run('game_check', walk_probe, shot=False, budget=14000)

shot_probe = '''<script>setTimeout(function(){document.title='SHOT '+(window.__gameReady?'ready':'notready')+' errs='+(window.__errs||[]).length},1200)</script>'''
run('game_street', shot_probe, shot=True, budget=12000)

# 另一场景（咖啡店）截图
noshot_probe = '''<script>setTimeout(function(){try{mio.visible=false}catch(e){};document.title='NOMIO '+(window.__gameReady?'ready':'notready')},1500)</script>'''
run('game_nomio', noshot_probe, shot=True, budget=12000)
