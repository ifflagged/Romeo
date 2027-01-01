/*
 * Hey高德地图！v7（适配高德地图 17.06.0）
 *
 * 脚本 v8：我的页去掉活动横幅（CommonActivityCard，如「水豚噜噜全景地图 首发上线」）。
 * 脚本 v7：放行统一写 $done({})。Loon 里 $done() 不带参数会断开连接，没东西可改的接口会加载失败。
 * 脚本 v6：有的账号首页会多一排「设置家 / 设置单位」，是多收了一张出行预测卡，只留常去地点那张。
 * v5：修首页偶尔闪一下「探索本地」（美食 / 酒店 / 景点… 六个格子 +「网络不畅，请稍后重试」）。
 *   原因：从别的页面回到首页时，App 会单独刷新一次首页（ajx_refresh_type=2_4、back_home_qs=1），
 *   服务器有时只回一句 code 60001、没有任何卡片；我们又去掉了信息流，首页下面就空了，
 *   App 把空出来的地方换成自带的「探索本地」兜底画面，等下一次整页刷新（约 4 秒后）才消失。
 *   现在：每次正常的首页数据处理完存一份，碰到这种空的 60001 回应，就把上一份原样回给 App，首页保持不变。
 * v4：对照树先生（GitHub ishowshu/qx 的 amap-new.snippet）补漏：
 *   - 首页地图上的「足迹·探寻曾经留下的回忆」弹窗、推荐地点 / 个性推荐气泡、资产卡（main-page-aiqs 的 mapBizList）；
 *   - 首页顶部通知横幅里的投放广告（main-page-assets 里编号带 LBA 的消息，如「出行记录已生成！点击查看」），
 *     系统消息、路况、事故报警等照常；
 *   - 打车页弹窗、底部横幅、附近景点推荐（content_info 的 popup / banner / c3DiversionCard）；
 *   - 订单详情、搜索、导航路线页的几个纯推广接口在模块里本地回空（见模块 Map Local）。
 * v3：启动提速只改了订阅文件里的规则（见模块 [Rule]），脚本和 v2 相同（v3 未单独推送，并入 v4）。
 * v2：打车页「会员专属里程活动」（vip_exchange：每日签到得里程、限时秒杀、里程兑换）也去掉，只留 V6 尊享会员卡。
 * Surge / Egern / Loon / Quantumult X 通用
 *
 * 只处理下面几个接口，其余请求原样放行。导航、路线、搜索、打车下单、公交、定位、离线地图、探索页一律不碰。
 *
 * 1. 首页（ai.amap.com/v1/ai_rec/home_qs，推送流 text/event-stream，一条事件 = 首页一张卡）
 *    留：功能图标下面的「设置家 / 设置单位 / 常去地点」（NestCard）、导航接续卡（QSLocalCardContainer）。
 *    去：「帮我叫一辆空气清新的车」打车卡（C2TaxiBizContainer）、天气和「打车惊喜优惠券」双列卡、
 *        扫街榜 / 城市动态信息流（WaterfallContainer：double_feed / content_center_feed）；
 *        并去掉「下一页」标记，往下滑不再加载信息流。
 *    功能图标那几排在另一个接口（scene/recommend），不动。
 *
 * 2. 打车页
 *    promotion-web/resource/home：banner 只留 vip（V6 尊享会员），
 *      去掉 union（活动专区）、coupon（直减套餐）、ad（顺风车出行有礼等轮播横幅）、vip_exchange（会员专属里程活动，v2）。
 *    promotion-web/resource：「省钱套餐超值购」券包弹窗（popup_list）清空。
 *    boss/car/order/content_info：顶部「7.80 元购 4 张 5 元直减券」横条（skin）、下单前弹窗、权益卡置空；
 *      两排功能图标（金刚位 kingTool*）、安全提示、协议链接不动。
 *
 * 0. 开屏广告：splash_screen 固定回「没有开屏」（Surge 用 Map Local，Loon / QX 由本脚本在请求阶段回应）。
 *
 * 3. 我的页（shield/dsp/profile/index/nodefaasv3 的 cardList）
 *    去：达人任务（MineMemberRecommendTaskCard）、好友动态（UserCircleCard）、啾啾环游记等活动卡
 *       （PopularActivitiesCard）、水豚噜噜这类活动横幅（CommonActivityCard）、最底下信息流（ContentCenterFeedCard），以及排序在达人任务之后的所有卡。
 *    留：足迹、编辑资料、语音包 / 我的车、订单 · 收藏 · 待评价 · 钱包卡券这一排。
 */
const IS_QX = typeof $task !== "undefined";

// ---------- 1. 首页推送流 ----------
const DROP_CARD = { C2TaxiBizContainer: 1, WaterfallContainer: 1 };
const DROP_SUB = { c2_default: 1, double_feed: 1, content_center_feed: 1 };

function homeStream(text) {
  const blocks = text.split("\n\n");
  let changed = false;
  const kept = [];
  let seenSpot = false;
  for (const blk of blocks) {
    const lines = blk.split("\n");
    const di = lines.findIndex((l) => l.startsWith("data: "));
    if (di < 0) { kept.push(blk); continue; }
    let ev;
    try { ev = JSON.parse(lines[di].slice(6)); } catch (_) { kept.push(blk); continue; }
    if (!ev || typeof ev !== "object") { kept.push(blk); continue; }
    if (isFeedCard(ev.component)) { changed = true; continue; }
    // v6：有的账号会多收一张「去 xx · 42 公里 · 导航」的出行预测卡（也叫 NestCard），在 17.06 上会画成第二排「设置家 / 设置单位」，
    //     看着像重叠。只留带常去地点（freqSpot）的那一张，而且只留一张。
    const nest = nestKind(ev.component);
    if (nest === "other" || (nest === "spot" && seenSpot)) { changed = true; continue; }
    if (nest === "spot") seenSpot = true;
    if ("next_page_num" in ev) {
      delete ev.next_page_num;
      lines[di] = "data: " + JSON.stringify(ev);
      kept.push(lines.join("\n"));
      changed = true;
      continue;
    }
    kept.push(blk);
  }
  return changed ? kept.join("\n\n") : null;
}

// v5：回首页时偶尔拿到只有 code 60001、没有卡片的空回应 → 用上一份正常首页顶上
const HOME_CACHE_KEY = "HeyAmap_home_qs_last";
const HOME_CACHE_MAX_AGE = 12 * 3600 * 1000;
function storeRead(k) {
  try { return IS_QX ? $prefs.valueForKey(k) : $persistentStore.read(k); } catch (_) { return null; }
}
function storeWrite(v, k) {
  try { return IS_QX ? $prefs.setValueForKey(v, k) : $persistentStore.write(v, k); } catch (_) { return false; }
}
function homeHasCards(text) {
  return /"card_id"\s*:\s*"(?:NestCard|QSLocalCardContainer)"/.test(text) || /"NestCard"/.test(text);
}
function homeIsEmptyError(text) {
  return /"code"\s*:\s*"60001"/.test(text) && !homeHasCards(text) && text.length < 20000;
}
function homeRemember(text) {
  if (!homeHasCards(text)) return;
  storeWrite(JSON.stringify({ t: Date.now(), body: text }), HOME_CACHE_KEY);
}
function homeReplay() {
  const raw = storeRead(HOME_CACHE_KEY);
  if (!raw) return null;
  try {
    const o = JSON.parse(raw);
    if (!o || typeof o.body !== "string" || !o.t || Date.now() - o.t > HOME_CACHE_MAX_AGE) return null;
    return o.body;
  } catch (_) { return null; }
}

function nestKind(comp) {
  const mods = comp && comp.data && comp.data.data && comp.data.data.modules;
  if (!mods || typeof mods !== "object") return null;
  let nest = null;
  for (const k in mods) {
    const m = mods[k];
    if (!m || m.card_id !== "NestCard") continue;
    nest = /"freqSpot"|"scrollButton"/.test(JSON.stringify(m)) ? "spot" : "other";
    if (nest === "spot") return nest;
  }
  return nest;
}

function isFeedCard(comp) {
  if (!comp || typeof comp !== "object") return false;
  const d = comp.data;
  if (!d || typeof d !== "object") return false;
  if (DROP_SUB[d.sub_type] || DROP_SUB[d.module_type] || d.module_type === "qs_feeds") return true;
  const mods = d.data && d.data.modules;
  if (mods && typeof mods === "object") {
    for (const k in mods) {
      const m = mods[k];
      if (m && DROP_CARD[m.card_id]) return true;
    }
  }
  return false;
}

// ---------- 2. 打车页 ----------
const TAXI_KEEP_BANNER = { vip: 1 };

function taxiHome(j) {
  const b = j.data && j.data.banner && j.data.banner.data;
  if (!b || !Array.isArray(b.banner)) return false;
  const before = b.banner.length;
  b.banner = b.banner.filter((x) => x && TAXI_KEEP_BANNER[x.banner_type]);
  let changed = b.banner.length !== before;
  const cf = b.config;
  if (cf && typeof cf === "object") {
    for (const k of ["first", "second", "third"]) {
      if (!Array.isArray(cf[k])) continue;
      const v = cf[k].filter((t) => TAXI_KEEP_BANNER[t]);
      if (v.length !== cf[k].length) { cf[k] = v; changed = true; }
    }
  }
  return changed;
}

function taxiPopup(j) {
  const p = j.data && j.data.popup;
  if (!p || typeof p !== "object") return false;
  let changed = false;
  if (Array.isArray(p.popup_list) && p.popup_list.length) { p.popup_list = []; changed = true; }
  if (Array.isArray(p.dataList)) {
    for (const it of p.dataList) {
      const pr = it && it.protocol;
      if (pr && Array.isArray(pr.popup_list) && pr.popup_list.length) { pr.popup_list = []; changed = true; }
    }
  }
  return changed;
}

function taxiContent(j) {
  const L = j.data && j.data.lubanData;
  if (!L || typeof L !== "object") return false;
  let changed = false;
  for (const k of ["skin", "beforeOrderPopup", "benefitsCard"]) {
    if (k in L && L[k] != null) { L[k] = null; changed = true; }
  }
  // v4：打车页弹窗、底部横幅
  for (const k of ["popup", "banner"]) {
    const x = L[k];
    if (x && Array.isArray(x.dataList) && x.dataList.length) { x.dataList = []; changed = true; }
  }
  // v4：附近景点推荐
  const M = j.data.matrixData;
  const c3 = M && M.c3DiversionCard;
  if (c3 && Array.isArray(c3.dataList) && c3.dataList.length) { c3.dataList = []; changed = true; }
  return changed;
}

// ---------- 4. 首页地图图层和顶部通知（v4） ----------
const MAP_BIZ_DROP = { FootPrintNewCityDialog: 1, PoiRecommendVirtualCard: 1, PersonalRecommendVirtualCard: 1, UserAssetsVirtualCard: 1 };

function homeMapBiz(j) {
  const d = j.data;
  if (!d || !Array.isArray(d.mapBizList)) return false;
  const v = d.mapBizList.filter((x) => !(x && MAP_BIZ_DROP[x.dataKey]));
  if (v.length === d.mapBizList.length) return false;
  d.mapBizList = v;
  return true;
}

function homeNotice(j) {
  const p = j.data && j.data.pull3;
  if (!p || !Array.isArray(p.msgs)) return false;
  const v = p.msgs.filter((m) => !(m && (/:LBA:/.test(String(m.id || "")) || String(m.is_ad) === "1")));
  if (v.length === p.msgs.length) return false;
  p.msgs = v;
  return true;
}

// ---------- 3. 我的页 ----------
const MINE_DROP = /^(?:MineMemberRecommendTaskCard|UserCircleCard|PopularActivitiesCard|CommonActivityCard|ContentCenterFeedCard)/;

function minePage(j) {
  const list = j.data && j.data.cardList;
  if (!Array.isArray(list)) return false;
  // 达人任务的排序值：比它还靠后的卡一律去掉（以后服务器新加的活动卡也一样）
  let cut = null;
  for (const c of list) {
    if (c && /^MineMemberRecommendTaskCard/.test(c.dataType || c.dataKey || "") && typeof c.weight === "number") {
      cut = cut === null ? c.weight : Math.max(cut, c.weight);
    }
  }
  const v = list.filter((c) => {
    if (!c) return false;
    const t = String(c.dataType || "") + " " + String(c.dataKey || "");
    if (MINE_DROP.test(c.dataType || "") || MINE_DROP.test(c.dataKey || "")) return false;
    if (cut !== null && typeof c.weight === "number" && c.weight <= cut) return false;
    return !!t;
  });
  if (v.length === list.length) return false;
  j.data.cardList = v;
  return true;
}

// ---------- 入口 ----------
const SPLASH_NONE = '{"result":"false","code":"7","message":"Not found.","version":"1.0","data":{}}';

(() => {
  const pass = () => $done({});
  // 开屏广告（Loon / QX 请求阶段本地回应；Surge 用模块里的 Map Local，内容一样）：固定回「没有开屏」，和没投放时服务器回的一模一样
  if (typeof $response === "undefined" || !$response) {
    const u = ($request && $request.url) || "";
    if (!/\/ws\/valueadded\/alimama\/splash_screen/.test(u)) return pass();
    const headers = { "Content-Type": "application/json" };
    return IS_QX
      ? $done({ status: "HTTP/1.1 200 OK", headers, body: SPLASH_NONE })
      : $done({ response: { status: 200, headers, body: SPLASH_NONE } });
  }
  const url = ($request && $request.url) || "";
  const body = $response.body;
  if (typeof body !== "string" || !body) return pass();

  try {
    if (/\/v1\/ai_rec\/home_qs(?:\?|$)/.test(url)) {
      if (homeIsEmptyError(body)) {
        const last = homeReplay();
        return last ? $done({ body: last }) : pass();
      }
      const out = homeStream(body);
      homeRemember(out === null ? body : out);
      return out === null ? pass() : $done({ body: out });
    }

    let j;
    try { j = JSON.parse(body); } catch (_) { return pass(); }
    if (!j || typeof j !== "object") return pass();

    let changed = false;
    if (/\/ws\/promotion-web\/resource\/home(?:\?|$)/.test(url)) changed = taxiHome(j);
    else if (/\/ws\/promotion-web\/resource(?:\?|$)/.test(url)) changed = taxiPopup(j);
    else if (/\/ws\/boss\/car\/order\/content_info(?:\?|$)/.test(url)) changed = taxiContent(j);
    else if (/\/ws\/shield\/dsp\/profile\/index\/nodefaasv3(?:\?|$)/.test(url)) changed = minePage(j);
    else if (/\/ws\/faas\/amap-navigation\/main-page-aiqs(?:\?|$)/.test(url)) changed = homeMapBiz(j);
    else if (/\/ws\/faas\/amap-navigation\/main-page-assets(?:\?|$)/.test(url)) changed = homeNotice(j);
    return changed ? $done({ body: JSON.stringify(j) }) : pass();
  } catch (_) {
    return pass();
  }
})();
