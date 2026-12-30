// 2026-12-23 02:55
// 上游 xingjiu29 TaobaoBadge.js 原文: 去底栏视频 tab 角标/推广封面/直播动画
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

var d = j.data;
if (d && typeof d === "object") {
  // Hard-reset the video/drama tab icon. Use explicit empty values instead of
  // delete: some Taobao builds treat a missing field as "keep the cached icon",
  // while an empty value tells them to drop the promotional cover.
  d.picUrl = "";
  d.iconStreams = "[]";
  d.topRight = {};
  d.recReason = "";
  d.recReasonPic = "";
  d.displayVideoIcon = "false";
  d.liveAnimation = "false";
  d.live = "false";
  d.admissibleTriggers = [];
  if (Object.prototype.toString.call(d.topTabConfigs) === "[object Array]") {
    for (var ti = 0; ti < d.topTabConfigs.length; ti++) {
      var tab = d.topTabConfigs[ti];
      if (tab && tab.options && tab.options.badge) tab.options.badge = {};
    }
  }
}

var outStr = JSON.stringify(j);
for (var L = 0; L < layers; L++) {
  var arr = [];
  for (var i = 0; i < outStr.length; i++) arr.push(outStr.charCodeAt(i) & 0xff);
  outStr = b64enc(arr);
}

$done({ body: outStr });
