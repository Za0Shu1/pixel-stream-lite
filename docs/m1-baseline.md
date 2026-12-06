# M1.1 官方参考基线

日期：2026-11-25

- 参考实现：Epic PixelStreamingInfrastructure 的 UE5.4 分支，提交 `4857010f8eec0f13657148afc7e70b77f043d4d0`，位于本工作区 `.reference/PixelStreamingInfrastructure`。
- 环境：Windows，NVIDIA GeForce RTX 4070 Ti SUPER，Node.js v24.15.0，npm 11.12.1。官方前端文档指定 Node 18.17，当前版本实际构建通过。
- 服务：在 `SignallingWebServer` 执行 `node cirrus.js --HttpPort=8080 --StreamerPort=8888 --SFUPort=8889 --LogToFile=false`。
- UE：`MyGame.exe -PixelStreamingURL=ws://127.0.0.1:8888 -RenderOffscreen -ForceRes -ResX=1920 -ResY=1080 -AudioMixer -Unattended -log`。
- 结果：UE 注册为 `DefaultStreamer`，浏览器订阅后服务记录 `playerConnected`、UE offer 和 ICE 交换，官方播放器实际显示 UE 场景。
- 范围：本机浏览器出画验证通过。局域网另一台设备、音频、业务消息、画质和 30 FPS 尚未在本任务验证。
- 构建参考前端时，官方脚本使用 `npm link`，默认全局路径已存在同名链接。将 `npm_config_prefix` 指向工作区内的 `.reference/npm-prefix` 后成功构建。
