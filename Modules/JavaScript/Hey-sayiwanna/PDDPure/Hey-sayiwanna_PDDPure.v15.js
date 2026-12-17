// PDDPure.v15.js — 拼多多去广告与底栏/首页(含长辈版)/个人中心极致精简脚本 (Hey-sayiwanna)
// v15：拼多多 8.36 首页「百亿补贴」和「多多买菜」是并排的一张双列卡（module_order 里两项都标 double_column），
//      只留百亿补贴、删掉多多买菜，App 就整张不画，「百亿补贴」开关打开也没反应。开关打开时，和它并排的那一项一起留着
// v14：物流页底部「为你推荐」（caterham/v3/query/order_express_group）不再本地回 {}：回 {} 时物流页按「没有推荐」排版，
//      卡片整体上移、下面露出整片地图。改成放行真实接口，只把商品清空（goods_list = []、has_more = false），其余字段原样；
//      接口结构不认识时，回一份最小的合法空列表
// v13：去广告设置去掉「给 AI 的话」和复制按钮，其余同 v12
// v12：去广告设置底部说明改写：不再收 IP 名单，教大家借助 AI 排查、Fork 后自己增减 IP，附一句可直接复制给 AI 的话，只留仓库地址
// v11：去广告设置加「顶部横栏」开关（搜索框下面「限时秒杀 · 9块9特卖…」那一排图标，即 icon_set / slide_icon_set / icon_fold_zone，默认不显示）；
//      「百亿补贴」横栏开关照旧。v9、v10 的「多多买菜」开关没用（买菜只是这排图标里的一个），已撤掉
// v8：去掉百亿补贴页的三个开关（页面保持原样），惊喜券悬浮挂件和弹窗照旧去掉
// v7：百亿补贴页三个开关（顶部活动大图、活动卡片横条、商品营销角标，默认都不显示），惊喜券悬浮挂件与页面弹窗直接去掉；
//     首页顶部分类栏、商品页「问一问」搬进 App 内「去广告设置」，其余开关固定为原默认值，不再读模块 / 插件参数（Loon 各版本参数写法不一，容易拨了没反应）
// v6：修好「去广告设置」打不开：拼多多会把站内网页统一换到 m.pinduoduo.net 打开（抓包证实，原地址 mobile.yangkeduo.com 被换掉后由服务器 302 到错误页），入口和拦截地址都改成 m.pinduoduo.net
// v5：新增 App 内「去广告设置」（个人中心 → 服务区最后一个），目前一个开关：首页顶部「百亿补贴」横栏（默认不显示）；页面里写明拼多多按 IP 拦截、广告复发请到仓库 Issues 上报
// v4：适配拼多多 8.34.0 首页横向滑动金刚区（slide_icon_set）与老用户专区/拼小圈开关（old_user_zone*、timeline_visible），支持 H5 WebView 代理前缀（/proxy/api/），兼容 Surge / Egern / Loon / Quantumult X
// v3（含 Loon 兼容）：新增 Loon 插件（PDDPure.plugin）原生兼容：支持 Loon 的对象型 $argument（含布尔开关与中文单选下拉项）及请求阶段本地秒回
// v3：去掉个人中心底部「优惠券即将过期」红包横幅（personal_banner）；商品页右下角「问一问」AI 按钮可选隐藏（默认保留）；
//     商品页没有要删的内容时不解析、不重写（大响应更快）；同一份脚本兼容 Quantumult X（PDDPure.qx.conf），Surge 下其余行为不变
(() => {
  const url = (typeof $request !== "undefined" && $request && $request.url) || "";
  const IS_QX = typeof $task !== "undefined" || (typeof $prefs !== "undefined" && typeof $persistentStore === "undefined");
  // v5：App 内「去广告设置」
  const SET_KEY = "PDDPure_settings";
  const SET_URL = "https://m.pinduoduo.net/pddpure/settings.html";  // 拼多多会把站内网页统一换到 m.pinduoduo.net 打开
  const SET_ICON = "https://raw.githubusercontent.com/Hey-sayiwanna/Surge-Modules/main/PDD/pddpure-settings.png";
  const REPO_URL = "https://github.com/Hey-sayiwanna/Surge-Modules";
  const rStore = (k) => { try { return IS_QX ? $prefs.valueForKey(k) : $persistentStore.read(k); } catch (_) { return null; } };
  const wStore = (v, k) => { try { return IS_QX ? $prefs.setValueForKey(v, k) : $persistentStore.write(v, k); } catch (_) { return false; } };
  const getCfg = () => { try { const o = JSON.parse(rStore(SET_KEY) || "{}"); return o && typeof o === "object" ? o : {}; } catch (_) { return {}; } };
  // 所有开关的默认值（show_* 为 true = 显示）
  const DEFAULTS = { show_icons: false, show_subsidy: false, top_opts: 2, show_ai: true };
  const normCfg = (o) => {
    o = o && typeof o === "object" ? o : {};
    const t = Number(o.top_opts);
    return {
      show_icons: o.show_icons === true,
      show_subsidy: o.show_subsidy === true,
      top_opts: t === 0 || t === 1 || t === 2 ? t : DEFAULTS.top_opts,
      show_ai: o.show_ai !== false
    };
  };
  const cfg = normCfg(getCfg());

  // 0. 请求阶段：Quantumult X 没有 Map Local，这几个需要特定内容的本地应答由脚本直接给出（内容与 Surge 版 Map Local 一致）
  if (typeof $response === "undefined") {
    if (/^https?:\/\/(?:m\.pinduoduo\.net|mobile\.yangkeduo\.com|mobile\.pinduoduo\.com)\/pddpure\//.test(url)) return settingsPage();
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

  // 1. 开关：全部来自 App 内「去广告设置」（v7 起不再读模块 / 插件参数，Surge、Loon 一样）
  const args = {
    keep_chat: 1,
    keep_cat_tab: 0,
    clean_top_opts: cfg.top_opts,
    hide_icon_set: cfg.show_icons ? 0 : 1,
    hide_banners: 1,
    keep_subsidy: cfg.show_subsidy ? 1 : 0,
    clean_personal: 1,
    clean_feed_ad: 1,
    hide_ai: cfg.show_ai ? 0 : 1
  };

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
    // v7：百亿补贴页的悬浮挂件（「低至5折 惊喜券」）、页面弹窗、退出挽留弹窗、底部条，一律去掉（服务器本来也常常回空）
    if (url.includes("/api/brand-hermes-special-api/widget/getall")) {
      const w = parseSafe(rawBody);
      let hit = false;
      if (w && w.result && typeof w.result === "object" && !Array.isArray(w.result)) {
        for (const k of Object.keys(w.result)) {
          // float_widgets 等挂件、弹窗、底部条；其它（如 external-data 的数据）不动
          if (/widget|pop|float|bar|notify|atmosphere|group/i.test(k)) { delete w.result[k]; hit = true; }
        }
      }
      return $done(hit ? { body: stringifySafe(w) } : {});
    }
    // v14：物流页底部「为你推荐」：保留接口结构，只清空商品
    if (/\/caterham\/v\d+\/query\/order_express_group(?:_elder)?(?:\?|$)/.test(url)) {
      let g = null;
      try { g = parseSafe(rawBody); } catch (_) { g = null; }
      const EMPTY = { success: true, has_more: false, data: { goods_list: [] } };
      if (!g || typeof g !== "object" || Array.isArray(g)) return $done({ body: JSON.stringify(EMPTY) });
      let hit = false;
      if (g.data && typeof g.data === "object" && !Array.isArray(g.data)) {
        if (Array.isArray(g.data.goods_list)) { g.data.goods_list = []; hit = true; }
      } else if (!("data" in g)) { g.data = { goods_list: [] }; hit = true; }
      if (Array.isArray(g.goods_list)) { g.goods_list = []; hit = true; }
      if (!hit) return $done({ body: JSON.stringify(EMPTY) });
      g.has_more = false;
      return $done({ body: stringifySafe(g) });
    }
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
          // v15：留百亿补贴时，和它同排（double_column）的买菜卡一起留，拆开了整张卡都不显示
          const keepPair = new Set();
          if (args.keep_subsidy && Array.isArray(res.module_order)) {
            const dc = res.module_order.filter((m) => m && m.module_name && (m.double_column === true || m.double_column === "true"));
            if (dc.some((m) => String(m.module_name).includes("billion_subsidy"))) {
              for (const m of dc) if (!String(m.module_name).includes("billion_subsidy")) keepPair.add(String(m.module_name));
            }
          }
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
            if (directKey in res && !keepPair.has(directKey)) {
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
              if (keepPair.has(dk)) continue;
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
              if (keepPair.has(mn)) return true;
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
      // v5：服务区（专属客服 / 收货地址 / 设置）最后加一个「去广告设置」
      const pt = obj.result || obj;
      if (pt.icon_set && Array.isArray(pt.icon_set.third_personal_icons) &&
          !pt.icon_set.third_personal_icons.some((ic) => ic && ic.app_name === "pddpure_settings")) {
        pt.icon_set.third_personal_icons.push({
          title: "去广告设置", image: SET_ICON, link: SET_URL, log_sn: 99981, app_name: "pddpure_settings"
        });
        modified = true;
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
  // v5：App 内「去广告设置」页面（请求阶段本地应答，不经过拼多多服务器）
  function settingsPage() {
    const reply = (status, type, body) => {
      const headers = { "Content-Type": type, "Cache-Control": "no-store" };
      return IS_QX
        ? $done({ status: "HTTP/1.1 " + status + " OK", headers, body })
        : $done({ response: { status, headers, body } });
    };
    if (/\/pddpure\/reset/.test(url)) {
      wStore("", SET_KEY);
      return reply(200, "application/json; charset=utf-8", '{"ok":true}');
    }
    if (/\/pddpure\/save/.test(url)) {
      const m = url.match(/[?&]d=([^&#]+)/);
      let inc = {};
      try { inc = JSON.parse(decodeURIComponent((m && m[1]) || "") || "{}"); } catch (_) { return reply(400, "application/json; charset=utf-8", '{"ok":false}'); }
      wStore(JSON.stringify(normCfg(inc)), SET_KEY);
      return reply(200, "application/json; charset=utf-8", '{"ok":true}');
    }
    const D = JSON.stringify(cfg);
    const DF = JSON.stringify(DEFAULTS);
    const sw = (key, title, desc) => '<div class="row" data-k="' + key + '"><div><span>' + title + '</span><small>' + desc + '</small></div><div class="sw"></div></div>';
    const html = '<!DOCTYPE html><html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1,user-scalable=no,viewport-fit=cover"><title>去广告设置</title><style>' +
      ':root{--bg:#f2f2f7;--card:#fff;--fg:#1c1c1e;--sub:#8e8e93;--line:#e5e5ea;--seg:#e3e3e8;--segon:#fff;--acc:#e02e24}' +
      '@media(prefers-color-scheme:dark){:root{--bg:#000;--card:#1c1c1e;--fg:#f2f2f7;--sub:#98989f;--line:#38383a;--seg:#2c2c2e;--segon:#636366}}' +
      '*{box-sizing:border-box;-webkit-tap-highlight-color:transparent}body{margin:0;background:var(--bg);color:var(--fg);font:16px -apple-system,"PingFang SC",sans-serif;padding:12px 16px calc(96px + env(safe-area-inset-bottom))}' +
      '.sec{font-size:13px;color:var(--sub);margin:18px 4px 8px}.sec:first-child{margin-top:6px}.card{background:var(--card);border-radius:12px;overflow:hidden}' +
      '.row{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:13px 16px}.row+.row,.row+.blk,.blk+.row{border-top:.5px solid var(--line)}.row span,.blk span{font-size:15px}.row small,.blk small{display:block;font-size:12px;color:var(--sub);margin-top:3px;line-height:1.4}' +
      '.sw{position:relative;flex:none;width:51px;height:31px;border-radius:16px;background:var(--line);transition:background .2s}.sw:after{content:"";position:absolute;top:2px;left:2px;width:27px;height:27px;border-radius:50%;background:#fff;box-shadow:0 2px 4px rgba(0,0,0,.2);transition:transform .2s}.on .sw{background:#34c759}.on .sw:after{transform:translateX(20px)}' +
      '.blk{padding:13px 16px}.seg{display:flex;margin-top:10px;padding:2px;border-radius:9px;background:var(--seg)}.seg button{flex:1;height:32px;border:0;border-radius:7px;background:transparent;color:var(--fg);font-size:13px;white-space:nowrap}.seg button.on{background:var(--segon);font-weight:600;box-shadow:0 1px 3px rgba(0,0,0,.12)}' +
      '.tip{padding:13px 16px;font-size:14px;line-height:1.6}.tip a{color:var(--acc);word-break:break-all}.tip button{margin-top:10px;height:32px;padding:0 12px;border-radius:8px;border:1px solid var(--line);background:transparent;color:var(--fg);font-size:13px}' +
      '.note{font-size:12px;color:var(--sub);margin:10px 4px;line-height:1.5}#toast{position:fixed;left:50%;top:42%;transform:translateX(-50%);background:rgba(0,0,0,.82);color:#fff;padding:10px 18px;border-radius:10px;font-size:14px;display:none;z-index:99;white-space:nowrap}' +
      '.bar{position:fixed;left:0;right:0;bottom:0;display:flex;gap:10px;padding:10px 16px calc(10px + env(safe-area-inset-bottom));background:var(--bg);border-top:.5px solid var(--line)}' +
      '.bar button{flex:1;height:46px;border:0;border-radius:12px;font-size:16px;font-weight:600}.save{background:var(--acc);color:#fff}.reset{background:var(--card);color:var(--fg)}' +
      '</style></head><body>' +
      '<div class="sec">首页</div><div class="card">' +
      sw("show_icons", "顶部横栏", "搜索框下面「限时秒杀 · 9块9特卖 …」那一排图标。打开：显示；关闭（默认）：不显示") +
      sw("show_subsidy", "「百亿补贴」专区", "横栏下面「百亿补贴 · 官方补贴 100%正品」那一块商品。打开：显示；关闭（默认）：不显示") +
      '<div class="blk"><span>顶部分类栏</span><small>「推荐 · 食品 · 水果 · 女装」那一排</small><div class="seg" id="topSeg"><button type="button" data-v="2">去掉图标（默认）</button><button type="button" data-v="1">只留推荐</button><button type="button" data-v="0">原样</button></div></div>' +
      '</div>' +
      '<div class="sec">商品页</div><div class="card">' +
      sw("show_ai", "右下角「问一问」按钮", "打开（默认）：显示 AI 助手按钮；关闭：不显示") +
      '</div>' +
      '<div class="sec">广告又出现了？</div><div class="card"><div class="tip">目前已知，盲目扩大封锁 IP 可能会导致某些软件的域名出错，因此<b>不再支持添加 IP 名单</b>。若发现拼多多有广告，可以借助 AI 排查没被拦截的加密域名，把仓库 Fork 到自己名下，自己增减 IP。<br><br>仓库地址：<a href="' + REPO_URL + '">' + REPO_URL + '</a></div></div>' +
      '<div class="note">保存后把拼多多从后台划掉重新打开生效。Surge、Loon 都只认这一页的开关，模块 / 插件里不用再设参数。</div>' +
      '<div class="bar"><button type="button" class="reset" id="reset">恢复默认</button><button type="button" class="save" id="save">保存</button></div><div id="toast"></div>' +
      '<script>var S=' + D + ',DF=' + DF + ';' +
      'var rows=document.querySelectorAll(".row[data-k]"),segs=document.querySelectorAll("#topSeg button");' +
      'function r(){for(var i=0;i<rows.length;i++){rows[i].className=S[rows[i].getAttribute("data-k")]?"row on":"row"}for(var j=0;j<segs.length;j++){segs[j].className=String(S.top_opts)===segs[j].getAttribute("data-v")?"on":""}}' +
      'for(var i=0;i<rows.length;i++){rows[i].onclick=function(){var k=this.getAttribute("data-k");S[k]=!S[k];r()}}' +
      'for(var j=0;j<segs.length;j++){segs[j].onclick=function(){S.top_opts=Number(this.getAttribute("data-v"));r()}}r();' +
      'function toast(m){var t=document.getElementById("toast");t.textContent=m;t.style.display="block";setTimeout(function(){t.style.display="none"},1700)}' +
      'function req(u,cb){try{var x=new XMLHttpRequest();x.open("GET",u,true);x.timeout=8000;x.onload=function(){var j=null;try{j=JSON.parse(x.responseText)}catch(e){}cb(j)};x.onerror=x.ontimeout=function(){cb(null)};x.send()}catch(e){cb(null)}}' +
      'document.getElementById("save").onclick=function(){req("/pddpure/save?d="+encodeURIComponent(JSON.stringify(S))+"&t="+Date.now(),function(j){toast(j&&j.ok?"已保存，重开拼多多生效":"保存失败：代理软件没接管这个页面")})};' +
      'var armed=0;document.getElementById("reset").onclick=function(){var b=this;if(!armed){armed=1;b.textContent="再点一次确认";setTimeout(function(){armed=0;b.textContent="恢复默认"},2500);return}' +
      'req("/pddpure/reset?t="+Date.now(),function(j){toast(j&&j.ok?"已恢复默认":"恢复失败：代理软件没接管这个页面");if(j&&j.ok){S=JSON.parse(JSON.stringify(DF));r()}})};' +
      '</script></body></html>';
    return reply(200, "text/html; charset=utf-8", html);
  }
})();
