/*
 * 小蚕霸王餐去广告与界面精简 v5（适配小蚕霸王餐 3.23.8）
 * Surge / Egern / Loon / Quantumult X 通用
 *
 * 小蚕所有接口都走 https://gw.xiaocantech.com/rpc，靠请求头 methodname 区分。
 * 只处理下面列出的方法，其余请求原样放行（第一行就返回，不解析 JSON）。
 *
 * v5：
 *   1. 修复关闭外部「广告平台拦截器」后出现独立 3 秒开屏广告的问题：补齐抓包漏网的
 *      pangolin-sdk-toutiao-b.com（穿山甲备用开屏）、tobidad.cn / etoolads.cn（ToBid/Sigmob
 *      聚合开屏配置）、gdt.qq.com（含 v3.gdt.qq.com）与 gdfp.gifshow.com。
 *   2. 优化冷启动与首页加载速度：收紧脚本 max-size=65536 让 120 KB 首页商家流零开销直通，
 *      拦截 7 个字节/穿山甲伴生配置与统计域名，风控与定位域名改直连。
 *
 * v4：
 *   1. 内置拦截小蚕接入的 16 家第三方广告 SDK（穿山甲、优量汇、倍孜、快手、Sigmob、百青藤、Ubix、
 *      Adbiding、Buluken、FancyAPI、Richmob、Gameley、1RTB、Adn-plus、HubCloud、章鱼移动等），
 *      根除不依赖外部「广告平台拦截器」时的开屏广告、摇一摇跳支付宝与各类插屏弹窗广告。
 *   2. 服务端程序化广告位开关（AdMobileService.MatchPlacement）直接置关闭（ad_open=0）。
 *   3. 新增去除：订单/首页促单 CPS 弹窗横幅（NudgeMarketingApiService.GetActivities / GetIndexTabActivity）、
 *      任务中心受邀弹窗（TaskCenterMobile.IsInvited）、待领元宝/签到浮层弹窗（ActivityTaskMobileService.WaitClaimedPoints）、
 *      诚信分提醒弹窗（SilkwormRiskMobile.HonestyPopup），以及 BatchMatchPlacement 新增的 DOUYIN_BANNER、NEW_AGREEMENT_SING_POPUP。
 *
 * v3：
 *   1. 首页「你有一单可免单 · 邀请 1 人即得抽免单资格」弹窗（SilkwormFreeOrderClient.UserBeenInvited）。
 *   2. 首页最底部「立即签到免费抽 1000 元京东 E 卡」横条（VipRightsService.UserSignInDays，会员页签到放行）。
 *
 * 开关（Surge 模块参数 / Loon 插件参数）：
 *   kk：去掉首页整块金刚区（默认开）；关掉则只留小蚕自家入口（挑战赛、红包雨、开红包、购物返现、爆品好价）
 */
const IS_QX = typeof $task !== "undefined";
const HEAD = "https://raw.githubusercontent.com/Hey-sayiwanna/Surge-Modules/main/Xiaocan/head.gif"; // 750x150 纯色 #ff1633
const HEAD_W = 750, HEAD_H = 150, HEAD_COLOR = "#ff1633";

function opts() {
  const o = { kk: 1 };
  const MAP = { kk: "kk", "去掉首页金刚区": "kk" };
  const put = (k, v) => {
    const key = MAP[k];
    if (!key || v === undefined || v === null) return;
    if (typeof v === "boolean") { o[key] = v ? 1 : 0; return; }
    const s = String(v).trim();
    if (!s || s.startsWith("{{{")) return;
    o[key] = (s === "true" || Number(s)) ? 1 : 0;
  };
  try {
    const POS = ["kk"]; // Loon 的 argument=[{kk}] 可能按顺序传成数组或字符串
    if (Array.isArray($argument)) {
      $argument.forEach((v, i) => put(POS[i], v));
    } else if (typeof $argument === "object" && $argument !== null) {
      for (const k of Object.keys($argument)) put(k, $argument[k]);
    } else if (typeof $argument === "string" && $argument && $argument.indexOf("=") < 0) {
      $argument.replace(/^\[|\]$/g, "").split(",").forEach((v, i) => put(POS[i], v.replace(/^["'\s]+|["'\s]+$/g, "")));
    } else if (typeof $argument === "string" && $argument) {
      for (const pair of $argument.split("&")) {
        const i = pair.indexOf("=");
        if (i <= 0) continue;
        let k = pair.slice(0, i).trim(), v = pair.slice(i + 1).trim();
        try { k = decodeURIComponent(k); v = decodeURIComponent(v); } catch (_) {}
        put(k, v);
      }
    }
  } catch (_) {}
  return o;
}

// 运营位：整组清空（value 置空数组，等于后台没配）
// 首页：底部横条、搜索框广告词 / 右侧图标、安心保障横条、资讯轮播、各种跳小程序横幅、贴纸角标、抖音横幅
// 新人：新人视频、新人三单、新人教程
// 我的：入驻横幅、悬浮窗、小游戏、电商返利、福利专区三块、快捷入口广告、左侧悬浮、SDK 广告位
// 会员：悬浮窗、进页弹窗、商业权益（外卖红包 / 抖音券 / 打车券）、各类横幅
// 弹窗：升级 / 运营 / 新弹窗 / 协议签署弹窗
const SLUG_DROP = new Set([
  "HOME_BOTTOM", "AGG_HOME_BOTTOM", "SEARCH_BG_WORD", "SEARCH_RIGHT",
  "SAFETY_GUARANTEE_NEW", "BESTSELLERS_TAG", "EVENT_TAG", "TD_THEME_STICKER", "KJ_THEME_STICKER",
  "MESSAGE_PLACE", "MESSAGE_PLACE_NEW", "BARGAIN_HOME_SEEDS", "MAIN_TO_DAODIAN_MINI", "MAIN_TO_TANDIAN_MINI",
  "HOME_KJBANNER_TO_MINI", "UP_FRIST_PAGE_GIF", "DOUYIN_BANNER",
  "NEW_USER_VIDEO", "NEW_USER_THREE_ORDER", "NEWUSER_GUIDE_ABTEST",
  "USERCENTER_BWC", "USERCENTER_TD", "USERCENTER_NOTICE", "USERCENTER_FLOATING_WINDOW", "USERCENTER_AD",
  "MY_BOTTOM", "GAME_ENTRANCE", "USER_BAIDU_CPS", "MEITUAN_PERSONALTIPS", "FULI_MODEL", "FULI_MODEL_TWO",
  "FULI_MODEL_THREE", "MYPAGE_SHORTCUTS", "MYPAGE_LEFT_FLOATING",
  "MEMBER_FLOATING_WINDOW", "MEMBER_CENTER_POPUP", "MEMBER_COMMERCIAL_BENEFIT", "BQT_BANNER_AD",
  "VIP_BANNER", "MEMBER_CUBEBANNER", "VIP_LIMIT_TIME",
  "UPGRADE_POPUP", "OPS_POPUP", "POPUP_NEW", "NEW_AGREEMENT_SING_POPUP"
]);
// 金刚区保留：跳小蚕自家活动页的（挑战赛、红包雨、开红包、购物返现、爆品好价）；美团 / 淘宝 / 京东 / 抖音等外链、拉群一律去掉
const OWN = /^https?:\/\/(?:[\w-]+\.)*(?:hzaiguojiang\.com|djtaoke\.cn|xiaocantech\.com|xinyifm\.cn)\//i;

function pj(s) { try { return typeof s === "string" ? JSON.parse(s) : s; } catch (_) { return null; } }

// 首页顶部皮肤：头图换成纯红底、高度只留定位和搜索框那一截，点了也不跳
function plainSkin(c) {
  const img = { name: "head.gif", url: HEAD, type: "image", id: 1, videoImg: "", width: HEAD_W, height: HEAD_H };
  const size = { width: HEAD_W, height: HEAD_H };
  const s = Object.assign({
    operational_theme: 1, hotspots: "1",
    redirection: 1, redirection1: 1, try_meituan_union: false, try_meituan_union1: false
  }, c || {});
  s.titlebar_color = HEAD_COLOR; s.mini_head_color = HEAD_COLOR; s.search_button_color = HEAD_COLOR;
  for (const k of ["app_head_image_d", "h5_head_image", "mini_head_image"]) {
    s[k] = HEAD; s[k + "_list"] = [img]; s[k + "_size"] = size;
  }
  s.app_newuser_videocover_list = []; s.video_url = "";
  for (const k of ["web_url", "web_url1", "app_web_url", "app_web_url1", "applet_web_url", "applet_web_url1",
    "wx_app_id", "wx_app_id1", "wx_gh_id", "wx_gh_id1", "app_app_id", "app_app_id1", "app_gh_id", "app_gh_id1",
    "applet_app_id", "applet_app_id1", "applet_gh_id", "applet_gh_id1"]) s[k] = "";
  for (const k of ["jump_type", "jump_type1", "app_jump_type", "app_jump_type1", "applet_jump_type", "applet_jump_type1",
    "activity_id", "activity_id1"]) s[k] = null;
  return s;
}

const H = {
  "PlacementMatchService.BatchMatchPlacement": (j, o) => {
    const rs = j.resources;
    if (!Array.isArray(rs)) return false;
    let ch = false;
    for (const r of rs) {
      if (!r || !Array.isArray(r.value)) continue;
      const s = r.resource_slug;
      if (s === "INTEGRATEHOME_THEMESKIN") {
        const first = r.value[0] || {};
        const c = pj(first.content);
        r.value = [Object.assign({ rank_id: 0, resource_id: r.resource_id || 0, placement_id: 0, ab_id: 0,
          resource_slug: s, need_report: false, tracing: "", report_actions: null }, first,
          { content: JSON.stringify(plainSkin(c)) })];
        ch = true; continue;
      }
      if (!r.value.length) continue;
      if (SLUG_DROP.has(s)) { r.value = []; ch = true; continue; }
      if (s === "HOME_TAB") {
        const v = r.value.filter((it) => { const c = pj(it && it.content); return !c || String(c.tab_type) === "1"; });
        if (v.length && v.length !== r.value.length) { r.value = v; ch = true; }
      } else if (s === "XC_JG") {
        if (o.kk) { r.value = []; ch = true; continue; }
        const v = r.value.filter((it) => {
          const c = pj(it && it.content);
          if (!c) return true;
          const u = String((String(c.redirection) === "2" ? c.app_web_url : c.web_url) || "").trim();
          return OWN.test(u) && !/groupqr/i.test(u);
        });
        if (v.length !== r.value.length) { r.value = v; ch = true; }
      } else if (s === "SIGNUP_AD_A") {
        for (const it of r.value) {
          const c = pj(it && it.content);
          if (c && c.native_ad_open !== 2) { c.native_ad_open = 2; it.content = JSON.stringify(c); ch = true; }
        }
      }
    }
    return ch;
  },

  // 服务端程序化广告位开关（开屏 / 信息流 / 插屏广告位直接关闭）
  "AdMobileService.MatchPlacement": (j) => {
    const d = j.data;
    if (!d || typeof d !== "object") return false;
    let ch = false;
    if (d.ad_open !== 0) { d.ad_open = 0; ch = true; }
    if (Array.isArray(d.ad_type) && d.ad_type.length) { d.ad_type = []; ch = true; }
    if (Array.isArray(d.ad_source) && d.ad_source.length) { d.ad_source = []; ch = true; }
    return ch;
  },

  // 订单页 / 首页促单 CPS 营销弹窗与横幅（美团水果等）
  "NudgeMarketingApiService.GetActivities": (j) => emptyList(j, "items"),
  "NudgeMarketingApiService.GetIndexTabActivity": (j) => {
    let ch = emptyList(j, "items");
    for (const k of ["item", "activity", "data"]) {
      if (j[k] != null) { j[k] = null; ch = true; }
    }
    return ch;
  },

  // 任务中心受邀弹窗
  "TaskCenterMobile.IsInvited": (j) => {
    let ch = false;
    for (const k of ["is_invited", "has_stock", "has_ongoing"]) {
      if (j[k] === true) { j[k] = false; ch = true; }
    }
    return ch;
  },

  // 待领元宝 / 每日签到浮层弹窗
  "ActivityTaskMobileService.WaitClaimedPoints": (j) => {
    const d = j.data;
    if (!d || typeof d !== "object") return false;
    let ch = false;
    if (d.unreceived_point) { d.unreceived_point = 0; ch = true; }
    if (d.task_detail != null) { d.task_detail = null; ch = true; }
    return ch;
  },

  // 诚信分提醒弹窗
  "SilkwormRiskMobile.HonestyPopup": (j) => {
    const d = j.data;
    if (!d || typeof d !== "object") return false;
    let ch = false;
    if (d.is_showed !== true) { d.is_showed = true; ch = true; }
    if (Array.isArray(d.warnings) && d.warnings.length) { d.warnings = []; ch = true; }
    return ch;
  },

  // 首页「你有一单可免单 · 邀请 1 人抽免单」弹窗、我的页「邀好友可免单」横条
  "SilkwormFreeOrderClient.UserBeenInvited": (j, o, hd) => {
    if (!/^XC;/i.test(header(hd, "user-agent"))) return false;
    let ch = false;
    if (j.is_invited === true) { j.is_invited = false; ch = true; }
    if (j.is_participate === true) { j.is_participate = false; ch = true; }
    return ch;
  },

  // 首页最底部「立即签到免费抽 1000 元京东 E 卡 · 去签到」横条；会员页签到（带 env 头）放行
  "VipRightsService.UserSignInDays": (j, o, hd) => {
    if (header(hd, "env") !== "" || j.is_today_signed !== false) return false;
    j.is_today_signed = true; return true;
  },

  // 首页右侧「可提现 · 抽免单 · 领取」悬浮窗
  "FusionService.GetHomeWidgets": (j) => emptyList(j, "widgets"),

  // 启动后的「勋章点亮」全屏动画弹窗（勋章墙照常能看）
  "SilkwormVipAchievements.GetBadgeOverview": (j) => {
    if (!("notice" in j) || j.notice == null) return false;
    delete j.notice; return true;
  },
  // 会员相关弹窗：标成「已经弹过」
  "SilkwormVipMobile.VipPopup": (j) => {
    if (!Array.isArray(j.list)) return false;
    let ch = false;
    for (const it of j.list) if (it && it.is_showed !== true) { it.is_showed = true; ch = true; }
    return ch;
  },
  "SilkwormVipMobile.RebornCouponPopup": (j) => {
    if (!j.data || j.data.is_showed === true) return false;
    j.data.is_showed = true; return true;
  },
  // 新人 / 开通会员 / 下单奖励弹窗
  "NewUserMobileService.IsShowActiveVipPopup": hideShow,
  "NewUserMobileService.IsShowOrderAwardPopup": hideShow,
  "NewUserMobileService.IsNewUserAndShowPopup": (j) => {
    let ch = hideShow(j);
    if (j.activity && j.activity.show === true) { j.activity.show = false; ch = true; }
    return ch;
  },
  "NewUserMobileService.NewMemberPopup": hideShow,
  // 挑战赛弹窗
  "ChallengeService.MAChallengePopUp": (j) => {
    const d = j.data;
    if (!d || (d.pop_up == null && d.vip_pop_up == null)) return false;
    d.pop_up = null; d.vip_pop_up = null; return true;
  },
  // 首页红包引导、红包雨弹窗、免费抽奖弹窗、首页新手引导
  "SilkwormShareSupportService.CheckActivityEligibility": (j) => {
    let ch = false;
    for (const k of ["show_red_packet_guide", "show_red_packet_rain_popup", "show_free_lottery_popup", "show_home_guide_v2"]) {
      if (j[k] === true) { j[k] = false; ch = true; }
    }
    return ch;
  },
  // 启动强制全屏页、庆祝动画、页面礼包、免费抽奖入口提示、App Store 评分弹窗
  "SilkwormMobileMarketingService.GetUserMarketingInfoV2": (j) => {
    let ch = false;
    const off = (obj, k) => { if (obj && obj[k] === true) { obj[k] = false; ch = true; } };
    off(j, "if_force_screen"); off(j, "if_celebrate"); off(j, "if_page_gift"); off(j, "show_vip_gift_tip");
    if (Array.isArray(j.user_force_screen_list) && j.user_force_screen_list.length) { j.user_force_screen_list = null; ch = true; }
    if (j.show_free_lottery) off(j.show_free_lottery, "if_show");
    if (j.user_marketing) { off(j.user_marketing, "if_in_app_review"); off(j.user_marketing, "if_show_course"); off(j.user_marketing, "if_order_show_course"); }
    return ch;
  },
  // 首页「xx 获得全额返」滚动条、会员页各种「xx 刚领了红包」滚动条
  "NewUserMobileService.GetFullRewardBanner": (j) => emptyList(j, "users"),
  "SilkwormFreeOrderClient.RollingInfo": (j) => emptyList(j, "list"),
  "VipRightsService.TencentVipUsersBanner": (j) => emptyList(j, "users"),
  "VipRightsService.SignInUsersBanner": (j) => emptyList(j, "users"),
  "VipRightsService.FreeOrderUsersBanner": (j) => emptyList(j, "users")
};

function hideShow(j) {
  let ch = false;
  for (const k of ["show", "target_show"]) if (j[k] === true) { j[k] = false; ch = true; }
  return ch;
}
function emptyList(j, k) {
  if (!Array.isArray(j[k]) || !j[k].length) return false;
  j[k] = []; return true;
}
function header(hd, name) {
  if (!hd) return "";
  if (hd[name] !== undefined) return String(hd[name]);
  const low = name.toLowerCase();
  for (const k in hd) if (k.toLowerCase() === low) return String(hd[k]);
  return "";
}
function b64urlDecode(s) {
  const A = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";
  s = s.replace(/-/g, "+").replace(/_/g, "/").replace(/=+$/, "");
  let out = "", buf = 0, bits = 0;
  for (let i = 0; i < s.length; i++) {
    const v = A.indexOf(s[i]);
    if (v < 0) continue;
    buf = (buf << 6) | v; bits += 6;
    if (bits >= 8) { bits -= 8; out += String.fromCharCode((buf >> bits) & 0xff); }
  }
  return out;
}
// 令牌（x-sivir，JWT）里有用户 ID 且没过期
function tokenAlive(hd) {
  const t = header(hd, "x-sivir");
  const p = t.split(".");
  if (p.length !== 3) return false;
  try {
    const j = JSON.parse(b64urlDecode(p[1]));
    return Number(j.UserId) > 0 && Number(j.exp) * 1000 > Date.now();
  } catch (_) { return false; }
}

(() => {
  const pass = () => (IS_QX ? $done({}) : $done());
  if (typeof $response === "undefined" || !$response) return pass();

  const hd = ($request && $request.headers) || {};
  const method = header(hd, "methodname");
  const status = Number($response.status || $response.statusCode || String($response.status || "").replace(/^\S+\s+(\d+).*$/, "$1") || 0);

  // 冷启动掉登录：用户 ID 还没读出来（x-vayne=0）就发了请求、被 401，令牌其实有效 → 换成正常空结果
  if (status === 401 && header(hd, "x-vayne") === "0" && tokenAlive(hd)) {
    const body = method === "NewUserMobileService.IsNewUserAndShowPopup"
      ? '{"status":{"code":0},"activity":{"show":false,"users":null,"is_new_user":false,"source":0}}'
      : '{"status":{"code":0}}';
    const headers = {};
    const src = $response.headers || {};
    for (const k in src) if (!/^(content-length|content-encoding|transfer-encoding)$/i.test(k)) headers[k] = src[k];
    headers["Content-Type"] = "application/json";
    return $done({ status: IS_QX ? "HTTP/1.1 200 OK" : 200, headers, body });
  }

  const fn = H[method];
  if (!fn || typeof $response.body !== "string" || !$response.body) return pass();

  let j;
  try { j = JSON.parse($response.body); } catch (_) { return pass(); }
  if (!j || typeof j !== "object") return pass();
  let changed = false;
  try { changed = fn(j, opts(), hd) === true; } catch (_) { changed = false; }
  return changed ? $done({ body: JSON.stringify(j) }) : pass();
})();
