// TaobaoFlashPure.v5.js — 淘宝闪购 / 饿了么 (12.1+) 去广告与界面精简 v5 (Hey-sayiwanna)
// 新增「我的 → 更多功能 → 去广告设置」（关首页常点 / 自选顶部按钮顺序或全部去除）、消息中心横幅与热门活动净化、C++ 子串预检零序列化极速放行
function tbpure() {
  const url = (typeof $request !== "undefined" && $request && $request.url) || "";
  const store = typeof $persistentStore !== "undefined" ? $persistentStore : null;
  const rStore = (k) => { try { return store ? store.read(k) : null; } catch (_) { return null; } };
  const wStore = (v, k) => { try { if (store) store.write(v, k); } catch (_) {} };
  const SET_KEY = "TaobaoFlashPure_settings", POOL_KEY = "TaobaoFlashPure_kk_pool";
  let _cfg = null, _saved = false;
  if (typeof $response === "undefined") {
    return url.includes("/tbpure/") ? settingsPage() : $done({});
  }
  let raw = $response && $response.body;
  if (raw && typeof raw !== "string") {
    try { raw = new TextDecoder("utf-8").decode(raw); } catch (_) { return $done({}); }
  }
  if (typeof raw !== "string" || raw.length < 10) return $done({});
  const del = (o, keys) => {
    let hit = false;
    if (o && typeof o === "object") for (const k of keys) if (k in o && o[k] != null) { delete o[k]; hit = true; }
    return hit;
  };
  const filt = (o, k, keep) => {
    const a = o && o[k];
    if (!Array.isArray(a)) return false;
    const b = a.filter(keep);
    if (b.length === a.length) return false;
    o[k] = b;
    return true;
  };
  const hasAny = (s, arr) => {
    for (let i = 0; i < arr.length; i++) if (s.includes(arr[i])) return true;
    return false;
  };
  function getCfg() {
    if (_cfg) return _cfg;
    const c = { hide_oftenbuy: 0, kk_mode: "default", kk_list: [] };
    if (typeof $argument === "string" && $argument) {
      for (const p of $argument.split("&")) {
        const eq = p.indexOf("=");
        if (eq <= 0) continue;
        let k = p.slice(0, eq).trim(), v = p.slice(eq + 1).trim();
        try { k = decodeURIComponent(k); v = decodeURIComponent(v); } catch (_) {}
        if (!v || v.startsWith("{{{")) continue;
        if (k === "关闭常点" || k === "hide_oftenbuy") c.hide_oftenbuy = Number(v) ? 1 : 0;
        else if (k === "首页顶部按钮" || k === "kingkong") {
          const s = v.trim(), low = s.toLowerCase();
          if (!s || s === "默认" || low === "default") { c.kk_mode = "default"; c.kk_list = []; }
          else if (s === "全部去除" || s === "无" || s === "0" || s === "关闭" || low === "none") { c.kk_mode = "none"; c.kk_list = []; }
          else {
            const list = Array.from(new Set(s.split(/[,，、;\s]+/).map((x) => x.trim()).filter(Boolean)));
            c.kk_mode = list.length ? "custom" : "none";
            c.kk_list = list;
          }
        }
      }
    }
    try {
      const rawS = rStore(SET_KEY);
      if (rawS) {
        const sv = JSON.parse(rawS);
        if (sv && typeof sv === "object") {
          _saved = true;
          if ("hide_oftenbuy" in sv) c.hide_oftenbuy = Number(sv.hide_oftenbuy) ? 1 : 0;
          if (sv.kk_mode === "default" || sv.kk_mode === "none" || sv.kk_mode === "custom") {
            c.kk_mode = sv.kk_mode;
            c.kk_list = Array.isArray(sv.kk_list) ? sv.kk_list.map((x) => String(x || "").trim()).filter(Boolean) : [];
            if (c.kk_mode === "custom" && !c.kk_list.length) c.kk_mode = "none";
          }
        }
      }
    } catch (_) {}
    return (_cfg = c);
  }
  function getBuiltinKk() {
    const WX = "wh_weex=true&weex_mode=dom", IMM = "&tms_force=true&_wx_statusbar_hidden=true&wx_navbar_hidden=true&disableNav=YES&status_bar_transparent=true";
    const img = (id) => "https://nr-op.elemecdn.com/image/mussel-" + id + ".png";
    const web = (u, ex) => "eleme://web?target_name=&navType=0&animation_type=1&title=&navColor=&url=" + encodeURIComponent(u) + (ex || "");
    const ch = (col, spm, t, aid, cid, bc) =>
      "eleme://wm_channel?globe_theme_color=" + col + "&theme_color=" + col + "&structure_type=1&title_bar_image_width=87&target_name=&spmB=" + spm +
      "&navType=0&animation_type=1&title=" + encodeURIComponent(t) + "&theme_type=1&activityId=" + aid + "&category_id=" + cid +
      "&entryName=" + encodeURIComponent(t) + "&navColor=&bizCode=" + encodeURIComponent(bc);
    const nr = (tp) => "https://tb.ele.me/app/elenr/et-channel/home-eleme?" + WX + "&isIndependent=true" + IMM + "&iconBizType=" + tp;
    return [
      { title: "美食外卖", herfUrl: img("1795070495401686"), actionUrl: web("https://tb.ele.me/app/TBTakeout/et-scene-site/home?" + WX + IMM + "&isTab=false&iconBizType=meishi_channel&isIndependent=true&skiplocation=true") },
      { title: "超市便利", herfUrl: img("1795070509290205"), actionUrl: web("https://tb.ele.me/app/elenr/channel/uchannel?" + WX + "&_awlays_show_loading=false&_ms_immersive_container=true&wx_use_layoutng=true&page_name=supermarket&lifecycle=retail&componentCode=retail_supermarket_first_async&sceneCode=ELEME_RETAIL_SUPERMARKET_H5&_use_data_prefetch_=true&isInnerPage=false&from=kingkong") },
      { title: "看病买药", herfUrl: img("1770277608881304"), actionUrl: "eleme://weex_page?weex_tpl=" + encodeURIComponent("https://tb.ele.me/app/elenr/health/health-channel?" + WX + "&show_bottom_tab=1") + "&lifecycle=retail&wx_use_layoutng=true&target_name=&page_name=ehealth-channel&navType=0&animation_type=1&title=&navColor=" },
      { title: "水果买菜", herfUrl: img("1795070522285280"), actionUrl: web(nr("nt_vb")) },
      { title: "鲜花礼品", herfUrl: img("1777540001309721"), actionUrl: web(nr("nt_fw")) },
      { title: "甜品饮品", bizCode: "DJCY#2", herfUrl: img("1700623354835822"), actionUrl: ch("ff5773", "DessertDrinks", "甜品饮品", 2110048, 3110247, "DJCY#2") },
      { title: "奶茶果汁", bizCode: "DJCY#27", herfUrl: img("1700623371688557"), actionUrl: ch("009efe", "MilkTeaJuice", "奶茶果汁", 2110049, 3110255, "DJCY#27") },
      { title: "汉堡西餐", bizCode: "DJCY#4", herfUrl: img("1700623407725911"), actionUrl: ch("009efe", "HamburgerWestFood", "汉堡西餐", 2110050, 3110256, "DJCY#4") },
      { title: "炸卤小吃", bizCode: "DJCY#10", herfUrl: img("1700623384506360"), actionUrl: ch("009efe", "LittleEat", "炸卤小吃", 2110051, 3110262, "DJCY#10") },
      { title: "咖啡馆", bizCode: "DJCY#21", herfUrl: img("1700623396191472"), actionUrl: ch("009efe", "Coffee", "咖啡馆", 2110055, 3110287, "DJCY#21") },
      { title: "跑腿", bizCode: "WL#1", herfUrl: img("1764902657139683"), actionUrl: "eleme://miniapp?url=" + encodeURIComponent("https://m.duanqu.com?_ariver_appid=2021001139691483&query=entrance%3Dnewguide") + "&bizCode=WL%231" },
      { title: "校园食堂", bizCode: "XYST#1", herfUrl: img("1792064219399946"), actionUrl: web("https://tb.ele.me/wow/alsc/mod/7f3b7a9e3297365cd33aa5b2", "&bizCode=XYST%231") },
      { title: "学生福利", bizCode: "XSFL#99", herfUrl: img("1770197642409705"), actionUrl: web("https://tb.ele.me/app/alsc-user-growth/alsc-student-discount/?pha=true", "&bizCode=XSFL%2399") },
      { title: "天天红包", bizCode: "GN#1", herfUrl: img("1777431873526220"), actionUrl: web("https://tb.ele.me/app/conch-page/eat-coupon-center/home?" + WX + "&wx_use_layoutng=true&_wx_statusbar_hidden=true&wx_navbar_hidden=true&disableNav=YES&status_bar_transparent=true&sceneCode=ET_RIGHTS_CENTER&from=jgw&page_name=eat-coupon-center", "&bizCode=GN%231") },
      { title: "爆品团", bizCode: "YH#2", herfUrl: img("1770197719684524"), actionUrl: web("https://tb.ele.me/app/TBTakeout/et-pintuan/groupBuy?" + WX + IMM + "&forceThemis=true&weex_force_tms=true&hideNavbar=1&wx_navbar_transparent=true&ptScene=taobao_et_venue&ptChannel=kingkong", "&bizCode=YH%232") },
      { title: "全部", bizCode: "quanbu", herfUrl: "https://cube.elemecdn.com/9/3a/c397c2c1967a3dc702e091686c2aepng.png", actionUrl: "eleme://weex_page?weex_tpl=" + encodeURIComponent("https://tb.ele.me/app/mini-foundation/kingkongeditpage/kingkongeditpage?" + WX) + "&page_name=kingkongeditpage&sourceFrom=homepage&revisionAbCode=true" }
    ];
  }
  const KK_DROP = new Set(["0元领水果", "免费领水果", "天天抽奖", "天天赚现金", "天天夺宝", "赚吃货豆", "借钱", "信用卡", "数字藏品", "先享后付", "下单返"]);
  const isDropKk = (n, bc) => KK_DROP.has(n) || bc.startsWith("JR#") || bc === "XXHF#1" || bc === "YH#1" || bc === "YH#4" || bc === "YH#7" || bc === "YH#9";
  if (url.includes("expired-exp-config.json")) {
    const cfg = getCfg();
    let next = raw;
    if (cfg.hide_oftenbuy) {
      next = next.replace(/"eleme_home_oftenBuy_enable"\s*:\s*"(?:\\.|[^"\\])*"/g, '"eleme_home_oftenBuy_enable":"{\\"enable\\":\\"0\\"}"');
    }
    next = next
      .replace(/"globalTriggerEngine"\s*:\s*"(?:\\.|[^"\\])*"/g, '"globalTriggerEngine":"{}"')
      .replace(/"eleme_global_trigger_jgs_popup_template\\":\\"1\\"/g, '"eleme_global_trigger_jgs_popup_template\\":\\"0\\"')
      .replace(/"home_recommendList_refreshEnable_tianjiang"\s*:\s*"(?:\\.|[^"\\])*"/g, '"home_recommendList_refreshEnable_tianjiang":"{\\"enable\\":\\"0\\"}"');
    if (next === raw) return $done({});
    const outH = Object.assign({}, $response.headers || {});
    for (const hk of Object.keys(outH)) if (/^(?:content-length|etag|content-md5|x-oss-hash-crc64ecma|last-modified)$/i.test(hk)) delete outH[hk];
    return $done({ headers: outH, body: next });
  }
  if (url.includes("notify.querymisthomecenterbyuserid")) {
    if (!raw.includes('"activityMsgUnReadCount"')) return $done({});
    const next = raw.replace(/"activityMsgUnReadCount"\s*:\s*"[1-9]\d*"/g, '"activityMsgUnReadCount":"0"');
    return next !== raw ? $done({ body: next }) : $done({});
  }
  if (url.includes("notify.msgcenterfirstpageinfo") || url.includes("notify.msgcentersecondpageinfo")) {
    if (!hasAny(raw, ['"marketBanner"', '"热门活动"', '"accountId":349', '"subjectId":"130321"'])) return $done({});
    const obj = JSON.parse(raw), d = obj && obj.data;
    if (!d || typeof d !== "object") return $done({});
    let ch = del(d, ["marketBanner"]);
    if (Array.isArray(d.exposureMsgAccountInfoList) && d.exposureMsgAccountInfoList.length) { d.exposureMsgAccountInfoList = []; ch = true; }
    if (filt(d, "notifyMsgs", (m) => m && m.accountName !== "热门活动" && String(m.accountId || "") !== "349" && String(m.subjectId || "") !== "130321")) ch = true;
    return ch ? $done({ body: JSON.stringify(obj) }) : $done({});
  }
  if (url.includes("alsc-config.ele.me/api/config/app/route")) {
    const NS = ["popupWindow_globalConfig", "et_home_return", "ios_extlink_page", "extlink_page", "bootup_screen_config", "eleme_splash_config", "eleme_tabbar", "ele_tab_container", "eleme_iOS_H3", "lmagex_prepush_config_home", "lmagex_prepush_config"];
    if (!hasAny(raw, NS)) return $done({});
    const obj = JSON.parse(raw);
    const DROP_NS = new Set(NS);
    if (!obj || !obj.data || !filt(obj.data, "allNamespaces", (it) => !DROP_NS.has(String((it && it.namespace) || "")))) return $done({});
    const outH = Object.assign({}, $response.headers || {});
    for (const hk of Object.keys(outH)) if (/^(?:content-length|etag)$/i.test(hk)) delete outH[hk];
    return $done({ headers: outH, body: JSON.stringify(obj) });
  }
  if (url.includes("pizzaservice.getresourcesdata")) {
    if (!raw.includes("retail_bottom_tab")) return $done({});
    const obj = JSON.parse(raw), inner = obj && obj.data && obj.data.data;
    if (!inner || !filt(inner, "retail_bottom_tab", (t) => {
      if (!t || typeof t !== "object") return false;
      const n = String(t.tabName || "").trim(), td = t.tabData || {}, pt = String(td.pageTitle || "").trim();
      return !(n === "领福利" || pt === "领福利" || td.data === "retail_welfare" || n.includes("红包") || n.includes("福利"));
    })) return $done({});
    return $done({ body: JSON.stringify(obj) });
  }
  if (url.includes("upp.tbet.send")) {
    if (!(url.includes("_POP") || raw.includes("popupWindow") || raw.includes("ALSC_ELEPOPUP"))) return $done({});
    const obj = JSON.parse(raw);
    if (obj && obj.data && obj.data.resultObj && Object.keys(obj.data.resultObj).length) {
      obj.data.resultObj = {}; obj.data.canRetry = false;
      return $done({ body: JSON.stringify(obj) });
    }
    return $done({});
  }
  if (url.includes("rights.page.recall") || url.includes("rights.component.recall")) {
    const obj = JSON.parse(raw), inner = obj && obj.data && obj.data.data;
    if (!inner || typeof inner !== "object") return $done({});
    const KEEP = new Set(["emod-eat-coupon-center-get-coupon", "emod-coupon-center-coupon-list"]);
    let ch = false;
    const tgt = url.includes("rights.page.recall") ? inner.componentListRecallResult : inner;
    if (tgt && Array.isArray(tgt.componentData)) {
      const kept = [], ids = [];
      for (const c of tgt.componentData) {
        if (c && KEEP.has(String(c.componentName || ""))) {
          const arr = c.componentName === "emod-eat-coupon-center-get-coupon" && c.resourceRecallDataMap && c.resourceRecallDataMap.item && c.resourceRecallDataMap.item.data;
          if (Array.isArray(arr)) for (const e of arr) {
            const rc = e && e.ET_RIGHTS_CENTER_PAGE && e.ET_RIGHTS_CENTER_PAGE.RC_RED_PACKET_DAILY_RIGHTS_CENTER;
            if (del(rc, ["skuSellResult"])) ch = true;
          }
          kept.push(c);
          if (c.spComponentId) ids.push(String(c.spComponentId));
        } else ch = true;
      }
      if (kept.length !== tgt.componentData.length) {
        tgt.componentData = kept;
        if (url.includes("rights.page.recall")) {
          if (Array.isArray(inner.recalledComponentIdList)) inner.recalledComponentIdList = ids;
          inner.hasMoreComponents = false;
        }
        ch = true;
      }
    }
    return ch ? $done({ body: JSON.stringify(obj) }) : $done({});
  }
  if (url.includes("kingkong.querykingkongs")) {
    const obj = JSON.parse(raw), inner = obj && obj.data && obj.data.data;
    return inner && filt(inner, "kingkongs", (it) => !isDropKk(String((it && (it.name || it.title)) || "").trim(), String((it && it.bizCode) || "")))
      ? $done({ body: JSON.stringify(obj) }) : $done({});
  }
  if (url.includes("homepagev1") || url.includes("homepagev2")) {
    if (url.includes("collection.homepagev2") && !hasAny(raw, [
      "main_kingkong_serverless_v2", "adShopExt", '"isAd":true', '"isAd":"true"', '"reason":"广告"',
      '"bizCode":"banner"', '"cardType":"banner"', '"bizCode":"restaurant_', '"bizCode":"ele_smart_ui_ad_',
      '"bizCode":"ele_smart_ui_creative_', '"bizCode":"coupons_plus_ad', '"bizCode":"retail_creative_ad',
      '"bizCode":"cell_hot_pot_lover_ad'
    ])) return $done({});
    const cfg = getCfg(), obj = JSON.parse(raw), pd = obj && obj.data;
    if (!pd || typeof pd !== "object") return $done({});
    const dm = pd.data && typeof pd.data === "object" ? pd.data : null;
    let ch = false;
    const DROP = new Set([
      "suspension_template", "homepage_floating_template", "anonymous_float_template", "flexible_jgs_float",
      "flexible_jgs_float_popup", "home_float_redpacket_v1", "tab_guide_v1", "homepage_shake_action",
      "magnetic_1t2_template_cdp", "sync_magnetic_template", "home_secondFloor_guide_template",
      "home_navigation_atmosphere", "home_sceneCard_container_v3", "home_sceneCardV3_timelinerefresh",
      "homepage_redpackage_use_banner_v1"
    ]);
    if (cfg.kk_mode === "none") DROP.add("main_kingkong_serverless_v2");
    const dropHome = (c) => DROP.has(c) || (cfg.hide_oftenbuy && /^(?:home_often_?buy|often_?buy_floor)/i.test(c));
    if (pd.structure && filt(pd.structure, "root", (n) => !dropHome(String((n && n.code) || "")))) ch = true;
    if (dm) for (const k of Object.keys(dm)) if (dropHome(k)) { delete dm[k]; ch = true; }
    const hw = dm && dm.home_hotplace_words && dm.home_hotplace_words.fields;
    if (hw) {
      for (const k of ["homeBgTextList", "homeHotTextList", "bgWordsCands", "homeCornerHotTextList"]) {
        if (Array.isArray(hw[k]) && hw[k].length) { hw[k] = []; ch = true; }
      }
      if (hw.extras && hw.extras.abConfigs && hw.extras.abConfigs.refreshSwitchPageHome) {
        hw.extras.abConfigs.refreshSwitchPageHome = false; ch = true;
      }
    }
    const mk = cfg.kk_mode !== "none" && dm && dm.main_kingkong_serverless_v2 && dm.main_kingkong_serverless_v2.fields;
    if (mk) {
      const stripB = (it) => {
        let h = del(it, ["alsc_ad_infos", "label", "labelImgUrl", "labelImgUrlV2", "labelStyleInfo", "iconTag", "bubble", "superscript", "cornerMark", "badge"]);
        if (it.empty) { delete it.empty; h = true; }
        if (it.isNeedCDPFeedBack && it.isNeedCDPFeedBack !== "false") { it.isNeedCDPFeedBack = "false"; h = true; }
        return h;
      };
      const rawS = Array.isArray(mk.staticKingKong) ? mk.staticKingKong : [];
      const rawD = Array.isArray(mk.dynamicKingKong) ? mk.dynamicKingKong : [];
      let pool = [];
      try { const pr = rStore(POOL_KEY); if (pr) pool = JSON.parse(pr); } catch (_) { pool = []; }
      const pMap = new Map();
      for (const b of getBuiltinKk()) pMap.set(b.title, b);
      if (Array.isArray(pool)) for (const p of pool) if (p && p.title) pMap.set(String(p.title).trim(), p);
      let dirty = false;
      for (const it of rawS.concat(rawD)) {
        if (!it || typeof it !== "object") continue;
        const t = String(it.title || it.entryName || it.name || "").trim();
        if (!t || isDropKk(t, String(it.bizCode || "")) || !it.herfUrl || !it.actionUrl) continue;
        const pv = pMap.get(t);
        if (!pv || pv.actionUrl !== it.actionUrl || pv.herfUrl !== it.herfUrl) {
          pMap.set(t, { title: t, actionUrl: it.actionUrl, herfUrl: it.herfUrl, bizCode: it.bizCode, id: it.id, categoryId: it.categoryId, categoryName: it.categoryName, supportBiz: it.supportBiz, isNeedCDPFeedBack: "false" });
          dirty = true;
        }
      }
      if (dirty) wStore(JSON.stringify(Array.from(pMap.values()).slice(0, 32)), POOL_KEY);
      if (cfg.kk_mode === "custom") {
        const ALIAS = { "买药": "看病买药", "买菜": "水果买菜", "鲜花": "鲜花礼品", "水果鲜花": "鲜花礼品", "天天爆红包": "天天红包", "红包": "天天红包", "更多": "全部" };
        const lMap = new Map();
        for (const it of rawS.concat(rawD)) {
          if (!it || typeof it !== "object") continue;
          const t = String(it.title || it.entryName || it.name || "").trim();
          if (t && !lMap.has(t)) { const cp = Object.assign({}, it, { title: t }); stripB(cp); lMap.set(t, cp); }
        }
        const picked = [], used = new Set();
        for (const rn of cfg.kk_list) {
          const tgt = ALIAS[rn] || rn, cand = lMap.get(rn) || lMap.get(tgt) || pMap.get(rn) || pMap.get(tgt);
          if (cand && !used.has(cand.title)) { used.add(cand.title); picked.push(Object.assign({}, cand)); }
        }
        if (!picked.length) {
          if (pd.structure) filt(pd.structure, "root", (n) => String((n && n.code) || "") !== "main_kingkong_serverless_v2");
          delete dm.main_kingkong_serverless_v2;
        } else {
          mk.staticKingKong = picked.length < 5 ? [] : picked.slice(0, 5).map((x) => Object.assign(x, { type: "statickingkong" }));
          mk.dynamicKingKong = (picked.length < 5 ? picked : picked.slice(5, 20)).map((x) => Object.assign(x, { type: "dynamickingkong" }));
          mk.kingkongErrorObj = { errorCodes: [], needUseClientCache: "false" };
        }
        ch = true;
      } else {
        const ns = [], nd = [];
        for (const it of rawS) if (it && typeof it === "object") { if (stripB(it)) ch = true; ns.push(it); }
        for (const it of rawD) {
          if (!it || typeof it !== "object") continue;
          if (isDropKk(String(it.title || it.entryName || it.name || "").trim(), String(it.bizCode || ""))) { ch = true; continue; }
          if (stripB(it)) ch = true;
          nd.push(it);
        }
        mk.staticKingKong = ns; mk.dynamicKingKong = nd;
      }
    }
    const AD_RE = /(?:^banner$|_ad_(?:1tn|cell|magex)|ad_carousel|puzzle_ad|brand_1tN|coupons_plus_ad|creative_erect_ad|creative_extra_ad|newretail_ad|hot_pot_lover_ad)/i;
    const isAd = (it) => {
      if (!it || typeof it !== "object") return false;
      const bc = String(it.bizCode || ""), f = it.fields, ct = String((f && f.cardType) || "");
      if (bc === "banner" || ct === "banner" || AD_RE.test(bc) || AD_RE.test(ct)) return true;
      const r = f && f.restaurant;
      if (!r || typeof r !== "object") return false;
      const ae = r.adShopExt, rc = r.recommend, ai = r.adInfo;
      return !!((ae && (ae.isAd === true || ae.isAd === "true" || ae.expo || ae.o2o)) ||
                (rc && (rc.isAd === true || rc.isAd === "true" || rc.reason === "广告")) ||
                (ai && (ai.isAd === true || ai.isAd === "true")));
    };
    if (dm) for (const k of Object.keys(dm)) if (dm[k] && dm[k].fields && filt(dm[k].fields, "items", (it) => !isAd(it))) ch = true;
    return ch ? $done({ body: JSON.stringify(obj) }) : $done({});
  }
  if (url.includes("personal.queryminecenter")) {
    const obj = JSON.parse(raw), pd = obj && obj.data;
    if (!pd || typeof pd !== "object") return $done({});
    const dm = pd.data && typeof pd.data === "object" ? pd.data : null;
    let ch = false;
    const MINE_DROP = new Set([
      "personal_my_wallet", "eleme_personal_my_wallet", "eleme_person_new_feedlist", "new_eleme_personal_feed_list",
      "eleme_personal_feed_header", "eleme_personal_activties_compoent", "eleme_personal_game_center_ab",
      "eleme_personal_game_center", "personal_system_notice", "new_personal_page_background", "eleme_personal_my_shops_guide"
    ]);
    if (pd.structure && filt(pd.structure, "root", (n) => !MINE_DROP.has(String((n && n.code) || "")))) ch = true;
    if (dm) {
      if (del(dm, MINE_DROP)) ch = true;
      for (const uk of ["eleme_personal_user_information_body_vic", "new_personal_user_information_float"]) {
        const uc = dm[uk];
        if (uc && uc.fields) {
          if (del(uc.fields, ["vipRankInfo", "bodyBgIcon", "floatBgIcon", "smallBodyBgIcon"])) ch = true;
          if (uc.props && uc.props.supportSkin === "true") { uc.props.supportSkin = "false"; ch = true; }
        }
      }
      const rc = dm.three_eleme_personal_rights_compoent && dm.three_eleme_personal_rights_compoent.fields;
      if (rc && Array.isArray(rc.items)) {
        for (const it of rc.items) if (it) {
          if (del(it, ["badge", "cdpLogExtInfo", "cdpLogExtInfos"])) ch = true;
          if (it.bizType === "vipCard" && typeof it.subTitle === "string" && it.subTitle.includes("购卡")) { it.subTitle = ""; ch = true; }
        }
      }
      const mf = dm.personal_more_recommand && dm.personal_more_recommand.fields;
      if (mf && typeof mf === "object") {
        const DROP_M = new Set(["下单返", "天天赚现金", "天天夺宝", "天天抽奖", "免费领水果", "0元领水果", "邀友跑单", "合作开店", "先享后付", "小饿评审", "碳账户", "我的公益", "借钱", "信用卡"]);
        const mkSet = (pos) => ({
          bizId: "tbpure_settings", entry: false, needLogin: "0", position: pos, title: "去广告设置",
          image: "https://nr-op.elemecdn.com/image/mussel-1776429866260677.png",
          jumpUrl: "eleme://web?target_name=&navType=0&animation_type=1&title=%E5%8E%BB%E5%B9%BF%E5%91%8A%E8%AE%BE%E7%BD%AE&navColor=&url=https%3A%2F%2Fshopping.ele.me%2Ftbpure%2Fsettings"
        });
        if (Array.isArray(mf.items)) {
          const kept = mf.items.filter((it) => it && it.title !== "去广告设置" && !DROP_M.has(String(it.title || "").trim()));
          for (const it of kept) del(it, ["badge", "cdpLogExtInfo", "cdpLogExtInfos"]);
          kept.unshift(mkSet(1));
          kept.forEach((it, idx) => { it.position = idx + 1; });
          mf.items = kept; ch = true;
        }
        if (Array.isArray(mf.allFunctions)) {
          const groups = [];
          for (const g of mf.allFunctions) {
            if (!g || typeof g !== "object") continue;
            const gt = String(g.title || "").trim();
            if (gt === "活动中心" || gt === "互动娱乐" || gt === "为你推荐") { ch = true; continue; }
            if (Array.isArray(g.items)) {
              const ci = g.items.filter((it) => {
                const t = String((it && it.title) || "").trim();
                if (!t || t === "去广告设置" || DROP_M.has(t)) return false;
                del(it, ["badge", "cdpLogExtInfo", "cdpLogExtInfos"]);
                return true;
              });
              if (!groups.length) ci.unshift(mkSet(1));
              if (ci.length) { g.items = ci; groups.push(g); }
            }
          }
          let pos = 1;
          for (const g of groups) for (const it of g.items || []) it.position = pos++;
          mf.allFunctions = groups; ch = true;
        }
      }
    }
    return ch ? $done({ body: JSON.stringify(obj) }) : $done({});
  }
  if (url.includes("abtest.app.query")) {
    const cfg = getCfg(), isJarvis = url.includes("jarvis.abtest.app.query");
    if (!isJarvis && !cfg.hide_oftenbuy && !hasAny(raw, ["GlobalCartsFeeds", "popShow", "ASTRA_POP_TIMES", "浮层"])) return $done({});
    const obj = JSON.parse(raw), scenes = obj && obj.data && Array.isArray(obj.data.abScenes) ? obj.data.abScenes : null;
    if (!scenes) return $done({});
    let ch = false, hasHome = false;
    for (const sc of scenes) {
      if (!sc || !Array.isArray(sc.abExperiments)) continue;
      if (sc.sceneCode === "ELEME_HOME_PAGE") {
        hasHome = true;
        if (filt(sc, "abExperiments", (e) => {
          const bv = String((e && e.bucketValue) || ""), bn = String((e && e.bucketName) || "");
          return !(bv.includes("popShow") || bv.includes("ASTRA_POP_TIMES") || bn.includes("浮层"));
        })) ch = true;
        if (cfg.hide_oftenbuy) {
          const ex = sc.abExperiments.find((x) => x && x.experimentCode === "eleme_home_oftenBuy_enable");
          if (ex) { if (ex.bucketValue !== '{"enable":"0"}') { ex.bucketValue = '{"enable":"0"}'; ex.type = 0; ch = true; } }
          else { sc.abExperiments.push({ bucketName: "对照组", bucketValue: '{"enable":"0"}', experimentCode: "eleme_home_oftenBuy_enable", scopeType: 1, trackData: [], trackDataV2: {}, type: 0 }); ch = true; }
        }
      }
      for (const exp of sc.abExperiments) {
        if (!exp) continue;
        if (exp.experimentCode === "GlobalCartsFeeds" && exp.bucketValue !== '{"enable":"0"}') { exp.bucketValue = '{"enable":"0"}'; ch = true; }
        if (cfg.hide_oftenbuy && exp.experimentCode === "eleme_home_oftenBuy_enable" && exp.bucketValue !== '{"enable":"0"}') { exp.bucketValue = '{"enable":"0"}'; ch = true; }
      }
    }
    if (isJarvis && cfg.hide_oftenbuy && !hasHome) {
      scenes.push({ sceneCode: "ELEME_HOME_PAGE", version: 1, abExperiments: [{ bucketName: "对照组", bucketValue: '{"enable":"0"}', experimentCode: "eleme_home_oftenBuy_enable", scopeType: 1, trackData: [], trackDataV2: {}, type: 0 }] });
      ch = true;
    }
    return ch ? $done({ body: JSON.stringify(obj) }) : $done({});
  }
  if (url.includes("trade.query.bag")) {
    const OB_MARKERS = ["oftenBuy", "oftenbuy", "often_buy", "frequent_buy", "frequentBuy", "changmai", "GlobalCartsFeeds", "global_carts_feeds", "cart_feeds", "cartFeeds", "cart_recommend", "recommend_shop", "recommendShops", "empty_recommend", "我常买", "常购门店"];
    if (!hasAny(raw, OB_MARKERS)) return $done({});
    const OB_RE = /(?:often_?buy|frequent_?buy|changmai|global_carts_feeds|cart_feeds|cart_recommend|recommend_shop|empty_recommend)/i;
    const obj = JSON.parse(raw), bag = obj && obj.data;
    if (!bag || typeof bag !== "object") return $done({});
    const dm = bag.data && typeof bag.data === "object" ? bag.data : {};
    const tplIds = new Set();
    if (bag.template && typeof bag.template === "object") {
      for (const [tid, tpl] of Object.entries(bag.template)) if (OB_RE.test(`${tid} ${(tpl && tpl.name) || ""} ${(tpl && tpl.url) || ""}`)) tplIds.add(String(tid));
    }
    if (bag.container && Array.isArray(bag.container.data)) {
      for (const c of bag.container.data) if (c && OB_RE.test(`${c.name || ""} ${c.url || ""}`)) {
        if (c.name) tplIds.add(String(c.name));
        if (Array.isArray(c.type)) for (const t of c.type) tplIds.add(String(t));
      }
    }
    const isOb = (k, comp, meta) => {
      if (OB_RE.test(String(k || ""))) return true;
      if (meta && (OB_RE.test(String(meta.code || "")) || (meta.templateId && tplIds.has(String(meta.templateId))))) return true;
      if (!comp || typeof comp !== "object") return false;
      if (OB_RE.test(`${comp.tag || ""} ${comp.type || ""} ${comp.code || ""} ${comp.bizCode || ""} ${comp.containerType || ""}`) || (comp.type && tplIds.has(String(comp.type)))) return true;
      const f = comp.fields;
      return !!(f && (String(f.title || f.headTitle || f.mainTitle || "").trim() === "我常买" || String(f.subTitle || f.subtitle || f.desc || f.tips || "").includes("常购门店") || f.oftenBuy || f.oftenbuy || f.isOftenBuy === true || f.isOftenBuy === "true"));
    };
    let ch = del(bag, ["oftenBuy", "oftenbuy", "oftenBuyData", "oftenBuyList", "oftenBuyShops", "cartFeeds", "recommendShops"]);
    const st = bag.hierarchy && bag.hierarchy.structure;
    if (st && typeof st === "object") {
      const drop = new Set();
      const walk = (rk) => { if (!drop.has(rk)) { drop.add(rk); if (Array.isArray(st[rk])) for (const k of st[rk]) walk(String(k)); } };
      for (const k of Object.keys(dm)) if (isOb(k, dm[k], null)) walk(k);
      for (const [pk, kids] of Object.entries(st)) {
        if (OB_RE.test(pk)) { walk(pk); continue; }
        if (Array.isArray(kids)) for (const k of kids) if (isOb(String(k), dm[String(k)], null)) walk(String(k));
      }
      if (drop.size) {
        for (const pk of Object.keys(st)) {
          if (drop.has(pk)) { delete st[pk]; ch = true; }
          else if (filt(st, pk, (k) => !drop.has(String(k)))) ch = true;
        }
        if (del(dm, drop)) ch = true;
      }
    }
    if (bag.structure && filt(bag.structure, "root", (n) => {
      const c = String((n && n.code) || "");
      if (isOb(c, dm[c], n)) { if (c) delete dm[c]; return false; }
      return true;
    })) ch = true;
    return ch ? $done({ body: JSON.stringify(obj) }) : $done({});
  }
  return $done({});
  function settingsPage() {
    const reply = (status, type, b) => $done({ response: { status, headers: { "Content-Type": type, "Cache-Control": "no-store" }, body: b } });
    if (/\/tbpure\/reset/.test(url)) { wStore("", SET_KEY); return reply(200, "application/json; charset=utf-8", '{"ok":true}'); }
    if (/\/tbpure\/save/.test(url)) {
      let rawP = "";
      const qm = url.match(/[?&]d=([^&#]+)/);
      if (qm && qm[1]) { try { rawP = decodeURIComponent(qm[1]); } catch (_) {} }
      if (!rawP && $request && typeof $request.body === "string") rawP = $request.body;
      let inc;
      try { inc = JSON.parse(rawP || "{}"); } catch (_) { return reply(400, "application/json; charset=utf-8", '{"ok":false}'); }
      const mode = inc.kk_mode === "none" || inc.kk_mode === "custom" ? inc.kk_mode : "default";
      const list = Array.isArray(inc.kk_list) ? Array.from(new Set(inc.kk_list.map((x) => String(x || "").trim()).filter(Boolean))) : [];
      wStore(JSON.stringify({
        hide_oftenbuy: Number(inc.hide_oftenbuy) ? 1 : 0,
        kk_mode: mode === "custom" && !list.length ? "none" : mode,
        kk_list: mode === "custom" ? list.slice(0, 20) : []
      }), SET_KEY);
      return reply(200, "application/json; charset=utf-8", '{"ok":true}');
    }
    const cfg = getCfg();
    let pool = [];
    try { const pr = rStore(POOL_KEY); if (pr) pool = JSON.parse(pr); } catch (_) { pool = []; }
    const names = [], seen = new Set();
    const addN = (t) => { t = String(t || "").trim(); if (t && !seen.has(t)) { seen.add(t); names.push(t); } };
    for (const b of getBuiltinKk()) addN(b.title);
    if (Array.isArray(pool)) for (const p of pool) addN(p && p.title);
    for (const t of cfg.kk_list) addN(t);
    const D = JSON.stringify({ cur: cfg, saved: _saved, options: names }).replace(/</g, "\\u003c");
    const html = '<!DOCTYPE html><html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1,user-scalable=no,viewport-fit=cover"><title>去广告设置</title><style>' +
      ':root{--bg:#f2f2f7;--card:#fff;--fg:#1c1c1e;--sub:#8e8e93;--line:#e5e5ea;--acc:#ff3b30;--pill:#f2f2f7;--sel:#ff6200}' +
      '@media(prefers-color-scheme:dark){:root{--bg:#000;--card:#1c1c1e;--fg:#f2f2f7;--sub:#98989f;--line:#38383a;--pill:#2c2c2e}}' +
      '*{box-sizing:border-box;-webkit-tap-highlight-color:transparent}body{margin:0;background:var(--bg);color:var(--fg);font:16px -apple-system,"PingFang SC",sans-serif;padding:12px 16px calc(96px + env(safe-area-inset-bottom))}' +
      '.sec{font-size:13px;color:var(--sub);margin:14px 4px 6px}.sec:first-child{margin-top:4px}.card{background:var(--card);border-radius:12px;overflow:hidden}' +
      '.row{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:13px 16px;border-top:1px solid var(--line)}.row:first-child{border-top:0}' +
      '.d{font-size:12px;color:var(--sub);margin-top:3px;line-height:1.35}.sw{position:relative;width:51px;height:31px;flex:none}.sw input{display:none}' +
      '.sw i{position:absolute;inset:0;border-radius:31px;background:var(--line)}.sw i:after{content:"";position:absolute;left:2px;top:2px;width:27px;height:27px;border-radius:50%;background:#fff;box-shadow:0 2px 4px rgba(0,0,0,.2);transition:transform .15s}' +
      '.sw input:checked+i{background:#34c759}.sw input:checked+i:after{transform:translateX(20px)}' +
      '.seg{display:flex;gap:6px;padding:12px 16px}.seg button{flex:1;height:36px;border:1px solid var(--line);border-radius:9px;background:var(--pill);color:var(--fg);font-size:14px;font-weight:500}' +
      '.seg button.on{background:var(--sel);border-color:var(--sel);color:#fff;font-weight:600}#kkBox{padding:0 16px 14px;border-top:1px solid var(--line)}' +
      '#orderTip{font-size:12px;color:var(--sub);padding:10px 0 8px;line-height:1.45}.chips{display:flex;flex-wrap:wrap;gap:8px}' +
      '.chip{padding:7px 11px;border-radius:8px;background:var(--pill);color:var(--fg);font-size:13px;border:1px solid transparent;display:inline-flex;align-items:center;gap:5px;user-select:none}' +
      '.chip.on{background:rgba(255,98,0,.13);border-color:var(--sel);color:var(--sel);font-weight:600}.chip b{display:inline-flex;align-items:center;justify-content:center;min-width:16px;height:16px;padding:0 4px;border-radius:8px;background:var(--sel);color:#fff;font-size:11px}' +
      '.tools{display:flex;gap:8px;margin-top:12px}.tools button{height:30px;padding:0 10px;border-radius:7px;border:1px solid var(--line);background:transparent;color:var(--sub);font-size:12px}' +
      '.extra{width:100%;margin-top:10px;height:36px;padding:0 10px;border-radius:8px;border:1px solid var(--line);background:var(--pill);color:var(--fg);font-size:13px;outline:none}' +
      '.bar{position:fixed;left:0;right:0;bottom:0;display:flex;gap:10px;padding:10px 16px calc(10px + env(safe-area-inset-bottom));background:var(--bg);border-top:.5px solid var(--line)}' +
      '.bar button{flex:1;height:46px;border:0;border-radius:12px;font-size:16px;font-weight:600}.save{background:var(--acc);color:#fff}.reset{background:var(--card);color:var(--fg)}' +
      '.note{font-size:12px;color:var(--sub);margin:10px 4px;line-height:1.45}#toast{position:fixed;left:50%;top:42%;transform:translateX(-50%);background:rgba(0,0,0,.82);color:#fff;padding:10px 18px;border-radius:10px;font-size:14px;display:none;z-index:99;white-space:nowrap}' +
      '</style></head><body><div class="sec" id="src"></div>' +
      '<div class="card"><div class="row"><div><div>关闭首页「常点」</div><div class="d">隐藏首页左上角「常点」分栏，只留「推荐」</div></div><label class="sw"><input type="checkbox" id="swOften"><i></i></label></div></div>' +
      '<div class="sec">首页顶部按钮</div><div class="card"><div class="seg" id="seg">' +
      '<button type="button" data-m="default">默认精简</button><button type="button" data-m="custom">自选显示</button><button type="button" data-m="none">全部去除</button>' +
      '</div><div id="kkBox" style="display:none"><div id="orderTip"></div><div class="chips" id="chips"></div>' +
      '<div class="tools"><button type="button" id="preset5">只留首排常用 5 项</button><button type="button" id="clearAll">清空重选</button></div>' +
      '<input class="extra" id="extraIn" placeholder="补充其他按钮名（可选，逗号分隔）"></div></div>' +
      '<div class="note">其余去广告功能一直开着。保存后把淘宝闪购划掉重新打开生效；这里的设置优先于 Surge 里的模块参数，点「恢复默认」回到模块参数。</div>' +
      '<div class="bar"><button type="button" class="reset" id="reset">恢复默认</button><button type="button" class="save" id="save">保存</button></div><div id="toast"></div>' +
      '<script>var D=' + D + ',S={hide_oftenbuy:D.cur.hide_oftenbuy?1:0,kk_mode:D.cur.kk_mode||"default",kk_list:(D.cur.kk_list||[]).slice()};' +
      'var srcEl=document.getElementById("src");function rSrc(sv){srcEl.textContent=sv?"当前用的是这里保存过的设置":"当前用的是 Surge 模块参数"}rSrc(D.saved);' +
      'var sw=document.getElementById("swOften");sw.checked=!!S.hide_oftenbuy;sw.onchange=function(){S.hide_oftenbuy=sw.checked?1:0};' +
      'var segs=document.querySelectorAll("#seg button"),kkBox=document.getElementById("kkBox"),chipsEl=document.getElementById("chips"),tipEl=document.getElementById("orderTip"),extraEl=document.getElementById("extraIn");' +
      'function rSeg(){for(var i=0;i<segs.length;i++)segs[i].className=segs[i].getAttribute("data-m")===S.kk_mode?"on":"";kkBox.style.display=S.kk_mode==="custom"?"block":"none";if(S.kk_mode==="custom")rChips()}' +
      'function rChips(){chipsEl.innerHTML="";var n=S.kk_list.length;' +
      'tipEl.textContent=n?("已按顺序选 "+n+" 项（"+(n<5?"单排紧凑显示":n===5?"单排 5 个大图标":"前 5 个首排大图标，其余排第二排")+"）："+S.kk_list.join(" → ")):"请按顺序点选要显示的按钮（不选直接保存将全部去除）";' +
      'D.options.forEach(function(nm){var idx=S.kk_list.indexOf(nm),c=document.createElement("div");c.className=idx>=0?"chip on":"chip";' +
      'if(idx>=0){var b=document.createElement("b");b.textContent=String(idx+1);c.appendChild(b)}var sp=document.createElement("span");sp.textContent=nm;c.appendChild(sp);' +
      'c.onclick=function(){var p=S.kk_list.indexOf(nm);if(p>=0)S.kk_list.splice(p,1);else S.kk_list.push(nm);rChips()};chipsEl.appendChild(c)})}' +
      'for(var i=0;i<segs.length;i++)segs[i].onclick=function(){S.kk_mode=this.getAttribute("data-m");if(S.kk_mode==="custom"&&!S.kk_list.length)S.kk_list=["美食外卖","超市便利","看病买药","水果买菜","甜品饮品"];rSeg()};' +
      'document.getElementById("preset5").onclick=function(){S.kk_list=["美食外卖","超市便利","看病买药","水果买菜","甜品饮品"];rChips()};' +
      'document.getElementById("clearAll").onclick=function(){S.kk_list=[];rChips()};' +
      'function toast(m){var t=document.getElementById("toast");t.textContent=m;t.style.display="block";setTimeout(function(){t.style.display="none"},1700)}' +
      'document.getElementById("save").onclick=function(){var list=S.kk_list.slice();if(S.kk_mode==="custom"&&extraEl.value.trim()){extraEl.value.split(/[,，、;\\s]+/).forEach(function(x){x=x.trim();if(x&&list.indexOf(x)<0){list.push(x);if(D.options.indexOf(x)<0)D.options.push(x)}});extraEl.value="";S.kk_list=list;rChips()}' +
      'var p={hide_oftenbuy:S.hide_oftenbuy,kk_mode:S.kk_mode==="custom"&&!list.length?"none":S.kk_mode,kk_list:S.kk_mode==="custom"?list:[]};' +
      'fetch("/tbpure/save?d="+encodeURIComponent(JSON.stringify(p))+"&t="+Date.now()).then(function(r){return r.json()}).then(function(j){toast(j.ok?"已保存，重开淘宝闪购生效":"保存失败");if(j.ok){S.kk_mode=p.kk_mode;rSeg();rSrc(true)}}).catch(function(){toast("保存失败：Surge 未接管请求")})};' +
      'var armed=0;document.getElementById("reset").onclick=function(){var b=this;if(!armed){armed=1;b.textContent="再点一次确认";setTimeout(function(){armed=0;b.textContent="恢复默认"},2500);return}' +
      'fetch("/tbpure/reset?t="+Date.now()).then(function(){toast("已恢复为模块参数");setTimeout(function(){location.reload()},800)})};' +
      'rSeg();</script></body></html>';
    return reply(200, "text/html; charset=utf-8", html);
  }
}
try { tbpure(); } catch (_) { $done({}); }
