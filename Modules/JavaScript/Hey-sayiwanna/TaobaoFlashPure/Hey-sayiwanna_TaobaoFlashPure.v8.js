// TaobaoFlashPure.v8.js — 淘宝闪购 / 饿了么 (12.1+ / 12.11+) 去广告与界面精简 v8 (Hey-sayiwanna)
// v8：适配 12.11 新版。首页接口改名 mtop.alsc.eleme.miniapp.homepagev1（+ .meishi 首屏信息流、miniapp.collection.homepagev1 翻页），
//     组件改名：金刚区 miniapp_xsd_kingkong_new（角标在 kingKongTag）、搜索框热词 frontend_top_search_bar、
//     爆品团 / 超抢手场景卡 miniapp_xsd_super_subsidy_new、筛选栏 frontend_page_filter_recommend；
//     「我的」页组件改名 eat_personal_*：闪购会员横幅、超级吃货卡「购卡即享优惠」、商品推荐流（含口味档案卡）、活动中心等；
//     「去广告设置」入口改放「我的 → 全部功能」第一个（新版「我的」页只露 4 个常用功能）
// v7：「全部去除」首页顶部按钮时，v6 把按钮区换成的 63 号模板其实是「登录后查看更多商户」未登录占位卡（真机截图里那块模糊卡片），
//     改用首页里本来就不显示内容的空磁贴模板（sync_magnetic_template 用的 32 号）；消息中心 / 平台消息去掉「红包助手」
// 统一在「我的 → 更多功能 → 去广告设置」管理首页顶部按钮（默认精简 / 自选顺序 / 全部去除）；修复删除金刚区触发 homepagev1.static 静态容灾复活及丢失筛选栏的问题
function tbpure() {
  const url = (typeof $request !== "undefined" && $request && $request.url) || "";
  const store = typeof $persistentStore !== "undefined" ? $persistentStore : null;
  const rStore = (k) => { try { return store ? store.read(k) : null; } catch (_) { return null; } };
  const wStore = (v, k) => { try { if (store) store.write(v, k); } catch (_) {} };
  const SET_KEY = "TaobaoFlashPure_settings", POOL_KEY = "TaobaoFlashPure_kk_pool", FILT_KEY = "TaobaoFlashPure_filter_cache";
  let _cfg = null;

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
    if (o && typeof o === "object") {
      for (const k of keys) if (k in o && o[k] != null) { delete o[k]; hit = true; }
    }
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
    const c = { kk_mode: "default", kk_list: [] };
    try {
      const rawS = rStore(SET_KEY);
      if (rawS) {
        const sv = JSON.parse(rawS);
        if (sv && (sv.kk_mode === "default" || sv.kk_mode === "none" || sv.kk_mode === "custom")) {
          c.kk_mode = sv.kk_mode;
          c.kk_list = Array.isArray(sv.kk_list) ? sv.kk_list.map((x) => String(x || "").trim()).filter(Boolean) : [];
          if (c.kk_mode === "custom" && !c.kk_list.length) c.kk_mode = "none";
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
      { title: "美食外卖", herfUrl: img("1764730675612514"), actionUrl: web("https://tb.ele.me/app/TBTakeout/et-scene-site/home?" + WX + IMM + "&isTab=false&iconBizType=meishi_channel&isIndependent=true&skiplocation=true") },
      { title: "超市便利", herfUrl: img("176472973261268"), actionUrl: web("https://tb.ele.me/app/elenr/channel/uchannel?" + WX + "&_awlays_show_loading=false&_ms_immersive_container=true&wx_use_layoutng=true&page_name=supermarket&lifecycle=retail&componentCode=retail_supermarket_first_async&sceneCode=ELEME_RETAIL_SUPERMARKET_H5&_use_data_prefetch_=true&isInnerPage=false&from=kingkong") },
      { title: "看病买药", herfUrl: img("1770277608881304"), actionUrl: "eleme://weex_page?weex_tpl=" + encodeURIComponent("https://tb.ele.me/app/elenr/health/health-channel?" + WX + "&show_bottom_tab=1") + "&lifecycle=retail&wx_use_layoutng=true&target_name=&page_name=ehealth-channel&navType=0&animation_type=1&title=&navColor=" },
      { title: "水果买菜", herfUrl: img("1795070522285280"), actionUrl: web(nr("nt_vb")) },
      { title: "鲜花礼品", herfUrl: img("1777540001309721"), actionUrl: web(nr("nt_fw")) },
      { title: "甜品饮品", bizCode: "DJCY#2", herfUrl: img("1721634164543223"), actionUrl: ch("ff5773", "DessertDrinks", "甜品饮品", 2110048, 3110247, "DJCY#2") },
      { title: "奶茶果汁", bizCode: "DJCY#27", herfUrl: img("1692777453010751"), actionUrl: ch("009efe", "MilkTeaJuice", "奶茶果汁", 2110049, 3110255, "DJCY#27") },
      { title: "汉堡西餐", bizCode: "DJCY#4", herfUrl: img("170062206923147"), actionUrl: ch("009efe", "HamburgerWestFood", "汉堡西餐", 2110050, 3110256, "DJCY#4") },
      { title: "炸卤小吃", bizCode: "DJCY#10", herfUrl: img("1700621140035491"), actionUrl: ch("009efe", "LittleEat", "炸卤小吃", 2110051, 3110262, "DJCY#10") },
      { title: "咖啡馆", bizCode: "DJCY#21", herfUrl: img("170062381737457"), actionUrl: ch("009efe", "Coffee", "咖啡馆", 2110055, 3110287, "DJCY#21") },
      { title: "跑腿", bizCode: "WL#1", herfUrl: img("1764902657139683"), actionUrl: "eleme://miniapp?url=" + encodeURIComponent("https://m.duanqu.com?_ariver_appid=2021001139691483&query=entrance%3Dnewguide") + "&bizCode=WL%231" },
      { title: "校园食堂", bizCode: "XYST#1", herfUrl: img("1792064219399946"), actionUrl: web("https://tb.ele.me/wow/alsc/mod/7f3b7a9e3297365cd33aa5b2", "&bizCode=XYST%231") },
      { title: "学生福利", bizCode: "XSFL#99", herfUrl: img("1770197642409705"), actionUrl: web("https://tb.ele.me/app/alsc-user-growth/alsc-student-discount/?pha=true", "&bizCode=XSFL%2399") },
      { title: "天天红包", bizCode: "GN#1", herfUrl: img("1765299656442511"), actionUrl: web("https://tb.ele.me/app/conch-page/eat-coupon-center/home?" + WX + "&wx_use_layoutng=true&_wx_statusbar_hidden=true&wx_navbar_hidden=true&disableNav=YES&status_bar_transparent=true&sceneCode=ET_RIGHTS_CENTER&from=jgw&page_name=eat-coupon-center", "&bizCode=GN%231") },
      { title: "爆品团", bizCode: "YH#2", herfUrl: img("1785834908467833"), actionUrl: web("https://tb.ele.me/app/TBTakeout/et-pintuan/groupBuy?" + WX + IMM + "&forceThemis=true&weex_force_tms=true&hideNavbar=1&wx_navbar_transparent=true&ptScene=taobao_et_venue&ptChannel=kingkong", "&bizCode=YH%232") },
      { title: "全部", bizCode: "quanbu", herfUrl: "https://cube.elemecdn.com/9/3a/c397c2c1967a3dc702e091686c2aepng.png", actionUrl: "eleme://weex_page?weex_tpl=" + encodeURIComponent("https://tb.ele.me/app/mini-foundation/kingkongeditpage/kingkongeditpage?" + WX) + "&page_name=kingkongeditpage&sourceFrom=homepage&revisionAbCode=true" }
    ];
  }

  const KK_DROP = new Set(["0元领水果", "免费领水果", "天天抽奖", "天天赚现金", "天天夺宝", "赚吃货豆", "借钱", "信用卡", "数字藏品", "先享后付", "下单返"]);
  const isDropKk = (n, bc) => KK_DROP.has(n) || bc.startsWith("JR#") || bc === "XXHF#1" || bc === "YH#1" || bc === "YH#4" || bc === "YH#7" || bc === "YH#9";

  if (url.includes("expired-exp-config.json")) {
    if (!hasAny(raw, ["globalTriggerEngine", "eleme_global_trigger_jgs_popup_template", "home_recommendList_refreshEnable_tianjiang"])) return $done({});
    const next = raw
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
    if (!hasAny(raw, ['"marketBanner"', '"热门活动"', '"accountId":349', '"subjectId":"130321"', '红包助手'])) return $done({});
    const obj = JSON.parse(raw), d = obj && obj.data;
    if (!d || typeof d !== "object") return $done({});
    let ch = del(d, ["marketBanner"]);
    if (Array.isArray(d.exposureMsgAccountInfoList) && d.exposureMsgAccountInfoList.length) { d.exposureMsgAccountInfoList = []; ch = true; }
    if (filt(d, "notifyMsgs", (m) => m && m.accountName !== "热门活动" && String(m.accountId || "") !== "349" && String(m.subjectId || "") !== "130321")) ch = true;
    // v7：「红包助手」（「xx 元红包已到账」那类）从平台消息和消息中心列表里去掉，不管它在哪个列表字段里
    const isHb = (m) => !!m && typeof m === "object" && [m.accountName, m.name, m.nickName, m.title && m.accountId != null ? m.title : null].some((v) => v === "红包助手");
    const dropHb = (o, depth) => {
      if (!o || typeof o !== "object" || depth > 6) return;
      for (const k of Object.keys(o)) {
        const v = o[k];
        if (Array.isArray(v)) {
          const kept = v.filter((m) => !isHb(m));
          if (kept.length !== v.length) { o[k] = kept; ch = true; }
          for (const m of o[k]) dropHb(m, depth + 1);
        } else if (v && typeof v === "object") dropHb(v, depth + 1);
      }
    };
    if (raw.includes("红包助手")) dropHb(d, 0);
    return ch ? $done({ body: JSON.stringify(obj) }) : $done({});
  }

  if (url.includes("alsc-config.ele.me/api/config/app/route")) {
    const NS = ["popupWindow_globalConfig", "et_home_return", "ios_extlink_page", "extlink_page", "bootup_screen_config", "eleme_splash_config", "eleme_tabbar", "ele_tab_container", "eleme_iOS_H3", "lmagex_prepush_config_home", "lmagex_prepush_config"];
    if (!hasAny(raw, NS)) return $done({});
    const obj = JSON.parse(raw), DROP_NS = new Set(NS);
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

  if (url.includes("homepagev")) {
    // v8：新版首屏信息流 (.meishi) 与翻页 (miniapp.collection.homepagev1) 只有店铺列表，没有广告就直接放行
    if ((url.includes("collection.homepagev") || url.includes("homepagev1.meishi")) && !hasAny(raw, [
      "main_kingkong_serverless_v2", "adShopExt", '"isAd":true', '"isAd":"true"', '"reason":"广告"',
      '"bizCode":"banner"', '"cardType":"banner"', '"bizCode":"restaurant_', '"bizCode":"ele_smart_ui_ad_',
      '"bizCode":"ele_smart_ui_creative_', '"bizCode":"coupons_plus_ad', '"bizCode":"retail_creative_ad',
      '"bizCode":"cell_hot_pot_lover_ad'
    ])) return $done({});
    const cfg = getCfg(), isStatic = url.includes(".static"), isCol = url.includes("collection.");
    const obj = JSON.parse(raw), pd = obj && obj.data;
    if (!pd || typeof pd !== "object") return $done({});
    const dm = pd.data && typeof pd.data === "object" ? pd.data : null;
    let ch = false;
    const DROP = new Set([
      "suspension_template", "homepage_floating_template", "anonymous_float_template", "flexible_jgs_float",
      "flexible_jgs_float_popup", "home_float_redpacket_v1", "tab_guide_v1", "homepage_shake_action",
      "magnetic_1t2_template_cdp", "sync_magnetic_template", "home_secondFloor_guide_template",
      "home_navigation_atmosphere", "home_sceneCard_container_v3", "home_sceneCardV3_timelinerefresh",
      "homepage_redpackage_use_banner_v1",
      // v8 新版对应：底栏引导、顶部 / 首屏活动磁贴、爆品团 / 超抢手场景卡
      "bottomTabGuideV2", "top_magnetic_template", "frontend_magnetic_template", "miniapp_xsd_super_subsidy_new"
    ]);
    if (pd.structure && filt(pd.structure, "root", (n) => !DROP.has(String((n && n.code) || "")))) ch = true;
    if (dm && del(dm, DROP)) ch = true;

    const isMini = url.includes(".miniapp.");
    const FK = isMini ? "frontend_page_filter_recommend" : "page_filter_recommend_mist";
    const FKS = FILT_KEY + (isMini ? "_mini" : "");
    if (dm && !isCol) {
      if (!isStatic && cfg.kk_mode === "none" && dm[FK] && dm[FK].fields) {
        wStore(JSON.stringify(dm[FK]), FKS);
      } else if (isStatic && (!dm[FK] || !dm[FK].fields)) {
        try {
          const fc = rStore(FKS);
          if (fc) {
            const parsedFc = JSON.parse(fc);
            if (parsedFc && parsedFc.fields) { dm[FK] = parsedFc; ch = true; }
          }
        } catch (_) {}
      }
    }

    const hwComp = dm && (dm.home_hotplace_words || dm.frontend_top_search_bar);
    const hw = hwComp && hwComp.fields;
    if (hw) {
      for (const k of ["homeBgTextList", "homeHotTextList", "bgWordsCands", "homeCornerHotTextList"]) {
        if (Array.isArray(hw[k]) && hw[k].length) { hw[k] = []; ch = true; }
      }
      if (hw.extras && hw.extras.abConfigs && hw.extras.abConfigs.refreshSwitchPageHome) {
        hw.extras.abConfigs.refreshSwitchPageHome = false; ch = true;
      }
    }

    // v8：新版金刚区组件是 miniapp_xsd_kingkong_new（原生组件，没有 templateId；角标「心脏健康」「百元券」在 kingKongTag）
    const KK_CODE = dm && dm.main_kingkong_serverless_v2 ? "main_kingkong_serverless_v2" : (dm && dm.miniapp_xsd_kingkong_new ? "miniapp_xsd_kingkong_new" : "");
    const kkNew = KK_CODE === "miniapp_xsd_kingkong_new";
    const mkComp = KK_CODE ? dm[KK_CODE] : null;
    const mk = mkComp && mkComp.fields;
    // 新版按「第一屏：5 个大图标 + 5 个小图标；第二屏：其余小图标」排版，改了数量要同步 splitScreenLayout
    const fixLayout = () => {
      if (!kkNew || !mk) return;
      const s = Array.isArray(mk.staticKingKong) ? mk.staticKingKong.length : 0;
      const d = Array.isArray(mk.dynamicKingKong) ? mk.dynamicKingKong.length : 0;
      const first = { countPerRow: 5.0, dynamicKingKongRange: [0, Math.min(d, 5)], staticKingKongRange: [0, Math.min(s, 5)] };
      mk.splitScreenLayout = d > 5 ? [first, { countPerRow: 5.0, dynamicKingKongRange: [5, Math.min(d, 15)] }] : [first];
    };
    if (mk) {
      const stripB = (it) => {
        let h = del(it, ["alsc_ad_infos", "cdpFeedBackCode", "cdpFeedBackId", "label", "labelObjectId", "labelImgUrl", "labelImgUrlV2", "labelStyleInfo", "iconTag", "bubble", "superscript", "cornerMark", "badge", "kingKongTag"]);
        if (it.empty) { delete it.empty; h = true; }
        if (it.isNeedCDPFeedBack === true || it.isNeedCDPFeedBack === "true") { it.isNeedCDPFeedBack = false; h = true; }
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
          pMap.set(t, { title: t, actionUrl: it.actionUrl, herfUrl: it.herfUrl, bizCode: it.bizCode, id: it.id, categoryId: it.categoryId, categoryName: it.categoryName, supportBiz: false, isNeedCDPFeedBack: false });
          dirty = true;
        }
      }
      if (dirty) wStore(JSON.stringify(Array.from(pMap.values()).slice(0, 32)), POOL_KEY);

      const hideKk = () => {
        if (isStatic || kkNew) {
          // v8：新版是原生组件，不靠模板，直接从页面结构里拿掉整块
          if (pd.structure) filt(pd.structure, "root", (n) => String((n && n.code) || "") !== KK_CODE);
          delete dm[KK_CODE];
        } else {
          // 空模板：首页里 sync_magnetic_template 节点用的那个（不显示任何内容），取不到就用 32 号 magnetic_combine_theme
          let blankTid = "32";
          if (pd.structure && Array.isArray(pd.structure.root)) {
            for (const n of pd.structure.root) if (n && n.code === "sync_magnetic_template" && n.templateId) { blankTid = String(n.templateId); break; }
            for (const n of pd.structure.root) {
              if (n && n.code === "main_kingkong_serverless_v2") n.templateId = blankTid;
            }
          }
          if (pd.template && typeof pd.template === "object" && !pd.template[blankTid] && blankTid === "32") {
            pd.template["32"] = { md5: "f1511e9ee168c4c0eb061960d49ebf9c", name: "magnetic_combine_theme", templateId: "32", type: "mist", url: "https://nr-op.elemecdn.com/eleme/transformer/templates/dcb2725c8ca9022300b8f9d2cf75fca5_magnetic_combine_theme.mist", version: 100 };
          }
          mk.staticKingKong = [];
          mk.dynamicKingKong = [];
          mk.kingkongErrorObj = { errorCodes: [], needUseClientCache: "false" };
          if (!mkComp.props || typeof mkComp.props !== "object") mkComp.props = {};
          mkComp.props.isOpenAb = true;
          mkComp.props.isNoDataFilter = true;
          mkComp.props.abPlatformType = mkComp.props.abPlatformType || "jarvis";
          if (!mkComp.props.abInfo || !String(mkComp.props.abInfo).includes("690780")) {
            mkComp.props.abInfo = '[{"expPrimaryId":690780,"expDefaultValue":"对照组","expDefaultId":2188788,"expPlatform":"victoria","expName":"24年金刚位改版实验","victoriaScene":{"sceneId":60,"moduleId":90004,"sceneName":null},"shuntIdType":"user_id","expBucketConfigs":[{"expBucketName":"对照组","expBucketId":2188788,"expBucketAction":"hide"},{"expBucketName":"AA组","expBucketId":2188796,"expBucketAction":"hide"},{"expBucketName":"实验组","expBucketId":2188804,"expBucketAction":"default"}]}]';
          }
          if (!pd.ext || typeof pd.ext !== "object") pd.ext = {};
          const hideBucket = { expBucketId: 2188788, expBucketName: "对照组", expBucketParams: '{"bucket_690780":"0","VICTORIA_AUTO_CLOSE_REPORT_SWITCH":"true"}', expId: "690780", expPlatform: "victoria", expPrimaryId: "690780" };
          if (!pd.ext.ab_decision_result || typeof pd.ext.ab_decision_result !== "object") pd.ext.ab_decision_result = {};
          if (!pd.ext.jarvis_ab_decision_result || typeof pd.ext.jarvis_ab_decision_result !== "object") pd.ext.jarvis_ab_decision_result = {};
          pd.ext.ab_decision_result["690780"] = hideBucket;
          pd.ext.jarvis_ab_decision_result["690780"] = hideBucket;
        }
        ch = true;
      };

      if (cfg.kk_mode === "none") {
        hideKk();
      } else if (cfg.kk_mode === "custom") {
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
          hideKk();
        } else {
          mk.staticKingKong = picked.slice(0, 5).map((x) => Object.assign(x, { type: "statickingkong" }));
          mk.dynamicKingKong = picked.slice(5, 20).map((x) => Object.assign(x, { type: "dynamickingkong" }));
          if (kkNew) { mk.fallback = false; fixLayout(); }
          else mk.kingkongErrorObj = { errorCodes: [], needUseClientCache: "false" };
          ch = true;
        }
      } else {
        const ns = [], nd = [];
        for (const it of rawS) if (it && typeof it === "object") { if (stripB(it)) ch = true; ns.push(it); }
        for (const it of rawD) {
          if (!it || typeof it !== "object") continue;
          if (isDropKk(String(it.title || it.entryName || it.name || "").trim(), String(it.bizCode || ""))) { ch = true; continue; }
          if (stripB(it)) ch = true;
          nd.push(it);
        }
        const dropped = rawD.length !== nd.length;
        mk.staticKingKong = ns;
        mk.dynamicKingKong = nd;
        if (dropped) fixLayout();
        if (mk.kingkongErrorObj && mk.kingkongErrorObj.needUseClientCache !== "false") {
          mk.kingkongErrorObj.needUseClientCache = "false"; ch = true;
        }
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

  if (url.includes("personal.queryminecenter") || url.includes("personal.collectminecenterfeeds")) {
    const obj = JSON.parse(raw), pd = obj && obj.data;
    if (!pd || typeof pd !== "object") return $done({});
    const dm = pd.data && typeof pd.data === "object" ? pd.data : null;
    let ch = false;
    const MINE_DROP = new Set([
      "personal_my_wallet", "eleme_personal_my_wallet", "eleme_person_new_feedlist", "new_eleme_personal_feed_list",
      "eleme_personal_feed_header", "eleme_personal_activties_compoent", "eleme_personal_game_center_ab",
      "eleme_personal_game_center", "personal_system_notice", "new_personal_page_background", "eleme_personal_my_shops_guide",
      // v8 新版对应：商品推荐流（含口味档案卡）、运营横条、促销弹窗
      "eat_personal_feeds", "eat_personal_operation_strip", "eat_personal_promotiona_popup"
    ]);
    const isFeedApi = url.includes("minecenterfeeds");
    // 翻页接口里保留空的 eat_personal_feeds 节点（只清空内容），避免整页结构为空被 App 当成出错重试
    if (pd.structure && filt(pd.structure, "root", (n) => {
      const c = String((n && n.code) || "");
      return !MINE_DROP.has(c) || (isFeedApi && c === "eat_personal_feeds");
    })) ch = true;
    // v8：推荐流翻页接口（queryminecenterfeeds / collectminecenterfeeds）清空并告诉 App 没有更多了
    if (isFeedApi) {
      const fd = dm && dm.eat_personal_feeds;
      if (fd && typeof fd === "object") {
        if (fd.fields && Array.isArray(fd.fields.items) && fd.fields.items.length) { fd.fields.items = []; ch = true; }
        if (fd.extendBlock && typeof fd.extendBlock === "object") {
          if (fd.extendBlock.hasMore !== false) { fd.extendBlock.hasMore = false; ch = true; }
          if (del(fd.extendBlock, ["tasteProfileCard"])) ch = true;
        }
        if (fd.customized && fd.customized.hasNext !== false) { fd.customized.hasNext = false; ch = true; }
      }
      if (dm) for (const k of Object.keys(dm)) if (k !== "eat_personal_feeds" && MINE_DROP.has(k)) { delete dm[k]; ch = true; }
      return ch ? $done({ body: JSON.stringify(obj) }) : $done({});
    }
    if (dm) {
      if (del(dm, MINE_DROP)) ch = true;
      for (const uk of ["eleme_personal_user_information_body_vic", "new_personal_user_information_float", "eat_personal_userinfo_multi"]) {
        const uc = dm[uk];
        if (uc && uc.fields) {
          // vipRankInfo 就是「闪购会员 高端权益全新上线 去看看」那条横幅
          if (del(uc.fields, ["vipRankInfo", "bodyBgIcon", "floatBgIcon", "smallBodyBgIcon"])) ch = true;
          if (uc.props && uc.props.supportSkin === "true") { uc.props.supportSkin = "false"; ch = true; }
        }
      }
      for (const rk of ["three_eleme_personal_rights_compoent", "eat_personal_cards_multi"]) {
        const rc = dm[rk] && dm[rk].fields;
        if (rc && Array.isArray(rc.items)) {
          for (const it of rc.items) if (it) {
            if (del(it, ["badge", "cdpLogExtInfo", "cdpLogExtInfos"])) ch = true;
            if (it.bizType === "vipCard" && typeof it.subTitle === "string" && it.subTitle.includes("购卡")) { it.subTitle = ""; ch = true; }
            // v8：新版超级吃货卡的「购卡即享优惠」在 subTitles 数组里
            if (it.bizType === "vipCard" && Array.isArray(it.subTitles) && it.subTitles.some((x) => x && String(x.title || "").includes("购卡"))) {
              it.subTitles = it.subTitles.filter((x) => !(x && String(x.title || "").includes("购卡"))); ch = true;
            }
          }
        }
      }
      // v8：新版「更多功能」是 eat_personal_more_functions（inline 模式：只露 4 个 + 「全部功能」）
      const nf = dm.eat_personal_more_functions && dm.eat_personal_more_functions.fields;
      if (nf && typeof nf === "object") {
        const DROP_N = new Set(["下单返", "天天赚现金", "天天夺宝", "天天抽奖", "免费领水果", "0元领水果", "邀友跑单", "合作开店", "先享后付", "小饿评审", "碳账户", "我的公益", "借钱", "信用卡"]);
        const setItem = {
          bizId: "tbpure_settings", entry: false, needLogin: "0", position: 1, title: "去广告设置",
          image: "https://nr-op.elemecdn.com/image/mussel-1776429866260677.png",
          jumpUrl: "eleme://web?target_name=&navType=0&animation_type=1&title=%E5%8E%BB%E5%B9%BF%E5%91%8A%E8%AE%BE%E7%BD%AE&navColor=&url=https%3A%2F%2Fshopping.ele.me%2Ftbpure%2Fsettings",
          userTrack: { bizParamMap: { groupName: "常用功能", realtitle: "去广告设置" } }
        };
        if (Array.isArray(nf.items)) {
          // 「全部功能」入口（allFunctionsEntry）原样保留，不动它的 position
          const kept = nf.items.filter((it) => it && (it.allFunctionsEntry || !DROP_N.has(String(it.title || "").trim())));
          for (const it of kept) del(it, ["badge"]);
          if (kept.length !== nf.items.length) { nf.items = kept; ch = true; }
        }
        if (Array.isArray(nf.allFunctions)) {
          const groups = [];
          for (const g of nf.allFunctions) {
            if (!g || typeof g !== "object") continue;
            const gt = String(g.title || "").trim();
            if (gt === "活动中心" || gt === "互动娱乐" || gt === "为你推荐") { ch = true; continue; }
            if (Array.isArray(g.items)) {
              const ci = g.items.filter((it) => {
                const t = String((it && it.title) || "").trim();
                if (!t || t === "去广告设置" || DROP_N.has(t)) return false;
                del(it, ["badge"]);
                return true;
              });
              if (!groups.length) ci.unshift(Object.assign({}, setItem));
              if (ci.length) { g.items = ci; groups.push(g); }
            }
          }
          let pos = 1;
          for (const g of groups) for (const it of g.items || []) it.position = pos++;
          nf.allFunctions = groups; ch = true;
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
    if (!hasAny(raw, ["GlobalCartsFeeds", "popShow", "ASTRA_POP_TIMES", "浮层"])) return $done({});
    const obj = JSON.parse(raw), scenes = obj && obj.data && Array.isArray(obj.data.abScenes) ? obj.data.abScenes : null;
    if (!scenes) return $done({});
    let ch = false;
    for (const sc of scenes) {
      if (!sc || !Array.isArray(sc.abExperiments)) continue;
      if (sc.sceneCode === "ELEME_HOME_PAGE" && filt(sc, "abExperiments", (e) => {
        const bv = String((e && e.bucketValue) || ""), bn = String((e && e.bucketName) || "");
        return !(bv.includes("popShow") || bv.includes("ASTRA_POP_TIMES") || bn.includes("浮层"));
      })) ch = true;
      for (const exp of sc.abExperiments) {
        if (exp && exp.experimentCode === "GlobalCartsFeeds" && exp.bucketValue !== '{"enable":"0"}') {
          exp.bucketValue = '{"enable":"0"}'; ch = true;
        }
      }
    }
    return ch ? $done({ body: JSON.stringify(obj) }) : $done({});
  }

  if (url.includes("trade.query.bag")) {
    // 跳过仅在 container.data 模板清单里带 alscCart_oftenBuy_shop 的干净空购物车，仅当真实结构/节点含常买或推荐时解析
    const OB_MARKERS = ["alscCart_oftenBuy_shop_", "alscCart_oftenBuy_title_", '"tag":"alscCart_oftenBuy', "oftenBuyData", "oftenBuyList", "oftenBuyShops", "frequent_buy", "frequentBuy", "changmai", "GlobalCartsFeeds", "global_carts_feeds", "cart_feeds", "cartFeeds", "cart_recommend", "recommend_shop", "recommendShops", "empty_recommend", "我常买", "常购门店", "isOftenBuy"];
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
    if (/\/tbpure\/reset/.test(url)) {
      wStore("", SET_KEY);
      return reply(200, "application/json; charset=utf-8", '{"ok":true}');
    }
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
    const D = JSON.stringify({ cur: cfg, options: names }).replace(/</g, "\\u003c");
    const html = '<!DOCTYPE html><html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1,user-scalable=no,viewport-fit=cover"><title>去广告设置</title><style>' +
      ':root{--bg:#f2f2f7;--card:#fff;--fg:#1c1c1e;--sub:#8e8e93;--line:#e5e5ea;--acc:#ff3b30;--pill:#f2f2f7;--sel:#ff6200}' +
      '@media(prefers-color-scheme:dark){:root{--bg:#000;--card:#1c1c1e;--fg:#f2f2f7;--sub:#98989f;--line:#38383a;--pill:#2c2c2e}}' +
      '*{box-sizing:border-box;-webkit-tap-highlight-color:transparent}body{margin:0;background:var(--bg);color:var(--fg);font:16px -apple-system,"PingFang SC",sans-serif;padding:12px 16px calc(96px + env(safe-area-inset-bottom))}' +
      '.sec{font-size:13px;color:var(--sub);margin:6px 4px 8px}.card{background:var(--card);border-radius:12px;overflow:hidden}' +
      '.seg{display:flex;gap:6px;padding:12px 16px}.seg button{flex:1;height:38px;border:1px solid var(--line);border-radius:9px;background:var(--pill);color:var(--fg);font-size:14px;font-weight:500}' +
      '.seg button.on{background:var(--sel);border-color:var(--sel);color:#fff;font-weight:600}#kkBox{padding:0 16px 14px;border-top:1px solid var(--line)}' +
      '#modeDesc{font-size:13px;color:var(--sub);padding:0 16px 13px;line-height:1.45}#orderTip{font-size:12px;color:var(--sub);padding:10px 0 8px;line-height:1.45}.chips{display:flex;flex-wrap:wrap;gap:8px}' +
      '.chip{padding:7px 11px;border-radius:8px;background:var(--pill);color:var(--fg);font-size:13px;border:1px solid transparent;display:inline-flex;align-items:center;gap:5px;user-select:none}' +
      '.chip.on{background:rgba(255,98,0,.13);border-color:var(--sel);color:var(--sel);font-weight:600}.chip b{display:inline-flex;align-items:center;justify-content:center;min-width:16px;height:16px;padding:0 4px;border-radius:8px;background:var(--sel);color:#fff;font-size:11px}' +
      '.tools{display:flex;gap:8px;margin-top:12px}.tools button{height:30px;padding:0 10px;border-radius:7px;border:1px solid var(--line);background:transparent;color:var(--sub);font-size:12px}' +
      '.extra{width:100%;margin-top:10px;height:36px;padding:0 10px;border-radius:8px;border:1px solid var(--line);background:var(--pill);color:var(--fg);font-size:13px;outline:none}' +
      '.bar{position:fixed;left:0;right:0;bottom:0;display:flex;gap:10px;padding:10px 16px calc(10px + env(safe-area-inset-bottom));background:var(--bg);border-top:.5px solid var(--line)}' +
      '.bar button{flex:1;height:46px;border:0;border-radius:12px;font-size:16px;font-weight:600}.save{background:var(--acc);color:#fff}.reset{background:var(--card);color:var(--fg)}' +
      '.note{font-size:12px;color:var(--sub);margin:10px 4px;line-height:1.5}#toast{position:fixed;left:50%;top:42%;transform:translateX(-50%);background:rgba(0,0,0,.82);color:#fff;padding:10px 18px;border-radius:10px;font-size:14px;display:none;z-index:99;white-space:nowrap}' +
      '</style></head><body><div class="sec">首页顶部按钮</div>' +
      '<div class="card"><div class="seg" id="seg">' +
      '<button type="button" data-m="default">默认精简</button><button type="button" data-m="custom">自选显示</button><button type="button" data-m="none">全部去除</button>' +
      '</div><div id="modeDesc"></div><div id="kkBox" style="display:none"><div id="orderTip"></div><div class="chips" id="chips"></div>' +
      '<div class="tools"><button type="button" id="preset5">只留首排常用 5 项</button><button type="button" id="clearAll">清空重选</button></div>' +
      '<input class="extra" id="extraIn" placeholder="补充其他按钮名（可选，逗号分隔）"></div></div>' +
      '<div class="note">其余去广告与底栏精简一直开着。保存后把淘宝闪购从后台划掉重新打开生效；点「恢复默认」切回默认精简。</div>' +
      '<div class="bar"><button type="button" class="reset" id="reset">恢复默认</button><button type="button" class="save" id="save">保存</button></div><div id="toast"></div>' +
      '<script>var D=' + D + ',S={kk_mode:D.cur.kk_mode||"default",kk_list:(D.cur.kk_list||[]).slice()};' +
      'var segs=document.querySelectorAll("#seg button"),descEl=document.getElementById("modeDesc"),kkBox=document.getElementById("kkBox"),chipsEl=document.getElementById("chips"),tipEl=document.getElementById("orderTip"),extraEl=document.getElementById("extraIn");' +
      'function rSeg(){for(var i=0;i<segs.length;i++)segs[i].className=segs[i].getAttribute("data-m")===S.kk_mode?"on":"";' +
      'if(S.kk_mode==="custom"){descEl.style.display="none";kkBox.style.display="block";rChips()}else{kkBox.style.display="none";descEl.style.display="block";descEl.textContent=S.kk_mode==="none"?"整块隐藏首页顶部按钮区，搜索框下方直接显示筛选栏与店铺列表。":"保留常用频道入口，自动剔除赚吃货豆、0元领水果、抽奖、借钱等推广杂项与角标。"}}' +
      'function rChips(){chipsEl.innerHTML="";var n=S.kk_list.length;' +
      'tipEl.textContent=n?("已按顺序选 "+n+" 项（"+(n<=5?"单排大图标":"前 5 个排首排大图标，其余排第二排")+"）："+S.kk_list.join(" → ")):"请按顺序点选要显示的按钮（不选直接保存将全部去除）";' +
      'D.options.forEach(function(nm){var idx=S.kk_list.indexOf(nm),c=document.createElement("div");c.className=idx>=0?"chip on":"chip";' +
      'if(idx>=0){var b=document.createElement("b");b.textContent=String(idx+1);c.appendChild(b)}var sp=document.createElement("span");sp.textContent=nm;c.appendChild(sp);' +
      'c.onclick=function(){var p=S.kk_list.indexOf(nm);if(p>=0)S.kk_list.splice(p,1);else S.kk_list.push(nm);rChips()};chipsEl.appendChild(c)})}' +
      'for(var i=0;i<segs.length;i++)segs[i].onclick=function(){S.kk_mode=this.getAttribute("data-m");if(S.kk_mode==="custom"&&!S.kk_list.length)S.kk_list=["美食外卖","超市便利","看病买药","水果买菜","甜品饮品"];rSeg()};' +
      'document.getElementById("preset5").onclick=function(){S.kk_list=["美食外卖","超市便利","看病买药","水果买菜","甜品饮品"];rChips()};' +
      'document.getElementById("clearAll").onclick=function(){S.kk_list=[];rChips()};' +
      'function toast(m){var t=document.getElementById("toast");t.textContent=m;t.style.display="block";setTimeout(function(){t.style.display="none"},1700)}' +
      'document.getElementById("save").onclick=function(){var list=S.kk_list.slice();if(S.kk_mode==="custom"&&extraEl.value.trim()){extraEl.value.split(/[,，、;\\s]+/).forEach(function(x){x=x.trim();if(x&&list.indexOf(x)<0){list.push(x);if(D.options.indexOf(x)<0)D.options.push(x)}});extraEl.value="";S.kk_list=list;rChips()}' +
      'var p={kk_mode:S.kk_mode==="custom"&&!list.length?"none":S.kk_mode,kk_list:S.kk_mode==="custom"?list:[]};' +
      'fetch("/tbpure/save?d="+encodeURIComponent(JSON.stringify(p))+"&t="+Date.now()).then(function(r){return r.json()}).then(function(j){toast(j.ok?"已保存，重开淘宝闪购生效":"保存失败");if(j.ok){S.kk_mode=p.kk_mode;rSeg()}}).catch(function(){toast("保存失败：Surge 未接管请求")})};' +
      'var armed=0;document.getElementById("reset").onclick=function(){var b=this;if(!armed){armed=1;b.textContent="再点一次确认";setTimeout(function(){armed=0;b.textContent="恢复默认"},2500);return}' +
      'fetch("/tbpure/reset?t="+Date.now()).then(function(){toast("已恢复为默认精简");setTimeout(function(){location.reload()},800)})};' +
      'rSeg();</script></body></html>';
    return reply(200, "text/html; charset=utf-8", html);
  }
}
try { tbpure(); } catch (_) { $done({}); }
