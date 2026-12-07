// PDDPure.v4.js — 拼多多去广告与底栏/首页(含长辈版)/个人中心极致精简脚本 (Hey-sayiwanna)
// v4：适配拼多多 8.34.0 首页横向滑动金刚区（slide_icon_set）与老用户专区/拼小圈开关（old_user_zone*、timeline_visible），支持 H5 WebView 代理前缀（/proxy/api/），兼容 Surge / Egern / Loon / Quantumult X
// v3（含 Loon 兼容）：新增 Loon 插件（PDDPure.plugin）原生兼容：支持 Loon 的对象型 $argument（含布尔开关与中文单选下拉项）及请求阶段本地秒回
// v3：去掉个人中心底部「优惠券即将过期」红包横幅（personal_banner）；商品页右下角「问一问」AI 按钮可选隐藏（默认保留）；
//     商品页没有要删的内容时不解析、不重写（大响应更快）；同一份脚本兼容 Quantumult X（PDDPure.qx.conf），Surge 下其余行为不变
(() => {
  const url = (typeof $request !== "undefined" && $request && $request.url) || "";
  const IS_QX = typeof $task !== "undefined" || (typeof $prefs !== "undefined" && typeof $persistentStore === "undefined");

  // 0. 请求阶段：Quantumult X 没有 Map Local，这几个需要特定内容的本地应答由脚本直接给出（内容与 Surge 版 Map Local 一致）
  if (typeof $response === "undefined") {
    const LOCAL = [
      [/\/api\/growth\/nagato\/app\/index\/gather(?:\?|$)/, '{"newer_index_banner":{"valid_data":false},"push_banner":{"valid_data":false}}'],
      [/\/api\/light\/live_tab\/query\/live_red_dot(?:\?|$)/, '{"success":true,"error_code":1000000,"result":{"red_dot_result_list":[]}}'],
      [/\/api\/(?:aquarius|flow)\/hungary\/(?:window\/)?global\//, '{"result":{"list":[]},"list":[]}'],
      [/\/api\/(?:oak\/integration\/render\/banner_popup|goods_detail_lego_pages\/get_config\/banner_popup)(?:\?|$)/, '{}']
    ];
    for (const [re, b] of LOCAL) {
      if (re.test(url)) {
        const headers = { "Content-Type": "application/json" };
        return IS_QX
          ? $done({ status: "HTTP/1.1 200 OK", headers, body: b })
          : $done({ response: { status: 200, headers, body: b } });
      }
    }
    return $done({});
  }
  if (!$response || typeof $response.body !== "string" || $response.body.length < 2) {
    return $done({});
  }
  const rawBody = $response.body;

  // 1. 参数解析
  const args = {
    keep_chat: 1,
    keep_cat_tab: 0,
    clean_top_opts: 2,
    hide_icon_set: 1,
    hide_banners: 1,
    keep_subsidy: 0,
    clean_personal: 1,
    clean_feed_ad: 1,
    hide_ai: 0
  };
  const ARG_MAP = {
    "保留底栏聊天": "keep_chat", keep_chat: "keep_chat",
    "保留底栏分类": "keep_cat_tab", keep_cat_tab: "keep_cat_tab",
    "精简首页顶栏": "clean_top_opts", clean_top_opts: "clean_top_opts",
    "隐藏首页金刚区": "hide_icon_set", hide_icon_set: "hide_icon_set",
    "隐藏大促横幅与补贴栏": "hide_banners", hide_banners: "hide_banners",
    "保留百亿补贴入口": "keep_subsidy", keep_subsidy: "keep_subsidy",
    "精简个人中心": "clean_personal", clean_personal: "clean_personal",
    "去除信息流广告": "clean_feed_ad", clean_feed_ad: "clean_feed_ad",
    "隐藏商品页问一问": "hide_ai", hide_ai: "hide_ai"
  };
  // Surge 用字符串模块参数；Loon 插件用对象型 $argument（含布尔开关与中文下拉选项）
  const TOP_OPT_LABELS = {
    "保留文字分类去图标": 2,
    "仅留推荐": 1,
    "保持原样": 0
  };
  const applyPddArg = (rawK, rawV) => {
    const mapped = ARG_MAP[rawK];
    if (!mapped || rawV === undefined || rawV === null || rawV === "") return;
    if (typeof rawV === "boolean") {
      args[mapped] = rawV ? 1 : 0;
      return;
    }
    const s = String(rawV).trim();
    if (!s || s.startsWith("{{{")) return;
    if (s === "true") { args[mapped] = 1; return; }
    if (s === "false") { args[mapped] = 0; return; }
    if (mapped === "clean_top_opts" && Object.prototype.hasOwnProperty.call(TOP_OPT_LABELS, s)) {
      args[mapped] = TOP_OPT_LABELS[s];
      return;
    }
    const n = Number(s);
    args[mapped] = Number.isNaN(n) ? s : n;
  };
  if (typeof $argument === "object" && $argument !== null) {
    for (const k of Object.keys($argument)) applyPddArg(k, $argument[k]);
  } else {
    let argStr = typeof $argument === "string" ? $argument : "";
    if (!argStr && typeof $prefs !== "undefined") {
      try { argStr = $prefs.valueForKey("PDDPure_args") || ""; } catch (_) {}
    }
    const trimmed = argStr.trim();
    if (trimmed.startsWith("{") && trimmed.endsWith("}")) {
      try {
        const parsedObj = JSON.parse(trimmed);
        if (parsedObj && typeof parsedObj === "object") {
          for (const k of Object.keys(parsedObj)) applyPddArg(k, parsedObj[k]);
        }
      } catch (_) {}
    } else if (trimmed.length > 0) {
      for (const pair of trimmed.split("&")) {
        const eq = pair.indexOf("=");
        if (eq <= 0) continue;
        let k = pair.slice(0, eq).trim();
        let v = pair.slice(eq + 1).trim();
        try { k = decodeURIComponent(k); } catch (_) {}
        try { v = decodeURIComponent(v); } catch (_) {}
        applyPddArg(k, v);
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

    // 商品详情页响应动辄几百 KB：没有要删的字段时直接放行，不解析、不重写
    if (url.includes("/api/oak/integration/render")) {
      const needAi = args.hide_ai && rawBody.includes('"ai_entrance"');
      if (!needAi && !/"(?:bottom_section_list|bottom_section|float_info)"/.test(rawBody)) return $done({});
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

        // (c) 首页中部十宫格与 8.34.0 横滑金刚区去除（icon_set / slide_icon_set / icon_fold_zone）
        if (args.hide_icon_set) {
          for (const ik of ["icon_set", "slide_icon_set", "icon_fold_zone"]) {
            if (ik in res) { delete res[ik]; modified = true; }
          }
        }

        // (d) 彻底去除首页顶部「多多买菜（明天达）」「百亿补贴（大牌正品）」双横卡、双12大促横幅、新人专区与搜索框预填广告词
        if (args.hide_banners) {
          res.carousel_banner_visible = false;
          if (res.template_ext && typeof res.template_ext === "object" && res.template_ext.is_show_mc) {
            res.template_ext.is_show_mc = false;
            modified = true;
          }
          if (res.timeline_visible) {
            res.timeline_visible = false;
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
            "old_user_zone",
            "old_user_zone_dy",
            "old_user_zone_v2",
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
              "old_user_zone",
              "old_user_zone_dy",
              "old_user_zone_v2",
              "ad_module",
              "jiyun_entrance",
              "community_goods",
              "timeline",
              "recommend_fresh_info",
              "recommend_fresh_info_lite",
              "fresh_info",
              "maicai_entrance"
            ]);
            if (args.hide_icon_set) {
              dropModules.add("icon_set");
              dropModules.add("slide_icon_set");
              dropModules.add("icon_fold_zone");
            }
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
          "irregular_banner", "new_user_zone", "recommend_header",
          "personal_banner"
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
          if (Array.isArray(target.icon_set.top_personal_icons) && target.icon_set.top_personal_icons.length > 0) {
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
      // 商品页右下角「问一问」AI 助手按钮（及顶栏 / 浮层入口），参数开启才去掉
      if (args.hide_ai && obj.control && typeof obj.control === "object" && "ai_entrance" in obj.control) {
        delete obj.control.ai_entrance;
        obj.control.ai_assistant_enable = false;
        modified = true;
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
    } else if (/\/search(?:\?|$)/.test(url)) {
      if ("expansion" in obj) { delete obj.expansion; modified = true; }
    }

    return $done(modified ? { body: stringifySafe(obj) } : {});
  } catch (_) {
    return $done({});
  }
})();
