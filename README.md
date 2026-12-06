# Pixel Stream Lite

基于 Unreal Engine Pixel Streaming 的轻量信令服务和浏览器播放器。支持一个 UE 实例，浏览器通过 WebRTC 播放音视频并转发鼠标键盘输入。基于 UE 5.4 的原版 Pixel Streaming 插件和 Epic UE 5.4 前端库。

## 启动

1. 在 `server` 目录运行 `npm ci`。
2. 在仓库根目录创建 `local/config.json`，填写 UE Windows 包内可执行文件的完整绝对路径。JSON 中的反斜杠要写成双反斜杠，也可以用正斜杠。

   ```json
   {
     "uePackagePath": "D:/Deploy/MyGame/Windows/MyGame.exe"
   }
   ```

3. 双击根目录的 `启动服务.bat`。在浏览器访问 `http://127.0.0.1:8180/`，局域网其他电脑使用服务主机的局域网地址和实际端口。
4. 按 Enter 或关闭启动窗口结束本次会话。

`config.json` 提供默认设置，`local/config.json` 按顶层字段覆盖。默认 HTTP 和 UE 信令端口分别为 8180、8898，默认允许一个浏览器连接。设置 `playerMode` 为 `multi` 可让多个浏览器共享同一场景。`ueArguments` 按整个数组覆盖，默认目标为 1920×1080 / 30 FPS。

## 目录

| 路径 | 用途 |
| --- | --- |
| `server/` | 信令服务、播放器源码和构建命令 |
| `web/index.html`、`web/app.js` | 公开播放页和已构建的播放器 |
| `local/` | 本机配置、自有页面和相关文档，已被 Git 忽略 |
| `logs/` | 信令与 UE 进程监视日志，已被 Git 忽略 |

公开页面使用当前页面的主机和端口连接信令。自有网页可复用 `web/app.js`，通过播放器的 `send()` 和 `message` 事件收发 JSON。用 `npm run build` 在 `server` 下重建播放器。

[部署与验证](docs/交付部署与接入说明.md) · [播放器接入](docs/播放器接入.md)

## 插件兼容性

本仓库以原版 Pixel Streaming（PS1）为目标。Epic 自 UE 5.5 引入 Pixel Streaming 2，并建议按 UE 版本选用对应的官方基础设施。此仓库的精简信令服务和 UE 5.4 播放器尚未与 Pixel Streaming 2 打包程序联调。 [Epic 的 Pixel Streaming 2 说明](https://dev.epicgames.com/documentation/en-us/unreal-engine/pixel-streaming-2-overview-in-unreal-engine)
