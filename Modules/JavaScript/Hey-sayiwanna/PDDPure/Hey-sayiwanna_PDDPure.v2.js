// PDDPure.v2.js — 拼多多去广告与底栏/首页(含长辈版)/个人中心极致精简脚本 (Hey-sayiwanna)
(() => {
  if (typeof $response === "undefined" || !$response || typeof $response.body !== "string" || $response.body.length < 2) {
    return $done({});
  }
  const rawBody = $response.body;
  const url = ($request && $request.url) || "";

  // 1. 参数解析
  const args = {
    keep_chat: 1,
    keep_cat_tab: 0,
    clean_top_opts: 2,
    hide_icon_set: 1,
    hide_banners: 1,
    keep_subsidy: 0,
    clean_personal: 1,
    clean_feed_ad: 1
  };
  const ARG_MAP = {
    "保留底栏聊天": "keep_chat", keep_chat: "keep_chat",
    "保留底栏分类": "keep_cat_tab", keep_cat_tab: "keep_cat_tab",
    "精简首页顶栏": "clean_top_opts", clean_top_opts: "clean_top_opts",
    "隐藏首页金刚区": "hide_icon_set", hide_icon_set: "hide_icon_set",
    "隐藏大促横幅与补贴栏": "hide_banners", hide_banners: "hide_banners",
    "保留百亿补贴入口": "keep_subsidy", keep_subsidy: "keep_subsidy",
    "精简个人中心": "clean_personal", clean_personal: "clean_personal",
    "去除信息流广告": "clean_feed_ad", clean_feed_ad: "clean_feed_ad"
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
        args[mapped] = Number.isNaN(n) ? v : n;
      }
    }
  }

  // 2. 词法级 64 位长整数无损 JSON 解析与序列化（先跳过双引号字符串字面量，防止误改内嵌字符串中的长数字导致 JSON.parse 失败）
  const JSON_TOKEN_BIGINT_RE = /"(?:\\.|[^"\\])*"|(-?\d{16,})(?!\s*[.eE\d])/g;
  const BIGINT_UNQUOTE_RE = /"__PDD_BI_(-?\d{16,})__"/g;
  function parseSafe(str) {
    const safeStr = str.replace(JSON_TOKEN_BIGINT_RE, (match, num) => (num ? `"__PDD_BI_${num}__"` : match));
    return JSON.parse(safeStr);
  }
  function stringifySafe(obj) {
    return JSON.stringify(obj).replace(BIGINT_UNQUOTE_RE, "$1");
  }

  function cleanLinkPage(link) {
    return String(link || "").split("?")[0].split("#")[0].replace(/^\/+/, "");
  }

  try {
    // 快递包裹红包推广秒空
    if (url.includes("/waybill/red_packet/goods_list")) {
      return $done({ body: rawBody.replace(/"list"\s*:\s*\[[\s\S]*\]/, '"list":[]') });
    }

    // 首页与分类瀑布流 (/api/alexa/cells/hub/v3) 极速直通预检：
    // 拼多多首页 80%~90% 正常商品均带有内部归因字段 item.data.ad（无广告角标 need_ad_logo=false），
    // 若误删会导致每次下拉刷新只剩 1~2 个历史常购商品、offset 错位卡死在「正在加载中」。
    // 这里仅在存在显式广告角标 (need_ad_logo:true) 或非商品横幅卡片时才介入过滤，其余正常商品流 0ms 原样直通！
    if (url.includes("/api/alexa/cells/hub/")) {
      if (!args.clean_feed_ad) return $done({});
      if (!rawBody.includes('"need_ad_logo":true') && !rawBody.includes('"card_type"')) {
        const quickObj = parseSafe(rawBody);
        const gl = quickObj && quickObj.data && quickObj.data.goods_list;
        if (!Array.isArray(gl)) return $done({});
        const hasNonGoodsBanner = gl.some(
          (it) => !it || (it.type !== undefined && it.type !== 0 && !(it.data && it.data.goods_id))
        );
        if (!hasNonGoodsBanner) return $done({});
        quickObj.data.goods_list = gl.filter(
          (it) => it && (it.type === undefined || it.type === 0 || Boolean(it.data && it.data.goods_id))
        );
        return $done({ body: stringifySafe(quickObj) });
      }
    }

    const obj = parseSafe(rawBody);
    if (!obj || typeof obj !== "object") return $done({});
    let modified = false;

    // 3. 首页核心布局与底栏/顶栏配置（同时覆盖标准版 /homepage/hub、长辈版 /homepage/hub/elder 与局部刷新 /homepage/hub/refresh）
    if (url.includes("/api/alexa/homepage/hub")) {
      const res = obj.result || obj;
      if (res && typeof res === "object") {
        // (a) 底栏精简：剔除「多多视频」「12.12点我领券」「多多买菜」等冗余项，清除大促底栏换皮与动图角标
        const allowedLinks = new Set(["index.html", "personal.html"]);
        if (args.keep_chat) allowedLinks.add("chat_list.html");
        if (args.keep_cat_tab) allowedLinks.add("classification.html");

        for (const tabKey of ["bottom_tabs", "buffer_bottom_tabs"]) {
          if (Array.isArray(res[tabKey])) {
            const nextTabs = res[tabKey]
              .filter((t) => t && allowedLinks.has(cleanLinkPage(t.link)))
              .map((t) => {
                const copy = Object.assign({}, t);
                copy.gif_image = "";
                copy.gif_image_selected = "";
                delete copy.badge;
                delete copy.red_spot;
                delete copy.corner_flag;
                return copy;
              });
            if (nextTabs.length >= 2) {
              res[tabKey] = nextTabs;
              modified = true;
            }
          }
        }

        // 清除底栏与顶栏大促皮肤
        for (const skinKey of ["bottom_skin", "selected_bottom_skin", "top_skin", "icon_set_skin", "home_screen_skin"]) {
          if (skinKey in res) {
            delete res[skinKey];
            modified = true;
          }
        }
        res.is_default_skin = true;

        // (b) 首页顶部分类标签净化（默认 clean_top_opts=2：保留清爽纯文字分类、剥离花哨大促图片图标；设为 1 则仅留「推荐」）
        if (Array.isArray(res.all_top_opts)) {
          if (args.clean_top_opts === 1) {
            const onlyRec = res.all_top_opts.filter(
              (o) => o && (o.tab_id === 1 || o.id === 0 || o.opt_name === "推荐" || cleanLinkPage(o.url) === "index.html")
            );
            if (onlyRec.length > 0) {
              for (const item of onlyRec) {
                delete item.image;
                delete item.selected_image;
                delete item.width;
                delete item.height;
              }
              res.all_top_opts = onlyRec;
              res.preload_top_tab_id_list = [];
              res.top_opt_preload_num = 0;
              modified = true;
            }
          } else if (args.clean_top_opts === 2) {
            for (const item of res.all_top_opts) {
              if (item && typeof item === "object") {
                if ("image" in item || "selected_image" in item) {
                  delete item.image;
                  delete item.selected_image;
                  delete item.width;
                  delete item.height;
                  modified = true;
                }
              }
            }
          }
        }

        // (c) 首页中部十宫格金刚区去除
        if (args.hide_icon_set) {
          if ("icon_set" in res) { delete res.icon_set; modified = true; }
          if ("icon_fold_zone" in res) { delete res.icon_fold_zone; modified = true; }
        }

        // (d) 彻底去除首页顶部「多多买菜（明天达）」「百亿补贴（大牌正品）」双横卡、双12大促横幅、新人专区与搜索框预填广告词
        if (args.hide_banners) {
          res.carousel_banner_visible = false;
          if (res.template_ext && typeof res.template_ext === "object" && res.template_ext.is_show_mc) {
            res.template_ext.is_show_mc = false;
            modified = true;
          }
          for (const directKey of [
            "recommend_fresh_info",
            "recommend_fresh_info_lite",
            "irregular_banner",
            "irregular_banner_dy",
            "new_user_zone",
            "new_user_zone_dy",
            "new_user_zone_v2",
            "ad_module",
            "timeline"
          ]) {
            if (directKey in res) {
              delete res[directKey];
              modified = true;
            }
          }
          if (!args.keep_subsidy) {
            for (const subKey of ["billion_subsidy_entrance", "billion_subsidy_entrance_dy", "billion_subsidy_entrance_lite"]) {
              if (subKey in res) {
                delete res[subKey];
                modified = true;
              }
            }
          }
          if (res.dy_module && typeof res.dy_module === "object") {
            for (const dk of Object.keys(res.dy_module)) {
              if (args.keep_subsidy && dk.includes("billion_subsidy")) continue;
              delete res.dy_module[dk];
              modified = true;
            }
          }
          if (Array.isArray(res.module_order)) {
            const dropModules = new Set([
              "irregular_banner_dy",
              "irregular_banner",
              "new_user_zone",
              "new_user_zone_dy",
              "new_user_zone_v2",
              "ad_module",
              "jiyun_entrance",
              "community_goods",
              "timeline",
              "recommend_fresh_info",
              "recommend_fresh_info_lite",
              "fresh_info",
              "maicai_entrance"
            ]);
            if (args.hide_icon_set) dropModules.add("icon_set");
            if (!args.keep_subsidy) {
              dropModules.add("billion_subsidy_entrance");
              dropModules.add("billion_subsidy_entrance_dy");
              dropModules.add("billion_subsidy_entrance_lite");
            }
            const beforeLen = res.module_order.length;
            res.module_order = res.module_order.filter((m) => {
              if (!m || !m.module_name) return false;
              const mn = String(m.module_name);
              if (dropModules.has(mn)) return false;
              if (mn.includes("fresh_info") || mn.includes("maicai")) return false;
              if (!args.keep_subsidy && mn.includes("billion_subsidy")) return false;
              return true;
            });
            if (res.module_order.length !== beforeLen) modified = true;
          }
          if (res.search_bar_hot_query && typeof res.search_bar_hot_query === "object") {
            res.search_bar_hot_query.hotqs = [];
            res.search_bar_hot_query.items = [];
            delete res.search_bar_hot_query.shade;
            res.search_bar_hot_query.title = "搜索商品";
            modified = true;
          }
        }
      }
    }

    // 4. 首页信息流瀑布流精准去显式广告卡（保留所有正常商品，确保下拉刷新与翻页 100% 顺畅）
    else if (url.includes("/api/alexa/cells/hub/")) {
      if (args.clean_feed_ad && obj.data && Array.isArray(obj.data.goods_list)) {
        const before = obj.data.goods_list.length;
        obj.data.goods_list = obj.data.goods_list.filter((item) => {
          if (!item) return false;
          const d = item.data || {};
          if (item.need_ad_logo === true || d.need_ad_logo === true) return false;
          if (item.type !== undefined && item.type !== 0 && !d.goods_id) return false;
          if (item.card_type && item.card_type !== "goods" && /ad|banner|subject|marketing/i.test(String(item.card_type))) return false;
          return true;
        });
        if (obj.data.goods_list.length !== before) modified = true;
      } else {
        return $done({});
      }
    }

    // 5. 个人中心精简 (/api/philo/personal/hub 及 /elder)
    else if (url.includes("/api/philo/personal/hub")) {
      if (args.clean_personal) {
        for (const k of [
          "monthly_card_entrance", "personal_center_style_v2_vo",
          "activity_section", "floating_window", "marketing_banner_vo",
          "irregular_banner", "new_user_zone", "recommend_header"
        ]) {
          if (k in obj) { delete obj[k]; modified = true; }
          if (obj.result && k in obj.result) { delete obj.result[k]; modified = true; }
        }
        const target = obj.result || obj;
        if (target.icon_set && typeof target.icon_set === "object") {
          if ("icons" in target.icon_set) {
            delete target.icon_set.icons;
            modified = true;
          }
          if ("service_section" in target.icon_set) {
            delete target.icon_set.service_section;
            modified = true;
          }
          if (Array.isArray(target.icon_set.top_personal_icons)) {
            const junkNames = /(果园|牧场|视频|消消乐|短剧|火车票|买菜|抽奖|领现金|省钱月卡|大转盘|免单)/;
            target.icon_set.top_personal_icons = target.icon_set.top_personal_icons
              .filter((ic) => ic && !junkNames.test(String(ic.title || ic.name || "")))
              .map((ic) => {
                const copy = Object.assign({}, ic);
                delete copy.red_spot;
                delete copy.corner_flag;
                delete copy.sub_title;
                delete copy.badge;
                return copy;
              });
            modified = true;
          }
        }
        if (target.order_section && typeof target.order_section === "object") {
          for (const ok of ["banner", "order_banner", "promotion_banner", "marketing_tip", "foot_banner"]) {
            if (ok in target.order_section) {
              delete target.order_section[ok];
              modified = true;
            }
          }
        }
      }
    }

    // 6. 商品详情页、搜索页与订单列表去冗余推荐
    else if (url.includes("/api/oak/integration/render")) {
      if ("bottom_section_list" in obj) { delete obj.bottom_section_list; modified = true; }
      if (obj.ui && typeof obj.ui === "object") {
        if ("bottom_section" in obj.ui) { delete obj.ui.bottom_section; modified = true; }
        if (obj.ui.live_section && "float_info" in obj.ui.live_section) {
          delete obj.ui.live_section.float_info;
          modified = true;
        }
      }
    } else if (url.includes("/api/aristotle/order_list_v")) {
      if (Array.isArray(obj.orders)) {
        for (const ord of obj.orders) {
          if (ord && Array.isArray(ord.order_buttons)) {
            for (const btn of ord.order_buttons) {
              if (btn && "order_growth_tip" in btn) {
                delete btn.order_growth_tip;
                modified = true;
              }
            }
          }
        }
      }
    } else if (url.includes("/order/")) {
      if ("marketing_banner_vo" in obj) { delete obj.marketing_banner_vo; modified = true; }
      if (obj.shipping && "banner_above_recommend" in obj.shipping) {
        delete obj.shipping.banner_above_recommend;
        modified = true;
      }
    } else if (url.includes("/search")) {
      if ("expansion" in obj) { delete obj.expansion; modified = true; }
    }

    return $done(modified ? { body: stringifySafe(obj) } : {});
  } catch (_) {
    return $done({});
  }
})();
