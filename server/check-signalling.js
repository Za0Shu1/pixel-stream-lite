const WebSocket = require('ws');
const config = require('./config');
const port = process.env.HTTP_PORT || config.httpPort || 8180;
console.log(`验证信令地址：ws://127.0.0.1:${port}`);
const player = new WebSocket(`ws://127.0.0.1:${port}`);
let completed = false;
const timeout = setTimeout(() => {
  console.error('超时，请确认服务和 UE 已启动。');
  process.exit(1);
}, 15000);

player.on('open', () => player.send(JSON.stringify({ type: 'listStreamers' })));
player.on('message', (data) => {
  const message = JSON.parse(data.toString());
  if (message.type === 'streamerList') {
    if (!message.ids.length) {
      console.error('UE 尚未注册。');
      process.exit(1);
    }
    console.log(`发现 UE：${message.ids[0]}`);
    player.send(JSON.stringify({ type: 'subscribe', streamerId: message.ids[0] }));
  } else if (message.type === 'offer') {
    console.log('已收到 UE 的 WebRTC offer，信令订阅成功。');
    completed = true;
    clearTimeout(timeout);
    player.close();
  }
});
player.on('error', (error) => {
  console.error(`连接失败：${error.message}`);
  process.exit(1);
});
player.on('close', (code, reason) => {
  if (completed) return;
  clearTimeout(timeout);
  if (code === 1013) {
    console.error('已有播放器连接。请关闭正在播放的网页后，再运行信令验证。');
  } else {
    console.error(`信令连接提前关闭（代码 ${code}）：${reason.toString() || '无详细原因'}`);
  }
  process.exitCode = 1;
});
