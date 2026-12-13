/*
 * Txvideoad.surge.v1.27.js（v1.27：补上 App「简洁模式」的另一半开关 launch_config——光开 feature_config 的底栏裁剪，
 *   App 不进简洁模式，裁剪不生效（16:00、16:32 抓包：开关已带上，底栏照旧 5 个）；开关条目补上实验编号，和服务器正常下发的格式一致。
 * v1.26：v1.26：加一个测试用法——tabbar 填「测试」时不删任何入口，只把底栏数据里的「个人中心」改名「我的测」，
 *   用来判断 App 到底用不用接口下发的底栏（15:54、16:00 两次抓包：接口只给 3 个，App 仍是 5 个）。其余与 v1.25 相同。
 * v1.25：v1.25：除了改底栏数据，再给 App 的远程开关补一条「底栏裁剪」，告诉 App 只显示要留的入口——
 *   9.04.90 开屏先用本地存的底栏，光改底栏数据不够（15:54 抓包：接口已只剩 3 个，App 仍是 5 个）。
 * v1.24：底栏精简改成自己的写法——直接改 App 画底栏用的那份底栏数据，并换掉它的版本号，
 *   不再借用 App 的「简洁模式」；模块参数名改成 Surge 认的英文 tabbar / hide_more，值照样写中文。其余去广告逻辑与 v1.21 相同）
 * 去广告部分基于 TG@ZenMoFiShi (TxvideoAD.snippet / Txvideoad.js, 2026-11-03)
 * Surge adaptation: Dual support for Surge ($request.body / $response.body Uint8Array)
 * and Quantumult X (bodyBytes ArrayBuffer), plus Surge module arguments.
 */
(() => {
  function parseArgs(raw) {
    const out = {};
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
  const TAB_PROBE = /^\s*测试\s*$/.test(String(ARGS.tabbar || ""));
  const TAB_PROBE_NAME = "我的测";
  function pickTabs() {
    if (TAB_PROBE) return null;
    let v = ARGS.tabbar != null ? ARGS.tabbar : ARGS["底栏"];
    if (v == null && (ARGS.cut_tabs === "1" || ARGS.cut_tabs === "true")) v = "首页+会员+我的";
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
  const ENABLE_DROP_MORE = isOn(ARGS.hide_more != null ? ARGS.hide_more : ARGS["隐藏更多功能"] != null ? ARGS["隐藏更多功能"] : ARGS.drop_more, true);
  const AD_ANY = ["AdResponseInfo", "InnerAdPromotionEventList", "InnerAdCommonPromotionEventActivityList", "LoadingConfig", "PreloadResourceInfo", "AdFeedInfo"];
  const DROP_MODULES = ENABLE_DROP_MORE ? ["user_center_more_function"] : [];
  const AD_MODULE_IDS = ["outerPaster"];
  const FEED_MODULE_TAGS = ["waterfall_feeds_module_mergeid"];
  const MARKERS = ["AdFeedInfo", "AdResponseInfo", "InnerAd", "LoadingConfig", "PreloadResourceInfo", "GetTabListRsp", "_ad", "teenager_popup_ctrl"].concat(DROP_MODULES);
  const BLOCK_FUNCS = [
    "/trpc.business_splash.ad_ssp_splash.splashService/GetSplashPreload",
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
    "/trpc.business_feeds.video_ad_ssp_feeds.ServerAdFeedsVideo/GetPersonalCenterAdData"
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
  // 测试用：不删入口，只把「个人中心」改名，并换版本号
  function tabProbe(b, x) {
    if (anyName(b, x.vs, x.e) !== "GetTabListRsp") return null;
    const rest = parse(b, ANYV, x.e);
    const v = rest && rest.find(r => r.f === 2 && r.w === 2);
    const vf = v && parse(b, v.vs, v.e);
    if (!vf) return null;
    const edits = new Map();
    for (const it of vf.filter(r => r.f === 1 && r.w === 2)) {
      const k = tabEntryKind(b, it);
      if (!k || k.key !== "personal_entrance") continue;
      const t = k.ik.find(r => r.f === 3 && r.w === 2);
      if (!t) return null;
      const m = new Map(); m.set(t, lenField(3, utf8(TAB_PROBE_NAME)));
      edits.set(it, lenField(1, rebuild(b, it.vs, it.e, k.ik, m)));
    }
    if (!edits.size) return null;
    const ver = vf.find(r => r.f === 4 && r.w === 2), old = ver ? ascii(b, ver.vs, ver.e) : null;
    if (old && /^\d{6,}$/.test(old)) edits.set(ver, lenField(4, utf8(old.slice(0, -5) + "13579")));
    const nvf = rebuild(b, v.vs, v.e, vf, edits);
    return nvf ? lenField(x.f, concat([b.subarray(x.vs, v.s), lenField(2, nvf), b.subarray(v.e, x.e)])) : null;
  }
  function tabFix(b, x) {
    if (TAB_PROBE) return tabProbe(b, x);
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
  function onTrpcResponse(raw) {
    let u8 = raw, gz = false;
    if (u8[0] === 0x1f && u8[1] === 0x8b) { u8 = gunzip(u8); gz = true; }
    const fr = trpcFrame(u8);
    if (!fr) return null;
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
  function onJce(raw) {
    const b = raw, n = b.length;
    if (n < 100 || b[0] !== 0x13 || u32(b, 1) !== n || b[n - 1] !== 0x03) return null;
    const cmd = (b[8] << 16) | (b[9] << 8) | b[10];
    const fix = cmd === JCE_TEEN_CONFIG ? fixTeenConfig : cmd === JCE_PLAY_TIPS ? fixPlayTips : JCE_ROLL_ADS.indexOf(cmd) >= 0 ? fixRollAds : cmd === JCE_PAUSE_AD ? fixPauseAd : cmd === JCE_SPLASH ? fixSplash : null;
    if (!fix) return null;
    const gz = find(b, new Uint8Array([0x1f, 0x8b, 0x08]), 60, Math.min(n, 140));
    if (gz < 4) return null;
    const inner = gunzip(b.subarray(gz, n - 1));
    const m = inner.length;
    if (u32(b, gz - 4) !== m || m < 18 || inner[0] !== 0x26 || u32(inner, 1) !== m || inner[m - 1] !== 0x28) return null;
    const top = jFields(inner, 16, m - 1), body = top.find(x => x.tag === 1 && x.t === 13);
    if (!body) return null;
    jHead(inner, body.vs);
    const bl = jInt(inner, VP), bs = VP;
    if (bs + bl !== body.e) return null;
    const nb = fix(inner, bs, bs + bl);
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
  const AB_NEEDLES = [utf8("ios_nx_netframework_compatible"), utf8("network_resolve_config")];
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
    return JSON.stringify({ enable: 1, launch_config: lc, feature_config: fc });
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
      if (x.f !== 3 || x.w !== 2 || !AB_NEEDLES.some(kb => find(u8, kb, x.vs, x.e) >= 0)) continue;
      const ef = parse(u8, x.vs, x.e);
      const k = ef && ef.find(z => z.f === 1 && z.w === 2), v = ef && ef.find(z => z.f === 2 && z.w === 2);
      const key = k && v ? ascii(u8, k.vs, k.e) : null;
      if (!key || !Object.prototype.hasOwnProperty.call(AB_PATCH, key)) continue;
      const vf = parse(u8, v.vs, v.e), j = vf && vf.find(z => z.f === 1 && z.w === 2);
      if (!j) continue;
      const js = text(u8, j.vs, j.e), nj = js ? AB_PATCH[key](js) : null;
      if (!nj) continue;
      const vm = new Map();
      vm.set(j, lenField(1, utf8(nj)));
      const nv = rebuild(u8, v.vs, v.e, vf, vm);
      const em = new Map();
      em.set(v, lenField(2, nv));
      edits.set(x, lenField(3, rebuild(u8, x.vs, x.e, ef, em)));
    }
    let out = rebuild(u8, 0, u8.length, top, edits);
    if (ENABLE_CUT_TABS && top.some(x => x.f === 1 && x.w === 0)) out = addTabCut(out || u8);
    if (!out) return null;
    return gz ? gzip(out) : out;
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
    const isResp = typeof $response !== "undefined" && $response !== null;
    try {
      if (!isResp) {
        const rawBody = $request ? ($request.bodyBytes !== undefined ? $request.bodyBytes : $request.body) : null;
        const b = host === "i.video.qq.com" ? toU8(rawBody) : null;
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
        else if (host === "iacc.qq.com") r = onJce(b);
        else if (host === "config.ab.qq.com" && url.split("?")[0].endsWith("/tab/GetTabRemoteConfig")) {
          const ua = getHeaderCaseInsensitive($request && $request.headers, "user-agent");
          if (!ua || /live4iphone|qqlive/i.test(ua)) r = onAbConfig(b);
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
