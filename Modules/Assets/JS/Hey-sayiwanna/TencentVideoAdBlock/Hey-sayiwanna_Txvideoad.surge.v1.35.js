/* Txvideoad.surge.v1.35.js — 接管 config.ab.qq.com/tab/GetTabToggle 开启 iqad_splash_forbid_splash 并关闭开屏 PB 裸 IP QUIC 旁路与 Mosaic 互动引擎，补齐 pbaccess.video.qq.com 开屏/弹窗拦截 */
/* Txvideoad.surge.v1.34.js — 修复 splashPreloadTimeout=0 阻断本地旧开屏缓存自动清空的问题，并新增拦截 9.05.06 随心看激励广告挂件 */
/* Txvideoad.surge.v1.32.js — 修复新版 iacc.qq.com 嵌套 tRPC 开屏广告与预下载排期 (0x01626c) 及 0x01f9e9 开屏总控关闭，Loon 与 Surge 同脚本 */
/*
 * Txvideoad.surge.v1.31.js（Hey腾讯视频！v1.30 的第二版脚本：设置入口只叫「界面功能设置」；模块里响应脚本改用 jsc 引擎、拦截规则改 REJECT-NO-DROP 提速，脚本逻辑不变）
 * v1.30：把 tabbar 分支的底栏功能并回主线，按 App 版本自动选（看请求头里的版本号），模块参数 tabbar 可以改：
 *   · 自动（默认）：9.04.66 及以前 = 首页+会员+我的；之后的版本 = 好片。
 *   · 好片：底栏「好物」那格换成「好片」——页面编号 18（App 自带的「榜单 / 筛选」片库页），名字「好片」，
 *     图标是仓库里自己画的 👍（TencentVideo/icons/haopian_off.png / haopian_on.png，黑色，App 按主题自动上色），去掉好物的动画图标。
 *     9.04.80 / 9.04.90 实测：App 认得的底栏编号只有 0～10、16、18、21，能打开内容的只有 18，其余空白；底栏个数写死 5 个。
 *   · 首页+会员+我的（或编号 1+3+5）：只留三格。只在 9.04.66 及更早版本有效——这些版本的远程开关走明文 config.ab，
 *     脚本补上 simple_mode_config（setting_enable + 底栏裁剪白名单），设置页最上面加「界面功能设置」入口，选「精简模式」后底栏变三格；
 *     9.04.80 起远程开关改走加密的 rdelivery v3，改不了。
 *   · 全部：底栏原样。
 *   个人中心底部「更多功能」一直隐藏（不再给参数）。
 * 去广告部分基于 TG@ZenMoFiShi (TxvideoAD.snippet / Txvideoad.js, 2026-11-03)
 */
(() => {
  function parseArgs(raw) {
    const out = {};
    if (raw && typeof raw === "object") {
      for (const k of Object.keys(raw)) if (raw[k] !== undefined && raw[k] !== null && !String(raw[k]).includes("{{")) out[k] = String(raw[k]).trim();
      return out;
    }
    if (typeof raw !== "string" || !raw) return out;
    for (const part of raw.split("&")) {
      const eq = part.indexOf("=");
      if (eq <= 0) continue;
      let k = part.slice(0, eq).trim(), v = part.slice(eq + 1).trim();
      try { k = decodeURIComponent(k); v = decodeURIComponent(v); } catch (x) {}
      if (v.indexOf("{{") >= 0) continue; // Surge 没替换的占位符当作没填
      out[k] = v;
    }
    return out;
  }
  const ARGS = parseArgs(typeof $argument !== "undefined" ? $argument : "");

  // 底栏入口（9.04.90 接口）：type＝底栏数据里每个入口的 1 号字段，no＝给用户的编号
  const TABBAR = [
    { no: 1, pos: 0, type: 0, key: "main_entrance", names: ["首页"], must: true },
    { no: 2, pos: 1, type: 1, key: "smallvideo_entrance", names: ["短剧"] },
    { no: 3, pos: 2, type: 2, key: "vip_entrance", names: ["会员", "会员专区", "会员中心", "vip"] },
    { no: 4, pos: 3, type: 21, key: "goods_entrance", names: ["好物"] },
    { no: 5, pos: 4, type: 4, key: "personal_entrance", names: ["我的", "个人中心"], must: true }
  ];
  // App 版本：请求头 UA 里有「live4iphoneRel/9.04.66 (…)」；rdelivery 的请求只有构建号「live4iphoneRel/25187 CFNetwork…」或「qqlive4iphone」，
  // 所以见到带版本号的就记下来（$persistentStore：HeyTV_app_ver），没有的时候用记下的。9.04.66 的构建号是 25187、9.04.80 是 25262。
  const OLD_MAX = 90466, OLD_BUILD_MAX = 25187, VER_KEY = "HeyTV_app_ver";
  function appVersion() {
    let ua = "";
    try {
      const h = (typeof $request !== "undefined" && $request && $request.headers) || {};
      for (const k of Object.keys(h)) if (k.toLowerCase() === "user-agent") ua = String(h[k] || "");
    } catch (e) {}
    const m = /live4iphone\w*\/(\d+)\.(\d+)\.(\d+)/i.exec(ua);
    let saved = null;
    try { saved = typeof $persistentStore !== "undefined" ? $persistentStore.read(VER_KEY) : (typeof $prefs !== "undefined" ? $prefs.valueForKey(VER_KEY) : null); } catch (e) {}
    if (m) {
      const v = (+m[1]) * 10000 + (+m[2]) * 100 + (+m[3]);
      if (String(v) !== saved) { try { if (typeof $persistentStore !== "undefined") $persistentStore.write(String(v), VER_KEY); else if (typeof $prefs !== "undefined") $prefs.setValueForKey(String(v), VER_KEY); } catch (e) {} }
      return v;
    }
    const b = /live4iphone\w*\/(\d{5,})\s+CFNetwork/i.exec(ua);
    if (b) return +b[1] <= OLD_BUILD_MAX ? OLD_MAX : OLD_MAX + 14;
    return saved && /^\d+$/.test(saved) ? +saved : 0;
  }
  const APP_VER = appVersion();
  const IS_OLD_APP = APP_VER > 0 && APP_VER <= OLD_MAX;
  // tabbar 没填 / 填「自动」：9.04.66 及以前 → 首页+会员+我的（精简模式）；之后的版本 → 好片
  const TAB_ARG = (ARGS.tabbar == null || /^\s*(?:自动|auto)?\s*$/i.test(ARGS.tabbar)) ? (IS_OLD_APP ? "首页+会员+我的" : "好片") : String(ARGS.tabbar);
  const TAB_HAOPIAN = /好片/.test(TAB_ARG);
  const HAOPIAN_TYPE = 18;
  const HAOPIAN_ICON = "https://raw.githubusercontent.com/Hey-sayiwanna/Surge-Modules/main/TencentVideo/icons/haopian_";
  function pickTabs() {
    if (TAB_HAOPIAN) return null; // 「好片」不是「留哪几格」，别误开精简模式那一套
    const v = TAB_ARG;
    if (typeof v !== "string" || !v.trim() || /全部/.test(v)) return null;
    const words = v.toLowerCase().split(/[+＋,，、;；\/\s]+/).filter(Boolean);
    const keep = TABBAR.filter(t => t.must || words.some(w => w === String(t.no) || t.names.indexOf(w) >= 0));
    return keep.length < TABBAR.length ? keep : null;
  }
  const TAB_KEEP = pickTabs();
  const ENABLE_CUT_TABS = TAB_KEEP !== null;
  const TAB_KEEP_TYPES = ENABLE_CUT_TABS ? TAB_KEEP.map(t => t.type) : [];
  const TAB_KEEP_KEYS = ENABLE_CUT_TABS ? TAB_KEEP.map(t => t.key) : [];
  const TAB_SIGN = TAB_KEEP_TYPES.join("-");
  // 底栏裁剪白名单：入口类型和原始位置都写上（好物类型 21、位置 3），不管 App 按哪种认都对得上
  const TAB_CUT_LIST = ENABLE_CUT_TABS ? Array.from(new Set([].concat(...TAB_KEEP.map(t => [t.type, t.pos])))).sort((a, b) => a - b).join(";") : "";
  function isOn(v, dflt) {
    if (typeof v !== "string" || !v) return dflt;
    return !/^(?:0|false|否|关|不|保留|显示)/.test(v);
  }
  const ENABLE_DROP_MORE = true; // 个人中心「更多功能」一直隐藏（v1.30 起不再给参数）
  const AD_ANY = ["AdResponseInfo", "InnerAdPromotionEventList", "InnerAdCommonPromotionEventActivityList", "LoadingConfig", "PreloadResourceInfo", "AdFeedInfo"];
  const DROP_MODULES = ENABLE_DROP_MORE ? ["user_center_more_function"] : [];
  const AD_MODULE_IDS = ["outerPaster"];
  const FEED_MODULE_TAGS = ["waterfall_feeds_module_mergeid"];
  const MARKERS = ["AdFeedInfo", "AdResponseInfo", "InnerAd", "LoadingConfig", "PreloadResourceInfo", "GetTabListRsp", "_ad", "teenager_popup_ctrl"].concat(DROP_MODULES);
  const BLOCK_FUNCS = [
    // GetSplashPreload 改由响应层清空排期字段回写以覆盖清空客户端本地开屏缓存
    "/trpc.business_splash.ad_ssp_splash.splashService/GetSplashRealtimePoll",
    "/trpc.business_inside_video.ad_ssp_time_point.push_ad_point/GetPushAd",
    "/trpc.business_inside_video.ad_ssp_time_point.push_ad_point/GetPushAdPoint",
    "/trpc.business_inside_video.ad_ssp_widget.Widget/GetSpeedPanelAd",
    "/trpc.business_feeds.video_ad_ssp_feeds.ServerAdFeedsVideo/GetSlotAdData",
    "/trpc.business_feeds.video_ad_ssp_feeds.ServerAdFeedsVideo/GetSearchAdData",
    "/trpc.business_feeds.video_ad_ssp_feeds.ServerAdFeedsVideo/GetDownloadAdData",
    "/trpc.business_feeds.video_ad_ssp_feeds.Independent/GetAds",
    "/trpc.business_feeds.video_ad_ssp_feeds.Independent/GetUnifiedRefreshAds",
    "/trpc.vipcontent.promotional_slot.PromotionalSlot/InPlayTouchpoints",
    "/trpc.vip_ad_promotion.promotion.PromotionHub/GetPromotionHub",
    "/trpc.video_pay_ffgn.vipcenter.VCUpgradeDialogService/getUpgradeDialogData",
    "/trpc.activity.memberExperience.ActivityTcp/getHomeGrowPopupUrl",
    "/trpc.reward_ad_ssp.reward_judgment.pendant/GetRewardPendant",
    "/trpc.reward_ad_ssp.reward_ad_ssp_service.adService/GetFollowHeartRewardAdInfo",
    "/trpc.reward_ad_ssp.reward_judgment.reward_free_mode/GetRewardEntranceInfo",
    "/trpc.business_feeds.video_ad_ssp_feeds.ServerAdFeedsVideo/GetPersonalCenterAdData",
    "/trpc.promotion.adapter.adapter/GetFloatActivity",
    "/trpc.growth_raptor.generic_task.GenericTask/BatchQueryBizAdInfos",
    "/trpc.growth_raptor.generic_task.GenericTask/BatchPullDynamicVideoAdInfos",
    "/trpc.growth_raptor.generic_task.GenericTask/BatchPullBizAdInfosForWeb"
  ];
  const JCE_TEEN_CONFIG = 89738;
  const JCE_PLAY_TIPS = 126577;
  // 播放器贴片广告(前贴/中插)，body tag2 为广告单列表
  const JCE_ROLL_ADS = [129278, 130273];
  // 暂停广告，body tag1.tag1 为包着广告单列表的 simple list
  const JCE_PAUSE_AD = 129196;
  const JCE_SPLASH = 129279;
  const DROP = {};

  function utf8(s) {
    const e = encodeURIComponent(s), a = [];
    for (let i = 0; i < e.length; i++) {
      if (e[i] === "%") { a.push(parseInt(e.substr(i + 1, 2), 16)); i += 2; }
      else a.push(e.charCodeAt(i));
    }
    return new Uint8Array(a);
  }
  function text(b, s, e) {
    let r = "";
    for (let i = s; i < e; i++) r += "%" + (b[i] < 16 ? "0" : "") + b[i].toString(16);
    try { return decodeURIComponent(r); } catch (x) { return null; }
  }
  function ascii(b, s, e) {
    let r = "";
    for (let i = s; i < e; i++) { if (b[i] < 32 || b[i] > 126) return null; r += String.fromCharCode(b[i]); }
    return r;
  }
  function concat(parts) {
    let n = 0;
    for (const p of parts) n += p.length;
    const o = new Uint8Array(n);
    let k = 0;
    for (const p of parts) { o.set(p, k); k += p.length; }
    return o;
  }
  function find(h, n, s, e) {
    const f = n[0], m = n.length;
    outer: for (let i = s; i <= e - m; i++) {
      if (h[i] !== f) continue;
      for (let j = 1; j < m; j++) if (h[i + j] !== n[j]) continue outer;
      return i;
    }
    return -1;
  }
  function u32(b, p) { return ((b[p] << 24) >>> 0) + (b[p + 1] << 16) + (b[p + 2] << 8) + b[p + 3]; }
  function put32(b, p, v) { b[p] = (v >>> 24) & 255; b[p + 1] = (v >>> 16) & 255; b[p + 2] = (v >>> 8) & 255; b[p + 3] = v & 255; }
  function toU8(x) {
    if (!x) return null;
    const tag = Object.prototype.toString.call(x);
    if (tag === "[object Uint8Array]") return x;
    if (tag === "[object ArrayBuffer]") return new Uint8Array(x);
    if (ArrayBuffer.isView(x)) return new Uint8Array(x.buffer, x.byteOffset, x.byteLength);
    return null;
  }
  function toBuf(u) { return u.buffer.slice(u.byteOffset, u.byteOffset + u.byteLength); }

  const LB = [3, 4, 5, 6, 7, 8, 9, 10, 11, 13, 15, 17, 19, 23, 27, 31, 35, 43, 51, 59, 67, 83, 99, 115, 131, 163, 195, 227, 258];
  const LE = [0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 1, 1, 2, 2, 2, 2, 3, 3, 3, 3, 4, 4, 4, 4, 5, 5, 5, 5, 0];
  const DB = [1, 2, 3, 4, 5, 7, 9, 13, 17, 25, 33, 49, 65, 97, 129, 193, 257, 385, 513, 769, 1025, 1537, 2049, 3073, 4097, 6145, 8193, 12289, 16385, 24577];
  const DE = [0, 0, 0, 0, 1, 1, 2, 2, 3, 3, 4, 4, 5, 5, 6, 6, 7, 7, 8, 8, 9, 9, 10, 10, 11, 11, 12, 12, 13, 13];
  const CLO = [16, 17, 18, 0, 8, 7, 9, 6, 10, 5, 11, 4, 12, 3, 13, 2, 14, 1, 15];
  function huff(len, n) {
    const count = new Uint16Array(16), offs = new Uint16Array(16), sym = new Uint16Array(n);
    for (let i = 0; i < n; i++) count[len[i]]++;
    count[0] = 0;
    for (let i = 1; i < 16; i++) offs[i] = offs[i - 1] + count[i - 1];
    for (let i = 0; i < n; i++) if (len[i]) sym[offs[len[i]]++] = i;
    return { count: count, sym: sym };
  }
  function inflate(src, start) {
    let ip = start, bb = 0, bc = 0, op = 0, out = new Uint8Array(src.length * 4 + 4096);
    function room(n) {
      if (op + n <= out.length) return;
      let l = out.length * 2;
      while (l < op + n) l *= 2;
      const o = new Uint8Array(l);
      o.set(out.subarray(0, op));
      out = o;
    }
    function bits(n) {
      while (bc < n) { if (ip >= src.length) throw new Error("inflate eof"); bb |= src[ip++] << bc; bc += 8; }
      const v = bb & ((1 << n) - 1);
      bb >>>= n; bc -= n;
      return v;
    }
    function dec(h) {
      let code = 0, first = 0, index = 0;
      for (let l = 1; l < 16; l++) {
        code |= bits(1);
        const c = h.count[l];
        if (code - c < first) return h.sym[index + (code - first)];
        index += c; first += c; first <<= 1; code <<= 1;
      }
      throw new Error("inflate code");
    }
    let fl = null, fd = null;
    for (;;) {
      const last = bits(1), type = bits(2);
      if (type === 0) {
        bb = 0; bc = 0;
        const n = src[ip] | (src[ip + 1] << 8);
        ip += 4;
        if (ip + n > src.length) throw new Error("inflate stored");
        room(n); out.set(src.subarray(ip, ip + n), op); op += n; ip += n;
      } else if (type === 1 || type === 2) {
        let hl, hd;
        if (type === 1) {
          if (!fl) {
            const l = new Uint8Array(288);
            for (let i = 0; i < 288; i++) l[i] = i < 144 ? 8 : i < 256 ? 9 : i < 280 ? 7 : 8;
            fl = huff(l, 288);
            const d = new Uint8Array(30).fill(5);
            fd = huff(d, 30);
          }
          hl = fl; hd = fd;
        } else {
          const nl = bits(5) + 257, nd = bits(5) + 1, nc = bits(4) + 4;
          const cl = new Uint8Array(19);
          for (let i = 0; i < nc; i++) cl[CLO[i]] = bits(3);
          const ch = huff(cl, 19), ls = new Uint8Array(nl + nd);
          for (let i = 0; i < nl + nd;) {
            const s = dec(ch);
            if (s < 16) ls[i++] = s;
            else {
              let r, v = 0;
              if (s === 16) { if (!i) throw new Error("inflate rep"); v = ls[i - 1]; r = 3 + bits(2); }
              else if (s === 17) r = 3 + bits(3);
              else r = 11 + bits(7);
              if (i + r > nl + nd) throw new Error("inflate rep");
              while (r--) ls[i++] = v;
            }
          }
          hl = huff(ls.subarray(0, nl), nl); hd = huff(ls.subarray(nl), nd);
        }
        for (;;) {
          let s = dec(hl);
          if (s < 256) { room(1); out[op++] = s; }
          else if (s === 256) break;
          else {
            s -= 257;
            if (s >= 29) throw new Error("inflate len");
            const len = LB[s] + bits(LE[s]), ds = dec(hd);
            if (ds >= 30) throw new Error("inflate dist");
            const dist = DB[ds] + bits(DE[ds]);
            if (dist > op) throw new Error("inflate back");
            room(len);
            for (let i = 0; i < len; i++, op++) out[op] = out[op - dist];
          }
        }
      } else throw new Error("inflate type");
      if (last) break;
    }
    return { data: out.subarray(0, op), end: ip };
  }
  function gunzip(b) {
    if (b[0] !== 0x1f || b[1] !== 0x8b || b[2] !== 8) throw new Error("not gzip");
    const f = b[3];
    let p = 10;
    if (f & 4) p += 2 + (b[p] | (b[p + 1] << 8));
    if (f & 8) { while (b[p]) p++; p++; }
    if (f & 16) { while (b[p]) p++; p++; }
    if (f & 2) p += 2;
    const r = inflate(b, p);
    if (r.end + 8 > b.length) throw new Error("gzip trailer");
    const isize = (b[r.end + 4] | (b[r.end + 5] << 8) | (b[r.end + 6] << 16) | (b[r.end + 7] << 24)) >>> 0;
    if (isize !== (r.data.length >>> 0)) throw new Error("gzip size");
    return r.data;
  }
  let CRC = null;
  function crc32(b) {
    if (!CRC) {
      CRC = new Uint32Array(256);
      for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; CRC[n] = c >>> 0; }
    }
    let c = 0xffffffff;
    for (let i = 0; i < b.length; i++) c = CRC[(c ^ b[i]) & 255] ^ (c >>> 8);
    return (c ^ 0xffffffff) >>> 0;
  }
  function gzip(d) {
    const blocks = Math.max(1, Math.ceil(d.length / 65535));
    const o = new Uint8Array(10 + blocks * 5 + d.length + 8);
    o.set([0x1f, 0x8b, 8, 0, 0, 0, 0, 0, 0, 255]);
    let p = 10;
    for (let i = 0; i < blocks; i++) {
      const s = i * 65535, n = Math.min(65535, d.length - s);
      o[p++] = i === blocks - 1 ? 1 : 0;
      o[p++] = n & 255; o[p++] = n >> 8; o[p++] = ~n & 255; o[p++] = (~n >> 8) & 255;
      o.set(d.subarray(s, s + n), p); p += n;
    }
    const c = crc32(d), z = d.length >>> 0;
    o[p++] = c & 255; o[p++] = (c >>> 8) & 255; o[p++] = (c >>> 16) & 255; o[p++] = c >>> 24;
    o[p++] = z & 255; o[p++] = (z >>> 8) & 255; o[p++] = (z >>> 16) & 255; o[p++] = z >>> 24;
    return o;
  }

  let VP = 0;
  function rv(b, p, e) {
    let x = 0, m = 1, c;
    do {
      if (p >= e || m > 72057594037927936) return -1;
      c = b[p++];
      x += (c & 127) * m;
      m *= 128;
    } while (c & 128);
    VP = p;
    return x;
  }
  function ev(v) {
    const a = [];
    while (v >= 128) { a.push((v % 128) | 128); v = Math.floor(v / 128); }
    a.push(v);
    return new Uint8Array(a);
  }
  function lenField(f, d) { return concat([ev(f * 8 + 2), ev(d.length), d]); }
  function parse(b, s, e) {
    const out = [];
    let p = s;
    while (p < e) {
      const ts = p, k = rv(b, p, e);
      if (k < 8) return null;
      p = VP;
      const f = Math.floor(k / 8), w = k % 8;
      if (w === 0) {
        const v = rv(b, p, e);
        if (v < 0) return null;
        out.push({ f: f, w: w, s: ts, vs: p, e: VP, v: v });
        p = VP;
      } else if (w === 1 || w === 5) {
        const n = w === 1 ? 8 : 4;
        if (p + n > e) return null;
        out.push({ f: f, w: w, s: ts, vs: p, e: p + n });
        p += n;
      } else if (w === 2) {
        const l = rv(b, p, e);
        if (l < 0) return null;
        p = VP;
        if (p + l > e) return null;
        out.push({ f: f, w: w, s: ts, vs: p, e: p + l });
        p += l;
      } else return null;
    }
    return out;
  }
  function rebuild(b, s, e, fields, edits) {
    const parts = [];
    let last = s, changed = false;
    for (const x of fields) {
      if (!edits.has(x)) continue;
      const r = edits.get(x);
      parts.push(b.subarray(last, x.s));
      if (r !== DROP) parts.push(r);
      last = x.e;
      changed = true;
    }
    if (!changed) return null;
    parts.push(b.subarray(last, e));
    return concat(parts);
  }

  const TYPE = utf8("type.googleapis.com/");
  let ANYV = 0;
  function anyName(b, s, e) {
    if (b[s] !== 0x0a) return null;
    const l = rv(b, s + 1, e);
    if (l < 21 || VP + l > e) return null;
    const p = VP;
    if (find(b, TYPE, p, p + TYPE.length) !== p) return null;
    const t = ascii(b, p, p + l);
    if (!t) return null;
    ANYV = p + l;
    return t.slice(Math.max(t.lastIndexOf("."), t.lastIndexOf("/")) + 1);
  }

  let MARK = {}, ALL = [];
  function indexMarkers(b, s, e) {
    MARK = {}; ALL = [];
    for (const m of MARKERS) {
      const nb = utf8(m), arr = [];
      for (let p = s; (p = find(b, nb, p, e)) >= 0; p += nb.length) arr.push(p);
      MARK[m] = arr;
      ALL = ALL.concat(arr);
    }
    ALL.sort((x, y) => x - y);
  }
  function inRange(arr, s, e) {
    let lo = 0, hi = arr.length;
    while (lo < hi) { const mid = (lo + hi) >> 1; if (arr[mid] < s) lo = mid + 1; else hi = mid; }
    return lo < arr.length && arr[lo] < e;
  }
  function has(m, s, e) { return inRange(m ? MARK[m] || [] : ALL, s, e); }

  function kidsOf(b, recs, f) {
    const r = [];
    for (const x of recs) if (x.f === f && x.w === 2) { const k = parse(b, x.vs, x.e); if (k) r.push(k); }
    return r;
  }
  function blocksAt(b, kids) {
    let level = [kids];
    for (const f of [2, 5, 1]) {
      const next = [];
      for (const k of level) for (const c of kidsOf(b, k, f)) next.push(c);
      level = next;
      if (!level.length) break;
    }
    return level;
  }
  function adBlock(b, k) { return k.some(x => (x.f === 3 || x.f === 4) && x.w === 2 && AD_ANY.indexOf(anyName(b, x.vs, x.e)) >= 0); }
  function adAtPath(b, kids) { return blocksAt(b, kids).some(k => adBlock(b, k)); }
  function adOnlyAtPath(b, kids) {
    const l = blocksAt(b, kids);
    return l.length > 0 && l.every(k => adBlock(b, k));
  }
  function wrapsAny(b, k) {
    if (anyName(b, k.vs, k.e)) return true;
    const w = parse(b, k.vs, k.e);
    return !!w && w.some(z => z.f === 2 && z.w === 2 && anyName(b, z.vs, z.e));
  }
  function isAdElement(b, x, kids) {
    for (const k of kids) {
      if (k.w !== 2 || (k.f !== 1 && k.f !== 2 && k.f !== 10)) continue;
      if (k.f === 10 && has("AdFeedInfo", k.vs, k.e) && wrapsAny(b, k)) return true;
      const t = anyName(b, k.vs, k.e);
      if (t && AD_ANY.indexOf(t) >= 0) return true;
    }
    const f1 = kids.find(k => k.f === 1 && k.w === 2), f2 = kids.find(k => k.f === 2 && k.w === 2);
    if (f1 && f2 && f2.e - f2.vs > 3 && f2.e - f2.vs < 64) {
      const t = ascii(b, f2.vs, f2.e), id = ascii(b, f1.vs, f1.e);
      if (t && id && DROP_MODULES.indexOf(t) >= 0 && /\.\d+\.\d+$/.test(id)) return true;
      if (t && id !== null && /^[a-z0-9_]+$/.test(t) && /(^ad_|_ad_|_ad$|^mod_ad|adfeed$)/.test(t) && (id === "" || /\.\d+\.\d+$/.test(id) || /^(?:ad_block_|mod_ad)/.test(id))) return true;
      if (id && /^(?:ad_block_\d+|mod_adfeed)$/.test(id) && has("AdFeedInfo", x.vs, x.e)) return true;
    }
    if ((!f1 || f1.e === f1.vs || AD_MODULE_IDS.indexOf(ascii(b, f1.vs, f1.e)) >= 0) && has("AdFeedInfo", x.vs, x.e) && adAtPath(b, kids)) return true;
    if (adOnlyAtPath(b, kids)) return true;
    if (x.f === 1 && adBlock(b, kids)) return true;
    return false;
  }
  // 底栏：GetTabListRsp 里 2 号字段是底栏数据，其中每个 1 号字段是一个入口（1 号＝类型、2 号＝位置、22 号里 1 号＝入口名），
  // 4 号字段是这份底栏的版本号。删掉不要的入口、把剩下的位置重新排成 0,1,2…，再换一个版本号，App 才不会接着用本地缓存的旧底栏。
  function tabEntryKind(b, it) {
    const ik = parse(b, it.vs, it.e);
    if (!ik) return null;
    let type = 0, key = "";
    for (const r of ik) {
      if (r.f === 1 && r.w === 0) type = r.v;
      if (r.f === 22 && r.w === 2) {
        const rk = parse(b, r.vs, r.e), k1 = rk && rk.find(z => z.f === 1 && z.w === 2);
        if (k1) key = ascii(b, k1.vs, k1.e) || "";
      }
    }
    return { ik, type, key };
  }
  // 好物 → 好片：1 号字段（页面编号）换 18，3 号名字，4 / 5 号图标（未选中 / 选中），8 / 9 号 = 1（让 App 按主题上色），
  // 去掉 6 / 7 号（深色模式图标）和 10～15 号（动画图标），别的字段（位置、上报信息）原样留着
  function tabHaopian(b, x) {
    if (anyName(b, x.vs, x.e) !== "GetTabListRsp") return null;
    const rest = parse(b, ANYV, x.e);
    const v = rest && rest.find(r => r.f === 2 && r.w === 2);
    const vf = v && parse(b, v.vs, v.e);
    if (!vf) return null;
    const edits = new Map();
    for (const it of vf.filter(r => r.f === 1 && r.w === 2)) {
      const k = tabEntryKind(b, it);
      if (!k || k.key !== "goods_entrance") continue;
      const parts = [ev(8), ev(HAOPIAN_TYPE)];
      let added = false;
      for (const r of k.ik) {
        if (r.f === 1 && r.w === 0) continue;
        if (r.f >= 3 && r.f <= 15) {
          if (!added) {
            parts.push(lenField(3, utf8("好片")), lenField(4, utf8(HAOPIAN_ICON + "off.png")), lenField(5, utf8(HAOPIAN_ICON + "on.png")), ev(64), ev(1), ev(72), ev(1));
            added = true;
          }
          continue;
        }
        parts.push(b.subarray(r.s, r.e));
      }
      if (!added) parts.push(lenField(3, utf8("好片")), lenField(4, utf8(HAOPIAN_ICON + "off.png")), lenField(5, utf8(HAOPIAN_ICON + "on.png")), ev(64), ev(1), ev(72), ev(1));
      edits.set(it, lenField(1, concat(parts)));
    }
    if (!edits.size) return null;
    const ver = vf.find(r => r.f === 4 && r.w === 2), old = ver ? ascii(b, ver.vs, ver.e) : null;
    if (old && /^\d{6,}$/.test(old)) edits.set(ver, lenField(4, utf8(old.slice(0, -5) + "18181")));
    const nvf = rebuild(b, v.vs, v.e, vf, edits);
    return nvf ? lenField(x.f, concat([b.subarray(x.vs, v.s), lenField(2, nvf), b.subarray(v.e, x.e)])) : null;
  }
  function tabFix(b, x) {
    if (TAB_HAOPIAN) return tabHaopian(b, x);
    if (!ENABLE_CUT_TABS || anyName(b, x.vs, x.e) !== "GetTabListRsp") return null;
    const rest = parse(b, ANYV, x.e);
    const v = rest && rest.find(r => r.f === 2 && r.w === 2);
    const vf = v && parse(b, v.vs, v.e);
    if (!vf) return null;
    const entries = vf.filter(r => r.f === 1 && r.w === 2);
    const edits = new Map();
    let pos = 0, removed = 0;
    for (const it of entries) {
      const k = tabEntryKind(b, it);
      if (!k) return null;
      const known = TABBAR.some(t => t.key === k.key || (!k.key && t.type === k.type));
      const keep = !known || TAB_KEEP_KEYS.indexOf(k.key) >= 0 || (!k.key && TAB_KEEP_TYPES.indexOf(k.type) >= 0);
      if (!keep) { edits.set(it, DROP); removed++; continue; }
      const parts = [];
      for (const r of k.ik) if (!(r.f === 2 && r.w === 0)) parts.push(b.subarray(r.s, r.e));
      if (pos > 0) parts.splice(1, 0, ev(16), ev(pos)); // 位置 0 按 protobuf 惯例省略不写
      edits.set(it, lenField(1, concat(parts)));
      pos++;
    }
    if (!removed || pos < 2) return null;
    const ver = vf.find(r => r.f === 4 && r.w === 2), old = ver ? ascii(b, ver.vs, ver.e) : null;
    if (old && /^\d{6,}$/.test(old)) {
      let h = 17;
      for (const c of TAB_SIGN) h = (h * 131 + c.charCodeAt(0)) % 99991;
      let nv = old.slice(0, -5) + String(100000 + h).slice(-5);
      if (nv === old) nv = old.slice(0, -1) + (old.slice(-1) === "7" ? "3" : "7");
      edits.set(ver, lenField(4, utf8(nv)));
    }
    const nvf = rebuild(b, v.vs, v.e, vf, edits);
    return nvf ? lenField(x.f, concat([b.subarray(x.vs, v.s), lenField(2, nvf), b.subarray(v.e, x.e)])) : null;
  }
  function clean(b, s, e, depth) {
    if (depth > 48 || !has(null, s, e)) return null;
    const fs = parse(b, s, e);
    if (!fs) return null;
    const edits = new Map();
    for (const x of fs) {
      if (x.w !== 2 || x.e - x.vs < 2 || !has(null, x.vs, x.e)) continue;
      const kids = parse(b, x.vs, x.e);
      if (!kids || !kids.length) continue;
      if (isAdElement(b, x, kids)) { edits.set(x, DROP); continue; }
      if (has("GetTabListRsp", x.vs, x.e)) {
        const t = tabFix(b, x);
        if (t) { edits.set(x, t); continue; }
      }
      const r = clean(b, x.vs, x.e, depth + 1);
      if (r) edits.set(x, lenField(x.f, r));
    }
    return rebuild(b, s, e, fs, edits);
  }
  const PC_PAGE = utf8("personal_center_page"), AD_FEED = utf8("pb.AdFeed");
  function transform(b, s, e) {
    const top = parse(b, s, e);
    if (!top) return null;
    if (has("teenager_popup_ctrl", s, e)) {
      const isCtrl = top.some(x => {
        if (x.f !== 7 || x.w !== 2) return false;
        const k = parse(b, x.vs, x.e), v = k && k.find(z => z.f === 2 && z.w === 2);
        return !!v && ascii(b, v.vs, v.e) === "teenager_popup_ctrl";
      });
      if (isCtrl) {
        const edits = new Map();
        for (const x of top) if (x.f === 1) edits.set(x, DROP);
        return rebuild(b, s, e, top, edits);
      }
    }
    if (find(b, PC_PAGE, s, e) >= 0) {
      const f5 = top.find(x => x.f === 5 && x.w === 2 && find(b, PC_PAGE, x.vs, x.e) >= 0);
      if (f5) {
        const edits = new Map();
        for (const x of top) if (x.w === 2 && x !== f5 && find(b, AD_FEED, x.vs, x.e) >= 0) edits.set(x, DROP);
        const cf5 = clean(b, f5.vs, f5.e, 1);
        if (cf5) edits.set(f5, lenField(5, cf5));
        if (edits.size) return rebuild(b, s, e, top, edits);
      }
    }
    return clean(b, s, e, 0);
  }
  /* v1.21：顶部频道栏「强推专题标签」删除（新剧 / 活动专题频道被服务器标成默认频道后，App 会自动插进你的标签栏）。
     判定（必须同时满足）：频道条目（带 navi_addchan_btn_）+ 字段5=1（默认放进标签栏）+ 字段7=2（网页频道）+ 字段13 的网址是 /s/topic/ 或 /magic-act/ 专题页。
     只在 GetChannelList 响应（含 EditChannelListActivity）里生效；任何解析不确定都原样放行。 */
  function txChanClean(b, s0, e0) {
    const KEY = [110, 97, 118, 105, 95, 97, 100, 100, 99, 104, 97, 110, 95, 98, 116, 110, 95];
    function hasKey(s, e) {
      const lim = e - KEY.length;
      for (let i = s; (i = b.indexOf(110, i)) >= 0 && i <= lim; i++) {
        let ok = true;
        for (let j = 1; j < KEY.length; j++) if (b[i + j] !== KEY[j]) { ok = false; break; }
        if (ok) return true;
      }
      return false;
    }
    let P = 0;
    function rd(p, e) {
      let x = 0, m = 1, c;
      do { if (p >= e || m > 72057594037927936) return -1; c = b[p++]; x += (c & 127) * m; m *= 128; } while (c & 128);
      P = p; return x;
    }
    function fields(s, e) {
      const out = []; let p = s;
      while (p < e) {
        const ts = p, k = rd(p, e); if (k < 8) return null; p = P;
        const f = Math.floor(k / 8), w = k % 8;
        if (w === 0) { const v = rd(p, e); if (v < 0) return null; out.push({ f: f, w: w, s: ts, vs: p, e: P, v: v }); p = P; }
        else if (w === 2) { const l = rd(p, e); if (l < 0 || P + l > e) return null; out.push({ f: f, w: w, s: ts, vs: P, e: P + l }); p = P + l; }
        else if (w === 1 || w === 5) { const n = w === 1 ? 8 : 4; if (p + n > e) return null; out.push({ f: f, w: w, s: ts, vs: p, e: p + n }); p += n; }
        else return null;
      }
      return p === e ? out : null;
    }
    function enc(v) { const a = []; while (v >= 128) { a.push((v % 128) | 128); v = Math.floor(v / 128); } a.push(v); return new Uint8Array(a); }
    function cat(parts) { let n = 0; for (const x of parts) n += x.length; const o = new Uint8Array(n); let k = 0; for (const x of parts) { o.set(x, k); k += x.length; } return o; }
    function asc(s, e) { let r = ""; for (let i = s; i < e; i++) { const c = b[i]; if (c < 32 || c > 126) return null; r += String.fromCharCode(c); } return r; }
    function pushedTab(x) {
      const k = fields(x.vs, x.e);
      if (!k) return false;
      let f5 = -1, f7 = -1, url = "", btn = false;
      for (const z of k) {
        if (z.f === 5 && z.w === 0) f5 = z.v;
        else if (z.f === 7 && z.w === 0) f7 = z.v;
        else if (z.f === 13 && z.w === 2) { const q = fields(z.vs, z.e), u = q && q.find(y => y.f === 2 && y.w === 2); if (u) url = asc(u.vs, u.e) || ""; }
        else if (z.f === 17 && z.w === 2 && hasKey(z.vs, z.e)) btn = true;
      }
      return btn && f5 === 1 && f7 === 2 && /^https?:\/\/[^\/]+\/(?:s\/topic\/|magic-act\/)/.test(url);
    }
    function walk(s, e, d) {
      if (d > 4 || !hasKey(s, e)) return null;
      const fs = fields(s, e);
      if (!fs) return null;
      const parts = []; let last = s, changed = false;
      for (const x of fs) {
        if (x.w !== 2 || !hasKey(x.vs, x.e)) continue;
        let rep;
        if (pushedTab(x)) rep = new Uint8Array(0);
        else { const r = walk(x.vs, x.e, d + 1); if (!r) continue; rep = cat([enc(x.f * 8 + 2), enc(r.length), r]); }
        parts.push(b.subarray(last, x.s)); parts.push(rep); last = x.e; changed = true;
      }
      if (!changed) return null;
      parts.push(b.subarray(last, e));
      return cat(parts);
    }
    return walk(s0, e0, 0);
  }
  function txChanFrame(u8) {
    if (u8.length < 200 || u8[0] !== 0x09 || u8[1] !== 0x30) return null;
    const total = ((u8[4] << 24) >>> 0) + (u8[5] << 16) + (u8[6] << 8) + u8[7], he = 16 + ((u8[8] << 8) | u8[9]);
    if (total !== u8.length || he >= total) return null;
    const body = txChanClean(u8, he, total);
    if (!body) return null;
    const out = new Uint8Array(he + body.length);
    out.set(u8.subarray(0, he), 0); out.set(body, he);
    const n = out.length; out[4] = (n >>> 24) & 255; out[5] = (n >>> 16) & 255; out[6] = (n >>> 8) & 255; out[7] = n & 255;
    return out;
  }
  function isChanList(u8, s) {
    const m = [69, 100, 105, 116, 67, 104, 97, 110, 110, 101, 108, 76, 105, 115, 116, 65, 99, 116, 105, 118, 105, 116, 121];
    const lim = u8.length - m.length;
    for (let i = s; (i = u8.indexOf(69, i)) >= 0 && i <= lim; i++) {
      let ok = true;
      for (let j = 1; j < m.length; j++) if (u8[i + j] !== m[j]) { ok = false; break; }
      if (ok) return true;
    }
    return false;
  }
  function trpcFrame(u8) {
    if (u8.length < 16 || u8[0] !== 0x09 || u8[1] !== 0x30) return null;
    const total = u32(u8, 4), hl = (u8[8] << 8) | u8[9];
    if (total !== u8.length || 16 + hl > total) return null;
    return { hs: 16, he: 16 + hl };
  }
  // 设置主页（MVLSecondPageService/getMVLPage，page_setting）：里面有「存储空间管理」「播放设置」
  const SET_MARK_A = utf8("clear_system_cache"), SET_MARK_B = utf8("playing_setting");
  const SIMPLE_CHOICE_KEY = "simple_mode_choice";
  // 选项值猜的：App 处理这个复选框时会核对值，对不上只记日志「value is not matched」，不会出错
  const SIMPLE_CHOICES = [
    ["simple", "精简模式（值 simple）"],
    ["standard", "标准模式（值 standard）"],
    ["normal", "标准模式（值 normal）"],
    ["simple_mode", "精简模式（值 simple_mode）"],
    ["1", "精简模式（值 1）"],
    ["0", "标准模式（值 0）"]
  ];
  function kv(k, v) { return concat([lenField(1, utf8(k)), lenField(2, utf8(v))]); }
  function settingItem(id, type, kvs, report, ops) {
    return lenField(1, concat([
      lenField(1, utf8(id)), lenField(2, utf8(type)),
      concat(kvs.map(([k, v]) => lenField(3, kv(k, v)))),
      lenField(5, concat([lenField(1, utf8("report_all")), lenField(2, concat([lenField(1, utf8(report)), lenField(2, kv("eid", report))]))])),
      lenField(6, concat([lenField(1, utf8("all")), lenField(2, concat([
        lenField(1, kv("key", "")), lenField(1, kv("op_checkbox_key", ops.checkbox || "")),
        lenField(1, kv("op_switch_key", "")), lenField(1, kv("url", ops.url || ""))].concat(ops.checkbox ? [ev(40), ev(80)] : []))) ])),
      lenField(8, new Uint8Array(0))
    ]));
  }
  function settingGroup(id, title, items) {
    return concat([lenField(1, utf8(id)), lenField(2, utf8("setting_group")), lenField(3, kv("title", title)),
      lenField(4, concat([lenField(1, utf8("list")), lenField(2, concat(items))]))]);
  }
  // 设置主页：最上面加一个直达「界面功能设置」的入口
  function uiPathEntryGroup() {
    return settingGroup("hey_simple_mode_test", "", [settingItem("hey_simple_mode_test.list.0", "item_scheme",
      [["title", "界面功能设置"]], "ui_path_opt_setting", { url: "txvideo://v.qq.com/UIPathOptSettingActivity" })]);
  }
  // 「界面功能设置」页（page_ui_path_opt_setting）：服务器给的是空页（帧头里带错误 bypass conf list is empty），
  // 脚本换成正常页面：一组「模式选择」，选项值猜的（App 会核对值，对不上只记日志）
  const UIPATH_EMPTY = utf8("page_id=page_ui_path_opt_setting");
  function uiPathPage(u8) {
    const hl = (u8[8] << 8) | u8[9], hs = 16, he = 16 + hl;
    if (he !== u8.length) return null; // 只处理没有正文的空页
    const hd = parse(u8, hs, he);
    if (!hd) return null;
    const keepHd = concat(hd.filter(x => x.f !== 5 && x.f !== 6).map(x => u8.subarray(x.s, x.e)));
    const items = SIMPLE_CHOICES.map(([val, title], i) => settingItem("hey_mode_choice.list." + i, "item_checkbox",
      [["item_key", val], ["title", title], ["subtitle", i ? "[]" : '[{"content":"Hey腾讯视频！补的选项。挨个点，点中对的那个 App 会提示「请上划退出腾讯视频App后重启进入」。","op_key":"","color_token":"C2"}]']],
      SIMPLE_CHOICE_KEY, { checkbox: SIMPLE_CHOICE_KEY }));
    const body = lenField(1, concat([lenField(1, utf8("normal")), lenField(2, lenField(1, settingGroup("hey_mode_choice", "模式选择", items)))]));
    const out = concat([u8.subarray(0, 16), keepHd, body]);
    put32(out, 4, out.length);
    out[8] = (keepHd.length >> 8) & 255; out[9] = keepHd.length & 255;
    return out;
  }
  // 结构：{1:{1:"normal", 2:{1:分组, 1:分组, …}}}，把我们的分组放到第一个
  function addSimpleModeGroup(u8, bs) {
    if (find(u8, utf8("hey_simple_mode_test"), bs, u8.length) >= 0) return null;
    const top = parse(u8, bs, u8.length);
    if (!top) return null;
    for (const t of top) {
      if (t.f !== 1 || t.w !== 2) continue;
      const tf = parse(u8, t.vs, t.e);
      const nm = tf && tf.find(z => z.f === 1 && z.w === 2), box = tf && tf.find(z => z.f === 2 && z.w === 2);
      if (!nm || !box || ascii(u8, nm.vs, nm.e) !== "normal") continue;
      const bf = parse(u8, box.vs, box.e);
      if (!bf || !bf.some(z => z.f === 1 && z.w === 2)) continue;
      const nbox = lenField(2, concat([lenField(1, uiPathEntryGroup()), u8.subarray(box.vs, box.e)]));
      const m1 = new Map(); m1.set(box, nbox);
      const nt = lenField(1, rebuild(u8, t.vs, t.e, tf, m1));
      const m0 = new Map(); m0.set(t, nt);
      return concat([u8.subarray(0, bs), rebuild(u8, bs, u8.length, top, m0)]);
    }
    return null;
  }
  function onTrpcResponse(raw) {
    let u8 = raw, gz = false;
    if (u8[0] === 0x1f && u8[1] === 0x8b) { u8 = gunzip(u8); gz = true; }
    const spClean = cleanSplashTrpc(u8);
    if (spClean) return gz ? gzip(spClean) : spClean;
    const fr = trpcFrame(u8);
    if (!fr) return null;
    if (ENABLE_CUT_TABS && fr.he === u8.length && find(u8, UIPATH_EMPTY, fr.hs, fr.he) >= 0) {
      const up = uiPathPage(u8);
      if (up) return gz ? gzip(up) : up;
    }
    if (ENABLE_CUT_TABS && find(u8, SET_MARK_A, fr.he, u8.length) >= 0 && find(u8, SET_MARK_B, fr.he, u8.length) >= 0) {
      const so = addSimpleModeGroup(u8, fr.he);
      if (so) { put32(so, 4, so.length); return gz ? gzip(so) : so; }
    }
    if (u8.length > 4500 && isChanList(u8, fr.he)) { const rc = txChanFrame(u8); return rc ? (gz ? gzip(rc) : rc) : null; }
    indexMarkers(u8, fr.he, u8.length);
    const body = transform(u8, fr.he, u8.length);
    if (!body) return null;
    const out = concat([u8.subarray(0, fr.he), body]);
    put32(out, 4, out.length);
    return gz ? gzip(out) : out;
  }
  function onTrpcRequest(raw) {
    let u8 = raw, gz = false;
    if (u8[0] === 0x1f && u8[1] === 0x8b) { u8 = gunzip(u8); gz = true; }
    const fr = trpcFrame(u8);
    if (!fr) return null;
    const hd = parse(u8, fr.hs, fr.he), fn = hd && hd.find(x => x.f === 7 && x.w === 2);
    const func = fn ? ascii(u8, fn.vs, fn.e) : null;
    if ((ENABLE_CUT_TABS || TAB_HAOPIAN) && func && /\/getNaviPage$/.test(func) && find(u8, utf8("page_id"), fr.he, u8.length) >= 0 && find(u8, utf8("bottom"), fr.he, u8.length) >= 0) {
      const key = utf8("data_identifier"), kp = find(u8, key, fr.he, u8.length);
      if (kp >= 0) {
        const out = u8.slice();
        let p = kp + key.length;
        while (p < out.length && (out[p] < 48 || out[p] > 57)) p++;
        const s = p;
        while (p < out.length && out[p] >= 48 && out[p] <= 57) p++;
        if (p > s) {
          const id = utf8(("0000000000000000000" + Date.now()).slice(-(p - s)));
          if (id.length === p - s) {
            out.set(id, s);
            return gz ? gzip(out) : out;
          }
        }
      }
    }
    if (!func || BLOCK_FUNCS.indexOf(func) < 0) return null;
    const nb = utf8(func.slice(func.lastIndexOf("/") + 1)), out = u8.slice();
    for (let p = fr.hs; (p = find(out, nb, p, fr.he)) >= 0; p += nb.length) out[p] = out[p] === 0x58 ? 0x59 : 0x58;
    return gz ? gzip(out) : out;
  }

  function jHead(b, p) {
    const c = b[p];
    let tag = c >> 4;
    const t = c & 15;
    p++;
    if (tag === 15) tag = b[p++];
    VP = p;
    return [tag, t];
  }
  function jInt(b, p) {
    const h = jHead(b, p);
    p = VP;
    let v;
    if (h[1] === 12) v = 0;
    else if (h[1] === 0) { v = (b[p] << 24) >> 24; p += 1; }
    else if (h[1] === 1) { v = ((b[p] << 24) >> 16) | b[p + 1]; p += 2; }
    else if (h[1] === 2) { v = u32(b, p) | 0; p += 4; }
    else if (h[1] === 3) { v = u32(b, p) * 4294967296 + u32(b, p + 4); p += 8; }
    else throw new Error("jce int");
    VP = p;
    return v;
  }
  function jSkip(b, p, t, e) {
    let q;
    switch (t) {
      case 0: q = p + 1; break;
      case 1: q = p + 2; break;
      case 2: case 4: q = p + 4; break;
      case 3: case 5: q = p + 8; break;
      case 6: q = p + 1 + b[p]; break;
      case 7: q = p + 4 + u32(b, p); break;
      case 8: case 9: {
        const n = jInt(b, p) * (t === 8 ? 2 : 1);
        q = VP;
        if (n < 0) throw new Error("jce count");
        for (let i = 0; i < n; i++) { const h = jHead(b, q); q = jSkip(b, VP, h[1], e); }
        break;
      }
      case 10: {
        q = p;
        for (;;) {
          const h = jHead(b, q);
          q = VP;
          if (h[1] === 11) break;
          q = jSkip(b, q, h[1], e);
        }
        break;
      }
      case 11: case 12: q = p; break;
      case 13: {
        jHead(b, p);
        const n = jInt(b, VP);
        q = VP + n;
        break;
      }
      default: throw new Error("jce type " + t);
    }
    if (q > e) throw new Error("jce overflow");
    return q;
  }
  function jFields(b, s, e) {
    const out = [];
    let p = s;
    while (p < e) {
      const h = jHead(b, p), vs = VP;
      if (h[1] === 11) throw new Error("jce end");
      const q = jSkip(b, vs, h[1], e);
      out.push({ tag: h[0], t: h[1], s: p, vs: vs, e: q });
      p = q;
    }
    if (p !== e) throw new Error("jce tail");
    return out;
  }
  function jHeadEnc(tag, t) { return tag < 15 ? [(tag << 4) | t] : [0xf0 | t, tag]; }
  function jIntEnc(tag, v) {
    if (v === 0) return new Uint8Array(jHeadEnc(tag, 12));
    if (v >= -128 && v <= 127) return new Uint8Array(jHeadEnc(tag, 0).concat([v & 255]));
    if (v >= -32768 && v <= 32767) return new Uint8Array(jHeadEnc(tag, 1).concat([(v >> 8) & 255, v & 255]));
    return new Uint8Array(jHeadEnc(tag, 2).concat([(v >>> 24) & 255, (v >>> 16) & 255, (v >>> 8) & 255, v & 255]));
  }
  function jSimpleList(tag, d) { return concat([new Uint8Array(jHeadEnc(tag, 13).concat([0])), jIntEnc(0, d.length), d]); }
  function jStr(b, x) {
    if (x.t === 6) return ascii(b, x.vs + 1, x.e);
    if (x.t === 7) return ascii(b, x.vs + 4, x.e);
    return null;
  }
  function jRebuild(b, s, e, fields, edits) {
    const parts = [];
    let last = s, changed = false;
    for (const x of fields) {
      if (!edits.has(x)) continue;
      parts.push(b.subarray(last, x.s));
      const r = edits.get(x);
      if (r !== DROP) parts.push(r);
      last = x.e;
      changed = true;
    }
    if (!changed) return null;
    parts.push(b.subarray(last, e));
    return concat(parts);
  }
  function fixTeenConfig(b, s, e) {
    const fs = jFields(b, s, e);
    const code = fs.find(x => x.tag === 9);
    const sc = code ? jStr(b, code) : null;
    if (!sc || !/^[0-9A-F]{32,}$/.test(sc)) return null;
    const edits = new Map();
    for (const x of fs) {
      if (x.tag === 4 && x.t !== 12) edits.set(x, jIntEnc(4, 0));
      if ((x.tag === 6 || x.tag === 10) && x.t === 10) edits.set(x, DROP);
    }
    return jRebuild(b, s, e, fs, edits);
  }
  function fixPlayTips(b, s, e) {
    const fs = jFields(b, s, e), m = fs.find(x => x.tag === 1 && x.t === 8);
    if (!m) return null;
    const n = jInt(b, m.vs);
    let q = VP;
    const keep = [];
    let dropped = 0;
    for (let i = 0; i < n; i++) {
      const st = q;
      const hk = jHead(b, q), kvs = VP, ke = jSkip(b, kvs, hk[1], e);
      const key = jStr(b, { t: hk[1], vs: kvs, e: ke });
      const hv = jHead(b, ke), ve = jSkip(b, VP, hv[1], e);
      if (key === "4_operator_info") dropped++;
      else keep.push(b.subarray(st, ve));
      q = ve;
    }
    if (q !== m.e || !dropped) return null;
    const enc = concat([new Uint8Array(jHeadEnc(1, 8)), jIntEnc(0, keep.length)].concat(keep));
    const edits = new Map();
    edits.set(m, enc);
    return jRebuild(b, s, e, fs, edits);
  }
  function fixRollAds(b, s, e) {
    const fs = jFields(b, s, e), l = fs.find(x => x.tag === 2 && x.t === 9);
    if (!l || jInt(b, l.vs) <= 0 || find(b, utf8("livemsg"), l.vs, l.e) < 0) return null;
    const edits = new Map();
    edits.set(l, concat([new Uint8Array(jHeadEnc(2, 9)), jIntEnc(0, 0)]));
    return jRebuild(b, s, e, fs, edits);
  }
  function fixPauseAd(b, s, e) {
    const fs = jFields(b, s, e), w = fs.find(x => x.tag === 1 && x.t === 10);
    if (!w || b[w.e - 1] !== 0x0b) return null;
    const ws = jFields(b, w.vs, w.e - 1), l = ws.find(x => x.tag === 1 && x.t === 13);
    if (!l) return null;
    jHead(b, l.vs);
    const n = jInt(b, VP), ds = VP;
    if (ds + n !== l.e) return null;
    const inner = jFields(b, ds, l.e), list = inner.find(x => x.tag === 0 && x.t === 9);
    if (!list || jInt(b, list.vs) <= 0 || find(b, utf8("livemsg"), list.vs, list.e) < 0) return null;
    const le = new Map();
    le.set(l, jSimpleList(1, concat([new Uint8Array(jHeadEnc(0, 9)), jIntEnc(0, 0)])));
    const nw = concat([b.subarray(w.s, w.vs), jRebuild(b, w.vs, w.e - 1, ws, le), new Uint8Array([0x0b])]);
    const edits = new Map();
    edits.set(w, nw);
    return jRebuild(b, s, e, fs, edits);
  }
  function fixSplash(b, s, e) {
    if (find(b, utf8("ad_splash"), s, e) < 0 && find(b, utf8("SpaServerData"), s, e) < 0) return null;
    const fs = jFields(b, s, e), edits = new Map();
    for (const x of fs) {
      if ((x.tag === 2 || x.tag === 3 || x.tag === 4) && x.t === 9 && jInt(b, x.vs) > 0) edits.set(x, concat([new Uint8Array(jHeadEnc(x.tag, 9)), jIntEnc(0, 0)]));
    }
    return edits.size ? jRebuild(b, s, e, fs, edits) : null;
  }

  const JCE_AD_SDK_CONFIG = 129513;

  function hasAscii(b, s, e, str) {
    return find(b, utf8(str), s, e) >= 0;
  }

  function jStrEnc(tag, d) {
    if (d.length < 256) return concat([new Uint8Array(jHeadEnc(tag, 6).concat([d.length])), d]);
    const h = new Uint8Array(jHeadEnc(tag, 7).concat([0, 0, 0, 0]));
    put32(h, h.length - 4, d.length);
    return concat([h, d]);
  }

  function jUtf8Str(b, x) {
    if (x.t === 6) return text(b, x.vs + 1, x.e);
    if (x.t === 7) return text(b, x.vs + 4, x.e);
    return null;
  }

  function fixAdSdkConfig(b, s, e) {
    const fs = jFields(b, s, e);
    const jf = fs.find(x => x.tag === 1 && (x.t === 6 || x.t === 7));
    if (!jf) return null;
    const js = jUtf8Str(b, jf);
    if (!js) return null;
    let o;
    try { o = JSON.parse(js); } catch (_) { return null; }
    if (!o || typeof o !== "object" || !o.splashConfig) return null;
    const sp = o.splashConfig;
    sp.splashAdClose = true;
    sp.coldLaunchAdTotalTimeoutIntervalMS = 0;
    sp.hotLaunchAdTotalTimeoutIntervalMS = 0;
    sp.splashRealtimePollTimeout = 0;
    sp.hotSplashRealtimePollTimeout = 0;
    sp.splashPreloadTimeout = 15;
    sp.splashPreloadDelay = 0;
    sp.splashPreloadInterval = 15;
    sp.splashShakeFactorX = "999";
    sp.splashShakeFactorY = "999";
    sp.splashShakeFactorZ = "999";
    sp.splashCpmMaxRetrytimes = 0;
    sp.splashRealtimePollMaxRetryTimes = 0;
    sp.splashPreloadRetryTimes = 0;
    sp.enableLocalSelectionOptimize = false;
    sp.isLocalOptimizing = false;
    sp.videoDownloadStrategy = 0;
    sp.enableColdLaunchContinueSelectSpa = false;
    sp.enableHotLaunchContinueSelectSpa = false;
    sp.enableHotLaunchSplashAd = false;
    sp.enableParallelSelectLocalCPM = false;
    sp.isLandscapeHotStartSplashOpen = false;
    sp.isRealTimeLocalOptimizing = false;
    sp.isRealtimeBestOrderEnable = false;
    sp.enableNoCacheOnlineSelect = false;
    sp.isSupportOnlineSelectCPD = false;
    sp.isSupportMergeLongTermSplashAd = false;
    sp.mergeLongTermSplashAdMaxSize = 0;
    sp.disableLocalOrderSelection = true;
    sp.isQuicNetworkFrame = false;
    sp.splashQuicStrategy = 0;
    if (o.richMediaConfig && typeof o.richMediaConfig === "object") o.richMediaConfig.splashRichAdTimeoutInterval = 0;
    if (o.pendantAdConfig && typeof o.pendantAdConfig === "object") {
      o.pendantAdConfig.openStatus = false;
      o.pendantAdConfig.showTimesPerDay = 0;
      o.pendantAdConfig.openPage = [];
    }
    if (o.feedAdConfig && typeof o.feedAdConfig === "object") {
      o.feedAdConfig.enableFilterCachedFeedsAd = true;
      o.feedAdConfig.enableImmersiveAdFloatButton = false;
    }
    if (o.focusAdConfig && typeof o.focusAdConfig === "object") {
      o.focusAdConfig.focusShakeFactorX = 999;
      o.focusAdConfig.focusShakeFactorY = 999;
      o.focusAdConfig.focusShakeFactorZ = 999;
    }
    if (o.insideVideoAdConfig && typeof o.insideVideoAdConfig === "object") {
      o.insideVideoAdConfig.enableVideoCache = false;
      o.insideVideoAdConfig.maxVideoCacheCount = 0;
      o.insideVideoAdConfig.maxRewardAdCacheCount = 0;
      o.insideVideoAdConfig.insideShakeFactorX = "999";
      o.insideVideoAdConfig.insideShakeFactorY = "999";
      o.insideVideoAdConfig.insideShakeFactorZ = "999";
    }
    if (o.wvpConfig && typeof o.wvpConfig === "object") o.wvpConfig.enableLandingPagePreload = false;
    if (o.templateConfig && typeof o.templateConfig === "object") o.templateConfig.enableSplashTemplate = false;
    const edits = new Map();
    edits.set(jf, jStrEnc(1, utf8(JSON.stringify(o))));
    return jRebuild(b, s, e, fs, edits);
  }

  // Clean 0x09 0x30 tRPC GetSplashPreload & GetSplashRealtimePoll frames (works on both iacc.qq.com inner tRPC and i.video.qq.com raw tRPC)
  function cleanSplashTrpc(u8) {
    if (!u8 || u8.length < 60 || u8[0] !== 0x09 || u8[1] !== 0x30) return null;
    const total = u32(u8, 4);
    const he = 16 + ((u8[8] << 8) | u8[9]);
    if (total !== u8.length || he >= total) return null;

    const isPreload =
      hasAscii(u8, 16, he, "GetSplashPreload") ||
      (u8.length > 300 && hasAscii(u8, he, Math.min(total, he + 6000), "ad_report_params") && (hasAscii(u8, he, total, "0-1440") || hasAscii(u8, he, total, "#aid:")));

    const isRealtime = !isPreload && (
      hasAscii(u8, 16, he, "GetSplashRealtimePoll") ||
      (hasAscii(u8, he, Math.min(total, he + 1200), "lv_material_group=") && (hasAscii(u8, he, total, "AdOpenAppAction") || hasAscii(u8, he, total, "pgdt.gtimg.cn") || hasAscii(u8, he, total, "adsmind.")))
    );

    const isFollowHeart = !isPreload && !isRealtime && (
      hasAscii(u8, he, total, "follow-heart/center.html") ||
      hasAscii(u8, he, total, "pendant_animation_frequency_exposure")
    );

    if (!isPreload && !isRealtime && !isFollowHeart) return null;

    const top = parse(u8, he, total);
    if (!top) return null;
    const f2 = top.find(x => x.f === 2 && x.w === 2);
    if (!f2) return null;
    const l2 = parse(u8, f2.vs, f2.e);
    if (!l2 || isFollowHeart) {
      const edits = new Map();
      edits.set(f2, lenField(2, new Uint8Array(0)));
      const body = rebuild(u8, he, total, top, edits);
      if (!body) return null;
      const out = concat([u8.subarray(0, he), body]);
      put32(out, 4, out.length);
      return out;
    }

    if (isPreload) {
      // Keep every daily schedule date string (l3.f=1 -> l4.f=1 YYYY-MM-DD) with 0 slots & 0 orders, and strip cached order IDs (l2.f=4), forcing QAdSDK to overwrite local disk cache
      const f6 = l2.find(x => x.f === 6 && x.w === 2);
      const dayParts = [];
      const seenDates = new Set();
      if (f6 && f6.e > f6.vs) {
        const l3 = parse(u8, f6.vs, f6.e);
        if (l3) {
          for (const d of l3) {
            if (d.f !== 1 || d.w !== 2) continue;
            const l4 = parse(u8, d.vs, d.e);
            const dt = l4 && l4.find(z => z.f === 1 && z.w === 2);
            if (dt && dt.e > dt.vs) {
              const ds = ascii(u8, dt.vs, dt.e);
              if (ds && !seenDates.has(ds)) {
                seenDates.add(ds);
                dayParts.push(lenField(1, u8.subarray(dt.s, dt.e)));
              }
            }
          }
        }
      }
      const baseMs = Date.now() + 8 * 3600 * 1000;
      for (let off = -1; off <= 5; off++) {
        const iso = new Date(baseMs + off * 86400000).toISOString().slice(0, 10);
        if (!seenDates.has(iso)) {
          seenDates.add(iso);
          dayParts.push(lenField(1, lenField(1, utf8(iso))));
        }
      }
      const emptySchedule = lenField(6, concat(dayParts));
      const kept = l2.filter(x => x.f !== 4 && x.f !== 6).map(x => u8.subarray(x.s, x.e));
      kept.push(emptySchedule);
      const edits = new Map();
      edits.set(f2, lenField(2, concat(kept)));
      const body = rebuild(u8, he, total, top, edits);
      if (!body) return null;
      const out = concat([u8.subarray(0, he), body]);
      put32(out, 4, out.length);
      return out;
    }

    // isRealtime: strip sub-fields 5, 6, 7 (realtime primary & backup ad orders), preserving trace/cookie metadata 1, 2, 4
    if (!l2.some(x => (x.f === 5 || x.f === 6 || x.f === 7) && x.e > x.vs)) return null;
    const kept = l2.filter(x => x.f !== 5 && x.f !== 6 && x.f !== 7).map(x => u8.subarray(x.s, x.e));
    const edits = new Map();
    edits.set(f2, lenField(2, concat(kept)));
    const body = rebuild(u8, he, total, top, edits);
    if (!body) return null;
    const out = concat([u8.subarray(0, he), body]);
    put32(out, 4, out.length);
    return out;
  }

  function onIacc(raw) {
    const b = raw, n = b.length;
    if (n < 100 || b[0] !== 0x13 || u32(b, 1) !== n || b[n - 1] !== 0x03) return null;
    const gz = find(b, new Uint8Array([0x1f, 0x8b, 0x08]), 60, Math.min(n, 140));
    if (gz < 4) return null;

    const cmd = (b[8] << 16) | (b[9] << 8) | b[10];
    const jceFix =
      cmd === JCE_TEEN_CONFIG ? fixTeenConfig :
      cmd === JCE_PLAY_TIPS ? fixPlayTips :
      JCE_ROLL_ADS.indexOf(cmd) >= 0 ? fixRollAds :
      cmd === JCE_PAUSE_AD ? fixPauseAd :
      cmd === JCE_AD_SDK_CONFIG ? fixAdSdkConfig :
      cmd === JCE_SPLASH ? fixSplash : null;

    const inner = gunzip(b.subarray(gz, n - 1));
    const m = inner.length;
    if (u32(b, gz - 4) !== m || m < 18) return null;

    // Branch 1: New QAdSDK (220269+) 0x09 0x30 tRPC tunnelled inside iacc.qq.com 0x13...0x03 envelope (e.g. cmd 0x01626c = 90732)
    if (inner[0] === 0x09 && inner[1] === 0x30) {
      const ni = cleanSplashTrpc(inner);
      if (!ni) return null;
      const head = b.slice(0, gz);
      put32(head, gz - 4, ni.length);
      const out = concat([head, gzip(ni), new Uint8Array([0x03])]);
      put32(out, 1, out.length);
      return out;
    }

    // Branch 2: Classic 0x26...0x28 JCE envelope (splashConfig 129513, pause ad 129196, roll ads 129278/130273, teen 89738, splash 129279)
    if (!jceFix || inner[0] !== 0x26 || u32(inner, 1) !== m || inner[m - 1] !== 0x28) return null;
    const top = jFields(inner, 16, m - 1);
    const body = top.find(x => x.tag === 1 && x.t === 13);
    if (!body) return null;
    jHead(inner, body.vs);
    const bl = jInt(inner, VP), bs = VP;
    if (bs + bl !== body.e) return null;
    const nb = jceFix(inner, bs, bs + bl);
    if (!nb) return null;
    const ni = concat([inner.subarray(0, body.s), jSimpleList(1, nb), inner.subarray(body.e, m)]);
    put32(ni, 1, ni.length);
    const head = b.slice(0, gz);
    put32(head, gz - 4, ni.length);
    const out = concat([head, gzip(ni), new Uint8Array([0x03])]);
    put32(out, 1, out.length);
    return out;
  }

  function patchNoQuic(js) {
    let o;
    try { o = JSON.parse(js); } catch (x) { return null; }
    const q = o && o.quic;
    if (!q || typeof q !== "object" || (q.enabled === false && q.allPbReqEnabled === false && q.allJceReqEnabled === false)) return null;
    q.enabled = false;
    q.allPbReqEnabled = false;
    q.allJceReqEnabled = false;
    return JSON.stringify(o);
  }
  function patchNoPreResolve(js) {
    let o;
    try { o = JSON.parse(js); } catch (x) { return null; }
    if (!o || typeof o !== "object" || Array.isArray(o) || (o.enablePreResolve === false && o.enableNac === false && o.enableHdns === false)) return null;
    o.enablePreResolve = false;
    o.enableNac = false;
    o.enableHdns = false;
    return JSON.stringify(o);
  }
  const AB_PATCH = { ios_nx_netframework_compatible: patchNoQuic, ios_nx_netframework_compatible_bbtf: patchNoQuic, network_resolve_config: patchNoPreResolve };
  // QAdSDK 在 GetTabRemoteConfig 中的开屏超时、Mosaic 互动开屏引擎、QUIC 裸 IP 与摇一摇阈值覆写表
  const AB_RAW_OVERRIDES = {
    iqad_splash_cold_launch_total_timeout_interval_ms: "0",
    iqad_splash_hot_launch_total_timeout_interval_ms: "0",
    iqad_splash_real_time_pull_cold_hold_time: "0",
    iqad_splash_real_time_pull_hot_hold_time: "0",
    iqad_splash_local_logic_cold_reserve_time: "0",
    iqad_splash_local_logic_hot_reserve_time: "0",
    iqad_splash_enable_mosaic_engine: "0",
    iqad_splash_dynamic_native_render_template_id_list: '{"cold":[],"hot":[]}',
    iqad_splash_out_launch_from_match_rules: "[]",
    iqad_splash_pip_hot_splash_config: '{"forbid_pip_hot_splash":1,"min_background_time":99999999}',
    iqad_splash_best_order_download: "0",
    iqad_splash_longterm_order_max_size_normal: "0",
    iqad_splash_longterm_order_max_size_lower: "0",
    iqad_common_try_to_use_quic: "0",
    iqad_splash_enable_save_quic_cert: "0",
    iqad_splash_quic_default_ip: "",
    iqad_splash_quic_connect_timeout: "0",
    iqad_splash_quic_total_timeout: "0",
    iqad_splash_quic_idle_timeout: "0",
    iqad_common_can_use_quic_with_302_redirect_domains: "[]",
    iqad_common_can_use_quic_without_302_redirect_domains: "[]",
    qad_feed_focus_shake_factor_config: '{"shakeFactorX":999,"shakeFactorY":999,"shakeFactorZ":999}',
    iqad_feed_immersive_pendant_show_times_per_day: "0",
    iqad_feed_immersive_pendant_open_page: "[]"
  };
  // QAdSDK 在 GetTabToggle 中的布尔枚举开关覆写表（1 = "0"/false 关闭，2 = "1"/true 开启）
  const AB_TOGGLE_OVERRIDES = {
    iqad_splash_forbid_splash: 2,
    iqad_common_enable_clean_ad_cache: 2,
    iqad_splash_use_pb_request: 1,
    iqad_splash_pb_request_force_quic: 1,
    iqad_splash_pb_quic_use_cached_ip: 1,
    iqad_splash_use_pb_quic_default_ip: 1,
    iqad_splash_enable_quic_preconnect: 1,
    iqad_common_delay_cgi_quic_register_after_splash: 1,
    iqad_splash_enable_use_mosaic_custom_player: 1,
    iqad_splash_enable_preload_splash_container_view: 1,
    iqad_splash_enable_pre_set_splash_window_level: 1,
    iqad_splash_hot_splash_show_when_enter_foreground: 1,
    iqad_reward_enable_show_pendant_in_immersive_list: 1,
    iqad_feed_detail_page_enable_kmm_ad: 1,
    iqad_feed_detail_page_enable_kmm_pad_ad: 1
  };
  // App 远程开关里的「简洁模式」带一个底栏裁剪功能：开关列表里没有就补一条，有就改成我们的白名单。
  const TAB_CUT_KEY = "simple_mode_config";
  function tabCutJson(js) {
    let o = {};
    try { if (js) o = JSON.parse(js) || {}; } catch (x) { o = {}; }
    if (typeof o !== "object" || Array.isArray(o)) o = {};
    const lc = o.launch_config && typeof o.launch_config === "object" ? o.launch_config : {};
    lc.enable = 1;
    lc.delay_create_tab_enable = 1;
    if (typeof lc.delay_create_tab_whitelist !== "string") lc.delay_create_tab_whitelist = "";
    const fc = o.feature_config && typeof o.feature_config === "object" ? o.feature_config : {};
    fc.enable = 1;
    fc.tab_bar_cut_enable = 1;
    fc.tab_bar_cut_whitelist = TAB_CUT_LIST;
    const out = { enable: 1, setting_enable: 1, launch_config: lc, feature_config: fc };
    for (const k of Object.keys(o)) if (!(k in out)) out[k] = o[k];
    return JSON.stringify(out);
  }
  function addTabCut(u8) {
    const top = parse(u8, 0, u8.length);
    if (!top) return null;
    const keyB = utf8(TAB_CUT_KEY);
    for (const x of top) {
      if (x.f !== 3 || x.w !== 2 || find(u8, keyB, x.vs, x.e) < 0) continue;
      const ef = parse(u8, x.vs, x.e);
      const k = ef && ef.find(z => z.f === 1 && z.w === 2), v = ef && ef.find(z => z.f === 2 && z.w === 2);
      if (!k || !v || ascii(u8, k.vs, k.e) !== TAB_CUT_KEY) continue;
      const vf = parse(u8, v.vs, v.e), j = vf && vf.find(z => z.f === 1 && z.w === 2);
      const nj = tabCutJson(j ? text(u8, j.vs, j.e) : "");
      const vm = new Map();
      if (j) vm.set(j, lenField(1, utf8(nj)));
      const nv = j ? rebuild(u8, v.vs, v.e, vf, vm) : concat([lenField(1, utf8(nj)), u8.subarray(v.vs, v.e)]);
      const em = new Map(); em.set(v, lenField(2, nv));
      const ex = new Map(); ex.set(x, lenField(3, rebuild(u8, x.vs, x.e, ef, em)));
      return rebuild(u8, 0, u8.length, top, ex);
    }
    const TAB_CUT_EXP_ID = 11276; // 这个开关在服务器上的实验编号
    const entry = concat([lenField(1, keyB), lenField(2, concat([lenField(1, utf8(tabCutJson(""))), ev(16), ev(TAB_CUT_EXP_ID), lenField(4, keyB)]))]);
    return concat([u8, lenField(3, entry)]);
  }
  function onAbConfig(raw) {
    let u8 = raw, gz = false;
    if (u8[0] === 0x1f && u8[1] === 0x8b) { u8 = gunzip(u8); gz = true; }
    const top = parse(u8, 0, u8.length);
    if (!top) return null;
    const edits = new Map();
    for (const x of top) {
      if (x.f !== 3 || x.w !== 2) continue;
      const ef = parse(u8, x.vs, x.e);
      const k = ef && ef.find(z => z.f === 1 && z.w === 2), v = ef && ef.find(z => z.f === 2 && z.w === 2);
      const key = k && v ? ascii(u8, k.vs, k.e) : null;
      if (!key) continue;
      const isPatch = Object.prototype.hasOwnProperty.call(AB_PATCH, key);
      const isRaw = !isPatch && Object.prototype.hasOwnProperty.call(AB_RAW_OVERRIDES, key);
      if (!isPatch && !isRaw) continue;
      const vf = parse(u8, v.vs, v.e), j = vf && vf.find(z => z.f === 1 && z.w === 2);
      if (isPatch) {
        if (!j) continue;
        const js = text(u8, j.vs, j.e), nj = js ? AB_PATCH[key](js) : null;
        if (!nj) continue;
        const vm = new Map();
        vm.set(j, lenField(1, utf8(nj)));
        const em = new Map();
        em.set(v, lenField(2, rebuild(u8, v.vs, v.e, vf, vm)));
        edits.set(x, lenField(3, rebuild(u8, x.vs, x.e, ef, em)));
      } else {
        const wantStr = AB_RAW_OVERRIDES[key];
        const curStr = j ? text(u8, j.vs, j.e) : null;
        if (curStr === wantStr) continue;
        const wb = utf8(wantStr);
        let nv;
        if (j && vf) {
          const vm = new Map();
          vm.set(j, lenField(1, wb));
          nv = rebuild(u8, v.vs, v.e, vf, vm);
        } else {
          nv = concat([lenField(1, wb), u8.subarray(v.vs, v.e)]);
        }
        const em = new Map();
        em.set(v, lenField(2, nv));
        edits.set(x, lenField(3, rebuild(u8, x.vs, x.e, ef, em)));
      }
    }
    let out = rebuild(u8, 0, u8.length, top, edits);
    if (ENABLE_CUT_TABS && top.some(x => x.f === 1 && x.w === 0)) out = addTabCut(out || u8) || out;
    if (!out) return null;
    return gz ? gzip(out) : out;
  }
  function encodeToggleEntry(keyB, boolVal) {
    return lenField(3, concat([
      lenField(1, keyB),
      lenField(2, concat([lenField(1, keyB), ev(16), ev(boolVal), ev(32), ev(48)]))
    ]));
  }
  function onAbToggle(raw) {
    let u8 = raw, gz = false;
    if (u8[0] === 0x1f && u8[1] === 0x8b) { u8 = gunzip(u8); gz = true; }
    if (!hasAscii(u8, 0, u8.length, "iqad_")) return null;
    const top = parse(u8, 0, u8.length);
    if (!top || !top.some(x => x.f === 1 && x.w === 0 && x.v === 100)) return null;
    const edits = new Map();
    let sawForbidSplash = false;
    for (const x of top) {
      if (x.f !== 3 || x.w !== 2) continue;
      const ef = parse(u8, x.vs, x.e);
      const k = ef && ef.find(z => z.f === 1 && z.w === 2), v = ef && ef.find(z => z.f === 2 && z.w === 2);
      const key = k && v ? ascii(u8, k.vs, k.e) : null;
      if (!key || !Object.prototype.hasOwnProperty.call(AB_TOGGLE_OVERRIDES, key)) continue;
      if (key === "iqad_splash_forbid_splash") sawForbidSplash = true;
      const want = AB_TOGGLE_OVERRIDES[key];
      const vf = parse(u8, v.vs, v.e);
      const f2 = vf && vf.find(z => z.f === 2 && z.w === 0);
      const f3 = vf && vf.find(z => z.f === 3 && z.w === 2);
      if (f2 && f2.v === want && !f3) continue;
      edits.set(x, encodeToggleEntry(u8.subarray(k.vs, k.e), want));
    }
    let out = rebuild(u8, 0, u8.length, top, edits);
    if (!sawForbidSplash) {
      out = concat([out || u8, encodeToggleEntry(utf8("iqad_splash_forbid_splash"), 2)]);
    }
    if (!out) return null;
    return gz ? gzip(out) : out;
  }
  function cleanRawSplashPb(u8, path) {
    const isPreload = /\/GetSplashPreload$/i.test(path) ||
      (u8.length > 200 && hasAscii(u8, 0, Math.min(u8.length, 6000), "ad_report_params") && (hasAscii(u8, 0, u8.length, "0-1440") || hasAscii(u8, 0, u8.length, "#aid:")));
    const isRealtime = !isPreload && (/\/GetSplashRealtimePoll$/i.test(path) ||
      (hasAscii(u8, 0, Math.min(u8.length, 1200), "lv_material_group=") && (hasAscii(u8, 0, u8.length, "AdOpenAppAction") || hasAscii(u8, 0, u8.length, "pgdt.gtimg.cn") || hasAscii(u8, 0, u8.length, "adsmind."))));
    if (!isPreload && !isRealtime) return null;
    // Wrap in temporary 16-byte 0x09 0x30 frame if raw PB is GetSplashRsp body, or direct l2 message
    const top = parse(u8, 0, u8.length);
    if (!top) return isRealtime ? new Uint8Array(0) : null;
    const hasTopF2 = top.length <= 4 && top.some(x => x.f === 2 && x.w === 2) && !top.some(x => x.f === 6 && x.w === 2);
    const wrapped = hasTopF2 ? u8 : lenField(2, u8);
    const hdr = new Uint8Array(16);
    hdr[0] = 0x09; hdr[1] = 0x30;
    const fakeName = lenField(7, utf8(isPreload ? "/trpc.business_splash.ad_ssp_splash.splashService/GetSplashPreload" : "/trpc.business_splash.ad_ssp_splash.splashService/GetSplashRealtimePoll"));
    const frame = concat([hdr, fakeName, wrapped]);
    put32(frame, 4, frame.length);
    frame[8] = (fakeName.length >> 8) & 255; frame[9] = fakeName.length & 255;
    const cleaned = cleanSplashTrpc(frame);
    if (!cleaned) return isRealtime ? new Uint8Array(0) : null;
    const che = 16 + ((cleaned[8] << 8) | cleaned[9]);
    const cbody = cleaned.subarray(che);
    if (hasTopF2) return cbody;
    const ctop = parse(cbody, 0, cbody.length);
    const cf2 = ctop && ctop.find(x => x.f === 2 && x.w === 2);
    return cf2 ? cbody.subarray(cf2.vs, cf2.e) : new Uint8Array(0);
  }
  function onPbAccessResponse(raw, path) {
    let u8 = raw, gz = false;
    if (u8[0] === 0x1f && u8[1] === 0x8b) { u8 = gunzip(u8); gz = true; }
    if (u8.length >= 16 && u8[0] === 0x09 && u8[1] === 0x30) return onTrpcResponse(raw);
    const sp = cleanRawSplashPb(u8, path);
    if (sp) return gz ? gzip(sp) : sp;
    if (path && BLOCK_FUNCS.indexOf(path) >= 0) {
      const empty = new Uint8Array(0);
      return gz ? gzip(empty) : empty;
    }
    if (u8.length >= 64) {
      indexMarkers(u8, 0, u8.length);
      const body = transform(u8, 0, u8.length);
      if (body) return gz ? gzip(body) : body;
    }
    return null;
  }

  function getHeaderCaseInsensitive(headers, target) {
    if (!headers || typeof headers !== "object") return "";
    const low = target.toLowerCase();
    for (const k of Object.keys(headers)) {
      if (k.toLowerCase() === low) return String(headers[k] || "");
    }
    return "";
  }
  function doneBinary(r) {
    if (!r) { $done({}); return; }
    const isQX = typeof $task !== "undefined";
    $done(isQX ? { bodyBytes: toBuf(r) } : { body: r });
  }
  function main() {
    const url = ($request && $request.url) || "", host = (url.split("/")[2] || "").split(":")[0];
    const cleanPath = url.replace(/^https?:\/\/[^\/]+/, "").split("?")[0] || "/";
    const isPbHost = host === "pbaccess.video.qq.com" || host === "tpbaccess.video.qq.com";
    const isResp = typeof $response !== "undefined" && $response !== null;
    try {
      if (!isResp) {
        const rawBody = $request ? ($request.bodyBytes !== undefined ? $request.bodyBytes : $request.body) : null;
        const b = (host === "i.video.qq.com" || isPbHost) ? toU8(rawBody) : null;
        const r = b && b.length ? onTrpcRequest(b) : null;
        doneBinary(r);
        return;
      }
      if (host === "rdelivery.qq.com") {
        if (!ENABLE_CUT_TABS) { $done({}); return; }
        let s = "";
        if (typeof $response.body === "string") s = $response.body;
        else {
          const ub = toU8($response.bodyBytes !== undefined ? $response.bodyBytes : $response.body);
          if (ub) s = text(ub, 0, ub.length) || "";
        }
        const o = /"tab_gray"\s*:\s*true/.test(s) ? s.replace(/("tab_gray"\s*:\s*)true/, "$1false") : null;
        $done(o ? { body: o } : {});
        return;
      }
      const rawResp = $response.bodyBytes !== undefined ? $response.bodyBytes : $response.body;
      const b = toU8(rawResp);
      let r = null;
      if (b && b.length) {
        if (host === "i.video.qq.com") r = onTrpcResponse(b);
        else if (isPbHost) r = onPbAccessResponse(b, cleanPath);
        else if (host === "iacc.qq.com") r = onIacc(b);
        else if (host === "config.ab.qq.com") {
          const ua = getHeaderCaseInsensitive($request && $request.headers, "user-agent");
          if (!ua || /live4iphone|qqlive/i.test(ua)) {
            if (cleanPath.endsWith("/tab/GetTabRemoteConfig")) r = onAbConfig(b);
            else if (cleanPath.endsWith("/tab/GetTabToggle")) r = onAbToggle(b);
          }
        }
      }
      doneBinary(r);
    } catch (e) {
      console.log("txvideo-ad-clean: " + e);
      $done({});
    }
  }
  main();
})();
