// みんなで飾る合同ツリー：Durable Object 1つに全員がつながり、飾りを共有する
import { DurableObject } from 'cloudflare:workers';

const KINDS = ['ball', 'star', 'bell', 'cane', 'snow', 'heart', 'gift'];
const MAX_ORNAMENTS = 300; // これを超えたら古い飾りから外れていく
const MIN_INTERVAL_MS = 700; // 画面側は1秒おき。通信のゆらぎで詰まっても弾かないよう少し短め // 1人あたりの連続設置の間隔
const PER_MINUTE = 30;

// ツリーの形（public/app.js と同じ。SVG の viewBox 0 0 1000 1100 上の座標）
const APEX_Y = 150, BASE_Y = 980, HALF_W = 400;
function onTree(x, y) {
  if (y < 205 || y > 965) return false;
  const hw = ((y - APEX_Y) / (BASE_Y - APEX_Y)) * HALF_W - 14;
  return Math.abs(x - 500) <= hw;
}
function cleanName(v) {
  const s = String(v ?? '').replace(/[\u0000-\u001f\u007f<>]/g, '').trim().slice(0, 12);
  return s || 'ゲスト';
}

export class TreeRoom extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    this.sql = ctx.storage.sql;
    this.sql.exec(`CREATE TABLE IF NOT EXISTS orn (
      id INTEGER PRIMARY KEY AUTOINCREMENT, kind TEXT, color TEXT, x INTEGER, y INTEGER, name TEXT, at INTEGER)`);
    this.sql.exec('CREATE TABLE IF NOT EXISTS meta (k TEXT PRIMARY KEY, v INTEGER)');
    // ping には DO を起こさずに pong を返す（休止中も接続を保つ）
    ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair('ping', 'pong'));
  }

  total() {
    const rows = this.sql.exec("SELECT v FROM meta WHERE k = 'total'").toArray();
    return rows.length ? rows[0].v : 0;
  }
  sockets() {
    return this.ctx.getWebSockets().filter((w) => w.readyState === WebSocket.OPEN);
  }
  broadcast(msg, except) {
    const s = JSON.stringify(msg);
    for (const w of this.sockets()) {
      if (w === except) continue;
      try { w.send(s); } catch { /* 切れた接続は close で片付く */ }
    }
  }

  async fetch(request) {
    if (request.headers.get('Upgrade') !== 'websocket') return new Response('WebSocket で接続してください', { status: 426 });
    const { 0: client, 1: server } = new WebSocketPair();
    this.ctx.acceptWebSocket(server);
    server.serializeAttachment({ name: 'ゲスト', hist: [] });
    const orns = this.sql.exec('SELECT id, kind, color, x, y, name FROM orn ORDER BY id').toArray();
    const online = this.sockets().length;
    server.send(JSON.stringify({ t: 'init', orns, total: this.total(), online, max: MAX_ORNAMENTS }));
    this.broadcast({ t: 'online', n: online }, server);
    return new Response(null, { status: 101, webSocket: client });
  }

  async webSocketMessage(ws, raw) {
    if (typeof raw !== 'string' || raw.length > 500) return;
    let m;
    try { m = JSON.parse(raw); } catch { return; }
    const me = ws.deserializeAttachment() || { name: 'ゲスト', hist: [] };

    if (m.t === 'hello') {
      me.name = cleanName(m.name);
      ws.serializeAttachment(me);
      return;
    }

    if (m.t === 'place') {
      const now = Date.now();
      me.hist = (me.hist || []).filter((t) => now - t < 60000);
      const last = me.hist[me.hist.length - 1] || 0;
      if (now - last < MIN_INTERVAL_MS || me.hist.length >= PER_MINUTE) {
        ws.send(JSON.stringify({ t: 'slow', cid: m.cid }));
        return;
      }
      const x = Math.round(Number(m.x)), y = Math.round(Number(m.y));
      const kind = KINDS.includes(m.kind) ? m.kind : null;
      const color = /^#[0-9a-f]{6}$/i.test(m.color || '') ? m.color.toLowerCase() : null;
      if (!kind || !color || !Number.isFinite(x) || !Number.isFinite(y) || !onTree(x, y)) {
        ws.send(JSON.stringify({ t: 'bad', cid: m.cid }));
        return;
      }
      me.hist.push(now);
      ws.serializeAttachment(me);

      const row = this.sql.exec(
        'INSERT INTO orn (kind, color, x, y, name, at) VALUES (?, ?, ?, ?, ?, ?) RETURNING id',
        kind, color, x, y, me.name, now,
      ).one();
      const total = this.total() + 1;
      this.sql.exec("INSERT INTO meta (k, v) VALUES ('total', ?) ON CONFLICT(k) DO UPDATE SET v = excluded.v", total);

      const old = this.sql.exec('SELECT id FROM orn ORDER BY id DESC LIMIT -1 OFFSET ?', MAX_ORNAMENTS).toArray().map((r) => r.id);
      if (old.length) this.sql.exec(`DELETE FROM orn WHERE id IN (${old.map(() => '?').join(',')})`, ...old);

      const o = { id: row.id, kind, color, x, y, name: me.name };
      this.broadcast({ t: 'add', o, total, cid: m.cid, from: m.from || '' });
      if (old.length) this.broadcast({ t: 'remove', ids: old });
      if (total % 50 === 0) this.broadcast({ t: 'milestone', total, name: me.name });
      return;
    }

    if (m.t === 'cheer') {
      // ツリーをタップして「わー！」：キラキラだけ全員に届く（保存しない）
      const now = Date.now();
      if (now - (me.cheerAt || 0) < 1500) return;
      me.cheerAt = now;
      ws.serializeAttachment(me);
      this.broadcast({ t: 'cheer', name: me.name });
    }
  }

  async webSocketClose(ws, code) {
    try { ws.close(code === 1005 ? 1000 : code, 'bye'); } catch { /* すでに閉じている */ }
    this.broadcast({ t: 'online', n: this.sockets().filter((w) => w !== ws).length });
  }
  async webSocketError(ws) {
    this.broadcast({ t: 'online', n: this.sockets().filter((w) => w !== ws).length });
  }
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname === '/ws') {
      // ほかのサイトに埋め込まれて勝手に飾られないように、同じサイトからの接続だけ受ける
      const origin = request.headers.get('Origin');
      if (origin && new URL(origin).host !== url.host) return new Response('forbidden', { status: 403 });
      const stub = env.TREE.get(env.TREE.idFromName('plaza'));
      return stub.fetch(request);
    }
    return env.ASSETS.fetch(request);
  },
};
