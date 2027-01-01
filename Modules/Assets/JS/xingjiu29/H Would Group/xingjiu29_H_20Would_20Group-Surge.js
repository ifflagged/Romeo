(() => {
  var S = [
    7,
    12,
    17,
    22,
    7,
    12,
    17,
    22,
    7,
    12,
    17,
    22,
    7,
    12,
    17,
    22,
    5,
    9,
    14,
    20,
    5,
    9,
    14,
    20,
    5,
    9,
    14,
    20,
    5,
    9,
    14,
    20,
    4,
    11,
    16,
    23,
    4,
    11,
    16,
    23,
    4,
    11,
    16,
    23,
    4,
    11,
    16,
    23,
    6,
    10,
    15,
    21,
    6,
    10,
    15,
    21,
    6,
    10,
    15,
    21,
    6,
    10,
    15,
    21
  ];
  var K = [
    3614090360,
    3905402710,
    606105819,
    3250441966,
    4118548399,
    1200080426,
    2821735955,
    4249261313,
    1770035416,
    2336552879,
    4294925233,
    2304563134,
    1804603682,
    4254626195,
    2792965006,
    1236535329,
    4129170786,
    3225465664,
    643717713,
    3921069994,
    3593408605,
    38016083,
    3634488961,
    3889429448,
    568446438,
    3275163606,
    4107603335,
    1163531501,
    2850285829,
    4243563512,
    1735328473,
    2368359562,
    4294588738,
    2272392833,
    1839030562,
    4259657740,
    2763975236,
    1272893353,
    4139469664,
    3200236656,
    681279174,
    3936430074,
    3572445317,
    76029189,
    3654602809,
    3873151461,
    530742520,
    3299628645,
    4096336452,
    1126891415,
    2878612391,
    4237533241,
    1700485571,
    2399980690,
    4293915773,
    2240044497,
    1873313359,
    4264355552,
    2734768916,
    1309151649,
    4149444226,
    3174756917,
    718787259,
    3951481745
  ];
  function utf8Bytes(str) {
    const out = [];
    for (let i = 0; i < str.length; i++) {
      let c = str.charCodeAt(i);
      if (c < 128) {
        out.push(c);
      } else if (c < 2048) {
        out.push(192 | c >> 6, 128 | c & 63);
      } else if (c >= 55296 && c <= 56319 && i + 1 < str.length) {
        const next = str.charCodeAt(i + 1);
        if (next >= 56320 && next <= 57343) {
          c = 65536 + (c - 55296 << 10) + (next - 56320);
          i++;
          out.push(240 | c >> 18, 128 | c >> 12 & 63, 128 | c >> 6 & 63, 128 | c & 63);
        } else {
          out.push(224 | c >> 12, 128 | c >> 6 & 63, 128 | c & 63);
        }
      } else {
        out.push(224 | c >> 12, 128 | c >> 6 & 63, 128 | c & 63);
      }
    }
    return out;
  }
  function toHexLE(n) {
    let s = "";
    for (let i = 0; i < 4; i++) {
      const v = n >>> i * 8 & 255;
      s += (v < 16 ? "0" : "") + v.toString(16);
    }
    return s;
  }
  function md5Utf8(str) {
    const bytes = utf8Bytes(str);
    const bitLen = bytes.length * 8;
    bytes.push(128);
    while (bytes.length % 64 !== 56) bytes.push(0);
    const lo = bitLen >>> 0;
    const hi = Math.floor(bitLen / 4294967296) >>> 0;
    bytes.push(lo & 255, lo >>> 8 & 255, lo >>> 16 & 255, lo >>> 24 & 255, hi & 255, hi >>> 8 & 255, hi >>> 16 & 255, hi >>> 24 & 255);
    let a0 = 1732584193;
    let b0 = 4023233417;
    let c0 = 2562383102;
    let d0 = 271733878;
    const m = new Array(16);
    for (let offset = 0; offset < bytes.length; offset += 64) {
      for (let j = 0; j < 16; j++) {
        const idx = offset + j * 4;
        m[j] = bytes[idx] | bytes[idx + 1] << 8 | bytes[idx + 2] << 16 | bytes[idx + 3] << 24;
      }
      let a = a0;
      let b = b0;
      let c = c0;
      let d = d0;
      for (let i = 0; i < 64; i++) {
        let f;
        let g;
        if (i < 16) {
          f = b & c | ~b & d;
          g = i;
        } else if (i < 32) {
          f = d & b | ~d & c;
          g = (5 * i + 1) % 16;
        } else if (i < 48) {
          f = b ^ c ^ d;
          g = (3 * i + 5) % 16;
        } else {
          f = c ^ (b | ~d);
          g = 7 * i % 16;
        }
        const sum = a + f + K[i] + m[g] | 0;
        const rot = sum << S[i] | sum >>> 32 - S[i];
        a = d;
        d = c;
        c = b;
        b = b + rot | 0;
      }
      a0 = a0 + a | 0;
      b0 = b0 + b | 0;
      c0 = c0 + c | 0;
      d0 = d0 + d | 0;
    }
    return toHexLE(a0) + toHexLE(b0) + toHexLE(c0) + toHexLE(d0);
  }

  var DEFAULT_OPTS = {
    removeTabMall: true,
    removeTabService: true,
    removeTabMember: true,
    removeSearchWord: true,
    removeHomeNewGuest: true,
    removeHomeQuickEntry: true,
    removeHomeMember: true,
    removeHomeActivity: true,
    removeHomeBrand: true,
    removeHomeAbout: true,
    removeMeTools: true,
    removeDetailRecommend: true
  };
  var STATIC_CFGS = {
    tabbarConfig_45: true,
    HomeConfig_45: true,
    PersonalConfig: true,
    memberCenterMarketingConfig: true
  };
  var MARK = "X-Huazhu-Clean";
  var CACHE_TTL_MS = 24 * 60 * 60 * 1e3;
  var JSON_HEADERS = { "Content-Type": "application/json;charset=UTF-8" };
  var metaKey = (cfg) => `HuazhuClean.Meta.${cfg}`;
  var bodyKey = (cfg) => `HuazhuClean.Body.${cfg}`;
  var rawKey = (cfg) => `HuazhuClean.Raw.${cfg}`;
  function toBool(val, fallback) {
    if (typeof val === "boolean") return val;
    if (typeof val === "number") return val !== 0;
    if (typeof val === "string") {
      const s = val.replace(/^['"]|['"]$/g, "").trim().toLowerCase();
      if (s === "false" || s === "0" || s === "no" || s === "off" || s === "keep" || s === "否" || s === "关" || s === "保留") return false;
      if (s === "true" || s === "1" || s === "yes" || s === "on" || s === "remove" || s === "是" || s === "开" || s === "去除") return true;
    }
    return fallback;
  }
  function parseQueryArgs(raw) {
    const out = {};
    if (typeof raw !== "string") return out;
    let s = raw.trim();
    if (s.length >= 2 && s[0] === '"' && s[s.length - 1] === '"' || s.length >= 2 && s[0] === "'" && s[s.length - 1] === "'") {
      s = s.slice(1, -1).trim();
    }
    if (!s) return out;
    if (s[0] === "{") {
      try {
        return JSON.parse(s);
      } catch {
      }
    }
    for (const pair of s.split("&")) {
      const eq = pair.indexOf("=");
      if (eq <= 0) continue;
      const k = decodeURIComponent(pair.slice(0, eq).trim());
      const v = decodeURIComponent(pair.slice(eq + 1).trim());
      out[k] = v;
    }
    return out;
  }
  function optsSignature(cfg, o) {
    const b = (v) => v ? "1" : "0";
    switch (cfg) {
      case "tabbarConfig_45":
        return `t:${b(o.removeTabMall)}${b(o.removeTabService)}${b(o.removeTabMember)}`;
      case "HomeConfig_45":
        return `h:${b(o.removeHomeNewGuest)}${b(o.removeHomeQuickEntry)}${b(o.removeHomeMember)}${b(o.removeHomeActivity)}${b(o.removeHomeBrand)}${b(o.removeHomeAbout)}`;
      case "PersonalConfig":
        return `p:${b(o.removeMeTools)}`;
      default:
        return "m:1";
    }
  }
  function verNum(ver) {
    if (typeof ver === "string" && ver.length >= 17 && ver.indexOf("PRD") === 0) {
      const n = Number(ver.slice(3, 17));
      if (!Number.isNaN(n)) return n;
    }
    return 0;
  }
  function nextVersion(prevVer, reqVer) {
    const tail = `00000000000${String(Date.now()).slice(-11)}`.slice(-11);
    let num = Number(`209${tail}`);
    const floor = Math.max(verNum(prevVer), verNum(reqVer));
    if (num <= floor) num = floor + 1;
    return `PRD${num}`;
  }
  function appendQuery(url, key, val) {
    return `${url}${url.indexOf("?") === -1 ? "?" : "&"}${encodeURIComponent(key)}=${encodeURIComponent(val)}`;
  }
  function queryParam(url, key) {
    const q = url.indexOf("?");
    if (q === -1) return "";
    for (const p of url.slice(q + 1).split("&")) {
      const eq = p.indexOf("=");
      if (eq > 0 && decodeURIComponent(p.slice(0, eq)) === key) return decodeURIComponent(p.slice(eq + 1));
    }
    return "";
  }
  function cfgFromUrl(url) {
    if (url.indexOf("/frontconf/tabbarconfig_45/") !== -1) return "tabbarConfig_45";
    if (url.indexOf("/frontconf/homeconfig_45/") !== -1) return "HomeConfig_45";
    if (url.indexOf("/frontconf/personalconfig/") !== -1) return "PersonalConfig";
    if (url.indexOf("/frontconf/membercentermarketingconfig/") !== -1) return "memberCenterMarketingConfig";
    return "";
  }
  function findHeader(headers, name) {
    if (!headers) return void 0;
    const lower = name.toLowerCase();
    for (const k in headers) if (k.toLowerCase() === lower) return headers[k];
    return void 0;
  }
  function filterTabbar(obj, o) {
    if (!obj.content || !Array.isArray(obj.content.tabbar)) return false;
    let changed = false;
    if (Array.isArray(obj.content.guideToast) && obj.content.guideToast.length > 0) {
      obj.content.guideToast = [];
      changed = true;
    }
    const before = obj.content.tabbar.length;
    obj.content.tabbar = obj.content.tabbar.filter((item) => {
      if (!item || !item.attributes) return true;
      const type = String(item.attributes.type || "");
      const name = String(item.attributes.tabName || "");
      if (o.removeTabMall && (type === "5" || name === "商城" || name === "逛逛")) return false;
      if (o.removeTabService && (type === "2" || name === "服务")) return false;
      if (o.removeTabMember && (type === "6" || name === "华住号" || name === "会员" && type !== "4")) return false;
      return true;
    });
    if (obj.content.tabbar.length !== before) changed = true;
    return changed;
  }
  function filterHome(obj, o) {
    if (!obj.content || typeof obj.content !== "object") return false;
    let changed = false;
    if (Array.isArray(obj.content.components)) {
      const next = [];
      for (const item of obj.content.components) {
        const t = item && item.attributes && item.attributes.type;
        if (t === "dynamic_banner") {
          changed = true;
          continue;
        }
        if (o.removeHomeNewGuest && t === "dynamic_coupon_notice") {
          changed = true;
          continue;
        }
        if (o.removeHomeQuickEntry && (t === "dynamic_function_btn" || t === "dynamic_function_position" || t === "dynamic_function_btn_harmony" || t === "dynamic_function_btn_xcx")) {
          changed = true;
          continue;
        }
        if (o.removeHomeMember && (t === "dynamic_member_group" || t === "dynamic_member_group_new")) {
          changed = true;
          continue;
        }
        if (o.removeHomeActivity && t === "dynamic_selection_group") {
          changed = true;
          continue;
        }
        if (o.removeHomeAbout && t === "dynamic_huazhuWorld_group") {
          changed = true;
          continue;
        }
        if (o.removeHomeBrand && t === "dynamic_brand_group") {
          changed = true;
          continue;
        }
        if (t === "dynamic_brand_zone_group") {
          if (o.removeHomeBrand && o.removeHomeAbout) {
            changed = true;
            continue;
          }
          if (o.removeHomeAbout && item.attributes.data && item.attributes.data.footer) {
            delete item.attributes.data.footer;
            changed = true;
          }
        }
        next.push(item);
      }
      if (changed) obj.content.components = next;
    }
    if (o.removeHomeAbout && Array.isArray(obj.content.commonData)) {
      for (const cd of obj.content.commonData) {
        if (cd && cd.attributes && Array.isArray(cd.attributes.understandList) && cd.attributes.understandList.length > 0) {
          cd.attributes.understandList = [];
          changed = true;
        }
      }
    }
    return changed;
  }
  function filterPersonal(obj, o) {
    if (!obj.content || typeof obj.content !== "object") return false;
    let changed = false;
    if (Array.isArray(obj.content.middleBanner) && obj.content.middleBanner.length > 0) {
      obj.content.middleBanner = [];
      changed = true;
    }
    if (o.removeMeTools) {
      for (const k of ["usualTools", "usualToolsIndex", "usualToolsNew"]) {
        if (Array.isArray(obj.content[k]) && obj.content[k].length > 0) {
          obj.content[k] = [];
          changed = true;
        }
      }
    }
    return changed;
  }
  function filterMarketing(obj) {
    if (!obj.content || typeof obj.content !== "object") return false;
    if (Array.isArray(obj.content.middleBanner) && obj.content.middleBanner.length > 0) {
      obj.content.middleBanner = [];
      return true;
    }
    return false;
  }
  function transformStatic(cfg, obj, o, forcedVer) {
    if (forcedVer) obj.cfgVersion = forcedVer;
    switch (cfg) {
      case "tabbarConfig_45":
        return filterTabbar(obj, o);
      case "HomeConfig_45":
        return filterHome(obj, o);
      case "PersonalConfig":
        return filterPersonal(obj, o);
      default:
        return filterMarketing(obj);
    }
  }
  function runHuazhu(env) {
    const readJson = (key) => {
      const raw = env.read(key);
      if (!raw) return null;
      try {
        return JSON.parse(raw);
      } catch {
        return null;
      }
    };
    const writeJson = (key, val) => env.write(key, JSON.stringify(val));
    function cleanRequestHeaders(headers) {
      const out = {};
      for (const k in headers || {}) {
        const lk = k.toLowerCase();
        if (lk === "host" || lk === "content-length" || lk === ":authority" || lk === "if-none-match" || lk === "if-modified-since") continue;
        out[k] = headers[k];
      }
      out[MARK] = "1";
      if (env.extraHeader) out[env.extraHeader[0]] = env.extraHeader[1];
      return out;
    }
    function staticMetaResponse(cfg, meta) {
      env.respond(
        200,
        JSON_HEADERS,
        JSON.stringify({
          ResultType: 0,
          obj: {
            alloIncrement: false,
            cfgCode: cfg,
            cfgVersion: meta.newVer,
            isSame: false,
            md5: meta.newMd5,
            updateConent: "",
            url: appendQuery(meta.origUrl, "_hzver", meta.newVer)
          }
        })
      );
    }
    function sameResponse() {
      env.respond(200, JSON_HEADERS, JSON.stringify({ ResultType: 0, obj: { isSame: true } }));
    }
    function rebuild(cfg, rawText, origUrl, origMd5, o, prevVer, reqVer, ts) {
      let obj;
      try {
        obj = JSON.parse(rawText);
      } catch {
        return null;
      }
      const newVer = nextVersion(prevVer, reqVer);
      transformStatic(cfg, obj, o, newVer);
      const out = JSON.stringify(obj);
      const meta = {
        origUrl,
        origMd5,
        optsSig: optsSignature(cfg, o),
        newVer,
        newMd5: md5Utf8(out),
        bodyLen: out.length,
        ts: ts || Date.now()
      };
      env.write(bodyKey(cfg), out);
      writeJson(metaKey(cfg), meta);
      return meta;
    }
    async function onStaticConfigRequest(bodyObj) {
      const cfg = bodyObj.cfgCode;
      const reqVer = String(bodyObj.cfgVersion || "");
      const o = env.readOptions();
      const sig = optsSignature(cfg, o);
      const cached = readJson(metaKey(cfg));
      const fresh = !!(cached && cached.origUrl && typeof cached.ts === "number" && Date.now() - cached.ts <= CACHE_TTL_MS);
      if (fresh && cached.optsSig === sig && cached.newVer && cached.newMd5 && env.read(bodyKey(cfg))) {
        if (reqVer === cached.newVer) return sameResponse();
        if (verNum(reqVer) < verNum(cached.newVer)) return staticMetaResponse(cfg, cached);
      }
      if (fresh) {
        const raw = env.read(rawKey(cfg));
        if (raw) {
          const meta2 = rebuild(cfg, raw, cached.origUrl, cached.origMd5 || "", o, cached.newVer, reqVer, cached.ts);
          if (meta2) return staticMetaResponse(cfg, meta2);
        }
      }
      const headers = cleanRequestHeaders($request.headers);
      headers["Content-Type"] = "application/json";
      const metaRes = await env.fetch({
        url: $request.url,
        method: "POST",
        headers,
        body: JSON.stringify(Object.assign({}, bodyObj, { cfgVersion: "" })),
        timeout: 8
      });
      const metaText = typeof metaRes.body === "string" ? metaRes.body : "";
      let metaObj;
      try {
        metaObj = JSON.parse(metaText);
      } catch {
        return env.done({});
      }
      if (!metaObj || metaObj.ResultType !== 0 || !metaObj.obj || !metaObj.obj.url) return env.respond(200, JSON_HEADERS, metaText);
      const origUrl = String(metaObj.obj.url);
      const origMd5 = String(metaObj.obj.md5 || "");
      if (cached && cached.origMd5 === origMd5 && cached.optsSig === sig && cached.newVer && env.read(bodyKey(cfg))) {
        cached.ts = Date.now();
        writeJson(metaKey(cfg), cached);
        if (reqVer === cached.newVer) return sameResponse();
        if (verNum(reqVer) < verNum(cached.newVer)) return staticMetaResponse(cfg, cached);
      }
      const rawRes = await env.fetch({
        url: origUrl,
        method: "GET",
        headers: cleanRequestHeaders($request.headers),
        timeout: 8
      });
      if (typeof rawRes.body !== "string" || !rawRes.body) return env.done({});
      env.write(rawKey(cfg), rawRes.body);
      const meta = rebuild(cfg, rawRes.body, origUrl, origMd5, o, cached && cached.newVer, reqVer, Date.now());
      if (!meta) return env.done({});
      return staticMetaResponse(cfg, meta);
    }
    function onFrontconfRequest() {
      const url = $request.url || "";
      const cfg = cfgFromUrl(url);
      const hzver = queryParam(url, "_hzver");
      if (cfg && hzver) {
        const meta = readJson(metaKey(cfg));
        if (meta && meta.newVer === hzver && meta.newMd5) {
          const body = env.read(bodyKey(cfg));
          if (body && body.length === meta.bodyLen) {
            return env.respond(200, { "Content-Type": "application/json;charset=UTF-8", "Cache-Control": "no-store" }, body);
          }
        }
      }
      const headers = Object.assign({}, $request.headers || {});
      let changed = false;
      for (const k in headers) {
        const lk = k.toLowerCase();
        if (lk === "if-none-match" || lk === "if-modified-since") {
          delete headers[k];
          changed = true;
        }
      }
      return changed ? env.done({ headers }) : env.done({});
    }
    async function onRequest() {
      const url = $request.url || "";
      if (url.indexOf("/frontconf/") !== -1) return onFrontconfRequest();
      if (url.indexOf("/config/getStaticConfig") !== -1 && typeof $request.body === "string") {
        let bodyObj;
        try {
          bodyObj = JSON.parse($request.body);
        } catch {
          return env.done({});
        }
        if (bodyObj && STATIC_CFGS[bodyObj.cfgCode]) return onStaticConfigRequest(bodyObj);
      }
      return env.done({});
    }
    function onResponse() {
      if (typeof $response.body !== "string" || !$response.body) return env.done({});
      const url = $request.url || "";
      let obj;
      try {
        obj = JSON.parse($response.body);
      } catch {
        return env.done({});
      }
      const o = env.readOptions();
      let changed = false;
      const c = obj.content;
      if (url.indexOf("/start/getAppStartPage") !== -1) {
        if (c !== void 0 && c !== null) {
          delete obj.content;
          changed = true;
        }
      } else if (url.indexOf("/notice/getAppPopupNotifyAlert") !== -1) {
        obj.content = { isAlert: false };
        changed = true;
      } else if (url.indexOf("/notice/getMemberCenterAlert") !== -1) {
        if (c && typeof c === "object") {
          c.isAlert = false;
          changed = true;
        }
      } else if (url.indexOf("/rightAndInterest/getTabbarPop") !== -1) {
        if (c && typeof c === "object") {
          c.havePop = false;
          c.popContent = "";
          c.popImageUrl = "";
          changed = true;
        }
      } else if (url.indexOf("/login/secNumVerify/guidePopup") !== -1) {
        if (c && typeof c === "object") {
          c.showPopup = false;
          changed = true;
        }
      } else if (url.indexOf("/api/ma/v1/callback/client/popUp/list") !== -1) {
        if (obj.data !== null) {
          obj.data = null;
          changed = true;
        }
      } else if (url.indexOf("/hotels/ad/getHotelListNoticeMerge") !== -1) {
        obj.content = { hotelListShowBanner: false };
        changed = true;
      } else if (url.indexOf("/hotels/ad/getHotelListNotice") !== -1) {
        obj.content = {};
        changed = true;
      } else if (url.indexOf("/home/getHomeLoinBanner") !== -1) {
        if (Array.isArray(c) && c.length > 0) {
          obj.content = [];
          changed = true;
        }
      } else if (url.indexOf("/rightAndInterest/getLoinBanner") !== -1) {
        if (c && Array.isArray(c.generalBannerList) && c.generalBannerList.length > 0) {
          c.generalBannerList = [];
          changed = true;
        }
      } else if (url.indexOf("/hotels/hotel/search/defaultword") !== -1) {
        if (o.removeSearchWord && Array.isArray(c) && c.length > 0) {
          obj.content = [];
          changed = true;
        }
      } else if (url.indexOf("/home/queryNewNotice") !== -1) {
        if (o.removeHomeNewGuest && c !== null && c !== void 0) {
          obj.content = null;
          changed = true;
        }
      } else if (url.indexOf("/home/v2/queryMemberRight") !== -1) {
        if (o.removeHomeMember && c !== null && c !== void 0) {
          obj.content = null;
          changed = true;
        }
      } else if (url.indexOf("/home/querySelectHotel") !== -1) {
        if (o.removeHomeActivity && c && Object.keys(c).length > 0) {
          obj.content = {};
          changed = true;
        }
      } else if (url.indexOf("/home/queryHotelBrand") !== -1) {
        if (o.removeHomeBrand && Array.isArray(c) && c.length > 0) {
          obj.content = [];
          changed = true;
        }
      } else if (url.indexOf("/v2/hotels/hotelDetail/getMergeDetail") !== -1) {
        if (o.removeDetailRecommend && c && c.recommendedHotels) {
          if (Array.isArray(c.recommendedHotels) && c.recommendedHotels.length > 0) {
            c.recommendedHotels = [];
            changed = true;
          } else if (Array.isArray(c.recommendedHotels.recommendedHotels) && c.recommendedHotels.recommendedHotels.length > 0) {
            c.recommendedHotels.recommendedHotels = [];
            changed = true;
          }
        }
      }
      return changed ? env.done({ body: JSON.stringify(obj) }) : env.done({});
    }
    (async () => {
      try {
        if (findHeader(typeof $request !== "undefined" && $request && $request.headers, MARK)) return env.done({});
        if (typeof $response === "undefined") await onRequest();
        else onResponse();
      } catch (e) {
        console.log(`HuazhuClean Error: ${e && e.message ? e.message : e}`);
        env.done({});
      }
    })();
  }

  var RAW_ARG = typeof $argument === "undefined" ? void 0 : $argument;
  runHuazhu({
    extraHeader: ["X-Surge-Skip-Scripting", "true"],
    read: (k) => $persistentStore.read(k),
    write: (k, v) => $persistentStore.write(String(v), k),
    done: (obj) => $done(obj),
    respond: (status, headers, body) => $done({ response: { status, headers, body } }),
    fetch: (opts) => new Promise((resolve, reject) => {
      const method = (opts.method || "GET").toLowerCase();
      $httpClient[method](opts, (err, resp, body) => {
        if (err) reject(err);
        else resolve({ status: resp && resp.status, body });
      });
    }),
    readOptions: () => {
      const opts = Object.assign({}, DEFAULT_OPTS);
      const src = typeof RAW_ARG === "string" ? parseQueryArgs(RAW_ARG) : RAW_ARG && typeof RAW_ARG === "object" ? RAW_ARG : {};
      for (const k in DEFAULT_OPTS) {
        if (Object.prototype.hasOwnProperty.call(src, k)) opts[k] = toBool(src[k], DEFAULT_OPTS[k]);
      }
      return opts;
    }
  });
})();
