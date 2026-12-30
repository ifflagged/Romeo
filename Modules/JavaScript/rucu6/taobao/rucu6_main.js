// 2026-12-30 01:44
// 淘宝精简合并版: 上游 xingjiu29 Taobao.js + TaobaoGlobal.js 一条绑定跑完
// 新语法下同正则两条 response 绑定只执行第一条, 故拦截 $done 串联两段逻辑:
// 先跑 Taobao.js 捕获其 $done 结果, 首页/我的页接口再对结果 body 跑全球修剪, 最后统一 $done。

(() => {
  const __realDone = $done;
  let __captured = null;
  $done = (r) => { __captured = r || {}; };

  // ===== 上游 Taobao.js 原文 =====
(function () {

  const isRequestPhase = typeof $response === "undefined" || !$response;
  const url = ($request && $request.url) ? $request.url : "";
  const lowerUrl = url.toLowerCase();

  if (isRequestPhase) {
    if (lowerUrl.includes("mtop.relationrecommend.newfacerecommend.recommend")) {
      const reqBody = ($request && typeof $request.body === "string") ? $request.body : "";
      let decoded = reqBody;
      try {
        if (decoded.includes("%")) decoded = decodeURIComponent(decoded);
      } catch (_) {}
      const nonHomeMatch = decoded.match(/recommend_(?:orderlist|orderdetail|pay_success|collection|cart|my_taobao|waitpay)[a-z0-9_]*/gi);
      if (nonHomeMatch && nonHomeMatch.length > 0) {
        const containers = {};
        const seen = new Set();
        for (let i = 0; i < nonHomeMatch.length; i++) {
          const cid = nonHomeMatch[i];
          if (seen.has(cid)) continue;
          seen.add(cid);
          containers[cid] = {
            base: {
              sections: [],
              pageParams: { isLastPage: "y" },
            },
          };
        }
        $done({
          response: {
            status: 200,
            headers: { "Content-Type": "application/json;charset=UTF-8" },
            body: JSON.stringify({
              api: "mtop.relationrecommend.newfacerecommend.recommend",
              data: { containers },
              ret: ["SUCCESS::调用成功"],
              v: "1.0",
            }),
          },
        });
        return;
      }
    }
    $done({});
    return;
  }

  if (!$response.body) {
    $done({});
    return;
  }

  const toBool = (v, def = true) => {
    if (v === undefined || v === null || v === "") return def;
    if (typeof v === "boolean") return v;
    const s = String(v).toLowerCase().trim();
    return s === "true" || s === "1" || s === "yes" || s === "on";
  };

 const ARG_KEYS = [
    "hide_home_category_tabs",
    "hide_home_icon_bar",
    "mine_hide_coupon_card",
  ];

  function parseArgs() {
    const cfg = {};
    for (const k of ARG_KEYS) cfg[k] = true;
    if (typeof $argument === "undefined" || $argument === null) return cfg;
    if (Array.isArray($argument)) {
      for (let i = 0; i < ARG_KEYS.length && i < $argument.length; i++) {
        cfg[ARG_KEYS[i]] = toBool($argument[i], true);
      }
      return cfg;
    }
    if (typeof $argument === "object") {
      for (const k of ARG_KEYS) {
        if (k in $argument) cfg[k] = toBool($argument[k], true);
      }
      return cfg;
    }
    if (typeof $argument === "string") {
      const trimmed = $argument.trim();
      if (trimmed.startsWith("[") && trimmed.endsWith("]")) {
        const parts = trimmed.slice(1, -1).split(",");
        for (let i = 0; i < ARG_KEYS.length && i < parts.length; i++) {
          cfg[ARG_KEYS[i]] = toBool(parts[i].trim().replace(/^["']|["']$/g, ""), true);
        }
        return cfg;
      }
      if (trimmed.includes("=")) {
        for (const pair of trimmed.split("&")) {
          const idx = pair.indexOf("=");
          if (idx > 0) {
            const k = decodeURIComponent(pair.slice(0, idx).trim());
            const v = decodeURIComponent(pair.slice(idx + 1).trim());
            if (k in cfg) cfg[k] = toBool(v, true);
          }
        }
        return cfg;
      }
    }
    return cfg;
  }

  const CFG = parseArgs();

  function hdrValue(name) {
    const h = (typeof $request !== "undefined" && $request && $request.headers) || {};
    for (const k in h) {
      if (String(k).toLowerCase() === name) return String(h[k] || "");
    }
    return "";
  }
  let IS_GLOBAL_SITE = false;
  try {
    const REGION = hdrValue("x-region-channel").toUpperCase();
    const I18N = hdrValue("x-app-i18n").toUpperCase();
    IS_GLOBAL_SITE = REGION.indexOf("GLOBAL") >= 0 || I18N.indexOf("GLOBAL") >= 0;
  } catch (e) {
    IS_GLOBAL_SITE = false;
  }
  const rawBody = $response.body;

  function utf8ByteLength(str) {
    try {
      return unescape(encodeURIComponent(str)).length;
    } catch (_) {
      let bytes = 0;
      for (let i = 0; i < str.length; i++) {
        const c = str.charCodeAt(i);
        if (c < 0x80) bytes += 1;
        else if (c < 0x800) bytes += 2;
        else if (c >= 0xd800 && c <= 0xdbff) {
          bytes += 4;
          i++;
        } else bytes += 3;
      }
      return bytes;
    }
  }

  function collectText(node, limit = 1600) {
    let out = "";
    function walk(obj, depth) {
      if (!obj || depth > 7 || out.length >= limit) return;
      if (typeof obj === "string") {
        if (obj.length > 0 && obj.length < 240) out += obj + " ";
      } else if (Array.isArray(obj)) {
        const n = Math.min(obj.length, 10);
        for (let i = 0; i < n; i++) {
          walk(obj[i], depth + 1);
          if (out.length >= limit) return;
        }
      } else if (typeof obj === "object") {
        for (const k in obj) {
          out += k + ":";
          walk(obj[k], depth + 1);
          if (out.length >= limit) return;
        }
      }
    }
    walk(node, 0);
    return out;
  }

  function stripStructureKeys(node, removedSet) {
    if (!node || removedSet.size === 0) return node;
    if (Array.isArray(node)) {
      return node
        .filter((el) => !(typeof el === "string" && removedSet.has(el)))
        .map((el) => stripStructureKeys(el, removedSet));
    }
    if (typeof node === "object") {
      const res = {};
      for (const k in node) {
        if (removedSet.has(k)) continue;
        res[k] = stripStructureKeys(node[k], removedSet);
      }
      return res;
    }
    return node;
  }

  function shouldHideCategoryTab(tab) {
    if (!tab || typeof tab !== "object") return false;
    if (!CFG.hide_home_category_tabs) return false;
    const tid = String(tab.tabId || "").toLowerCase();
    const txt = String(tab.text || "").trim();
    if (tid === "subscribe" || tid === "recommend" || txt === "关注" || txt === "推荐") return false;
    return true;
  }

  function cleanCategoryTab(sec) {
    if (!sec || !sec.content || !sec.content.tabs || typeof sec.content.tabs !== "object") return false;
    const tabs = sec.content.tabs;
    const keys = Object.keys(tabs).sort((a, b) => Number(a) - Number(b));
    const kept = [];
    let removed = false;
    for (const k of keys) {
      const tb = tabs[k];
      if (shouldHideCategoryTab(tb)) {
        removed = true;
      } else {
        kept.push(tb);
      }
    }
    if (!removed) return false;
    const nextTabs = {};
    for (let i = 0; i < kept.length; i++) {
      nextTabs[String(i)] = kept[i];
    }
    sec.content.tabs = nextTabs;
    return true;
  }

  function cleanDXSearchBar(sec) {
    if (!sec || typeof sec !== "object") return false;
    let changed = false;
    if (sec.content && sec.content.searchText && typeof sec.content.searchText === "object") {
      const st = sec.content.searchText;
      for (const k in st) {
        const item = st[k];
        if (!item || typeof item !== "object") continue;
        if (typeof item.displayText === "string" && item.displayText.length > 0) {
          item.displayText = "";
          changed = true;
        }
        if (typeof item.searchText === "string" && item.searchText.length > 0) {
          item.searchText = "";
          changed = true;
        }
        if (typeof item.searchTextConfig === "string" && item.searchTextConfig.length > 2) {
          item.searchTextConfig = "{}";
          changed = true;
        }
      }
    }
    function walkClean(obj, depth) {
      if (!obj || depth > 7 || typeof obj !== "object") return;
      if (Array.isArray(obj)) {
        for (let i = 0; i < obj.length; i++) walkClean(obj[i], depth + 1);
        return;
      }
      for (const k in obj) {
        const lk = k.toLowerCase();
        if (lk === "displaytext" || lk === "defaultword" || lk === "placeholder" ||
            lk === "showtext" || lk === "hint" || lk === "shadeword" || lk === "tagtext") {
          if (typeof obj[k] === "string" && obj[k].length > 0) {
            obj[k] = "";
            changed = true;
          }
        } else if (typeof obj[k] === "object") {
          walkClean(obj[k], depth + 1);
        }
      }
    }
    walkClean(sec, 0);
    return changed;
  }

  function isIntlSection(sec) {
    const t = String(((sec && sec.template && sec.template.name) || "")).toLowerCase();
    return t.indexOf("homeintl") >= 0 || t.indexOf("_intl") >= 0;
  }

  function clearHotWordsDeep(node, depth) {
    if (!node || depth > 14 || typeof node !== "object") return false;
    let changed = false;
    if (Array.isArray(node)) {
      for (let i = 0; i < node.length; i++) {
        if (clearHotWordsDeep(node[i], depth + 1)) changed = true;
      }
      return changed;
    }
    for (const k in node) {
      const v = node[k];
      const lk = k.toLowerCase();
      if (typeof v === "string") {
        if ((lk === "searchtext" || lk === "displaytext") && v.length > 0) {
          node[k] = "";
          changed = true;
        }
      } else if (v && typeof v === "object") {
        if (clearHotWordsDeep(v, depth + 1)) changed = true;
      }
    }
    return changed;
  }

  function cleanIntlTabBar(sec) {
    const sub = sec && sec.subSection;
    const tb = sub && sub.tabBar;
    const items = tb && tb.item;
    if (!items || typeof items !== "object" || Array.isArray(items)) return false;
    const keys = Object.keys(items).sort((a, b) => Number(a) - Number(b));
    const kept = [];
    let changed = false;
    for (const k of keys) {
      const it = items[k];
      const c = (it && it.content) || {};
      const title = String(c.title || c.selectTitle || "");
      const biz = String(c.bizCode || "").toLowerCase();
      const keep =
        title.includes("推荐") ||
        title.includes("关注") ||
        biz.includes("tuijian") ||
        biz.includes("subscribe");
      if (keep) kept.push(it);
      else changed = true;
    }
    if (!changed) return false;
    const next = {};
    for (let i = 0; i < kept.length; i++) next[String(i)] = kept[i];
    tb.item = next;
    return true;
  }

  function cleanIntlSearchBar(sec) {
    const sub = sec && sec.subSection;
    if (!sub) return false;
    let changed = false;
    const tuijian = sub.intl_tuijian;
    if (tuijian && tuijian.subSection && tuijian.subSection.searchBox) {
      if (clearHotWordsDeep(tuijian.subSection.searchBox, 0)) changed = true;
    }
    for (const k in sub) {
      if (k === "tabBar") continue;
      const node = sub[k];
      if (node && typeof node === "object" && node.subSection && node.subSection.searchBox) {
        if (clearHotWordsDeep(node.subSection.searchBox, 0)) changed = true;
      }
    }
    return changed;
  }

  function isHomeJunkSection(sec) {
    if (!sec || typeof sec !== "object") return false;
    const bc = String(sec.sectionBizCode || "").toLowerCase();
    if (bc === "categorytab" || bc === "dxsearchbar" || bc === "mainandsubseparator") return false;

    const tplName = String((sec.template && sec.template.name) || "").toLowerCase();
    if (tplName.includes("wind_vane") || tplName.includes("rank_card") || tplName.includes("billboard") || tplName.includes("feedback_collection")) return true;

    // Tmall super brand day / member day feed cards:
    // template=recommend_m_r_item_common_ip_image_2024, feedsType=MARKET_ACTIVITY,
    // x_object_type=xinxiliu_ip. They come with x_ad=0, so the old isGuessItem
    // check (which looks for x_ad=1) missed them.
    if (tplName.includes("item_common_ip_image") || tplName.includes("marketing_ip_card")) return true;
    const feedsType = String(
      (sec.args && sec.args.utLogMapEdge && sec.args.utLogMapEdge.feedsType) || ""
    ).toUpperCase();
    if (feedsType === "MARKET_ACTIVITY") return true;

    if (bc.includes("ad_") || bc.includes("_ad") || bc.includes("brand_banner") || bc.includes("marketing_card") || bc.includes("rank") || bc.includes("billboard")) return true;
    if (CFG.hide_home_icon_bar && (bc.includes("icon_and_miniapp") || bc.includes("kingkong") || bc.includes("icon_slider"))) {
      return true;
    }
    if (bc.includes("recommend_gongge") || bc.includes("gongge_uone") || bc.includes("gongge") ||
        bc.includes("zhuhuichang") || bc.includes("recommend_zhengshi") ||
        bc.includes("huichang") || bc.includes("coupon") ||
        bc.includes("bottomfloat") || bc.includes("poplayer") || bc.includes("floatbar")) {
      return true;
    }

    const isGuessItem = bc.startsWith("home_") && bc.includes("guess");
    const s = collectText(sec, isGuessItem ? 600 : 1200);
    if (s.includes("热销榜") && s.includes("好评榜")) return true;
    if (s.includes("你可能喜欢：") || s.includes("你可能喜欢:")) return true;
    if (isGuessItem) {
      if (s.includes("\"x_ad\":\"1\"") || (s.includes("TMALL") && !s.includes("¥") && !s.includes("￥") && !s.includes("已售"))) return true;
      return false;
    }

    if (s.includes("已售") || s.includes("人付款") || s.includes("人收货")) return false;
    if ((s.includes("淘宝直播") && (s.includes("淘宝秒杀") || s.includes("百亿补贴") || s.includes("直播有好价"))) ||
        s.includes("频道专享红包") ||
        (s.includes("消费券") && (s.includes("去使用") || s.includes("立即使用") || s.includes("仅剩") || s.includes("待使用") || s.includes("叠加"))) ||
        (s.includes("立即使用") && (s.includes("¥") || s.includes("￥"))) ||
        s.includes("外卖红包")) {
      return true;
    }
    return false;
  }

  function rewriteNewDetailUrl(u) {
    if (typeof u !== "string") return null;
    if (!u.includes("newdetail.taobao.com")) return null;
    const m = u.match(/(?:[?&])(?:id|itemid|item_id)=(\d+)/i);
    if (!m) return null;
    return "https://item.taobao.com/item.htm?id=" + m[1];
  }

  function rewriteNewDetailInNode(node, depth) {
    if (!node || depth > 8 || typeof node !== "object") return false;
    let changed = false;
    if (Array.isArray(node)) {
      for (let i = 0; i < node.length; i++) {
        if (rewriteNewDetailInNode(node[i], depth + 1)) changed = true;
      }
      return changed;
    }
    for (const k in node) {
      const v = node[k];
      if (typeof v === "string" && (k === "targetUrl" || k === "url") && v.includes("newdetail.taobao.com")) {
        const next = rewriteNewDetailUrl(v);
        if (next) {
          node[k] = next;
          changed = true;
        }
      } else if (v && typeof v === "object") {
        if (rewriteNewDetailInNode(v, depth + 1)) changed = true;
      }
    }
    return changed;
  }

  function stripHomeSplash(node) {
    if (!node || typeof node !== "object") return false;
    let changed = false;
    const tvs = node.topViewSplashSection;
    if (tvs && typeof tvs === "object") {
      if (Array.isArray(tvs.sections) && tvs.sections.length > 0) {
        tvs.sections = [];
        changed = true;
      }
      if (tvs.sectionList && Array.isArray(tvs.sectionList) && tvs.sectionList.length > 0) {
        tvs.sectionList = [];
        changed = true;
      }
      if (tvs.subSection && typeof tvs.subSection === "object" && Object.keys(tvs.subSection).length > 0) {
        tvs.subSection = {};
        changed = true;
      }
    }
    return changed;
  }

  function purifyHomeJson(root) {
    let changed = false;
    const hasNewDetail = rawBody.includes("newdetail.taobao.com");
    if (root && root.data && root.data.containers && typeof root.data.containers === "object") {
      const conts = root.data.containers;
      for (const ck in conts) {
        const cobj = conts[ck];
        if (!cobj || typeof cobj !== "object") continue;
        for (const branch of ["base", "delta"]) {
          const b = cobj[branch];
          if (!b || typeof b !== "object") continue;
          if (stripHomeSplash(b)) changed = true;
          if (Array.isArray(b.homePagePopDatas) && b.homePagePopDatas.length > 0) {
            b.homePagePopDatas = [];
            changed = true;
          }
          for (const pk of ["popDatas", "popData", "floatBar", "bottomBar", "couponFloat", "poplayer", "overlays"]) {
            if (b[pk]) {
              delete b[pk];
              changed = true;
            }
          }
          if (b.ext && typeof b.ext === "object") {
            if (b.ext.hasCouponSectionBizCode) {
              delete b.ext.hasCouponSectionBizCode;
              changed = true;
            }
            for (const ek in b.ext) {
              if (ek.endsWith("BackHomeExtPop") && b.ext[ek] !== "false") {
                b.ext[ek] = "false";
                changed = true;
              }
            }
          }
          if (IS_GLOBAL_SITE) {
            try {
              var pp = b.passParams;
              if (pp && typeof pp === "object" && pp["tabbar#list"]) {
                if (typeof pp["tabbar#list"] === "string" && pp["tabbar#list"].length > 2) {
                  pp["tabbar#list"] = "[]";
                  changed = true;
                } else if (Array.isArray(pp["tabbar#list"]) && pp["tabbar#list"].length > 0) {
                  pp["tabbar#list"] = [];
                  changed = true;
                }
              }
            } catch (e) {}
          }
          if (!Array.isArray(b.sections)) continue;
          const next = [];
          for (let i = 0; i < b.sections.length; i++) {
            const sec = b.sections[i];
            const bc = String((sec && sec.sectionBizCode) || "").toLowerCase();
            let intlSec = false;
            try { intlSec = IS_GLOBAL_SITE && isIntlSection(sec); } catch (e) { intlSec = false; }
            if (intlSec && (bc === "bigsales" || bc.indexOf("bigsales") === 0)) {
              changed = true;
              continue;
            }
            if (intlSec && (bc === "newbox" || bc.indexOf("newbox") === 0)) {
              changed = true;
              continue;
            }
            if (
              intlSec &&
              (bc.indexOf("icon_convert_slide") === 0 ||
                bc.indexOf("icon_slider") >= 0 ||
                bc.indexOf("slider_icons") >= 0)
            ) {
              changed = true;
              continue;
            }
            if (bc === "categorytab") {
              if (cleanCategoryTab(sec)) changed = true;
              next.push(sec);
              continue;
            }
            if (bc === "dxsearchbar" || bc.includes("searchbar")) {
              if (cleanDXSearchBar(sec)) changed = true;
              if (intlSec) {
                try {
                  if (cleanIntlTabBar(sec)) changed = true;
                  if (cleanIntlSearchBar(sec)) changed = true;
                } catch (e) {}
              }
              next.push(sec);
              continue;
            }
            if (isHomeJunkSection(sec)) {
              changed = true;
              continue;
            }
            if (hasNewDetail && rewriteNewDetailInNode(sec, 0)) changed = true;
            next.push(sec);
          }
          b.sections = next;
        }
        if (stripHomeSplash(cobj)) changed = true;
        if (cobj.ext && typeof cobj.ext === "object") {
          for (const ek of ["pop", "pops", "popData", "floatBar", "bottomBar", "couponFloat", "poplayer", "overlays"]) {
            if (cobj.ext[ek]) {
              delete cobj.ext[ek];
              changed = true;
            }
          }
        }
      }
    }
    if (root && root.data && typeof root.data === "object") {
      if (stripHomeSplash(root.data)) changed = true;
      for (const k of ["pop", "pops", "popData", "floatBar", "bottomBar", "couponFloat", "poplayer", "overlays"]) {
        if (root.data[k]) {
          delete root.data[k];
          changed = true;
        }
      }
    }
    return changed;
  }

  function isBlockedMineModuleName(name) {
    if (!name) return false;
    const ln = String(name).toLowerCase();
    return (
      ln.includes("gameepoch") ||
      ln === "gamemodule" ||
      (CFG.mine_hide_coupon_card && ln.includes("couponcard")) ||
      ln.includes("basementtip") ||
      ln.includes("recommend") ||
      ln.includes("guessyoulike") ||
      ln.includes("community")
    );
  }

  function stripGuideBarsRecursive(obj, depth) {
    if (!obj || depth > 6 || typeof obj !== "object") return false;
    let changed = false;
    if (Array.isArray(obj)) {
      for (let i = 0; i < obj.length; i++) {
        if (stripGuideBarsRecursive(obj[i], depth + 1)) changed = true;
      }
      return changed;
    }
    for (const k of Object.keys(obj)) {
      const lk = k.toLowerCase();
      if (lk === "guidebars" || lk === "topguide" || lk === "bottomguide" || lk === "guidebar" || lk === "noticebar") {
        if (Array.isArray(obj[k]) && obj[k].length > 0) {
          obj[k] = [];
          changed = true;
        } else if (obj[k] && !Array.isArray(obj[k])) {
          delete obj[k];
          changed = true;
        }
      } else if (typeof obj[k] === "object") {
        if (stripGuideBarsRecursive(obj[k], depth + 1)) changed = true;
      }
    }
    return changed;
  }

  function purifyMineJson(root) {
    if (!root || !root.data || typeof root.data !== "object") return false;
    let changed = false;
    const d = root.data;

    if (d.pagebackContext && Array.isArray(d.pagebackContext.components)) {
      const before = d.pagebackContext.components.length;
      d.pagebackContext.components = d.pagebackContext.components.filter((c) => !isBlockedMineModuleName(c));
      if (d.pagebackContext.components.length !== before) changed = true;
    }

    if (Array.isArray(d.hierarchy)) {
      const nextHierarchy = [];
      for (let i = 0; i < d.hierarchy.length; i++) {
        const group = d.hierarchy[i];
        if (Array.isArray(group)) {
          const filtered = group.filter((m) => {
            const mn = typeof m === "string" ? m : ((m && (m.moduleName || m.name)) || "");
            return !isBlockedMineModuleName(mn);
          });
          if (filtered.length !== group.length) changed = true;
          if (filtered.length > 0) nextHierarchy.push(filtered);
        } else {
          const mn = typeof group === "string" ? group : ((group && (group.moduleName || group.name)) || "");
          if (isBlockedMineModuleName(mn)) {
            changed = true;
          } else {
            nextHierarchy.push(group);
          }
        }
      }
      if (nextHierarchy.length !== d.hierarchy.length) changed = true;
      d.hierarchy = nextHierarchy;
    }

    if (d.hierarchyData && typeof d.hierarchyData === "object") {
      const hd = d.hierarchyData;

      if (hd.basementTip && hd.basementTip.fields && hd.basementTip.fields.nativeBasementData) {
        const nbd = hd.basementTip.fields.nativeBasementData;
        if (Array.isArray(nbd.dataList) && nbd.dataList.length > 0) {
          nbd.dataList = [];
          changed = true;
        }
      }

      for (const k of Object.keys(hd)) {
        const lk = k.toLowerCase();
        const mod = hd[k];

        if (!CFG.mine_hide_coupon_card && lk.includes("couponcard")) continue;

        if (isBlockedMineModuleName(k)) {
          delete hd[k];
          changed = true;
          continue;
        }

        if ((lk === "headermodule" || lk.includes("benefitmodule")) && mod && mod.fields && typeof mod.fields === "object") {
          if (stripGuideBarsRecursive(mod.fields, 0)) changed = true;
          continue;
        }

        const txt = collectText(mod, 900);
        if (txt.includes("我的订单") || txt.includes("待付款") || txt.includes("待收货")) continue;
        if (txt.includes("快递") && txt.includes("收藏") && txt.includes("足迹")) continue;
        if (txt.includes("游戏中心") || txt.includes("试用领取") || txt.includes("天天领现金") ||
            txt.includes("芭芭农场") || txt.includes("成就中心") ||
            (CFG.mine_hide_coupon_card && (txt.includes("领券中心") || txt.includes("店铺优惠券") || txt.includes("百亿补贴红包") || txt.includes("去领取"))) ||
            txt.includes("猜你喜欢") || txt.includes("社区广场")) {
          delete hd[k];
          changed = true;
        }
      }
    }

    if (d.global && typeof d.global === "object") {
      if (d.global.secScreen) { delete d.global.secScreen; changed = true; }
      if (d.global.secondFloor) { delete d.global.secondFloor; changed = true; }
      if (d.global.basement) { delete d.global.basement; changed = true; }
      if (d.global.basementConfig) { delete d.global.basementConfig; changed = true; }
      if (d.global.recommend) { delete d.global.recommend; changed = true; }
    }

    if (d.data && typeof d.data === "object") {
      const removed = new Set();
      for (const k in d.data) {
        const lk = k.toLowerCase();
        if (lk.includes("order") || lk.includes("header") || lk.includes("user") || lk.includes("tool")) continue;
        if (!CFG.mine_hide_coupon_card && lk.includes("couponcard")) continue;
        try {
          if (
            IS_GLOBAL_SITE &&
            (lk.indexOf("promotioncardmodule") === 0 || lk.indexOf("appmodule") === 0)
          ) {
            delete d.data[k];
            removed.add(k);
            changed = true;
            continue;
          }
        } catch (e) {}
        const txt = collectText(d.data[k], 700);
        if (isBlockedMineModuleName(k) || txt.includes("游戏中心") || txt.includes("试用领取") ||
            txt.includes("芭芭农场") ||
            (CFG.mine_hide_coupon_card && (txt.includes("领券中心") || txt.includes("店铺优惠券") || txt.includes("百亿补贴红包"))) ||
            txt.includes("消费券待使用") ||
            txt.includes("猜你喜欢") || txt.includes("社区广场")) {
          delete d.data[k];
          removed.add(k);
          changed = true;
        }
      }
      if (removed.size > 0 && d.hierarchy && d.hierarchy.structure) {
        d.hierarchy.structure = stripStructureKeys(d.hierarchy.structure, removed);
      }
    }

    return changed;
  }

  function purifyCartJson(root) {
    if (!root || !root.data || typeof root.data !== "object") return false;
    let changed = false;
    const d = root.data;
    if (d.global && d.global.controlParas && typeof d.global.controlParas === "object") {
      const cp = d.global.controlParas;
      if (cp.recomm && cp.recomm.num !== 0) {
        cp.recomm.num = 0;
        changed = true;
      }
      if (cp.itemRecommendUrl) {
        cp.itemRecommendUrl = "";
        changed = true;
      }
    }
    const compMap = (d.data && typeof d.data === "object") ? d.data : null;
    if (compMap) {
      const removed = new Set();
      for (const k in compMap) {
        const lk = k.toLowerCase();
        if (lk.startsWith("item_") || lk.startsWith("shop_") || lk.startsWith("submit") ||
            lk.startsWith("header") || lk.startsWith("tab") || lk.startsWith("footer") ||
            lk.startsWith("bundle") || lk.startsWith("group")) continue;
        const txt = collectText(compMap[k], 700);
        if (lk.includes("banner") || lk.includes("coupon") || lk.includes("notice") || lk.includes("tip") ||
            lk.includes("recommend") || lk.includes("guess") ||
            txt.includes("券待领取") || txt.includes("家电数码券") ||
            (txt.includes("领") && txt.includes("元") && txt.includes("券"))) {
          if (txt.includes("结算") || txt.includes("全选") || txt.includes("合计") || txt.includes("购物车竟然是空的")) continue;
          delete compMap[k];
          removed.add(k);
          changed = true;
        }
      }
      if (removed.size > 0 && d.hierarchy && d.hierarchy.structure) {
        d.hierarchy.structure = stripStructureKeys(d.hierarchy.structure, removed);
      }
    }
    return changed;
  }

  function handleSSEBody(bodyText, handler, quickFilter) {
    const lineSep = bodyText.includes("\r\n") ? "\r\n" : "\n";
    const blockSep = lineSep + lineSep;
    const blocks = bodyText.split(blockSep);
    let anyChanged = false;
    let trailerIdx = -1;

    for (let i = 0; i < blocks.length; i++) {
      const blk = blocks[i];
      if (!blk) continue;
      if (blk.includes("event: trailer") || blk.includes("event:trailer")) {
        trailerIdx = i;
        continue;
      }
      const lines = blk.split(lineSep);
      for (let j = 0; j < lines.length; j++) {
        if (lines[j].startsWith("data:")) {
          const jsonStr = lines[j].slice(5).trim();
          if (jsonStr.startsWith("{")) {
            if (quickFilter && !quickFilter(jsonStr)) continue;
            try {
              const obj = JSON.parse(jsonStr);
              if (handler(obj)) {
                lines[j] = "data: " + JSON.stringify(obj);
                anyChanged = true;
              }
            } catch (_) {}
          }
        }
      }
      blocks[i] = lines.join(lineSep);
    }

    if (!anyChanged) return null;

    if (trailerIdx >= 0) {
      const beforeTrailer = blocks.slice(0, trailerIdx).join(blockSep) + blockSep;
      const newByteLen = utf8ByteLength(beforeTrailer);
      const tLines = blocks[trailerIdx].split(lineSep);
      for (let j = 0; j < tLines.length; j++) {
        if (tLines[j].startsWith("data:")) {
          const tStr = tLines[j].slice(5).trim();
          try {
            const tObj = JSON.parse(tStr);
            if (tObj && typeof tObj["x-bin-length"] !== "undefined") {
              tObj["x-bin-length"] = String(newByteLen);
              tLines[j] = "data: " + JSON.stringify(tObj);
            }
          } catch (_) {}
        }
      }
      blocks[trailerIdx] = tLines.join(lineSep);
    }

    return blocks.join(blockSep);
  }

  function processSingleJson(handler) {
    try {
      const root = JSON.parse(rawBody);
      if (handler(root)) {
        $done({ body: JSON.stringify(root) });
        return true;
      }
    } catch (_) {}
    return false;
  }

  if (lowerUrl.includes("mtop.taobao.wireless.home.awesome.recommend")) {
    try {
      const root = JSON.parse(rawBody);
      if (root && root.data && root.data.containers && typeof root.data.containers === "object") {
        let changed = false;
        for (const ck in root.data.containers) {
          const lck = ck.toLowerCase();
          if (lck.includes("cart") || lck.includes("orderlist") || lck.includes("orderdetail") ||
              lck.includes("pay_success") || lck.includes("collection") || lck.includes("my_taobao") ||
              lck.includes("waitpay") || lck.includes("order")) {
            const c = root.data.containers[ck];
            if (c && c.base) {
              c.base.sections = [];
              if (c.base.pageParams) c.base.pageParams.isLastPage = "y";
              changed = true;
            }
            if (c && c.delta) {
              c.delta.sections = [];
              changed = true;
            }
          }
        }
        if (changed) {
          $done({ body: JSON.stringify(root) });
          return;
        }
      }
    } catch (_) {}
    $done({});
    return;
  }

  if (lowerUrl.includes("mtop.taobao.wireless.home.") || lowerUrl.includes("newface.awesome") || lowerUrl.includes("newface.stream")) {
    if (rawBody.startsWith("id:") || rawBody.includes("\nevent:") || rawBody.includes("\r\nevent:")) {
      const out = handleSSEBody(rawBody, purifyHomeJson);
      if (out) { $done({ body: out }); return; }
    } else {
      if (processSingleJson(purifyHomeJson)) return;
    }
    $done({});
    return;
  }

  if (lowerUrl.includes("mtop.taobao.reborn.mclaren") ||
      lowerUrl.includes("mtop.taobao.mclaren.menue") ||
      lowerUrl.includes("mtop.taobao.volvo.mytaobao")) {
    if (rawBody.startsWith("id:") || rawBody.includes("\nevent:") || rawBody.includes("\r\nevent:")) {
      const out = handleSSEBody(rawBody, purifyMineJson);
      if (out) { $done({ body: out }); return; }
    } else {
      if (processSingleJson(purifyMineJson)) return;
    }
    $done({});
    return;
  }

  if (lowerUrl.includes("mtop.trade.query.bag") || lowerUrl.includes("mtop.trade.update.bag")) {
    if (processSingleJson(purifyCartJson)) return;
    $done({});
    return;
  }

  if (lowerUrl.includes("mtop.relationrecommend.newfacerecommend.recommend")) {
    if (rawBody.includes("recommend_orderlist") || rawBody.includes("recommend_orderdetail") ||
        rawBody.includes("recommend_pay_success") || rawBody.includes("recommend_collection") ||
        rawBody.includes("recommend_cart") || rawBody.includes("recommend_my_taobao") ||
        rawBody.includes("recommend_waitpay") || rawBody.includes("recommend_order")) {
      if (processSingleJson((root) => {
        if (!root || !root.data || !root.data.containers || typeof root.data.containers !== "object") return false;
        let changed = false;
        for (const ck of Object.keys(root.data.containers)) {
          const lck = ck.toLowerCase();
          if (lck.includes("orderlist") || lck.includes("orderdetail") ||
              lck.includes("pay_success") || lck.includes("collection") ||
              lck.includes("cart") || lck.includes("my_taobao") ||
              lck.includes("waitpay") || lck.includes("order")) {
            const c = root.data.containers[ck];
            if (c && c.base) {
              c.base.sections = [];
              if (c.base.pageParams) c.base.pageParams.isLastPage = "y";
              changed = true;
            }
            if (c && c.delta) {
              c.delta.sections = [];
              changed = true;
            }
          }
        }
        return changed;
      })) return;
    }
    if (rawBody.includes("newdetail.taobao.com") || rawBody.includes("你可能喜欢")) {
      if (processSingleJson((root) => {
        let changed = rewriteNewDetailInNode(root, 0);
        if (root && root.data && root.data.containers && typeof root.data.containers === "object") {
          for (const ck in root.data.containers) {
            const c = root.data.containers[ck];
            if (!c) continue;
            for (const br of ["base", "delta"]) {
              if (c[br] && Array.isArray(c[br].sections)) {
                const before = c[br].sections.length;
                c[br].sections = c[br].sections.filter((sec) => {
                  const t = collectText(sec, 600);
                  return !(t.includes("你可能喜欢：") || t.includes("你可能喜欢:"));
                });
                if (c[br].sections.length !== before) changed = true;
              }
            }
          }
        }
        return changed;
      })) return;
    }
    $done({});
    return;
  }

  if (lowerUrl.includes("mtop.relationrecommend.wirelessrecommend.recommend/2.0/")) {
    if (rawBody.includes("hintq_rolling")) {
      if (processSingleJson((root) => {
        if (root && root.data && root.data.result && root.data.result.result && Array.isArray(root.data.result.result.hintq_rolling)) {
          if (root.data.result.result.hintq_rolling.length > 0) {
            root.data.result.result.hintq_rolling = [];
            return true;
          }
        }
        return false;
      })) return;
    }
    $done({});
    return;
  }

  if (lowerUrl.includes("mtop.relationrecommend.wirelessrecommend.recommend/1.0/")) {
    if (rawBody.includes("searchdoor")) {
      if (processSingleJson((root) => {
        if (!root || !root.data || !Array.isArray(root.data.result)) return false;
        let changed = false;
        for (const item of root.data.result) {
          if (item && Array.isArray(item.searchdoor)) {
            const before = item.searchdoor.length;
            item.searchdoor = item.searchdoor.filter((sd) => {
              const tt = String((sd && sd.tItemType) || "").toLowerCase();
              return tt.includes("history");
            });
            if (item.searchdoor.length !== before) changed = true;
          }
        }
        return changed;
      })) return;
    }
    if (rawBody.includes("看了又看")) {
      if (processSingleJson((root) => {
        if (!root || !root.data || typeof root.data !== "object") return false;
        root.data.result = [];
        root.data.data = {};
        return true;
      })) return;
    }
    $done({});
    return;
  }

  function purifyDetailStackData(stData) {
    if (!stData || typeof stData !== "object") return false;
    let changed = false;

    if (stData.global && stData.global.data && typeof stData.global.data === "object") {
      const gd = stData.global.data;
      if ("detail3FloatView" in gd) {
        delete gd.detail3FloatView;
        changed = true;
      }
      if (gd.skuV3Data && typeof gd.skuV3Data === "object") {
        const sv3 = gd.skuV3Data;
        const sdata = sv3.data;
        if (sdata && typeof sdata === "object") {
          const removed = new Set();
          for (const k of Object.keys(sdata)) {
            const lk = k.toLowerCase();
            const comp = sdata[k];
            const tp = String((comp && comp.type) || "").toLowerCase();
            if (lk === "skunewusp" || lk === "usp" || lk === "uspcard" || lk === "retrievebubble" ||
                tp.includes("carousel_overlay") || tp.includes("newbuy_carousel") || tp.includes("close_retention_bubble")) {
              delete sdata[k];
              removed.add(k);
              changed = true;
            }
          }
          if (removed.size > 0 && sv3.hierarchy && sv3.hierarchy.structure) {
            sv3.hierarchy.structure = stripStructureKeys(sv3.hierarchy.structure, removed);
          }
        }
      }
    }

    if (stData.data && typeof stData.data === "object") {
      const compMap = stData.data;
      const gt = compMap.detail4GoodsTag;
      if (gt && gt.fields && Array.isArray(gt.fields.tags)) {
        const before = gt.fields.tags.length;
        gt.fields.tags = gt.fields.tags.filter((el) => {
          if (!el || typeof el !== "object") return true;
          if (el.type === "itemAddCartPopulation") return false;
          if (el.actionParams && el.actionParams.selectData && el.actionParams.selectData.exParams &&
              el.actionParams.selectData.exParams.bizChannel === "DetailSP") return false;
          return true;
        });
        if (gt.fields.tags.length !== before) changed = true;
      }
      const removed = new Set();
      for (const k of Object.keys(compMap)) {
        const lk = k.toLowerCase();
        const comp = compMap[k];
        const tp = String((comp && comp.type) || "").toLowerCase();
        if (lk === "skunewusp" || lk === "detail3floatview" || tp.includes("carousel_overlay")) {
          delete compMap[k];
          removed.add(k);
          changed = true;
        }
      }
      if (removed.size > 0 && stData.hierarchy && stData.hierarchy.structure) {
        stData.hierarchy.structure = stripStructureKeys(stData.hierarchy.structure, removed);
      }
    }

    return changed;
  }

  function purifyDetailJson(root) {
    if (!root || !root.data || typeof root.data !== "object") return false;
    let changed = false;
    if (Array.isArray(root.data.apiStack)) {
      for (let i = 0; i < root.data.apiStack.length; i++) {
        const item = root.data.apiStack[i];
        if (item && item.data && purifyDetailStackData(item.data)) changed = true;
      }
    }
    if (purifyDetailStackData(root.data)) changed = true;
    return changed;
  }

  function purifyNewBuyJson(root) {
    if (!root || !root.data || typeof root.data !== "object") return false;
    let changed = false;
    const d = root.data;
    const compMap = (d.data && typeof d.data === "object") ? d.data : null;
    if (compMap) {
      const removed = new Set();
      for (const k of Object.keys(compMap)) {
        const lk = k.toLowerCase();
        if (lk.startsWith("item_") || lk.startsWith("shop_") || lk.startsWith("submit") ||
            lk.startsWith("payment") || lk.startsWith("address") || lk.startsWith("delivery") || lk.startsWith("sku")) continue;
        const comp = compMap[k];
        const tp = String((comp && comp.type) || "").toLowerCase();
        if (lk === "uspcard" || lk === "usp" || lk === "skunewusp" || lk === "retrievebubble" ||
            lk === "conditionsalecard" || lk.includes("conditionsalecard") ||
            lk.includes("buyoneitemswindow") || lk.includes("buyonebusiness") ||
            lk.includes("tiesale") || lk.includes("shunshoumai") ||
            tp.includes("newbuy_carousel") || tp.includes("sku_v3_carousel_overlay") ||
            tp.includes("close_retention_bubble") || tp.includes("tie_sale") || tp.includes("buyone") ||
            tp.includes("usp") || tp.includes("retention")) {
          delete compMap[k];
          removed.add(k);
          changed = true;
        }
      }
      if (removed.size > 0 && d.hierarchy && d.hierarchy.structure) {
        d.hierarchy.structure = stripStructureKeys(d.hierarchy.structure, removed);
      }
    }
    return changed;
  }

  function cleanFlashBuySearch(obj, depth) {
    if (!obj || depth > 7 || typeof obj !== "object") return false;
    let changed = false;
    if (Array.isArray(obj)) {
      for (let i = 0; i < obj.length; i++) {
        if (cleanFlashBuySearch(obj[i], depth + 1)) changed = true;
      }
      return changed;
    }
    if (typeof obj.searchText === "string" && typeof obj.showText === "string" && obj.showText.length > 0) {
      obj.searchText = "";
      obj.showText = "";
      changed = true;
    }
    for (const k in obj) {
      if (obj[k] && typeof obj[k] === "object") {
        if (cleanFlashBuySearch(obj[k], depth + 1)) changed = true;
      }
    }
    return changed;
  }

  function purifyFlashBuyJson(root) {
    if (!root || !root.data || typeof root.data !== "object") return false;
    let changed = false;
    const d = root.data;
    const compMap = (d.data && typeof d.data === "object") ? d.data : null;
    if (compMap) {
      const removed = new Set();
      for (const k of Object.keys(compMap)) {
        const lk = k.toLowerCase();
        if (lk.includes("search") || lk.includes("header")) {
          if (cleanFlashBuySearch(compMap[k], 0)) changed = true;
          continue;
        }
        if (lk === "miniapp_xsd_kingkong_new" || lk.includes("kingkong") || lk.includes("filter") || lk.includes("tab")) continue;
        if (lk === "frontend_float_template" || lk === "miniapp_xsd_super_subsidy_new" ||
            lk === "channel_banner_scene" || lk.includes("float_template") ||
            lk.includes("super_subsidy") || lk.includes("lowprice") || lk.includes("low_price") ||
            lk.includes("popup") || lk.includes("pop_banner") || (lk.includes("banner") && !lk.includes("shop"))) {
          delete compMap[k];
          removed.add(k);
          changed = true;
          continue;
        }
        if (lk.includes("shop_list") && compMap[k] && compMap[k].fields && typeof compMap[k].fields === "object") {
          const f = compMap[k].fields;
          const arrKeys = [];
          if (Array.isArray(f.list)) arrKeys.push("list");
          if (Array.isArray(f.items)) arrKeys.push("items");
          if (arrKeys.length > 0) {
            for (const ak of arrKeys) {
              const before = f[ak].length;
              f[ak] = f[ak].filter((item) => {
                const it = collectText(item, 700);
                if (it.includes("天天抽15元") || it.includes("免单红包") || it.includes("考试季") || it.includes("超低价精选")) return false;
                const ibc = String((item && item.bizCode) || "").toLowerCase();
                if (ibc === "banner" || ibc.includes("recommend_banner")) return false;
                const cl = item && item.fields && item.fields.contentList;
                if (Array.isArray(cl)) {
                  for (const c of cl) {
                    if (c && c.feedbackDTO &&
                        String(c.feedbackDTO.spaceCode || "").toUpperCase() === "ALSC_ELEINDEX_RECOMMEND_BANNER") return false;
                  }
                }
                const selfs = item && item.Self;
                if (Array.isArray(selfs)) {
                  let banner = false;
                  let shop = false;
                  for (const x of selfs) {
                    const b = String((x && x.bizCode) || "").toLowerCase();
                    if (b === "banner") banner = true;
                    if (b.includes("shop") || b.includes("coupon") || b.includes("cell")) shop = true;
                  }
                  if (banner && !shop) return false;
                }
                return true;
              });
              if (f[ak].length !== before) changed = true;
            }
            continue;
          }
        }
        const txt = collectText(compMap[k], 700);
        if (txt.includes("起送") && txt.includes("月售")) continue;
        if (txt.includes("今日免单") || txt.includes("天天抽15元") || txt.includes("免单红包") ||
            txt.includes("超低价精选") || txt.includes("换季感冒") || txt.includes("流感发烧") ||
            txt.includes("领流感守护券") || (txt.includes("爆品团") && txt.includes("免凑单"))) {
          delete compMap[k];
          removed.add(k);
          changed = true;
        }
      }
      if (removed.size > 0 && d.hierarchy && d.hierarchy.structure) {
        d.hierarchy.structure = stripStructureKeys(d.hierarchy.structure, removed);
      }
    }
    if (Array.isArray(d.sections)) {
      const before = d.sections.length;
      d.sections = d.sections.filter((sec) => {
        const txt = collectText(sec, 600);
        if (txt.includes("起送") && txt.includes("月售")) return true;
        if (txt.includes("今日免单") || txt.includes("天天抽15元") || txt.includes("免单红包") ||
            txt.includes("超低价精选") || txt.includes("换季感冒") || txt.includes("流感发烧") ||
            (txt.includes("爆品团") && txt.includes("免凑单"))) {
          return false;
        }
        return true;
      });
      if (d.sections.length !== before) changed = true;
    }
    return changed;
  }

  function purifyMessagesJson(root) {
    if (!root || !root.data || typeof root.data !== "object") return false;
    let changed = false;
    const d = root.data;
    if (Array.isArray(d.model)) {
      const before = d.model.length;
      d.model = d.model.filter((m) => {
        if (!m || typeof m !== "object") return true;
        const name = String(m.name || "");
        const desc = String(m.description || "");
        const oriId = String(m.oriId || "");
        const bt = String(m.bizType || "");
        if (oriId === "1770349410617" || bt === "20441" || name.includes("AI购物助手") || name.includes("AI助手") || desc.includes("千问Agent")) {
          return false;
        }
        return true;
      });
      if (d.model.length !== before) changed = true;
    }
    if (Array.isArray(d.dataProtocols)) {
      const before = d.dataProtocols.length;
      d.dataProtocols = d.dataProtocols.filter((p) => {
        const txt = collectText(p, 600);
        if (txt.includes("1770349410617") || txt.includes("20441") || txt.includes("AI购物助手") || txt.includes("AI助手")) {
          return false;
        }
        return true;
      });
      if (d.dataProtocols.length !== before) changed = true;
    }
    if (d.serverStatus && typeof d.serverStatus.platformCrowdConfig === "string") {
      try {
        const cfg = JSON.parse(d.serverStatus.platformCrowdConfig);
        if (cfg && Array.isArray(cfg.skeleton)) {
          const before = cfg.skeleton.length;
          cfg.skeleton = cfg.skeleton.filter((sk) => {
            const t = collectText(sk, 400);
            return !(t.includes("AI助手") || t.includes("AI购物助手") || t.includes("20441"));
          });
          if (cfg.skeleton.length !== before) {
            d.serverStatus.platformCrowdConfig = JSON.stringify(cfg);
            changed = true;
          }
        }
      } catch (_) {}
    }
    return changed;
  }

  if (lowerUrl.includes("mtop.taobao.detail.data.get")) {
    const hasDetailJunk = (s) =>
      s.includes("detail3FloatView") ||
      s.includes('"bizChannel":"DetailSP"') ||
      s.includes('"type":"itemAddCartPopulation"') ||
      s.includes("skuNewUsp") ||
      s.includes("carousel_overlay") ||
      s.includes("close_retention_bubble");
    if (hasDetailJunk(rawBody)) {
      if (rawBody.startsWith("id:") || rawBody.includes("\nevent:") || rawBody.includes("\r\nevent:")) {
        const out = handleSSEBody(rawBody, purifyDetailJson, hasDetailJunk);
        if (out) { $done({ body: out }); return; }
      } else {
        if (processSingleJson(purifyDetailJson)) return;
      }
    }
    $done({});
    return;
  }

  if (lowerUrl.includes("mtop.taobao.newbuy.data.adjust") ||
      lowerUrl.includes("mtop.taobao.newbuy.data.build") ||
      lowerUrl.includes("mtop.trade.order.build")) {
    if (processSingleJson(purifyNewBuyJson)) return;
    $done({});
    return;
  }

  if (lowerUrl.includes("waimai-guide.ele.me/gw/mtop.alsc.")) {
    if (processSingleJson(purifyFlashBuyJson)) return;
    $done({});
    return;
  }

  if (lowerUrl.includes("mtop.taobao.bentley.plugin.account.batch") ||
      lowerUrl.includes("mtop.taobao.wireless.amp.imba.sync.rebase") ||
      lowerUrl.includes("mtop.taobao.alimp.bentley.msg.deliver")) {
    if (processSingleJson(purifyMessagesJson)) return;
    $done({});
    return;
  }

  if (lowerUrl.includes("mtop.taobao.shot.resources.load")) {
    if (rawBody.includes("newAdvertisingSlot") || rawBody.includes("购物清单") || rawBody.includes("赢666元红包")) {
      if (processSingleJson((root) => {
        if (!root || !root.data || !root.data.value || typeof root.data.value !== "object") return false;
        let changed = false;
        for (const k of Object.keys(root.data.value)) {
          const box = root.data.value[k];
          if (!box || !Array.isArray(box.subContainerList)) continue;
          for (let i = 0; i < box.subContainerList.length; i++) {
            const sub = box.subContainerList[i];
            if (!sub || !Array.isArray(sub.resourceList)) continue;
            const before = sub.resourceList.length;
            sub.resourceList = sub.resourceList.filter((r) => {
              if (!r || typeof r !== "object") return true;
              if (r.componentCode === "newAdvertisingSlot") return false;
              const txt = collectText(r, 400);
              if (txt.includes("购物清单") || txt.includes("赢666元红包")) return false;
              return true;
            });
            if (sub.resourceList.length !== before) changed = true;
          }
        }
        return changed;
      })) return;
    }
    $done({});
    return;
  }

  if (lowerUrl.includes("mtop.trade.receipt.rendersimplepaysuccess")) {
    if (processSingleJson((root) => {
      if (!root || !root.data || typeof root.data !== "object") return false;
      let changed = false;
      if (root.data.recommend && typeof root.data.recommend === "object") {
        const rec = root.data.recommend;
        const nextShield = typeof rec.shield === "string" ? "true" : true;
        if (rec.shield !== nextShield) {
          rec.shield = nextShield;
          changed = true;
        }
        if (rec.params && typeof rec.params === "object") {
          rec.params = {};
          changed = true;
        }
      }
      return changed;
    })) return;
    $done({});
    return;
  }

  $done({});
})();


  // ===== 上游 TaobaoGlobal.js 函数部分 (原文, 去掉尾部主执行) =====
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


  // ===== 串联: 首页/我的页接口对 Taobao.js 的结果再跑全球修剪 =====
  const __isResponse = typeof $response !== "undefined" && $response;
  const __url = ($request && $request.url) || "";
  const __isGlobalTarget = /\/gw\/mtop\.(?:taobao\.(?:wireless\.home\.(?:newface\.(?:awesome|stream)\.(?:get|newget)|awesome\.(?:get|recommend|homepage\.recommend|update)|refresh)|reborn\.mclaren(?:\.(?:async|stream|pageback\.stream))?|mclaren\.menue\.(?:get|general\.view)|volvo\.mytaobao))\//i.test(__url);
  if (!__isResponse || !__isGlobalTarget) {
    __realDone(__captured || {});
    return;
  }
  const __body = __captured && typeof __captured.body === "string" && __captured.body ? __captured.body : bodyToString($response.body);
  let __text = __body, __layers = 0;
  while (__layers < 3 && __text.charAt(0) !== "{") {
    const __next = toStr(b64dec(__text));
    if (!__next || __next === __text) break;
    __text = __next;
    __layers++;
  }
  let __j = null;
  try { __j = JSON.parse(__text); } catch (e) { __j = null; }
  if (!__j || typeof __j !== "object") {
    __realDone(__captured || {});
    return;
  }
  const __n = trim(__j);
  let __n2 = 0;
  try { __n2 = trimHome(__j) + trimMine(__j); } catch (e2) {}
  console.log("TAOBAO_TRIM removed=" + __n + "+" + __n2 + " url=" + __url.slice(0, 60));
  let __out = JSON.stringify(__j);
  for (let __L = 0; __L < __layers; __L++) __out = b64enc(strToBytes(__out));
  __realDone({ body: __out });
})();
