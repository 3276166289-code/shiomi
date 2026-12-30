from pathlib import Path
import os,sys,subprocess,zipfile,hashlib,urllib.request
base=Path(__file__).resolve().parent
play=base.parents[1]/'play'
source=max(play.glob('V1_*/Shiomi_V1.html')).parent
cache=Path(os.environ['LOCALAPPDATA'])/'ShiomiBuild'
cache.mkdir(exist_ok=True)
sdk=cache/'sdk.zip'
if not sdk.exists():
    urllib.request.urlretrieve('https://api.nuget.org/v3-flatcontainer/microsoft.web.webview2/1.0.4402.50/microsoft.web.webview2.1.0.4402.50.nupkg',sdk)
assert hashlib.sha256(sdk.read_bytes()).hexdigest().upper()=='CE932A5FC2E49A050839434EEC3D31F8FF0B7CB8E2FFCC79CB541B256F4B1F2B'
refs=[]
with zipfile.ZipFile(sdk) as nu,zipfile.ZipFile(cache/'game.zip','w',zipfile.ZIP_DEFLATED,compresslevel=3) as z:
    for name in ['lib/net462/Microsoft.Web.WebView2.'+n+'.dll' for n in ('Core','WinForms')]+['runtimes/win-x64/native/WebView2Loader.dll','LICENSE.txt']:
        file=cache/Path(name).name
        file.write_bytes(nu.read(name))
        z.write(file,file.name)
        if name.startswith('lib/'):refs.append('/r:'+file.name)
    for f in [source/'Shiomi_V1.html',*sorted((source/'audio').rglob('*.mp3'))]:
        z.write(f,'web/'+f.relative_to(source).as_posix())
icon_name=sys.argv[1] if len(sys.argv)>1 else 'G'
icon=['/win32icon:'+str(base/'icons'/(icon_name+'.ico'))]
subprocess.run([r'C:\Windows\Microsoft.NET\Framework64\v4.0.30319\csc.exe','/nologo','/target:winexe','/platform:x64','/optimize+','/resource:game.zip','/resource:'+str(base/'window.js')+',window.js','/r:System.IO.Compression.dll','/r:System.IO.Compression.FileSystem.dll',*refs,*icon,'/out:'+str(play/'Shiomi_1.2_preview.exe'),str(base/'Game.cs')],cwd=cache,check=True)
