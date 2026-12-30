<div align="center">
  <img src="build/desktop/icons/G-256.png" width="112" alt="汐见町海岸电车">
  <h1>汐见町</h1>
  <p>夏日相册 · 一段可以自由漫游的海边故事</p>
  <p><a href="https://github.com/3276166289-code/shiomi/releases/latest/download/Shiomi.exe"><strong>下载 Windows x64 桌面版（约 66 MB）</strong></a>　·　<a href="https://github.com/3276166289-code/shiomi/releases">版本记录</a></p>
</div>

从车站出发，和夏川澪一起走过商店街。坐在书店翻相册，去影院分一桶爆米花，或者在摩天轮升到最高处时按下快门。你留下的照片也可能出现在她发来的消息里。

## 开始游戏

下载上方的 **Shiomi.exe**，双击即可运行。游戏和音频已打包，游玩时无需联网。首次启动需要一点时间解包资源。

- 适用于 Windows 10 / 11 x64，需要支持 WebGL 的显卡和 [Microsoft Edge WebView2 Runtime](https://developer.microsoft.com/microsoft-edge/webview2/)。
- 桌面版尚未进行代码签名。可在版本发布页核对文件的 SHA-256。
- 存档保存在当前用户的 `%LOCALAPPDATA%\Shiomi\Profile` 中。桌面版和网页版分别保存进度。

## 操作

| 操作 | 按键 |
| --- | --- |
| 进入自由漫游或返回剧情 | G |
| 行走、加速 | WASD 或方向键，按住 Shift 加速 |
| 环视、转向 | 鼠标拖动，Q / E |
| 进店、互动 | R |
| 合影动作 | M |
| 取景、拍摄 | 拖动或方向键调整构图，空格拍摄 |
| 全屏与窗口切换 | F11 |
| 退出游戏 | Alt + F4 |

启动画面淡出后，右上角会显示最小化、全屏切换和退出按钮。

## 从源码构建

在 Windows x64 上使用 Python 3 和 .NET Framework 4.8，在仓库根目录依次执行以下命令。首次构建桌面版需要联网获取 WebView2 SDK。

```powershell
python build/game/build_game.py
python build/desktop/build.py
```

网页版位于 `play/V1_日期/Shiomi_V1.html`，音频位于同目录的 `audio/`。桌面构建脚本将最新的网页和音频打包到 `play/Shiomi_1.2_preview.exe`。
