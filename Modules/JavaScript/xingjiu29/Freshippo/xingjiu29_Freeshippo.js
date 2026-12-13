var url = $request.url;
var body = $response.body || "";
var text = typeof body === "string" ? body : "";

function toBool(v, def) {
  if (v === undefined || v === null || v === "") return def;
  if (typeof v === "boolean") return v;
  var s = String(v).toLowerCase().trim();
  return s === "true" || s === "1" || s === "yes" || s === "on";
}

function getArg(name, def) {
  try {
    if (typeof $argument === "undefined" || $argument === null) return def;
    if (Array.isArray($argument)) {
      for (var i = 0; i < $argument.length; i++) {
        var item = $argument[i];
        if (item && typeof item === "object" && name in item) {
          return toBool(item[name], def);
        }
        if (typeof item === "string") {
          var am = item.match(new RegExp('"' + name + '"\\s*:\\s*"?([^",}]+)"?'));
          if (am) return toBool(am[1], def);
        }
      }
      return def;
    }
    if (typeof $argument === "object" && name in $argument) {
      return toBool($argument[name], def);
    }
    if (typeof $argument === "string") {
      var m = $argument.match(new RegExp('"' + name + '"\\s*:\\s*"?([^",}]+)"?'));
      if (m) return toBool(m[1], def);
    }
  } catch (e) {}
  return def;
}

var hideMemberCard = getArg("mine_hide_member_card", true);
var hideToolbar = getArg("mine_hide_toolbar", true);

var j;
try {
  j = JSON.parse(text);
} catch (e) {
  $done({});
  throw new Error("parse");
}

var BLOCK_TITLES = [
  "新人商品2023",
  "新人三单券2023",
  "搜索底纹",
  "文字搜索发现",
  "搜索热榜",
  "互动专区1",
  "三排圈",
  "一拖四",
  "广告",
  "推广"
];
if (hideMemberCard) BLOCK_TITLES.push("会员中心入口");
if (hideToolbar) BLOCK_TITLES.push("常用工具栏");

var BLOCK_INNER = ["双12", "今日疯抢", "轻松下厨房"];
var SPLASH_BIZ = ["poweron_ad", "powerOnAd", "startup", "explosion_screen"];
var AD_FEED_TYPES = ["3"];

var removed = 0;
var handled = false;

function matchAny(t, list) {
  if (typeof t !== "string") return false;
  for (var i = 0; i < list.length; i++) {
    if (t.indexOf(list[i]) >= 0) return true;
  }
  return false;
}

function isAdFeedScene(sc) {
  try {
    var cs = sc.content;
    if (!Array.isArray(cs)) return false;
    for (var i = 0; i < cs.length; i++) {
      var t = String(cs[i].feedStreamType || "");
      if (matchAny(t, AD_FEED_TYPES)) return true;
    }
  } catch (e) {}
  return false;
}

function innerHit(o) {
  try {
    var s = JSON.stringify(o);
    if (s.length > 60000) return false;
    return matchAny(s, BLOCK_INNER);
  } catch (e) {}
  return false;
}

function dropFromArray(arr) {
  var n = 0;
  for (var i = arr.length - 1; i >= 0; i--) {
    var el = arr[i];
    if (!el || typeof el !== "object") continue;
    if (matchAny(el.title, BLOCK_TITLES) || (el.title && matchAny(String(el.title), BLOCK_INNER))) {
      arr.splice(i, 1);
      n++;
      continue;
    }
    if (el.bizCode === "bottom_feed_stream" && isAdFeedScene(el)) {
      arr.splice(i, 1);
      n++;
      continue;
    }
    if (Array.isArray(el.subScenes)) {
      for (var k = el.subScenes.length - 1; k >= 0; k--) {
        if (innerHit(el.subScenes[k])) {
          el.subScenes.splice(k, 1);
          n++;
        }
      }
    }
  }
  return n;
}

if (url.indexOf("querysinglepage") >= 0) {
  var scenes = (j.data || {}).scenes;
  if (Array.isArray(scenes)) {
    for (var s = scenes.length - 1; s >= 0; s--) {
      var code = "";
      try {
        code = String(scenes[s].bizCode || "");
      } catch (e) {}
      if (matchAny(code, SPLASH_BIZ)) {
        scenes.splice(s, 1);
        removed++;
      }
    }
  }
  handled = true;
  console.log("HEMA_SPLASH removed=" + removed);
}

if (!handled && url.indexOf("querytabfeedstream") >= 0) {
  var pageName = "";
  try {
    pageName = String((j.data || {}).pageName || "");
  } catch (e) {}
  if ((pageName.indexOf("购物车") >= 0 || pageName.indexOf("我的") >= 0) && Array.isArray((j.data || {}).scenes)) {
    removed = j.data.scenes.length;
    j.data.scenes = [];
    handled = true;
    console.log("HEMA_FEED cleared=" + pageName + "|" + removed);
  }
}

if (!handled && url.indexOf("querynoshopbanner") >= 0) {
  try {
    if (j.data && j.data.model && Array.isArray(j.data.model.banners)) {
      removed = j.data.model.banners.length;
      j.data.model.banners = [];
      j.data.empty = "true";
      j.data.successAndHasData = "false";
    }
  } catch (e) {}
  handled = true;
  console.log("HEMA_NOSHOP removed=" + removed);
}

if (!handled && url.indexOf("querychannelfeedstream") >= 0) {
  try {
    if (j.data && Array.isArray(j.data.scenes)) {
      removed = j.data.scenes.length;
      j.data.scenes = [];
    }
  } catch (e) {}
  handled = true;
  console.log("HEMA_CHANNEL_FEED cleared=" + removed);
}

if (!handled) {
  (function walk(o, depth) {
    if (!o || typeof o !== "object" || depth > 10) return;
    if (Array.isArray(o)) {
      removed += dropFromArray(o);
      for (var i = 0; i < o.length; i++) walk(o[i], depth + 1);
      return;
    }
    for (var key in o) walk(o[key], depth + 1);
  })(j, 0);
  console.log("HEMA_REMOVE removed=" + removed + " url=" + url.slice(0, 50));
}

$done({ body: JSON.stringify(j) });
