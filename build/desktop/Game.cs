using System;
using System.IO;
using System.Drawing;
using System.Reflection;
using System.IO.Compression;
using System.Windows.Forms;
using Microsoft.Web.WebView2.Core;
using Microsoft.Web.WebView2.WinForms;
[assembly:AssemblyTitle("汐见町")]
[assembly:AssemblyVersion("1.2.0.0")]

static class Shiomi {
    public static string root=Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData),"Shiomi");
    public static string assets;
    [STAThread] static void Main(){
        try {
            Application.EnableVisualStyles();
            using(var single=new System.Threading.Mutex(true,@"Local\ShiomiGameV12",out created)){
                if(!created)return;
                var app=Assembly.GetExecutingAssembly();
                assets=Path.Combine(root,"versions",app.ManifestModule.ModuleVersionId.ToString());
                if(!Directory.Exists(assets)){
                    var tmp=assets+".tmp"+Guid.NewGuid().ToString("N");
                    using(var zip=new ZipArchive(app.GetManifestResourceStream("game.zip")))
                        zip.ExtractToDirectory(tmp);
                    Directory.Move(tmp,assets);
                }
                AppDomain.CurrentDomain.AssemblyResolve+=(o,e)=>{
                    string name=new AssemblyName(e.Name).Name;
                    if(name=="Microsoft.Web.WebView2.Core" || name=="Microsoft.Web.WebView2.WinForms")
                        return Assembly.LoadFrom(Path.Combine(assets,name+".dll"));
                    return null;
                };
                Application.Run(new Game());
            }
        }catch(Exception ex){Error(ex);}
    }
    static bool created;
    public static void Error(Exception ex){
        if(Environment.GetEnvironmentVariable("SHIOMI_QA")=="1") File.WriteAllText(Path.Combine(root,"error.txt"),ex.ToString());
        else MessageBox.Show(ex.Message,"汐见町");
    }
}

class Game:Form {
    readonly WebView2 view=new WebView2();
    bool full=true;
    public Game(){
        Text="汐见町";
        Icon=Icon.ExtractAssociatedIcon(Application.ExecutablePath);
        BackColor=Color.FromArgb(206,233,238);
        FormBorderStyle=FormBorderStyle.None;
        StartPosition=FormStartPosition.Manual;
        Bounds=Screen.PrimaryScreen.Bounds;
        view.Dock=DockStyle.Fill;
        view.DefaultBackgroundColor=BackColor;
        Controls.Add(view);
        Shown+=Start;
    }
    void Toggle(){
        var screen=Screen.FromControl(this);
        full=!full;
        var a=screen.WorkingArea;
        Bounds=full?screen.Bounds:new Rectangle(a.Left+a.Width/12,a.Top+a.Height/12,a.Width*5/6,a.Height*5/6);
        view.CoreWebView2.PostWebMessageAsString(full?"full":"window");
        view.Focus();
    }
    async void Start(object sender,EventArgs args){
        try{
            CoreWebView2Environment.SetLoaderDllFolderPath(Shiomi.assets);
            bool qa=Environment.GetEnvironmentVariable("SHIOMI_QA")=="1";
            var env=await CoreWebView2Environment.CreateAsync(null,Path.Combine(Shiomi.root,qa?"TestProfile":"Profile"));
            await view.EnsureCoreWebView2Async(env);
            var core=view.CoreWebView2;
            core.Settings.AreDefaultContextMenusEnabled=false;
            core.Settings.IsZoomControlEnabled=false;
            core.Settings.AreBrowserAcceleratorKeysEnabled=false;
            core.SetVirtualHostNameToFolderMapping("shiomi.local",Path.Combine(Shiomi.assets,"web"),CoreWebView2HostResourceAccessKind.Deny);
            const string url="https://shiomi.local/Shiomi_V1.html";
            core.NavigationStarting+=(s,e)=>{e.Cancel=e.Uri!=url;};
            core.NewWindowRequested+=(s,e)=>e.Handled=true;
            view.KeyDown+=(s,e)=>{
                if(e.KeyCode==Keys.F11){e.Handled=true;BeginInvoke(new Action(Toggle));}
                if(e.Alt && e.KeyCode==Keys.F4)BeginInvoke(new Action(Close));
            };
            using(var script=new StreamReader(Assembly.GetExecutingAssembly().GetManifestResourceStream("window.js")))
                await core.AddScriptToExecuteOnDocumentCreatedAsync(script.ReadToEnd());
            core.WebMessageReceived+=(s,e)=>{
                if(e.Source!=url)return;
                switch(e.TryGetWebMessageAsString()){
                    case "minimize": WindowState=FormWindowState.Minimized; break;
                    case "toggle": Toggle(); break;
                    case "exit": BeginInvoke(new Action(Close)); break;
                }
            };
            core.Navigate(url);
            view.Focus();
            if(qa){
                var loadingState="";
                for(int i=0;i<100;i++){
                    await System.Threading.Tasks.Task.Delay(500);
                    if(loadingState!="true")loadingState=await core.ExecuteScriptAsync("!!(document.querySelector('#loading:not([hidden])') && !document.querySelector('#shiomiWindow'))");
                    if(await core.ExecuteScriptAsync("!!(window.__gameReady && window.__v05Ready && document.querySelector('#shiomiWindow:popover-open'))")=="true")break;
                }
                var result="Hidden while loading: "+loadingState+"\n";
                for(int i=0;i<2;i++){
                    result+=Bounds+" "+view.Bounds+" "+await core.ExecuteScriptAsync("[__gameReady,__v05Ready,innerWidth,innerHeight,document.querySelector('#world').getBoundingClientRect().top]")+"\n";
                    using(var f=File.Create(Path.Combine(Shiomi.root,"preview"+i+".png")))await core.CapturePreviewAsync(CoreWebView2CapturePreviewImageFormat.Png,f);
                    await core.ExecuteScriptAsync("document.querySelector('#shiomiWindow [data-action=toggle]').click()");
                    await System.Threading.Tasks.Task.Delay(700);
                }
                await core.ExecuteScriptAsync("document.querySelector('#shiomiWindow [data-action=minimize]').click()");
                await System.Threading.Tasks.Task.Delay(400);
                result+=WindowState.ToString();
                WindowState=FormWindowState.Normal;
                File.WriteAllText(Path.Combine(Shiomi.root,"check.txt"),result);
                await core.ExecuteScriptAsync("document.querySelector('#shiomiWindow [data-action=exit]').click()");
            }
        }catch(WebView2RuntimeNotFoundException){Shiomi.Error(new Exception("请安装 Microsoft Edge WebView2 Runtime 后再启动游戏。"));Close();}
        catch(Exception ex){Shiomi.Error(ex);Close();}
    }
}
