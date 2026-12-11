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

function isIntlSection(sec) {
  var t = "";
  try { t = String((sec && sec.template && sec.template.name) || "").toLowerCase(); } catch (e) {}
  return t.indexOf("homeintl") >= 0 || t.indexOf("_intl") >= 0;
}

function hdrValue(name) {
  var h = ($request && $request.headers) || {};
  for (var k in h) {
    if (String(k).toLowerCase() === name) return String(h[k] || "");
  }
  return "";
}

var REGION = hdrValue("x-region-channel").toUpperCase();
var I18N = hdrValue("x-app-i18n").toUpperCase();
var SITE_KNOWN = REGION.length > 0 || I18N.length > 0;
var IS_GLOBAL_SITE = !SITE_KNOWN || REGION.indexOf("GLOBAL") >= 0 || I18N.indexOf("GLOBAL") >= 0;

function clearWords(node, depth) {
  if (!node || typeof node !== "object" || depth > 14) return 0;
  var n = 0;
  if (Array.isArray(node)) {
    for (var i = 0; i < node.length; i++) n += clearWords(node[i], depth + 1);
    return n;
  }
  for (var k in node) {
    var v = node[k];
    var lk = k.toLowerCase();
    if (typeof v === "string") {
      if (lk === "searchtext" || lk === "displaytext") {
        if (v.length > 0) { node[k] = ""; n++; }
      }
    } else if (v && typeof v === "object") {
      n += clearWords(v, depth + 1);
    }
  }
  return n;
}

function cleanSearchBar(sec) {
  var sub = sec && sec.subSection;
  if (!sub || typeof sub !== "object") return 0;
  var n = 0;

  var tb = sub.tabBar;
  if (tb && tb.item && typeof tb.item === "object" && !Array.isArray(tb.item)) {
    var keys = Object.keys(tb.item).sort(function (a, b) { return Number(a) - Number(b); });
    var kept = [];
    for (var i = 0; i < keys.length; i++) {
      var it = tb.item[keys[i]];
      var c = (it && it.content) || {};
      var title = String(c.title || c.selectTitle || "");
      var biz = String(c.bizCode || "").toLowerCase();
      if (title.indexOf("推荐") >= 0 || title.indexOf("关注") >= 0 ||
          biz.indexOf("tuijian") >= 0 || biz.indexOf("subscribe") >= 0) {
        kept.push(it);
      } else {
        n++;
      }
    }
    if (n > 0) {
      var m = {};
      for (var j = 0; j < kept.length; j++) m[String(j)] = kept[j];
      tb.item = m;
    }
  }

  var boxes = [];
  if (sub.intl_tuijian && sub.intl_tuijian.subSection && sub.intl_tuijian.subSection.searchBox) {
    boxes.push(sub.intl_tuijian.subSection.searchBox);
  }
  for (var k in sub) {
    if (k === "tabBar") continue;
    var node = sub[k];
    if (node && typeof node === "object" && node.subSection && node.subSection.searchBox) {
      boxes.push(node.subSection.searchBox);
    }
  }
  for (var q = 0; q < boxes.length; q++) n += clearWords(boxes[q], 0);

  return n;
}

function trimHome(root) {
  if (!IS_GLOBAL_SITE) return 0;
  var conts = root && root.data && root.data.containers;
  if (!conts || typeof conts !== "object") return 0;
  var n = 0;
  for (var ck in conts) {
    var c = conts[ck];
    if (!c || typeof c !== "object") continue;
    for (var bi = 0; bi < 2; bi++) {
      var b = c[bi === 0 ? "base" : "delta"];
      if (!b || typeof b !== "object" || !Array.isArray(b.sections)) continue;
      var secs = b.sections;
      var next = [];
      for (var i = 0; i < secs.length; i++) {
        var sec = secs[i];
        if (!sec || typeof sec !== "object") { next.push(sec); continue; }
        var bc = String(sec.sectionBizCode || "").toLowerCase();
        var intl = isIntlSection(sec);
        if (intl && (bc === "bigsales" || bc.indexOf("bigsales") === 0)) { n++; continue; }
        if (intl && (bc === "newbox" || bc.indexOf("newbox") === 0)) { n++; continue; }
        if (intl && (bc.indexOf("icon_convert_slide") === 0 || bc.indexOf("icon_slider") >= 0 || bc.indexOf("slider_icons") >= 0)) { n++; continue; }
        if (intl && (bc === "dxsearchbar" || bc.indexOf("searchbar") >= 0)) n += cleanSearchBar(sec);
        next.push(sec);
      }
      if (next.length !== secs.length) b.sections = next;
    }
  }
  return n;
}

var MINE_DROP_PREFIX = ["promotioncardmodule", "appmodule"];

function stripStructure(structure, names) {
  var set = {};
  for (var i = 0; i < names.length; i++) set[names[i]] = 1;
  for (var k in structure) {
    var v = structure[k];
    if (!Array.isArray(v)) continue;
    var next = [];
    for (var j = 0; j < v.length; j++) {
      if (typeof v[j] === "string" && set[v[j]]) continue;
      next.push(v[j]);
    }
    structure[k] = next;
  }
}

function trimMine(root) {
  if (!IS_GLOBAL_SITE) return 0;
  var d = root && root.data;
  if (!d || typeof d !== "object") return 0;
  var n = 0;
  var removed = [];
  var maps = [];
  if (d.data && typeof d.data === "object") maps.push(d.data);
  if (d.hierarchyData && typeof d.hierarchyData === "object") maps.push(d.hierarchyData);
  for (var mi = 0; mi < maps.length; mi++) {
    var mp = maps[mi];
    for (var k in mp) {
      var lk = k.toLowerCase();
      var hit = false;
      for (var pi = 0; pi < MINE_DROP_PREFIX.length; pi++) {
        if (lk.indexOf(MINE_DROP_PREFIX[pi]) === 0) { hit = true; break; }
      }
      if (!hit) continue;
      delete mp[k];
      removed.push(k);
      n++;
    }
  }
  if (removed.length > 0 && d.hierarchy && d.hierarchy.structure && typeof d.hierarchy.structure === "object") {
    stripStructure(d.hierarchy.structure, removed);
  }
  return n;
}

function strToBytes(s) {
  var a = [];
  try {
    var e = unescape(encodeURIComponent(s));
    for (var i = 0; i < e.length; i++) a.push(e.charCodeAt(i) & 0xff);
  } catch (err) {
    for (var j = 0; j < s.length; j++) a.push(s.charCodeAt(j) & 0xff);
  }
  return a;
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

var j = null;
try { j = JSON.parse(text); } catch (e) { j = null; }

if (!j || typeof j !== "object") {
  $done({});
} else {
  var n = trim(j);
  var n2 = 0;
  try { n2 = trimHome(j) + trimMine(j); } catch (e2) {}

  console.log("TAOBAO_TRIM removed=" + n + "+" + n2 + " url=" + url.slice(0, 60));

  var outStr = JSON.stringify(j);
  for (var L = 0; L < layers; L++) {
    outStr = b64enc(strToBytes(outStr));
  }
  $done({ body: outStr });
}
