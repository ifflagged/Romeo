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
function utf8dec(bytes) {
  var s = "";
  for (var i = 0; i < bytes.length; i++) s += String.fromCharCode(bytes[i]);
  try { return decodeURIComponent(escape(s)); } catch (e) { return s; }
}
function utf8enc(str) {
  var s = unescape(encodeURIComponent(str));
  var a = [];
  for (var i = 0; i < s.length; i++) a.push(s.charCodeAt(i));
  return a;
}
var BLOCK = [
  "飞猪榜单", "演出赛事", "演出·赛事", "猜你喜欢", "爆款直播",
  "天天特惠", "特价机票", "特价酒店", "品牌闪促", "热门旅行攻略",
  "跨年住好房", "飞猪新人大专区", "新人专区", "超值福利", "目的地大赏"
];
function hasBlockWord(o) {
  var s = JSON.stringify(o);
  if (!s) return false;
  for (var i = 0; i < BLOCK.length; i++) {
    if (s.indexOf(BLOCK[i]) >= 0) return true;
  }
  return false;
}
function pruneDsl(j) {
  var data = j.data || {};
  var map = data.data;
  var removed = [];
  if (map && typeof map === "object" && !Array.isArray(map)) {
    Object.keys(map).forEach(function (k) {
      if (/guess_you_like|guessyoulike|guess_item/i.test(k) || hasBlockWord(map[k])) {
        delete map[k];
        removed.push(k);
      }
    });
  }
  if (removed.length && data.hierarchy && data.hierarchy.structure) {
    var st = data.hierarchy.structure;
    Object.keys(st).forEach(function (k) {
      if (Array.isArray(st[k])) {
        st[k] = st[k].filter(function (id) { return removed.indexOf(id) < 0; });
      }
      if (removed.indexOf(k) >= 0) delete st[k];
    });
  }
  if (removed.length && data.dataSourceResult) {
    Object.keys(data.dataSourceResult).forEach(function (k) {
      if (hasBlockWord(data.dataSourceResult[k])) delete data.dataSourceResult[k];
    });
  }
  return j;
}
function removeByTitle(root, target) {
  (function walk(o) {
    if (!o || typeof o !== "object") return;
    if (Array.isArray(o)) {
      for (var i = o.length - 1; i >= 0; i--) {
        var el = o[i];
        if (el && typeof el === "object" && el.title === target) o.splice(i, 1);
        else walk(el);
      }
      return;
    }
    Object.keys(o).forEach(function (k) { walk(o[k]); });
  })(root);
  return root;
}
function bodyToString(bodyRaw) {
  if (bodyRaw === null || bodyRaw === undefined) return "";
  if (typeof bodyRaw === "string") return bodyRaw.replace(/^\s+|\s+$/g, "");
  if (typeof bodyRaw === "object") {
    if (typeof bodyRaw.length === "number") {
      var bytes = [];
      for (var i = 0; i < bodyRaw.length; i++) bytes.push(bodyRaw[i] & 0xff);
      return utf8dec(bytes).replace(/^\s+|\s+$/g, "");
    }
    try { return JSON.stringify(bodyRaw); } catch (e) { return ""; }
  }
  return String(bodyRaw);
}
var url = $request.url;
var raw = bodyToString($response.body);
var text = raw;
if (text.charAt(0) !== "{" && text.charAt(0) !== "[") {
  text = utf8dec(b64dec(text));
}
var j;
try {
  j = JSON.parse(text);
} catch (e) {
  $done({});
  throw new Error("parse");
}
if (/availablesplashstrategies/.test(url)) {
  j.data = { ctx: { strategyMessages: [] } };
  j.ret = ["SUCCESS::调用成功"];
}
if (/mtop\.trip\.badge\.query/.test(url)) {
  if (j.data && j.data.badgeDTOList) j.data.badgeDTOList = [];
}
if (/mtop\.trip\.search\.hotword\.rax/.test(url)) {
  j.data = [];
}
if (/thirdscreen\.get/.test(url) && j.data) {
  removeByTitle(j.data, "看了又看");
}
if (/ssif\.pattern\.home|guide\.pattern\.route/.test(url) && j.data) {
  pruneDsl(j);
}
$done({ body: b64enc(utf8enc(JSON.stringify(j))) });
