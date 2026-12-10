function b64dec(s) {
  var c = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";
  var out = [], buf = 0, bits = 0;
  for (var i = 0; i < s.length; i++) {
    var ch = s.charAt(i);
    if (ch === "=") break;
    var v = c.indexOf(ch);
    if (v < 0) continue;
    buf = (buf << 6) | v;
    bits += 6;
    if (bits >= 8) { bits -= 8; out.push((buf >> bits) & 0xff); }
  }
  return out;
}

function b64enc(bytes) {
  var c = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";
  var out = "";
  for (var i = 0; i < bytes.length; i += 3) {
    var b0 = bytes[i];
    var b1 = i + 1 < bytes.length ? bytes[i + 1] : 0;
    var b2 = i + 2 < bytes.length ? bytes[i + 2] : 0;
    out += c.charAt(b0 >> 2);
    out += c.charAt(((b0 & 3) << 4) | (b1 >> 4));
    out += i + 1 < bytes.length ? c.charAt(((b1 & 15) << 2) | (b2 >> 6)) : "=";
    out += i + 2 < bytes.length ? c.charAt(b2 & 63) : "=";
  }
  return out;
}

function toStr(a) {
  var s = "";
  for (var i = 0; i < a.length; i++) s += String.fromCharCode(a[i]);
  try { return decodeURIComponent(escape(s)); } catch (e) { return s; }
}

function bodyToString(b) {
  if (b === null || b === undefined) return "";
  if (typeof b === "string") return b.replace(/^\s+|\s+$/g, "");
  if (typeof b === "object" && typeof b.length === "number") {
    var a = [];
    for (var i = 0; i < b.length; i++) a.push(b[i] & 0xff);
    return toStr(a).replace(/^\s+|\s+$/g, "");
  }
  return String(b);
}

var BLOCK_TITLES = [
  "神店榜", "TopPicks", "Top Picks", "淘金币", "飞猪旅行", "物流中心",
  "看短剧", "AI陪你逛", "Bonus", "短剧", "淘宝秒杀", "淘宝直播",
  "大牌补贴", "淘工厂", "芭芭农场"
];

var BLOCK_IMG_IDS = ["O1CN01XiFCojoDqHJ2ulb4"];

function titleOf(el) {
  try {
    if (el.smartContent && typeof el.smartContent === "object" && typeof el.smartContent.title === "string") return el.smartContent.title;
    if (typeof el.title === "string") return el.title;
    if (el["0"] && typeof el["0"] === "object" && typeof el["0"].title === "string") return el["0"].title;
  } catch (e) {}
  return "";
}

function shouldDrop(el) {
  var t = titleOf(el);
  if (t && BLOCK_TITLES.indexOf(t) >= 0) return true;
  try {
    var s = JSON.stringify(el);
    if (s.length > 80000) return false;
    for (var i = 0; i < BLOCK_IMG_IDS.length; i++) {
      if (s.indexOf(BLOCK_IMG_IDS[i]) >= 0) return true;
    }
  } catch (e) {}
  return false;
}

function trim(root) {
  var removed = 0;
  (function walk(o, depth) {
    if (!o || typeof o !== "object" || depth > 12) return;
    if (Array.isArray(o)) {
      for (var i = o.length - 1; i >= 0; i--) {
        var el = o[i];
        if (el && typeof el === "object" && shouldDrop(el)) { o.splice(i, 1); removed++; continue; }
        walk(el, depth + 1);
      }
      return;
    }
    for (var k in o) walk(o[k], depth + 1);
  })(root, 0);
  return removed;
}

var url = $request.url;
var raw = bodyToString($response.body);
var layers = 0;
var text = raw;

while (layers < 3 && text.charAt(0) !== "{") {
  var next = toStr(b64dec(text));
  if (!next || next === text) break;
  text = next;
  layers++;
}

var j;
try {
  j = JSON.parse(text);
} catch (e) {
  $done({});
  throw new Error("parse");
}

var n = trim(j);

console.log("TAOBAO_TRIM removed=" + n + " url=" + url.slice(0, 60));

var outStr = JSON.stringify(j);
for (var L = 0; L < layers; L++) {
  var arr = [];
  for (var i = 0; i < outStr.length; i++) arr.push(outStr.charCodeAt(i) & 0xff);
  outStr = b64enc(arr);
}

$done({ body: outStr });
