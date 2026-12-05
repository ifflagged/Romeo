// TaobaoFlashPure.v3.js — 淘宝闪购 (me.ele.ios.eleme 12.1+) 去广告与界面精简 v3：拦截 bootup 与淘宝闪屏开屏、去除我的钱包与你可能还喜欢、去除购物车我常买与推荐流、去除首页悬浮物/学生福利卡片/穿插横幅与底栏天天红包动效角标，100% 保留正常加购结算与订单功能 (Hey-sayiwanna)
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
    hide_my_wallet: 1,
    hide_mine_recommend: 1,
    hide_cart_oftenbuy: 1,
    disable_h3: 1
  };
  const ARG_MAP = {
    "去开屏与弹窗": "block_popups", block_popups: "block_popups",
    "去首页悬浮物": "hide_home_float", hide_home_float: "hide_home_float",
    "去底栏天天红包": "hide_redpacket_tab", hide_redpacket_tab: "hide_redpacket_tab",
    "去首页学生福利与横幅": "hide_student_promo", hide_student_promo: "hide_student_promo",
    "去我的钱包": "hide_my_wallet", hide_my_wallet: "hide_my_wallet",
    "去我的页推荐": "hide_mine_recommend", hide_mine_recommend: "hide_mine_recommend",
    "去购物车我常买": "hide_cart_oftenbuy", hide_cart_oftenbuy: "hide_cart_oftenbuy",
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
      dropSet.add("bootup_screen_config");
      dropSet.add("eleme_splash_config");
    }
    if (args.hide_redpacket_tab) {
      dropSet.add("eleme_tabbar");
      dropSet.add("ele_tab_container");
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

  // 2. 饿了么 / 淘宝闪购原生开屏接口 (mtop.alsc.eleme.bootup.screen.data.get)：清空实时播放与预加载缓存 items
  if (url.includes("mtop.alsc.eleme.bootup.screen.data.get")) {
    if (!args.block_popups) return $done({});
    let obj;
    try {
      obj = JSON.parse(rawBody);
    } catch (_) {
      return $done({});
    }
    if (!obj || !obj.data || typeof obj.data !== "object") return $done({});
    let changed = false;
    if (obj.data.data && typeof obj.data.data === "object") {
      if (obj.data.data.fields && Object.keys(obj.data.data.fields).length > 0) {
        obj.data.data.fields = {};
        changed = true;
      }
      if (Array.isArray(obj.data.data.items) && obj.data.data.items.length > 0) {
        obj.data.data.items = [];
        changed = true;
      }
    }
    if (obj.data.fields && Object.keys(obj.data.fields).length > 0) {
      obj.data.fields = {};
      changed = true;
    }
    return changed ? finalize(obj) : $done({});
  }

  // 3. 底栏动态活动项配置 (mtop.alsc.eleme.bottomtab)：清空第 2 栏「天天红包」(tab2rdConfig) 动效换皮与领豆角标 (CHIHUOD)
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

  // 4. 首页核心布局与店铺流 (mtop.alsc.eleme.homepagev1 / mtop.alsc.eleme.collection.homepagev2)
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

  // 5.「我的」页面个人中心 (mtop.alsc.personal.queryminecenter)：精准剥离「我的钱包」(personal_my_wallet) 与底部「你可能还喜欢」瀑布流，100% 保留我的订单/我的关注/常点的店/更多功能
  if (url.includes("mtop.alsc.personal.queryminecenter")) {
    if (!args.hide_my_wallet && !args.hide_mine_recommend && !args.block_popups) return $done({});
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
    if (args.hide_my_wallet) {
      mineDropCodes.add("personal_my_wallet");
      mineDropCodes.add("eleme_personal_my_wallet");
    }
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

  // 6. 购物车底部推荐流接口 (mtop.alsc.eleme.cart.feeds)
  if (url.includes("mtop.alsc.eleme.cart.feeds")) {
    if (!args.hide_cart_oftenbuy) return $done({});
    let obj;
    try {
      obj = JSON.parse(rawBody);
    } catch (_) {
      return $done({});
    }
    if (!obj || !obj.data || typeof obj.data !== "object") return $done({});
    const pageData = obj.data;
    let changed = false;
    if (pageData.structure && Array.isArray(pageData.structure.root) && pageData.structure.root.length > 0) {
      pageData.structure.root = [];
      changed = true;
    }
    if (pageData.data && typeof pageData.data === "object" && Object.keys(pageData.data).length > 0) {
      pageData.data = {};
      changed = true;
    }
    return changed ? finalize(obj) : $done({});
  }

  // 7. 灰度实验开关 (mtop.alsc.waimai.victoria.abtest.app.query)：关闭 GlobalCartsFeeds 购物车底部瀑布流实验
  if (url.includes("mtop.alsc.waimai.victoria.abtest.app.query")) {
    if (!args.hide_cart_oftenbuy) return $done({});
    let obj;
    try {
      obj = JSON.parse(rawBody);
    } catch (_) {
      return $done({});
    }
    const scenes = obj && obj.data && Array.isArray(obj.data.abScenes) ? obj.data.abScenes : null;
    if (!scenes) return $done({});
    let changed = false;
    for (const sc of scenes) {
      const exps = sc && Array.isArray(sc.abExperiments) ? sc.abExperiments : [];
      for (const exp of exps) {
        if (!exp || typeof exp !== "object") continue;
        const code = String(exp.experimentCode || "");
        if (code === "GlobalCartsFeeds" && exp.bucketValue !== "{\"enable\":\"0\"}") {
          exp.bucketValue = "{\"enable\":\"0\"}";
          changed = true;
        }
      }
    }
    return changed ? finalize(obj) : $done({});
  }

  // 8. 全局购物车主接口 (alsc-buy2.ele.me/gw/mtop.alsc.trade.query.bag | mtop.trade.query.bag)
  // 兼容 Ultron (hierarchy.structure + data) 与 Mist/Transformer (structure.root + data) 双协议，只剥离「我常买 / 常购门店 / oftenbuy / cart_feeds」节点，100% 保留真实加购门店、商品与结算栏
  if (url.includes("trade.query.bag")) {
    if (!args.hide_cart_oftenbuy) return $done({});
    let obj;
    try {
      obj = JSON.parse(rawBody);
    } catch (_) {
      return $done({});
    }
    if (!obj || !obj.data || typeof obj.data !== "object") return $done({});

    const bagData = obj.data;
    const dataMap = bagData.data && typeof bagData.data === "object" ? bagData.data : {};
    const OFTENBUY_KEY_RE = /(?:often_?buy|frequent_?buy|changmai|global_carts_feeds|cart_feeds|cart_recommend|recommend_shop|empty_recommend)/i;

    // 收集引用了 oftenbuy 模板的 templateId / containerName
    const oftenTemplateIds = new Set();
    if (bagData.template && typeof bagData.template === "object") {
      for (const [tid, tpl] of Object.entries(bagData.template)) {
        const tStr = `${tid} ${(tpl && tpl.name) || ""} ${(tpl && tpl.url) || ""}`;
        if (OFTENBUY_KEY_RE.test(tStr)) oftenTemplateIds.add(String(tid));
      }
    }
    if (bagData.container && Array.isArray(bagData.container.data)) {
      for (const c of bagData.container.data) {
        if (!c || typeof c !== "object") continue;
        const cStr = `${c.name || ""} ${c.url || ""}`;
        if (OFTENBUY_KEY_RE.test(cStr)) {
          if (c.name) oftenTemplateIds.add(String(c.name));
          if (Array.isArray(c.type)) {
            for (const t of c.type) oftenTemplateIds.add(String(t));
          }
        }
      }
    }

    const isOftenBuyComponent = (key, comp, nodeMeta) => {
      if (OFTENBUY_KEY_RE.test(String(key || ""))) return true;
      if (nodeMeta && typeof nodeMeta === "object") {
        if (OFTENBUY_KEY_RE.test(String(nodeMeta.code || ""))) return true;
        if (nodeMeta.templateId && oftenTemplateIds.has(String(nodeMeta.templateId))) return true;
      }
      if (!comp || typeof comp !== "object") return false;
      const tagStr = `${comp.tag || ""} ${comp.type || ""} ${comp.code || ""} ${comp.bizCode || ""} ${comp.containerType || ""}`;
      if (OFTENBUY_KEY_RE.test(tagStr)) return true;
      if (comp.type && oftenTemplateIds.has(String(comp.type))) return true;

      const f = comp.fields;
      if (f && typeof f === "object") {
        const title = String(f.title || f.headTitle || f.mainTitle || "").trim();
        const sub = String(f.subTitle || f.subtitle || f.desc || f.tips || "");
        if (title === "我常买" || sub.includes("常购门店")) return true;
        if (f.oftenBuy || f.oftenbuy || f.isOftenBuy === true || f.isOftenBuy === "true") return true;
      }
      if (comp.events && typeof comp.events === "object") {
        try {
          if (OFTENBUY_KEY_RE.test(JSON.stringify(comp.events))) return true;
        } catch (_) {}
      }
      return false;
    };

    let changed = false;

    // 形态 A：Ultron 协议 (hierarchy.structure + data)
    if (bagData.hierarchy && bagData.hierarchy.structure && typeof bagData.hierarchy.structure === "object") {
      const struct = bagData.hierarchy.structure;
      const droppedKeys = new Set();

      const collectSubtree = (rootKey) => {
        if (droppedKeys.has(rootKey)) return;
        droppedKeys.add(rootKey);
        const children = struct[rootKey];
        if (Array.isArray(children)) {
          for (const ch of children) {
            collectSubtree(String(ch));
          }
        }
      };

      for (const k of Object.keys(dataMap)) {
        if (isOftenBuyComponent(k, dataMap[k], null)) {
          collectSubtree(k);
        }
      }
      for (const [parentKey, children] of Object.entries(struct)) {
        if (OFTENBUY_KEY_RE.test(parentKey)) {
          collectSubtree(parentKey);
          continue;
        }
        if (Array.isArray(children)) {
          for (const ch of children) {
            const ck = String(ch);
            if (isOftenBuyComponent(ck, dataMap[ck], null)) {
              collectSubtree(ck);
            }
          }
        }
      }

      if (droppedKeys.size > 0) {
        for (const parentKey of Object.keys(struct)) {
          if (droppedKeys.has(parentKey)) {
            delete struct[parentKey];
            changed = true;
            continue;
          }
          if (Array.isArray(struct[parentKey])) {
            const nextArr = struct[parentKey].filter((ch) => !droppedKeys.has(String(ch)));
            if (nextArr.length !== struct[parentKey].length) {
              struct[parentKey] = nextArr;
              changed = true;
            }
          }
        }
        for (const dk of droppedKeys) {
          if (dk in dataMap) {
            delete dataMap[dk];
            changed = true;
          }
        }
      }
    }

    // 形态 B：Mist / Transformer 协议 (structure.root + data)
    if (bagData.structure && Array.isArray(bagData.structure.root)) {
      const origRoot = bagData.structure.root;
      const droppedCodes = new Set();
      const nextRoot = origRoot.filter((node) => {
        const code = String((node && node.code) || "");
        if (isOftenBuyComponent(code, dataMap[code], node)) {
          if (code) droppedCodes.add(code);
          return false;
        }
        return true;
      });
      if (nextRoot.length !== origRoot.length) {
        bagData.structure.root = nextRoot;
        changed = true;
      }
      for (const dc of droppedCodes) {
        if (dc in dataMap) {
          delete dataMap[dc];
          changed = true;
        }
      }
    }

    // 形态 C：顶层独立常买推荐字段兜底清理
    for (const topKey of ["oftenBuy", "oftenbuy", "oftenBuyData", "oftenBuyList", "oftenBuyShops", "cartFeeds", "recommendShops"]) {
      if (topKey in bagData && bagData[topKey] != null) {
        delete bagData[topKey];
        changed = true;
      }
    }

    return changed ? finalize(obj) : $done({});
  }

  // 9. 首页天降红包与全局浮层触发时机接口 (mtop.alsc.eleme.trigger.opportunity.query)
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

  // 10. 淘宝系闪屏开屏与视频闪屏精细改写（参考开源 RuCu6 方案将闪屏过期时间推迟至 2090-12-31 并清空素材预缓存）
  if (url.includes("mtop.taobao.wireless.home.splash")) {
    if (!args.block_popups) return $done({});
    try {
      const obj = JSON.parse(rawBody);
      if (obj && obj.data && typeof obj.data === "object") {
        if (obj.data.containers && typeof obj.data.containers === "object") {
          for (const key of ["splash_home_base", "splash_shopping_base"]) {
            const base = obj.data.containers[key] && obj.data.containers[key].base;
            if (base && Array.isArray(base.sections)) {
              for (const sec of base.sections) {
                if (sec && sec.bizData && typeof sec.bizData === "object") {
                  if ("taobao-splash" in sec.bizData) sec.bizData["taobao-splash"] = { data: [] };
                  if ("cite-splash" in sec.bizData) sec.bizData["cite-splash"] = { data: [] };
                }
              }
            }
          }
        }
        if (obj.data.preload && typeof obj.data.preload === "object") {
          obj.data.preload = {};
        }
        obj.data = Object.keys(obj.data.containers || {}).length > 0 ? obj.data : {};
        return finalize(obj);
      }
    } catch (_) {}
    return $done({});
  }

  if (url.includes("mtop.taobao.cloudvideo.video.query") || url.includes("miniapp.popup") || url.includes("eleme.bulletin") || url.includes("mtop.o2o.ad")) {
    if (!args.block_popups) return $done({});
    try {
      const obj = JSON.parse(rawBody);
      if (obj && obj.data && typeof obj.data === "object") {
        if (Array.isArray(obj.data.caches)) obj.data.caches = [];
        if (Array.isArray(obj.data.resources)) obj.data.resources = [];
        obj.data = {};
        return finalize(obj);
      }
    } catch (_) {}
    return $done({});
  }

  return $done({});
})();
