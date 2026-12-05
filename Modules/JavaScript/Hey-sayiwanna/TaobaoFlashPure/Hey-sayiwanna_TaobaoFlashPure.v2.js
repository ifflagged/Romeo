// TaobaoFlashPure.v2.js — 淘宝闪购 (me.ele.ios.eleme 12.1+) 去广告与界面精简 v2：去除首页悬浮物、底栏天天红包、首页学生福利卡片与穿插横幅、我的页你可能还喜欢瀑布流，保留点餐筛选栏与订单核心功能 (Hey-sayiwanna)
(() => {
  const url = (typeof $request !== "undefined" && $request && $request.url) || "";
  if (typeof $response === "undefined" || !$response || typeof $response.body !== "string" || $response.body.length < 2) {
    return $done({});
  }

  const args = {
    block_popups: 1,
    hide_home_float: 1,
    hide_redpacket_tab: 1,
    hide_student_promo: 1,
    hide_mine_recommend: 1,
    disable_h3: 1
  };
  const ARG_MAP = {
    "去开屏与弹窗": "block_popups", block_popups: "block_popups",
    "去首页悬浮物": "hide_home_float", hide_home_float: "hide_home_float",
    "去底栏天天红包": "hide_redpacket_tab", hide_redpacket_tab: "hide_redpacket_tab",
    "去首页学生福利与横幅": "hide_student_promo", hide_student_promo: "hide_student_promo",
    "去我的页推荐": "hide_mine_recommend", hide_mine_recommend: "hide_mine_recommend",
    "关闭HTTP3预建": "disable_h3", disable_h3: "disable_h3"
  };

  if (typeof $argument === "string" && $argument.length > 0) {
    for (const pair of $argument.split("&")) {
      const eq = pair.indexOf("=");
      if (eq <= 0) continue;
      let k = pair.slice(0, eq).trim();
      let v = pair.slice(eq + 1).trim();
      try { k = decodeURIComponent(k); } catch (_) {}
      try { v = decodeURIComponent(v); } catch (_) {}
      const mapped = ARG_MAP[k];
      if (mapped && v !== "" && !v.startsWith("{{{")) {
        const n = Number(v);
        args[mapped] = Number.isNaN(n) ? args[mapped] : n;
      }
    }
  }

  const finalize = (obj) => {
    const outH = Object.assign({}, $response.headers || {});
    for (const hk of Object.keys(outH)) {
      const low = hk.toLowerCase();
      if (low === "content-length" || low === "etag") {
        delete outH[hk];
      }
    }
    return $done({ headers: outH, body: JSON.stringify(obj) });
  };

  const rawBody = $response.body;

  // 1. 淘宝闪购全局命名空间配置 (alsc-config.ele.me/api/config/app/route)
  if (url.includes("alsc-config.ele.me/api/config/app/route")) {
    let obj;
    try {
      obj = JSON.parse(rawBody);
    } catch (_) {
      return $done({});
    }
    if (!obj || !obj.data || !Array.isArray(obj.data.allNamespaces)) {
      return $done({});
    }
    const dropSet = new Set();
    if (args.block_popups) {
      dropSet.add("popupWindow_globalConfig");
      dropSet.add("et_home_return");
      dropSet.add("ios_extlink_page");
      dropSet.add("extlink_page");
    }
    if (args.disable_h3) {
      dropSet.add("eleme_iOS_H3");
      dropSet.add("lmagex_prepush_config_home");
      dropSet.add("lmagex_prepush_config");
    }
    if (dropSet.size === 0) return $done({});

    const beforeLen = obj.data.allNamespaces.length;
    obj.data.allNamespaces = obj.data.allNamespaces.filter((it) => {
      const ns = String((it && it.namespace) || "");
      return !dropSet.has(ns);
    });
    return obj.data.allNamespaces.length !== beforeLen ? finalize(obj) : $done({});
  }

  // 2. 底栏动态活动项配置 (mtop.alsc.eleme.bottomtab)：清空第 2 栏「天天红包」(tab2rdConfig) 与领豆角标 (CHIHUOD)
  if (url.includes("mtop.alsc.eleme.bottomtab")) {
    if (!args.hide_redpacket_tab) return $done({});
    let obj;
    try {
      obj = JSON.parse(rawBody);
    } catch (_) {
      return $done({});
    }
    if (!obj || !obj.data || typeof obj.data !== "object") return $done({});
    const hasFields = obj.data.fields && Object.keys(obj.data.fields).length > 0;
    if (!hasFields) return $done({});
    obj.data.fields = {};
    if (obj.data.userTracks) obj.data.userTracks = {};
    return finalize(obj);
  }

  // 3. 首页核心布局与店铺流 (mtop.alsc.eleme.homepagev1 / mtop.alsc.eleme.collection.homepagev2)
  if (url.includes("mtop.alsc.eleme.homepagev1") || url.includes("mtop.alsc.eleme.collection.homepagev2")) {
    if (!args.hide_home_float && !args.hide_student_promo && !args.block_popups) {
      return $done({});
    }
    let obj;
    try {
      obj = JSON.parse(rawBody);
    } catch (_) {
      return $done({});
    }
    if (!obj || !obj.data || typeof obj.data !== "object") return $done({});

    const pageData = obj.data;
    const dataMap = pageData.data && typeof pageData.data === "object" ? pageData.data : null;
    const structRoot = pageData.structure && Array.isArray(pageData.structure.root) ? pageData.structure.root : null;
    let changed = false;

    const dropCodes = new Set();
    if (args.hide_home_float) {
      // 精准移除首页右下角营销悬浮窗 (ALSC_ELEINDEX_HOMEWINDOW) 与红包浮层，严格保留吸顶筛选栏 (page_filter_recommend_mist_temp / ele_home_filter_bar_outland)
      dropCodes.add("suspension_template");
      dropCodes.add("homepage_floating_template");
      dropCodes.add("anonymous_float_template");
      dropCodes.add("flexible_jgs_float");
      dropCodes.add("flexible_jgs_float_popup");
      dropCodes.add("home_float_redpacket_v1");
      dropCodes.add("tab_guide_v1");
      dropCodes.add("homepage_shake_action");
      dropCodes.add("magnetic_1t2_template_cdp");
      dropCodes.add("sync_magnetic_template");
    }
    if (args.block_popups) {
      dropCodes.add("flexible_jgs_float_popup");
      dropCodes.add("home_float_redpacket_v1");
      dropCodes.add("tab_guide_v1");
    }
    if (args.hide_student_promo) {
      // 移除金刚区下方的「学生福利 / 无门槛品牌券」运营场景大卡片与红包使用提示横幅
      dropCodes.add("home_sceneCard_container_v3");
      dropCodes.add("home_sceneCardV3_timelinerefresh");
      dropCodes.add("homepage_redpackage_use_banner_v1");
    }

    if (dropCodes.size > 0) {
      if (structRoot) {
        const nextRoot = structRoot.filter((node) => {
          const c = String((node && node.code) || "");
          return !dropCodes.has(c);
        });
        if (nextRoot.length !== structRoot.length) {
          pageData.structure.root = nextRoot;
          changed = true;
        }
      }
      if (dataMap) {
        for (const code of dropCodes) {
          if (code in dataMap) {
            delete dataMap[code];
            changed = true;
          }
        }
      }
    }

    // 剥离推荐商家列表中间穿插的「周末大额红包」等横幅广告卡片 (ALSC_ELEINDEX_RECOMMEND_BANNER)，100% 保留正常商家卡片 (ele_smart_ui_cell)
    if (args.hide_student_promo && dataMap) {
      for (const k of Object.keys(dataMap)) {
        const comp = dataMap[k];
        if (comp && comp.fields && Array.isArray(comp.fields.items)) {
          const origItems = comp.fields.items;
          const filteredItems = origItems.filter((it) => {
            if (!it || typeof it !== "object") return true;
            const bc = String(it.bizCode || "");
            const ct = String((it.fields && it.fields.cardType) || "");
            if (bc === "banner" || ct === "banner" || bc === "restaurant_puzzle_ad_1tn") {
              return false;
            }
            return true;
          });
          if (filteredItems.length !== origItems.length) {
            comp.fields.items = filteredItems;
            changed = true;
          }
        }
      }
    }

    return changed ? finalize(obj) : $done({});
  }

  // 4.「我的」页面个人中心 (mtop.alsc.personal.queryminecenter)：精准剥离底部「你可能还喜欢」瀑布流 (eleme_person_new_feedlist)，保留顶部吸顶栏与「更多功能」(personal_more_recommand)
  if (url.includes("mtop.alsc.personal.queryminecenter")) {
    if (!args.hide_mine_recommend && !args.block_popups) return $done({});
    let obj;
    try {
      obj = JSON.parse(rawBody);
    } catch (_) {
      return $done({});
    }
    if (!obj || !obj.data || typeof obj.data !== "object") return $done({});

    const pageData = obj.data;
    const dataMap = pageData.data && typeof pageData.data === "object" ? pageData.data : null;
    const structRoot = pageData.structure && Array.isArray(pageData.structure.root) ? pageData.structure.root : null;
    let changed = false;

    const mineDropCodes = new Set();
    if (args.hide_mine_recommend) {
      mineDropCodes.add("eleme_person_new_feedlist");
      mineDropCodes.add("new_eleme_personal_feed_list");
      mineDropCodes.add("eleme_personal_feed_header");
    }
    if (args.block_popups) {
      mineDropCodes.add("eleme_personal_my_shops_guide");
    }

    if (structRoot) {
      const nextRoot = structRoot.filter((node) => {
        const c = String((node && node.code) || "");
        return !mineDropCodes.has(c);
      });
      if (nextRoot.length !== structRoot.length) {
        pageData.structure.root = nextRoot;
        changed = true;
      }
    }
    if (dataMap) {
      for (const code of mineDropCodes) {
        if (code in dataMap) {
          delete dataMap[code];
          changed = true;
        }
      }
    }

    return changed ? finalize(obj) : $done({});
  }

  // 5. 首页天降红包与全局浮层触发时机接口 (mtop.alsc.eleme.trigger.opportunity.query)
  if (url.includes("mtop.alsc.eleme.trigger.opportunity.query")) {
    if (!args.hide_home_float && !args.block_popups) return $done({});
    try {
      const obj = JSON.parse(rawBody);
      if (obj && obj.data && obj.data.data && typeof obj.data.data === "object") {
        const inner = obj.data.data;
        const hadContent =
          (inner.events && Object.keys(inner.events).length > 0) ||
          (Array.isArray(inner.opportunities) && inner.opportunities.length > 0);
        if (hadContent) {
          inner.events = {};
          inner.opportunities = [];
          return finalize(obj);
        }
      }
    } catch (_) {}
    return $done({});
  }

  // 6. 淘宝系开屏接口兜底净化
  if (url.includes("mtop.taobao.wireless.home.splash") || url.includes("miniapp.popup") || url.includes("eleme.bulletin") || url.includes("mtop.o2o.ad")) {
    if (!args.block_popups) return $done({});
    try {
      const obj = JSON.parse(rawBody);
      if (obj && obj.data && typeof obj.data === "object") {
        obj.data = {};
        return finalize(obj);
      }
    } catch (_) {}
    return $done({});
  }

  return $done({});
})();
