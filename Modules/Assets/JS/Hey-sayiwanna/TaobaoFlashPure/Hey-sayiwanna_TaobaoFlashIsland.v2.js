/*
 * Hey淘宝闪购！ 灵动岛 v2（模块 v36）
 * 作者：Hey-sayiwanna
 *
 * 官方配置里有一项 ios_app_widget_config。2026-10-22 起，12.10.31 以上的 App 拿到的
 * live_activity_entry_UEF_switch 是 1，App 收到「下单成功」就直接忽略，灵动岛和锁屏进度不出来；
 * 旧版本 App 拿到的那份是 0，其余六个值完全一样。
 * 这里按官方自己的更新流程，把值为 0 的那份给 App：
 *   1. 业务回包加一个 a-orange-dp 头，告诉 App 有一份只含这一项的增量清单
 *   2. App 来取清单和配置文件，都在本地返回，校验码按内容现算
 *   3. App 换上以后一天只补一次；官方更新别的配置照常进行，官方整份重下会盖掉这一项，盖掉了马上再给
 * 清单里的下载地址写的是 shopping.ele.me，不用多解密一个阿里公用域名。官方下一次更新之前，
 * App 取别的配置文件可能也会来这个地址，一律转回官方 CDN。
 */
var KEY = "HeyTBF_island", HOST = "shopping.ele.me", CDN = "dorangesource.alicdn.com", DAY = 86400000;
var IM = "im0be1f1a500000", NS = "ns0be1f1a5c0de4a0eb5a2202612300001.json";
var VER = "2120261230200000001", CHG = "3120261230200000001";

function md5(s) {
  function R(n, c) { return (n << c) | (n >>> (32 - c)); }
  var i, j, w = [], l = s.length, K = [], S = [7, 12, 17, 22, 5, 9, 14, 20, 4, 11, 16, 23, 6, 10, 15, 21];
  for (i = 0; i < 64; i++) K[i] = Math.floor(Math.abs(Math.sin(i + 1)) * 4294967296) | 0;
  var n = ((l + 8) >> 6) + 1;
  for (i = 0; i < n * 16; i++) w[i] = 0;
  for (i = 0; i < l; i++) w[i >> 2] |= (s.charCodeAt(i) & 255) << ((i % 4) * 8);
  w[l >> 2] |= 128 << ((l % 4) * 8);
  w[n * 16 - 2] = l * 8;
  var a = 1732584193, b = -271733879, c = -1732584194, d = 271733878;
  for (i = 0; i < w.length; i += 16) {
    var A = a, B = b, C = c, D = d;
    for (j = 0; j < 64; j++) {
      var f, g;
      if (j < 16) { f = (B & C) | (~B & D); g = j; }
      else if (j < 32) { f = (D & B) | (~D & C); g = (5 * j + 1) % 16; }
      else if (j < 48) { f = B ^ C ^ D; g = (3 * j + 5) % 16; }
      else { f = C ^ (B | ~D); g = (7 * j) % 16; }
      var t = D; D = C; C = B;
      B = (B + R((A + f + K[j] + w[i + g]) | 0, S[(j >> 4) * 4 + (j % 4)])) | 0;
      A = t;
    }
    a = (a + A) | 0; b = (b + B) | 0; c = (c + C) | 0; d = (d + D) | 0;
  }
  return [a, b, c, d].map(function (x) {
    var o = "";
    for (var k = 0; k < 4; k++) o += ("0" + ((x >>> (k * 8)) & 255).toString(16)).slice(-2);
    return o;
  }).join("");
}

// 版本号是 19 位数字，超过 JS 整数精度，按字符串加减 1
function step(v, d) {
  var a = v.split(""), i = a.length - 1;
  for (; i >= 0; i--) {
    var x = +a[i] + d;
    if (x >= 0 && x <= 9) { a[i] = x; break; }
    a[i] = d > 0 ? 0 : 9;
  }
  return a.join("");
}

function nsFile() {
  return JSON.stringify({
    appKey: "24894833", appVersion: "*",
    content: {
      live_activity_16_2_new_api: "0", live_activity_arrived_tolerant_seconds: "600", live_activity_enable: "1",
      live_activity_end_tolerant_seconds: "300", live_activity_entry_UEF_switch: "0", live_activity_entry_update_enable: "1",
      live_activity_u1u2_days_switch: "7"
    },
    createTime: "1798632000001", id: "7560bc15d1294bc5a26c6c4c8a3db6fe", loadLevel: "HIGH", name: "ios_app_widget_config",
    resourceId: NS, scenes: {}, type: "STANDARD", version: VER
  });
}

function indexFile(x1) {
  var m = md5(nsFile());
  return JSON.stringify({
    appIndexVersion: x1, appKey: "24894833", appVersion: "*", baseVersion: step(x1, -1), cdn: HOST, createTime: "1798632000001",
    id: md5(IM + x1),
    mergedNamespaces: [{
      appVersion: "*", candidates: [{ match: "app_ver>=12.10.31", md5: m, resourceId: NS, version: VER }],
      changeVersion: CHG, highLazy: 0, loadLevel: "HIGH", md5: m, name: "ios_app_widget_config", resourceId: NS, type: "STANDARD", version: VER
    }],
    protocol: "https", version: "16" + x1.slice(2), versionIndexVersion: "0"
  });
}

function head(h, n) { for (var k in h || {}) if (k.toLowerCase() === n) return String(h[k]); return ""; }
function plain(s) { try { return decodeURIComponent(s); } catch (_) { return s; } }
function save(v) { return $persistentStore.write(JSON.stringify(v), KEY) !== false; }
function read() {
  try { var v = JSON.parse($persistentStore.read(KEY) || "{}"); return v && typeof v === "object" ? v : {}; } catch (_) { return {}; }
}

// 只有 12.10.31 以上的 App 才被下发了 1，旧版本不用管
function newer(q) {
  var v = (q.match(/appVersion=([\d.]+)/) || ["", ""])[1].split("."), t = [12, 10, 31];
  for (var i = 0; i < 3; i++) { var a = +v[i] || 0; if (a !== t[i]) return a > t[i]; }
  return true;
}

// 记录 st：x 给 App 的版本号，t 什么时候给的，n 连着给了几次，ns 配置文件被取走的时间，acc App 报上来已经是这个版本，f 上次见到的官方整份清单
function onReply() {
  var q = plain(head($request.headers, "a-orange-dq")), m = q.match(/clientAppIndexVersion=(\d*)/);
  if (q.indexOf("appKey=24894833") < 0 || !m || !newer(q)) return $done({});
  var x = m[1], now = Date.now(), st = read(), h = $response.headers || {}, dp = plain(head(h, "a-orange-dp"));
  var gone = st.t ? now - st.t : -1;
  if (dp) {
    // 官方正好有更新，让官方先来。baseVersion=0 是整份重下，会盖掉这一项：清掉记录，下次再给（同一份只算一次；版本退回去了说明 App 重装过）
    var f = /baseVersion=0(?!\d)/.test(dp) ? (dp.match(/resourceId=([\w.-]+)/) || ["", "-"])[1] : "";
    if (f && (f !== st.f || (st.x && x < st.x && gone > 60000))) save({ f: f });
    return $done({});
  }
  if (!/^\d{19}$/.test(x)) return $done({});
  if (x === st.x) { if (!st.acc) { st.acc = now; save(st); } return $done({}); }
  var on = st.ns || st.acc, n = on ? 0 : st.n || 0;
  // 换上了：一天补一次。没换上：隔 5 秒再给，连着 3 次还不认就等一天
  if (gone >= 0 && gone < (on || (n && n % 3 === 0) ? DAY : 5000)) return $done({});
  var x1 = step(x, 1), out = {}, k;
  if (!save({ x: x1, t: now, n: n + 1, f: st.f })) return $done({});
  for (k in h) out[k] = h[k];
  out["a-orange-dp"] = encodeURIComponent("resourceId=" + IM + x1 + "-1.json&md5=" + md5(indexFile(x1)) + "&cdn=" + HOST + "&protocol=https&baseVersion=" + x);
  $done({ headers: out });
}

function reply(body, type) {
  $done({ response: { status: 200, headers: { "Content-Type": type || "application/json;charset=UTF-8", "Cache-Control": "no-store" }, body: body } });
}

function onFile(u) {
  var st = read(), m = u.match(/\/im0be1f1a500000(\d{19})-1\.json/);
  if (m) return reply(indexFile(m[1]));
  if (u.indexOf("/" + NS) > 0) { st.ns = Date.now(); save(st); return reply(nsFile()); }
  m = u.match(/^https?:\/\/shopping\.ele\.me\/(n[a-z][0-9a-f]{32}\.json)/);
  if (m) return $done({ response: { status: 302, headers: { Location: "https://" + CDN + "/" + m[1], "Cache-Control": "no-store" }, body: "" } });
  if (u.indexOf("/tbpure/island") > 0) {
    var t = st.ns || st.acc || st.t, d = new Date(t || 0), p = function (n) { return ("0" + n).slice(-2); };
    return reply("灵动岛配置：" + (st.ns || st.acc ? "App 已经换上" : t ? "给过了，App 还没换上" : "还没给，打开淘宝闪购首页等几秒再看") +
      (t ? "（" + p(d.getMonth() + 1) + "-" + p(d.getDate()) + " " + p(d.getHours()) + ":" + p(d.getMinutes()) + "）" : "") + "\n" + JSON.stringify(st), "text/plain;charset=UTF-8");
  }
  $done({});
}

(function () {
  try { if (typeof $response !== "undefined") onReply(); else onFile($request.url); } catch (_) { $done({}); }
})();
