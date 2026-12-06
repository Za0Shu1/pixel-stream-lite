const { Config, PixelStreaming, Flags, TextParameters, NumericParameters } = require('@epicgames-ps/lib-pixelstreamingfrontend-ue5.4');

class PixelStreamingPlayer {
  constructor({ container, signallingUrl, debug = false, maxResolution = { width: 1920, height: 1080 }, renderScale = 1, blockedKeys = ['Backquote', 'F1', 'F2', 'F3', 'F4', 'F5'] }) {
    if (!(container instanceof HTMLElement)) throw new Error('container 必须是页面元素');
    if (!signallingUrl || !/^wss?:\/\//i.test(signallingUrl)) throw new Error('请配置 ws:// 或 wss:// 信令地址');
    if (!maxResolution || !Number.isInteger(maxResolution.width) || !Number.isInteger(maxResolution.height) || maxResolution.width < 2 || maxResolution.height < 2) throw new RangeError('maxResolution 宽高必须是大于等于 2 的整数');
    this.container = container;
    this.debug = debug;
    this.blockedKeys = new Set(blockedKeys);
    this.events = new Map();
    this.scale = 1;
    this.maxResolution = maxResolution;
    this.connected = false;
    this.inputBlocked = false;
    this.pressedKeys = new Map();
    this.stopped = true;
    this.lastSize = '';
    this.config = new Config({ initialSettings: {
      [TextParameters.SignallingServerUrl]: signallingUrl,
      [Flags.HoveringMouseMode]: true,
      [Flags.WaitForStreamer]: true,
      [Flags.SuppressBrowserKeys]: false,
      [Flags.StartVideoMuted]: true,
      [NumericParameters.MaxReconnectAttempts]: 0,
    } });
    this.stream = new PixelStreaming(this.config, { videoElementParent: container });
    this.video = container.querySelector('video');
    // UE 5.4 输入库将键盘事件注册在 document，过滤只作用于发往 UE 的处理器。
    const factory = this.stream._webRtcController.inputClassesFactory;
    const registerKeyboard = factory.registerKeyBoard.bind(factory);
    factory.registerKeyBoard = config => {
      const keyboard = registerKeyboard(config);
      for (const method of ['handleOnKeyDown', 'handleOnKeyUp', 'handleOnKeyPress']) {
        const original = keyboard[method].bind(keyboard);
        keyboard[method] = event => {
          const editable = event.target instanceof Element && event.target.closest('input, textarea, select, [contenteditable="true"]');
          // F11 交给浏览器处理，避免同时触发 UE 的窗口全屏切换。
          if (this.inputBlocked || editable || event.code === 'F11' || (!this.debug && this.blockedKeys.has(event.code))) return;
          if (method === 'handleOnKeyDown') this.pressedKeys.set(event.code, event);
          if (method === 'handleOnKeyUp') this.pressedKeys.delete(event.code);
          original(event);
        };
      }
      this.keyboard = keyboard;
      return keyboard;
    };
    this.onContext = event => event.preventDefault();
    this.onPointer = event => { if (event.button === 2) container.setPointerCapture(event.pointerId); };
    this.onVideoResize = () => { window.dispatchEvent(new Event('resize')); this.emit('resize'); };
    container.addEventListener('contextmenu', this.onContext);
    container.addEventListener('pointerdown', this.onPointer);
    this.video.addEventListener('resize', this.onVideoResize);
    this.observer = new ResizeObserver(() => this.scheduleSize());
    this.observer.observe(container);
    this.stream.addEventListener('playStream', () => { this.connected = true; this.lastSize = ''; this.scheduleSize(); this.emit('connected'); });
    this.stream.addEventListener('playStreamRejected', () => this.emit('playrejected'));
    this.stream.addEventListener('webRtcDisconnected', () => { this.connected = false; this.lastSize = ''; this.emit('disconnected'); });
    this.stream.webSocketController.onClose.addEventListener('close', ({ detail }) => {
      if (detail.code !== 4001) return;
      this.stopped = true;
      this.connected = false;
      clearInterval(this.retryTimer);
      this.emit('ueExited');
    });
    this.stream.addEventListener('webRtcFailed', () => this.emit('error'));
    this.stream.addEventListener('statsReceived', ({ data: { aggregatedStats } }) => {
      const v = aggregatedStats.inboundVideoStats;
      this.emit('stats', { width: v.frameWidth, height: v.frameHeight, bitrate: v.bitrate, fps: v.framesPerSecond });
    });
    this.stream.addEventListener('videoEncoderAvgQP', ({ data: { avgQP } }) => this.emit('qp', avgQP));
    this.stream.addResponseEventListener('player', payload => {
      let message = payload;
      try { message = JSON.parse(payload); } catch { /* 非 JSON 消息原样交给页面 */ }
      this.emit('message', message);
    });
    this.setRenderScale(renderScale);
    this.retryTimer = setInterval(() => {
      if (this.stopped || this.connected) return;
      const socket = this.stream.webSocketController.webSocket;
      if (!socket || socket.readyState === WebSocket.CLOSED) this.stream.connect();
      else if (socket.readyState === WebSocket.OPEN) this.stream.reconnect();
    }, 7000);
  }
  on(name, handler) { if (!this.events.has(name)) this.events.set(name, new Set()); this.events.get(name).add(handler); return this; }
  off(name, handler) { this.events.get(name)?.delete(handler); return this; }
  emit(name, data) { for (const handler of this.events.get(name) || []) handler(data); }
  connect() { this.stopped = false; this.stream.connect(); }
  reconnect() { if (!this.stopped) this.stream.reconnect(); }
  disconnect() { this.stopped = true; this.connected = false; this.stream.disconnect(); }
  play() { this.stream.play(); }
  send(message) {
    if (!this.stream._webRtcController.dataChannelSender.canSend()) return false;
    return this.stream.emitUIInteraction(message);
  }
  setInputBlocked(blocked) {
    if (blocked === this.inputBlocked) return;
    if (blocked) {
      for (const event of this.pressedKeys.values()) this.keyboard?.handleOnKeyUp(event);
      this.pressedKeys.clear();
      // 释放暂停输入时可能仍处于按下状态的鼠标按钮。
      const handlers = this.stream.toStreamerHandlers;
      if (this.connected && handlers.get('MouseUp')) for (let button = 0; button < 5; button++) handlers.get('MouseUp')([button, 32767, 32767]);
      if (document.pointerLockElement) document.exitPointerLock();
    }
    this.inputBlocked = blocked;
  }
  disableScreenMessages() { return this.stream.emitConsoleCommand('DisableAllScreenMessages'); }
  setMuted(muted) { this.config.setFlagEnabled(Flags.StartVideoMuted, Boolean(muted)); this.stream.play(); }
  setRenderScale(scale) {
    if (!Number.isFinite(scale) || scale < 0.5 || scale > 2) throw new RangeError('renderScale 必须在 0.5 到 2 之间');
    this.scale = scale; this.scheduleSize();
  }
  scheduleSize() { clearTimeout(this.resizeTimer); this.resizeTimer = setTimeout(() => this.requestSize(), 300); }
  requestSize() {
    const { clientWidth: width, clientHeight: height } = this.container;
    if (!width || !height) return;
    const desiredWidth = width * this.scale;
    const desiredHeight = height * this.scale;
    const limit = Math.min(1, this.maxResolution.width / desiredWidth, this.maxResolution.height / desiredHeight);
    const w = Math.max(2, Math.floor(desiredWidth * limit / 2) * 2);
    const h = Math.max(2, Math.floor(desiredHeight * limit / 2) * 2);
    const size = `${w}x${h}`;
    if (size !== this.lastSize && this.stream.emitCommand({ 'Resolution.Width': w, 'Resolution.Height': h })) this.lastSize = size;
  }
  destroy() {
    clearTimeout(this.resizeTimer); clearInterval(this.retryTimer); this.observer.disconnect(); this.disconnect();
    this.container.removeEventListener('contextmenu', this.onContext);
    this.container.removeEventListener('pointerdown', this.onPointer);
    this.video.removeEventListener('resize', this.onVideoResize);
    this.events.clear();
  }
}
window.PixelStreamingPlayer = PixelStreamingPlayer;
