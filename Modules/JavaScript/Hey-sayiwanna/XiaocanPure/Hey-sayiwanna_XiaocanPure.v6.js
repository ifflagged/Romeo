/*
 * 小蚕霸王餐去广告与界面精简 v6（适配小蚕霸王餐 3.23.8）
 * Surge / Egern / Loon / Quantumult X 通用
 *
 * 小蚕所有接口都走 https://gw.xiaocantech.com/rpc，靠请求头 methodname 区分。
 * 只处理下面列出的方法，其余请求原样放行（第一行就返回，不解析 JSON）。
 *
 * v6：
 *   1. 新增「金刚区保留」（jg）参数：关闭「去掉首页金刚区」时，可自由填写顶部保留哪些入口
 *      （如「美团红包/淘宝红包/京东红包」，支持按填写顺序排列；「淘宝红包」自动对应小蚕里的「闪购红包」）。
 *   2. 优化开屏进入速度：彻底清空 AdMobileService.MatchPlacement 缓存槽位 ID（ios_slot_id 等置空），
 *      模块/插件层全量 REJECT-NO-DROP 秒拒漏网竞价与素材域名（open.e.kuaishou.cn、adkwai、ad-scope、
 *      1rtb.com、ugdtimg、zxid、tdid 等），避免普通 REJECT 升级成 REJECT-DROP 导致瀑布流干等超时；
 *      同时把 Surge 脚本 max-size 调至 256 KB，修复约 78 KB 的首页 BatchMatchPlacement 原始响应被跳过的问题。
 *
 * 开关（Surge 模块参数 / Loon 插件参数）：
 *   kk（去掉首页金刚区）：1=整块去掉（默认），0=按 jg 参数显示顶部图标
 *   jg（金刚区保留）：当 kk=0 时生效，用 / 或 、 分隔想留下的图标名（默认「美团红包/淘宝红包/京东红包」）
 */
const IS_QX = typeof $task !== "undefined";
const HEAD = "https://raw.githubusercontent.com/Hey-sayiwanna/Surge-Modules/main/Xiaocan/head.gif"; // 750x150 纯色 #ff1633
const HEAD_W = 750, HEAD_H = 150, HEAD_COLOR = "#ff1633";
const DEFAULT_JG = "美团红包/淘宝红包/京东红包";

function opts() {
  const o = { kk: 1, jg: DEFAULT_JG };
  const MAP = { kk: "kk", "去掉首页金刚区": "kk", jg: "jg", "金刚区保留": "jg" };
  const put = (k, v) => {
    const key = MAP[k];
    if (!key || v === undefined || v === null) return;
    if (key === "kk") {
      if (typeof v === "boolean") { o.kk = v ? 1 : 0; return; }
      const s = String(v).trim().replace(/^["']+|["']+$/g, "");
      if (!s || s.startsWith("{{{")) return;
      o.kk = (s === "true" || (s !== "false" && Number(s))) ? 1 : 0;
    } else if (key === "jg") {
      const s = String(v).trim().replace(/^["']+|["']+$/g, "").trim();
      if (s.startsWith("{{{")) return;
      o.jg = s;
    }
  };
  try {
    if (Array.isArray($argument)) {
      if ($argument.length >= 1) put("kk", $argument[0]);
      if ($argument.length >= 2) put("jg", $argument.slice(1).join("/"));
    } else if (typeof $argument === "object" && $argument !== null) {
      for (const k of Object.keys($argument)) put(k, $argument[k]);
    } else if (typeof $argument === "string" && $argument) {
      const raw = $argument.trim();
      if (raw.indexOf("=") >= 0 && !raw.startsWith("[")) {
        for (const pair of raw.split("&")) {
          const i = pair.indexOf("=");
          if (i <= 0) continue;
          let k = pair.slice(0, i).trim(), v = pair.slice(i + 1).trim();
          try { k = decodeURIComponent(k); v = decodeURIComponent(v); } catch (_) {}
          put(k, v);
        }
      } else {
        // Loon argument=[{kk},{jg}] 传入字符串（即便用户在 jg 里填了英文逗号也不会丢后面的词）
        const inner = raw.replace(/^\[|\]$/g, "");
        const comma = inner.indexOf(",");
        if (comma < 0) {
          put("kk", inner);
        } else {
          put("kk", inner.slice(0, comma));
          put("jg", inner.slice(comma + 1));
        }
      }
    }
  } catch (_) {}
  return o;
}

// 运营位：整组清空（value 置空数组，等于后台没配）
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
// 小蚕自家活动页域名（挑战赛、红包雨、开红包、购物返现、爆品好价、大牌补贴）
const OWN = /^https?:\/\/(?:[\w-]+\.)*(?:hzaiguojiang\.com|djtaoke\.cn|xiaocantech\.com|xinyifm\.cn)\//i;

function pj(s) { try { return typeof s === "string" ? JSON.parse(s) : s; } catch (_) { return null; } }

function isOwnJG(c) {
  if (!c) return false;
  const u = String((String(c.redirection) === "2" ? c.app_web_url : c.web_url) || "").trim();
  return OWN.test(u) && !/groupqr/i.test(u);
}

function matchJGItem(c, kw) {
  if (!c || !kw) return false;
  const t = String(c.title_a || "").trim();
  const pic = String((Array.isArray(c.jg_pic_list) && c.jg_pic_list[0] && c.jg_pic_list[0].name) || "").trim();
  if (kw === "自家" || kw === "小蚕") return isOwnJG(c);
  // 小蚕里淘宝外卖红包的标题叫「闪购红包」（图标为 淘宝闪购.png）
  if (kw === "淘宝红包" || kw === "闪购红包" || kw === "饿了么红包" || kw === "淘宝闪购红包") {
    return /^(?:闪购|淘宝|淘宝闪购|饿了么)红包$/.test(t) || (t.indexOf("红包") >= 0 && pic.indexOf("淘宝") >= 0);
  }
  if (kw === "淘宝" || kw === "淘宝闪购" || kw === "饿了么") {
    return t === "闪购红包" || t === "闪购叠红包" || t.indexOf("淘宝") >= 0 || t.indexOf("饿了么") >= 0;
  }
  if (kw === "猫超" || kw === "天猫" || kw === "天猫超市") {
    return t.indexOf("猫超") >= 0 || t.indexOf("天猫") >= 0 || pic.indexOf("天猫") >= 0;
  }
  if (kw === "抖音" || kw === "抖音券" || kw === "抖音红包") {
    return t.indexOf("抖音") >= 0;
  }
  return t.indexOf(kw) >= 0;
}

function filterJG(list, o) {
  if (o.kk) return list.length ? [] : null;
  const raw = String(o.jg || "").trim();
  const tokens = raw ? raw.split(/[\/、，,;；|\s]+/).map((s) => s.trim()).filter(Boolean) : [];
  if (tokens.some((t) => t === "全部" || t.toLowerCase() === "all")) return null;
  if (!tokens.length) {
    const v = list.filter((it) => isOwnJG(pj(it && it.content)));
    return v.length !== list.length ? v : null;
  }
  const parsed = list.map((it) => ({ it, c: pj(it && it.content) }));
  const picked = [];
  const used = new Set();
  for (const kw of tokens) {
    for (let i = 0; i < parsed.length; i++) {
      if (used.has(i)) continue;
      if (matchJGItem(parsed[i].c, kw)) {
        used.add(i);
        picked.push(Object.assign({}, parsed[i].it, { rank_id: picked.length }));
      }
    }
  }
  return picked;
}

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
        const next = filterJG(r.value, o);
        if (next !== null) { r.value = next; ch = true; }
      } else if (s === "SIGNUP_AD_A") {
        for (const it of r.value) {
          const c = pj(it && it.content);
          if (c && c.native_ad_open !== 2) { c.native_ad_open = 2; it.content = JSON.stringify(c); ch = true; }
        }
      }
    }
    return ch;
  },

  // 服务端程序化广告位开关与缓存槽位全清空（避免客户端本地持久化下次冷启动开屏 ID）
  "AdMobileService.MatchPlacement": (j) => {
    const d = j.data;
    if (!d || typeof d !== "object") return false;
    let ch = false;
    if (d.ad_open !== 0) { d.ad_open = 0; ch = true; }
    if (Array.isArray(d.ad_type) && d.ad_type.length) { d.ad_type = []; ch = true; }
    if (Array.isArray(d.ad_source) && d.ad_source.length) { d.ad_source = []; ch = true; }
    for (const k of ["ios_ad_id", "ios_slot_id", "android_ad_id", "android_slot_id", "harmony_ad_id", "harmony_slot_id", "ad_photo"]) {
      if (typeof d[k] === "string" && d[k] !== "") { d[k] = ""; ch = true; }
    }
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

  // 冷启动掉登录保护：x-vayne=0 时被 401 但 JWT 仍有效 → 换成正常空结果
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
