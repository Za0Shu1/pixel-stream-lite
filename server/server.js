const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const { WebSocket, WebSocketServer } = require('ws');
const config = require('./config');

const httpPort = Number(process.env.HTTP_PORT || config.httpPort || 8180);
const streamerPort = Number(process.env.STREAMER_PORT || config.streamerPort || 8898);
const playerMode = config.playerMode ?? 'single';
if (playerMode !== 'single' && playerMode !== 'multi') {
  throw new Error('config.json 中的 playerMode 必须为 single 或 multi。');
}

const webDirectory = path.join(__dirname, '..', 'web');
const logDirectory = path.join(__dirname, '..', 'logs');
const logFile = path.join(logDirectory, `signalling-${new Date().toISOString().replace(/[:.]/g, '-')}-${process.pid}.log`);
let fileLogging = true;
function log(message, error = false) {
  const line = `[${new Date().toISOString()}] ${message.replace(/[\r\n]+/g, ' ')}`;
  (error ? console.error : console.log)(line);
  if (!fileLogging) return;
  try {
    fs.appendFileSync(logFile, line + '\n', 'utf8');
  } catch (cause) {
    fileLogging = false;
    console.error(`信令日志无法写入：${cause.message}`);
  }
}
try {
  fs.mkdirSync(logDirectory, { recursive: true });
} catch (cause) {
  fileLogging = false;
  console.error(`无法创建信令日志目录：${cause.message}`);
}
log(`浏览器连接模式：${playerMode}。日志文件：${logFile}`);

let streamer = null;
const playerConnections = new Map();
const signalTypes = new Set(['offer', 'answer', 'iceCandidate']);
let nextPlayerId = 1;
let ueExited = false;
const ueExitCode = 4001;
const exitNotice = process.env.UE_EXIT_NOTICE;
if (exitNotice) {
  fs.watchFile(exitNotice, { interval: 250, persistent: false }, (stat) => {
    if (!stat.nlink) return;
    fs.unwatchFile(exitNotice);
    ueExited = true;
    log('已确认 UE 进程退出，通知网页停止重连。');
    for (const player of playerConnections.values()) {
      player.socket.close(ueExitCode, 'UE process exited');
    }
  });
}

function send(socket, message) {
  if (socket.readyState === WebSocket.OPEN) socket.send(JSON.stringify(message));
}

const server = http.createServer((request, response) => {
  const pathname = new URL(request.url, 'http://localhost').pathname;
  if (pathname === '/status') {
    response.writeHead(200, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' });
    response.end(JSON.stringify({ streamerId: streamer?.id || null, playerMode, playerCount: playerConnections.size }));
    return;
  }

  const files = {
    '/': ['index.html', 'text/html; charset=utf-8'],
    '/index.html': ['index.html', 'text/html; charset=utf-8'],
    '/app.js': ['app.js', 'text/javascript; charset=utf-8'],
  };
  const file = files[pathname];
  if (!file) {
    response.writeHead(404);
    response.end('Not found');
    return;
  }
  fs.readFile(path.join(webDirectory, file[0]), (error, data) => {
    if (error) {
      response.writeHead(500);
      response.end('Failed to read file');
      return;
    }
    response.writeHead(200, { 'Content-Type': file[1], 'Cache-Control': 'no-store' });
    response.end(data);
  });
});

const streamers = new WebSocketServer({ port: streamerPort });
streamers.on('connection', (socket) => {
  if (streamer) {
    log('拒绝 UE 连接：已有 UE 在线。');
    socket.close(1013, 'Streamer already connected');
    return;
  }
  const connection = { socket, id: null };
  streamer = connection;
  log('UE 已连接，等待注册。');
  socket.send(JSON.stringify({ type: 'config', peerConnectionOptions: {} }));
  socket.send(JSON.stringify({ type: 'identify' }));
  socket.on('message', (data) => {
    let message;
    try {
      message = JSON.parse(data.toString());
    } catch {
      socket.close(1007, 'Invalid JSON');
      return;
    }
    if (message.type === 'endpointId' && typeof message.id === 'string' && message.id) {
      ueExited = false;
      connection.id = message.id;
      log(`UE 已注册：${connection.id}`);
    } else if (message.type === 'ping') {
      socket.send(JSON.stringify({ type: 'pong', time: message.time }));
    } else {
      const { playerId, ...signal } = message;
      const player = playerConnections.get(String(playerId));
      if (!player || player.streamer !== connection) return;
      if (signalTypes.has(message.type)) {
        send(player.socket, signal);
      } else if (message.type === 'disconnectPlayer') {
        log(`UE 请求断开浏览器：${player.id}`);
        player.socket.close(1011, 'Streamer disconnected player');
      }
    }
  });
  socket.on('error', error => log(`UE 连接错误：${error.message}`, true));
  socket.on('close', code => {
    if (streamer === connection) {
      streamer = null;
      for (const player of playerConnections.values()) {
        if (player.streamer === connection) player.socket.close(1012, 'Streamer disconnected');
      }
      log(`UE 已断开：${connection.id ?? '未注册'}，代码 ${code}`);
    }
  });
});

const players = new WebSocketServer({ server });
players.on('connection', (socket) => {
  if (ueExited) {
    socket.on('error', error => log(error.message, true));
    socket.close(ueExitCode, 'UE process exited');
    return;
  }
  if (playerMode === 'single' && playerConnections.size > 0) {
    log('拒绝浏览器连接：单浏览器名额已占用。');
    socket.close(1013, 'Player already connected');
    return;
  }
  const connection = { socket, id: String(nextPlayerId++), streamer: null };
  playerConnections.set(connection.id, connection);
  log(`浏览器已连接：${connection.id}，当前 ${playerConnections.size} 个`);
  socket.send(JSON.stringify({ type: 'config', peerConnectionOptions: {} }));
  socket.on('message', (data) => {
    let message;
    try {
      message = JSON.parse(data.toString());
    } catch {
      socket.close(1007, 'Invalid JSON');
      return;
    }
    if (message.type === 'listStreamers') {
      socket.send(JSON.stringify({ type: 'streamerList', ids: streamer?.id ? [streamer.id] : [] }));
    } else if (message.type === 'subscribe' && !connection.streamer &&
      streamer?.id && message.streamerId === streamer.id && streamer.socket.readyState === WebSocket.OPEN) {
      connection.streamer = streamer;
      log(`浏览器已订阅：${connection.id} -> ${streamer.id}`);
      send(streamer.socket, {
        type: 'playerConnected', playerId: connection.id, dataChannel: true, sfu: false, sendOffer: true,
      });
    } else if (connection.streamer && connection.streamer === streamer && signalTypes.has(message.type)) {
      send(streamer.socket, { ...message, playerId: connection.id });
    }
  });
  socket.on('error', error => log(`浏览器 ${connection.id} 连接错误：${error.message}`, true));
  socket.on('close', code => {
    playerConnections.delete(connection.id);
    if (connection.streamer && connection.streamer === streamer) {
      send(streamer.socket, { type: 'playerDisconnected', playerId: connection.id });
    }
    log(`浏览器已断开：${connection.id}，代码 ${code}，剩余 ${playerConnections.size} 个`);
  });
});

server.on('error', (error) => {
  log(`HTTP 服务启动失败：${error.message}`, true);
  process.exitCode = 1;
  streamers.close();
});
streamers.on('error', (error) => {
  log(`UE 连接端口启动失败：${error.message}`, true);
  process.exitCode = 1;
  server.close();
});
server.listen(httpPort, () => log(`页面地址：http://localhost:${httpPort}`));
streamers.on('listening', () => log(`等待 UE 连接，端口：${streamerPort}`));
