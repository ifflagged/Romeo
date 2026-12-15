// WeiboPure.v28.js — 微博 & 微博轻享版全合一极速去广告、双端屏蔽投票水帖、60年免溢出防刷新与精简脚本 (Hey-sayiwanna)
// v28：彻底移除搜索/发现页（search/finder 等）热搜榜下方商业品牌大事件圆形图标横栏（card_type:19 / itemid:finder_channel / posid 广告槽位 / bigday 背景与 adid 组图标，按结构通杀不绑具体文案，换任何词或纯切图一律清除，同时完整保留右侧 ≡ 抽屉内 finder_more_channel 更多频道与「我」页宫格）；补关发现页 bigday 商业插卡灰度开关（_wp12 / +12），并本地秒空搜索彩蛋广告接口 !/mi/api/sap 与 brandvideo.biz.weibo.com。
// v26：网关地址清空后 App 会改连包里写死的备用网关 gw.im.weibo.cn:8080（点赞后 0.46 秒推「完成点赞任务」，关注后推「完成关注任务」气泡），模块规则一并拒绝 gw.im / quicgateway.im；从微信点开别人分享的微博会调 !/ug/activity_assist_assists 弹「给好友助力成功」，!/ug/ 下接口一律本地回空。
// v26：微博分享信息里的红包字段 rp_alert_scheme / rp_share_tip / rp_passcode（指向「领钱」小程序弹窗）在所有接口里一律清空（以前只清了详情页 loadedInfo 一处，detailInfo.extend.sharecontent 漏了）；点赞 / 关注后弹的「领钱」弹窗走的是消息网关长连接（gateway.im.weibo.cn:8080，加密，抓包里点赞 0.4 秒后它推下来一条 App 就弹），私信入口配置里把网关地址清空、模块规则把网关断掉；私信走另一条 api.im.weibo.cn，不受影响。
// v25：任务中心整个封掉——「更多功能」里删掉「任务中心」卡片，任务中心网页和它的接口由模块本地回空（Map Local），点关注后弹的「开启 TA 的推送提醒」引导和铁粉任务、任务中心类灰度开关一律关；灰度标记升到 _wp10 / +10，App 下次启动重新拉开关。
// v24：1) 补关点赞奖励弹窗（服务器把奖励开关改成实验分组名如 "g1"，凡推送/点赞/任务奖励类开关一律清空并升至 _wp9 / +9）；2) 修复双端「个性图标」几天后掉回默认图标：补齐 account/login 与冷启动 users/show（仅限本人账号，查看他人主页 0ms 直通）、client/skin 的会员有效态与 mb_expire_time，并将轻享版 open_app 的 4102415999 改为 32 位安全时间戳 2082729599（防 int32 溢出为负数判过期）。
// v23：点赞、评论后弹出的「完成点赞任务 获得 x 元 · 领取奖励」奖励弹窗不是普通接口下发，是 App 收到推送后自己弹的：在灰度开关里关掉 p_push_layer_reward_enable（推送奖励弹层），并把灰度版本标记 7 改成 8，让 App 下次启动重新拉一次开关；去掉「默认进关注」参数和功能，首页默认进哪页、关注分组都按官方来。
// v22：修复轻享版 7.2.9 在「极简模式」关闭「首页推荐」后因 allgroups/v2 删掉 homeHot 导致首页空白不加载关注流的问题（保留完整 [homeFeed, homeHot] 交由 open_app 的 vip_lite_index_recommand=0 原生隐藏推荐）；「默认进关注」参数严格限定仅对微博主版生效，不再影响轻享版及轻享版关注默认分组。
// v21：消息页「动态」里删掉「微博任务」发的「你完成了一项任务，快去领取奖励」这类领红包通知；任务中心（m.weibo.cn 签到页）去掉活动大弹窗、回归红包等弹窗，任务、积分和提现照常。
// v20（含 Loon 兼容）：同一份脚本同时兼容 Surge、Loon（WeiboPure.plugin）与 Quantumult X（WeiboPure.qx.conf）：支持 Loon 对象型 $argument 图形参数、$persistentStore 标准持久化与请求阶段本地秒回。Surge 与 QX 行为不变
(() => {
  const url = (typeof $request !== "undefined" && $request && $request.url) || "";
  const IS_LOON = typeof $loon !== "undefined";
  const IS_QX = !IS_LOON && (typeof $task !== "undefined" || (typeof $prefs !== "undefined" && typeof $persistentStore === "undefined"));
  const echoLocal = (b) => IS_QX
    ? $done({ status: "HTTP/1.1 200 OK", headers: { "Content-Type": "application/json" }, body: b })
    : $done({ response: { status: 200, headers: { "Content-Type": "application/json" }, body: b } });

  // 0-QX. 请求阶段：Quantumult X 没有 Map Local，几个需要特定内容的本地应答改由脚本给出（内容与 Surge 版 Map Local 完全一致；Surge 下脚本均为 http-response，不会进入本分支）
  if (typeof $response === "undefined") {
    const LOCAL = [
      [/^https?:\/\/ai\.s\.weibo\.com\/api\/chat\/pm\/preload\.json/, "{\"code\":0,\"data\":{}}"],
      [/^https?:\/\/m?api\.weibo\.c(?:n|om)\/2\/direct_messages\/ai_may_be_ask_(?:show|generate)(?:\?|$)/, "{\"code\":0,\"data\":{}}"],
      [/^https?:\/\/m?api\.weibo\.c(?:n|om)\/2\/statuses\/container_timeline_topic\?(?:.*&)?(?:fid|flowId|fromlog)=232590_-_left_discovery/, "{\"items\":[],\"moreInfo\":{\"noMore\":true}}"],
      [/^https?:\/\/m?api\.weibo\.c(?:n|om)\/2\/(?:!\/)?live\/media_homelist(?:\?|$)/, "{\"code\":100000,\"data\":[],\"msg\":\"succ\"}"],
      [/^https?:\/\/m?api\.weibo\.c(?:n|om)\/2\/(?:!\/(?:task|ug)\/[\w\/]*|checkin\/(?:add|show|list|stream|popup|task|reward|info)|ug\/(?:checkin|task|gold|coin|incentive|welfare)\/[\w\/]*)(?:\?|$)/, "{\"status\":40000,\"show\":0,\"show_time\":0,\"msg\":\"\",\"data\":{}}"],
      [/^https?:\/\/weibointl\.api\.weibo\.c(?:n|om)\/portal\.php\?(?:.*&)?a=get_coopen_ads(?:&|$)/, "{\"retcode\":0,\"info\":\"\",\"data\":{\"ad_list\":[],\"pic_ad\":[],\"gdt_video_ad_ios\":[],\"gdt_video_ad_android\":{},\"display_ad\":0,\"close_cyt\":1,\"ad_ios_id\":null,\"app_ad_ios_id\":null,\"reserve_ad_ios_id\":\"\",\"reserve_app_ad_ios_id\":\"\",\"ad_duration\":604800,\"ad_cd_interval\":604800}}"],
      [/^https?:\/\/weibointl\.api\.weibo\.c(?:n|om)\/portal\.php\?(?:.*&)?a=get_searching_info(?:&|$)/, "{\"retcode\":0,\"info\":\"\",\"data\":{\"expiration_time\":\"86400\",\"cards\":[{\"tip\":\"\u641c\u7d22\u5fae\u535a\",\"word\":\"\"}]}}"],
      [/^https?:\/\/weibointl\.api\.weibo\.c(?:n|om)\/portal\.php\?(?:.*&)?a=(?:hot_search_users|treehole)(?:&|$)/, "{\"retcode\":0,\"info\":\"\",\"data\":[],\"ext\":{}}"],
      [/^https?:\/\/bootrealtime\.uve\.weibo\.com\/v\d+\/ad\/realtime/, "{\"code\":4016}"],
    ];
    for (const [re, b] of LOCAL) if (re.test(url)) return echoLocal(b);
    return $done({});
  }
  if (!$response || typeof $response.body !== "string" || $response.body.length < 2) {
    return $done({});
  }
  const rawBody = $response.body;

  // 0. 前置短路：首页左上角「超话」侧拉抽屉流直接返回空列表（与 Map Local 双保险，不影响正常进入具体超话）
  if (url.includes("/2/statuses/container_timeline_topic") && url.includes("left_discovery")) {
    return $done({ body: '{"items":[],"moreInfo":{"noMore":true}}' });
  }

  const store = typeof $persistentStore !== "undefined" ? {
      read: (k) => $persistentStore.read(k),
      write: (v, k) => $persistentStore.write(v === "" || v == null ? null : String(v), k)
    }
    : typeof $prefs !== "undefined" ? {
        read: (k) => $prefs.valueForKey(k),
        write: (v, k) => (v === "" || v == null ? $prefs.removeValueForKey(k) : $prefs.setValueForKey(String(v), k))
      } : null;

  // 2035-12-31 23:59:59 UTC+8（严格小于 32 位有符号整数上限 2147483647，防止客户端 int32 解析溢出为负数判会员与桌面图标过期）
  const SAFE_VIP_EXPIRE = 2082729599;
  const SELF_UID_KEY = "WeiboPure_SelfUid";
  const readSelfUid = () => {
    try { return (store && store.read(SELF_UID_KEY)) || ""; } catch (_) { return ""; }
  };
  const rememberSelfUid = (uid) => {
    const s = String(uid || "").trim();
    if (!/^[1-9]\d{4,}$/.test(s) || !store) return;
    try {
      if (store.read(SELF_UID_KEY) !== s) store.write(s, SELF_UID_KEY);
    } catch (_) {}
  };

  // 1. 参数解析（前置轻量解析，兼容 Surge 字符串参数、Loon 对象参数、QX 本地存储及中英文键名）
  const args = {
    hide_home_hot: 0, lock_hot_channels: "0", block_vote: 1,
    single_col_hot: 0, clean_comment: 1, profile_grid: 8,
    clean_profile: 1, clean_message: 1, clean_ai: 1, intl_msg_trends: 1
  };
  const ARG_MAP = {
    "隐藏顶栏推荐": "hide_home_hot", hide_home_hot: "hide_home_hot",
    "锁定推荐频道": "lock_hot_channels", lock_hot_channels: "lock_hot_channels",
    "屏蔽投票微博": "block_vote", block_vote: "block_vote",
    "热搜改单列": "single_col_hot", single_col_hot: "single_col_hot",
    "精简评论区": "clean_comment", clean_comment: "clean_comment",
    "我的页宫格": "profile_grid", profile_grid: "profile_grid",
    "精简我的页": "clean_profile", "我的页模块": "clean_profile", clean_profile: "clean_profile", profile_cards: "clean_profile",
    "精简消息页": "clean_message", "精简私信夹": "clean_message", clean_message: "clean_message",
    "去除AI智搜": "clean_ai", clean_ai: "clean_ai",
    "轻享消息动态": "intl_msg_trends", intl_msg_trends: "intl_msg_trends"
  };
  const GRID_LABELS = {
    "保留两排8个图标": 8,
    "仅留首排4个图标": 4
  };
  const applyWbArg = (rawK, rawV) => {
    const mapped = ARG_MAP[rawK];
    if (!mapped || rawV === undefined || rawV === null) return;
    if (mapped === "lock_hot_channels") {
      if (typeof rawV === "boolean") {
        args.lock_hot_channels = rawV ? "1" : "0";
      } else {
        const sv = String(rawV).trim();
        if (sv && !sv.startsWith("{{{")) args.lock_hot_channels = sv;
      }
      return;
    }
    if (typeof rawV === "boolean") {
      args[mapped] = rawV ? 1 : 0;
      return;
    }
    const v = String(rawV).trim();
    if (!v || v.startsWith("{{{")) return;
    if (v === "true") { args[mapped] = 1; return; }
    if (v === "false") { args[mapped] = 0; return; }
    if (mapped === "profile_grid" && Object.prototype.hasOwnProperty.call(GRID_LABELS, v)) {
      args.profile_grid = GRID_LABELS[v];
      return;
    }
    const n = Number(v);
    if (mapped === "clean_profile") {
      args.clean_profile = (v === "0" || n === 0) ? 0 : 1;
    } else {
      args[mapped] = Number.isNaN(n) ? v : n;
    }
  };
  if (typeof $argument === "object" && $argument !== null) {
    for (const k of Object.keys($argument)) applyWbArg(k, $argument[k]);
  } else {
    let argStr = typeof $argument === "string" ? $argument : "";
    if (!argStr && typeof $prefs !== "undefined") {
      try { argStr = $prefs.valueForKey("WeiboPure_args") || ""; } catch (_) {}
    }
    const trimmed = argStr.trim();
    if (trimmed.startsWith("{") && trimmed.endsWith("}")) {
      try {
        const parsedObj = JSON.parse(trimmed);
        if (parsedObj && typeof parsedObj === "object") {
          for (const k of Object.keys(parsedObj)) applyWbArg(k, parsedObj[k]);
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
        applyWbArg(k, v);
      }
    }
  }

  // 2. 灰度开关零 JSON.parse 热补丁（阻断首页左上角超话、card217 错过了热搜、视频半屏评论左下角 AI 智搜 p_mm_half_ai_search_ios 与动态底栏）
  if (url.includes("/2/client/abserver_list") || url.includes("/2/client/get_grayfeature")) {
    const baseRe = /("(?:p_checkin_\w+|p_video_(?:checkin|box|reward|redpacket|task)_\w+|p_ug_box_\w+|p_sg_(?:new_home_\w+|newhome_\w+|page_new_home_\w+|home_\w+|top_super_group_\w+|v_supergroup_\w+|left_discover\w*|topleft_guide_\w+|side_pub_module_\w+|ugc_dot_view_\w+|ugc_animate_dot_\w+|entrance_lottie_\w+|pop_guide_\w+|checkin_\w+|one_checkin_\w+|lucky_bag_\w+|fans_packet_\w+|fans_envelope_\w+|comment_luck_bag_\w+)|p_supergroup_newbar_\w+|p_ug_navlottery_\w+|p_ad_\w+|wb_ad_\w+|p_search_card217_\w*|p_card_217_\w*|p_search_hot_widget_alert_\w*|p_hot_search_title_audio_bubble|p_video_hot_search_card_\w+|p_video_comment_hot_search_\w+|p_wbl_half_comment_float_\w+|p_wbl_sg_comment_redpacket_\w+|p_feed_(?:content_supertopic_enable|super_topic_forward_title_enable|vip_like_anim_enable)|p_msg_(?:noticeflow_supertopic_enable|super_topic_tags_enable)|p_hot_channel_bubble_enable_d94|p_hot_channel_\w+|p_feed_hot_channel_\w+|p_discover_tab_lottie_a_enable|p_task_(?:rp|time_box)_\w+|p_ug_(?:rp|signin)_\w+|p_search_gold_broadcast\w*|p_sg_(?:page_like_guide_\w+|pagestreamlikeguide_\w+)|p_feed_(?:push_taskrewards_like_enable|attitude_bar_show_reward_enable|content_show_reward_guide_enable)|[^"]*(?:[rR]ed[pP]ack(?:et)?|red_packet)(?![^"]*(?:disable|fix))[^"]*)"\s*:\s*)(true|"true"|"True")/g;
    let patched = rawBody
      .replace(baseRe, (_, pfx, val) => pfx + (val.charAt(0) === '"' ? '"false"' : "false"))
      .replace(/("p_sg_pagev2_c82_enable"\s*:\s*)"1"/g, '$1"0"')
      // v23~v27：推送奖励弹层、点赞 / 评论 / 签到 / 积分 / 任务奖励开关（兼容 true、"true"、"1"、1 及 "g1" 等实验分组名）一律关死
      .replace(/("p_push_layer_reward_enable"\s*:\s*)(true|1|"[^"]+")/g, (_, pfx, val) => pfx + (val === "true" ? "false" : val === "1" ? "0" : '""'))
      .replace(/("(?![^"]*disable)(?:p_(?:feed_)?push_\w*(?:reward|task|checkin|integral|score|point)\w*|p_feed_(?:attitude_bar_show_reward|content_show_reward_guide)\w*|p_checkin_\w+|p_ug_(?:rp|box|signin|checkin|task|reward|gold|coin|incentive)\w*|p_task_(?:rp|time_box|reward|popup|layer)\w*|p_\w*(?:like_?rewards?|rewards?_?like|comment_?rewards?|rewards?_?comment|follow_?rewards?|task_?rewards?|push_?rewards?|checkin_?rewards?)\w*)"\s*:\s*)(true|1|"(?!(?:false|0)"$)[^"]+")/g, (_, pfx, val) => {
        if (val === "true") return pfx + "false";
        if (val === "1" || val === '"1"') return pfx + (val === "1" ? "0" : '"0"');
        if (val === '"true"' || val === '"True"') return pfx + '"false"';
        return pfx + '""';
      })
      // v25：点关注后弹的「开启 TA 的推送提醒」引导、铁粉任务、任务中心改版 / 入口类开关（值可能是 true、"1" 或实验分组名），一律关
      .replace(/("(?![^"]*disable)(?:p_(?:sq_)?follow_push_guide\w*|p_search_follow_notify_guide\w*|p_feed_follow_immediate_guide\w*|p_profile_huge_fan_task\w*|p_wbl_task_\w+|p_\w*task_?center\w*|p_\w*(?:jifen|integral)\w*)"\s*:\s*)(true|1|"(?!(?:false|0)")[^"]*")/g, (_, pfx, val) => pfx + (val === "true" ? "false" : val === "1" ? "0" : val === '"1"' ? '"0"' : '"false"'))
      // v28：发现页热搜下方商业 BigDay 圆形图标横排与插卡灰度开关一律关死
      .replace(/("(?![^"]*disable)(?:p_\w*bigday\w*|p_\w*square_insertcard\w*|(?:newsquare_bigday|square_new_bigday|square_bigday|square_insertcard)\w*)"\s*:\s*)(true|1|"(?!(?:false|0)"$)[^"]+")/g, (_, pfx, val) => pfx + (val === "true" ? "false" : val === "1" ? "0" : val === '"1"' ? '"0"' : '"false"'));
    if (args.block_vote && !args.clean_ai) {
      patched = patched.replace(/("p_feed_ruibin_enable_ai_vote"\s*:\s*)(true|"true"|"True")/g, (_, pfx, val) => pfx + (val.charAt(0) === '"' ? '"false"' : "false"));
    }
    if (args.clean_ai) {
      const aiRe = /("(?:p_mm_half_ai_search_\w*|p_mm_chat_(?:log_)?ai_\w*|p_detail_dyna_\w*|p_ai_(?:anchor|bottom|comment|composer|image|preload|prload|search|share)\w*|p_aigc_\w*|p_sg_page_ai_\w*|p_feed_(?:detail_floating_ai_\w+|ai_\w+|detail_ai_\w+|detail_dyna_bottom_bar_\w+|footer_smart_search\w*|half_cmt_cp_ai_\w+|ruibin_enable_ai_vote)|p_enable_(?:ai_search_\w+|detail_dyna_btn_bar\w*|detail_page_dyna_btn_bar\w*)|p_msg_ai_\w*|p_search_(?:ai_\w+|footer_flota_\w+|result_ai_\w+)|p_searchall_half_zhisou|p_searchvc_add_ai_\w*|p_userinfo_ai\w*|p_video_ai_\w*|p_wbl_ai_\w*|wb_hot_ai_\w*)"\s*:\s*)(true|"true"|"True")/g;
      patched = patched.replace(aiRe, (_, pfx, val) => pfx + (val.charAt(0) === '"' ? '"false"' : "false"));
    }
    if (url.includes("/2/client/get_grayfeature")) {
      patched = patched.replace(/("ab_version"\s*:\s*)(\d+)/, (_, pfx, num) => pfx + String(Number(num) + 12));
    }
    return $done(patched === rawBody ? {} : { body: patched });
  }

  // 3. SDK 开屏广告（兼容尾部附带非标准 "OK" 字符串）
  if (url.includes("/interface/sdk/sdkad.php")) {
    try {
      const s = rawBody.indexOf("{");
      const e = rawBody.lastIndexOf("}");
      if (s < 0 || e <= s) return $done({});
      const o = JSON.parse(rawBody.slice(s, e + 1));
      if (!o || typeof o !== "object" || Array.isArray(o)) return $done({});
      Object.assign(o, {
        needlocation: false, show_push_splash_ad: false,
        background_delay_display_time: 31536000, lastAdShow_delay_display_time: 31536000,
        realtime_ad_video_stall_time: 0, realtime_ad_timeout_duration: 0
      });
      if (Array.isArray(o.ads)) o.ads = [];
      if (o.cached_ad && Array.isArray(o.cached_ad.ads)) o.cached_ad.ads = [];
      return $done({ body: JSON.stringify(o) + (/OK\s*$/.test(rawBody) ? "OK" : "") });
    } catch (_) {
      return $done({});
    }
  }

  // 识别是否为「微博轻享版（原国际版）」请求（兼顾 URL 参数与 POST 请求头 User-Agent: WeiboOverseas / com.weibo.international）
  let reqUA = "";
  let reqLogUid = "";
  const reqHeaders = $request && $request.headers;
  if (reqHeaders && typeof reqHeaders === "object") {
    reqUA = reqHeaders["User-Agent"] || reqHeaders["user-agent"] || "";
    reqLogUid = reqHeaders["X-Log-Uid"] || reqHeaders["x-log-uid"] || "";
    if (!reqUA || !reqLogUid) {
      for (const hk of Object.keys(reqHeaders)) {
        const lk = hk.toLowerCase();
        if (!reqUA && lk === "user-agent") reqUA = reqHeaders[hk] || "";
        else if (!reqLogUid && lk === "x-log-uid") reqLogUid = reqHeaders[hk] || "";
      }
    }
  }
  reqLogUid = String(reqLogUid || "").trim();
  if (/^[1-9]\d{4,}$/.test(reqLogUid)) rememberSelfUid(reqLogUid);
  const isIntl =
    url.includes("c=weicoabroad") ||
    url.includes("Weibo_intl") ||
    url.includes("weibointl.") ||
    /WeiboOverseas|Weibo_intl|Weibo(?:%20|\s)intl|com\.weibo\.international/i.test(String(reqUA));
  if (
    isIntl && (
      (url.includes("/2/statuses/container_detail") && !url.includes("container_detail_")) ||
      url.includes("/2/statuses/extend") ||
      url.includes("/2/statuses/show") ||
      url.includes("/2/statuses/longtext_show_batch") ||
      url.includes("/2/profile/")
    )
  ) {
    return $done({});
  }

  // 点赞接口零损耗快速放行：不含任务领金币/红包弹窗字段时 0ms 原样直通，绝不影响点赞落库与动效
  if (url.includes("/2/like/set_like")) {
    if (!/(?:"(?:task|task_info|external_task|t_token|ug_info|ug_task|redpacket|red_packet|hongbao|float_info|incentive_info)"|"金币"|"领现金")/i.test(rawBody)) {
      return $done({});
    }
  }

  // 用户资料接口前置分流：仅在冷启动自检或读取本人账号时进入续期，查看任何他人主页 0ms 原样直通（零 JSON.parse 开销、绝不改他人会员状态）
  if (url.includes("/2/users/show")) {
    const mUid = url.match(/[?&]uid=(\d+)/);
    const qUid = mUid ? mUid[1] : "";
    const knownSelf = reqLogUid || readSelfUid();
    const isLaunchSelf = /[?&]get_teenager=1(?:&|$)/.test(url);
    if (!isLaunchSelf && ((qUid && knownSelf && qUid !== knownSelf) || (!knownSelf && !rawBody.includes('"email"')))) {
      return $done({});
    }
  }

  let obj;
  try {
    obj = JSON.parse(rawBody);
  } catch (_) {
    return $done({});
  }
  if (!obj || typeof obj !== "object") return $done({});

  const COMMENT_AD_TYPES = new Set(["广告", "廣告", "相关内容", "推荐", "热推", "推薦", "荐读", "相关评论"]);
  const DISCOVER_DROP_CARDS = new Set([19, 22, 118, 206, 217, 247, 249, 261, 291]);
  const TOP4_GRID_IDS = new Set(["100505_-_album", "100505_-_like", "100505_-_watchhistory", "100505_-_draft"]);
  // 仅包含「更多功能」(mecard/revision) 内无法手动关闭的固定推广卡（凡 canEdit==="1" 的用户可自选模块一律保留）
  const PROFILE_NON_REMOVABLE_DROP = new Set([
    "100505_-_labelcard", "100505_-_newusertask", "100505_-_adphoto", "100505_-_advideo",
    "100505_-_hongbao2022", "100505_-_hongrenjie2022", "100505_-_weibonight2023",
    "mine_attent_title", "100505_-_meattent_pic"
  ]);
  const REMIND_JUNK_KEYS = [
    "home_super_group", "supertopic_unread", "RedPackets", "qiandao", "daka", "sign_gift", "jifen",
    "jieqian", "jieqian1", "jieqian2", "jieqian3", "licai", "licai1", "licai2", "licai3",
    "xinyongka1", "xinyongka2", "xinyongka3", "jinrong1", "jinrong2", "jinrong3", "fafacredit",
    "fenqi", "creditcard", "card_coupon", "card_privilegeone", "card_privilegetwo", "lucky_treasure",
    "leguagua", "wccaipiao", "caipiao", "jingcai", "feed_remind_bubble", "thedot_test", "thedot_test02",
    "featured_channel", "hot_channel", "hot_Rankinglist_icon"
  ];
  const MENU_DENY = new Set([
    "creatortypeask", "creator_task", "mblog_menus_avatar_widget", "mblog_menus_card_bg",
    "mblog_menus_custom", "mblog_menus_home", "mblog_menus_novelty", "mblog_menus_open_reward",
    "mblog_menus_popularize", "mblog_menus_promote", "mblog_menus_video_feedback",
    "mblog_menus_video_later", "vip_like_animation"
  ]);
  const DM_JUNK_NAMES = new Set([
    "活动通知", "钱包通知", "热搜简报", "微博智搜", "创作者小助手", "上新通知",
    "微博小秘书", "微博会员小秘书", "微博会员", "微博红包", "种草小星星",
    "闪聊", "绿洲", "微博任务", "微博钱包", "超话小秘书"
  ]);
  const DM_JUNK_UIDS = new Set([
    "1642909335", "4771252927990411", "4773092491265397", "5032082252763255", "7892270010",
    "4773091677573953", "4891891982403966", "5743923782", "2715025067", "5136362277", "6571964646"
  ]);

  const del = (o, keys) => {
    if (o && typeof o === "object") for (const k of keys) delete o[k];
  };
  const delDirty = (o, keys) => {
    let changed = false;
    if (o && typeof o === "object") {
      for (const k of keys) {
        if (k in o) {
          delete o[k];
          changed = true;
        }
      }
    }
    return changed;
  };
  // v26：微博分享信息里的红包字段（rp_alert_scheme 指向小程序 da2y4wmxgh 的 sharePopup「领钱」弹窗），点赞后 App 照它弹窗；凡出现一律清空
  const RP_KEYS = ["rp_alert_scheme", "rp_share_tip", "rp_passcode"];
  const scrubRp = (o, depth) => {
    if (!o || typeof o !== "object" || depth > 40) return;
    if (Array.isArray(o)) {
      for (const x of o) scrubRp(x, depth + 1);
      return;
    }
    for (const k in o) {
      const v = o[k];
      if (RP_KEYS.includes(k)) o[k] = "";
      else if (v && typeof v === "object") scrubRp(v, depth + 1);
    }
  };
  const finish = () => {
    if (rawBody.includes("rp_alert_scheme") || rawBody.includes("rp_passcode")) scrubRp(obj, 0);
    $done({ body: JSON.stringify(obj) });
  };

  // v21：消息页「动态」里官方号推的领奖励 / 领红包通知（如「微博任务」：你完成了一项任务，快去领取奖励）
  const TASK_MSG_UIDS = new Set(["6336710565"]);
  const TASK_MSG_TITLE_RE = /完成了?(?:一项|\d+项)?任务|领取奖励|领(?:取)?红包|领现金|抽红包|赢红包|红包到账|任务中心/;
  const isTaskMsg = (msg) => {
    const card = msg && msg.msg_card;
    const title = card && card.title;
    if (!title || typeof title !== "object") return false;
    const mu = title.main_user || {};
    if (TASK_MSG_UIDS.has(String(mu.idstr || mu.id || ""))) return true;
    return TASK_MSG_TITLE_RE.test(String(title.text || ""));
  };

  // v21：任务中心签到页弹窗（字段名取自任务中心网页代码），只删弹窗，签到、任务、积分与提现数据全部保留
  const TASK_CARD_RE = /(?:^|_)renwu(?:$|[^a-z])/;
  const TASK_CENTER_LAYERS = [
    "activityLayer", "business_layer", "newback_popup", "newback_layer", "newback_redpacket_layer",
    "channel_redpacket_layer", "windfall_layer", "guest_withdraw_layer"
  ];

  try {
    // v25：「我 → 更多功能」里删掉「任务中心」卡片（已开启 / 未开启两栏都删）
    if (/^https?:\/\/m\.weibo\.cn\/c\/mecard\/cardv3/.test(url)) {
      const isTaskCard = (c) => {
        if (!c || typeof c !== "object") return false;
        const id = String(c.itemId || c.cardid || (c.config && c.config.card_id) || "");
        return TASK_CARD_RE.test(id) || c.name === "任务中心";
      };
      if (obj.data && typeof obj.data === "object") {
        for (const k of Object.keys(obj.data)) if (Array.isArray(obj.data[k])) obj.data[k] = obj.data[k].filter((c) => !isTaskCard(c));
      }
      if (obj.debug && typeof obj.debug === "object") {
        if (obj.debug.config && typeof obj.debug.config === "object") for (const k of Object.keys(obj.debug.config)) if (TASK_CARD_RE.test(k)) delete obj.debug.config[k];
        if (Array.isArray(obj.debug.closed)) obj.debug.closed = obj.debug.closed.filter((x) => !TASK_CARD_RE.test(String(x)));
      }
      return finish();
    }

    if (/^https?:\/\/m\.weibo\.cn\/c\/checkin\/ug\/v2\/signin\/signin/.test(url)) {
      if (obj.data && typeof obj.data === "object" && !Array.isArray(obj.data)) del(obj.data, TASK_CENTER_LAYERS);
      return finish();
    }

    // 4. 开屏预载清理
    if (url.includes("/ad/preload") || url.includes("/wbapplua/wbpullad.lua") || url.includes("/preload/get_ad")) {
      if (Array.isArray(obj.ads)) obj.ads = [];
      if (obj.ads && Array.isArray(obj.ads.creatives)) obj.ads.creatives = [];
      if (obj.cached_ad && Array.isArray(obj.cached_ad.ads)) obj.cached_ad.ads = [];
      obj.last_ad_show_interval = 31536000;
      if ("background_interval" in obj) obj.background_interval = 31536000;
      if ("realtime_api_timeout" in obj) obj.realtime_api_timeout = 0;
      if ("realtime_video_stall_time" in obj) obj.realtime_video_stall_time = 0;
      if ("foreground_req_preload" in obj) obj.foreground_req_preload = 0;
      return finish();
    }

    // 5. 私信长连接入口配置（去消息页左上角发现群、福袋与 AI 机器人）
    if (url.includes("dp.im.weibo.cn/entrance")) {
      // v27：动态清空全部推送网关字段（gw / kylin_gw / quic_gw 等），完整保留私信用的 ps / platform_ps / quic_ps
      for (const k of Object.keys(obj)) {
        if (/(?:^|_)gw$/i.test(k) && Array.isArray(obj[k])) obj[k] = [];
      }
      if (args.clean_message) {
        obj.enable_lucky_bag = 0;
        del(obj.ext, ["discovery_group_scheme", "goldfans_scheme", "goldfans_icon_url"]);
        if (obj.multilingualism) obj.multilingualism.discovery_group_label = "";
      }
      if (args.clean_ai) {
        obj.chatbot_ids = [];
        obj.chatbot = {};
      }
      return finish();
    }

    // 6. 微博轻享版 portal.php 全接口处理（未知只读接口零拷贝放行）
    if (url.includes("weibointl.api.weibo.") && url.includes("/portal.php")) {
      const modified = handleWeiboIntlPortal(url, obj);
      return modified === false ? $done({}) : finish();
    }

    // 7. 桌面图标/个性挂件/底栏皮肤解锁与客户端来源推广条清理
    if (url.includes("/aj/appicon/")) {
      if (obj.data && typeof obj.data === "object") {
        if (Array.isArray(obj.data.list)) {
          for (const item of obj.data.list) {
            if (item && typeof item === "object") item.cardType = 2;
          }
        }
        if (Array.isArray(obj.data.expire)) obj.data.expire = [];
      }
      return finish();
    }
    if (url.includes("/aj/iconstyle/")) {
      if (obj.data && typeof obj.data === "object") {
        if (Array.isArray(obj.data.list)) {
          for (const item of obj.data.list) {
            if (item && typeof item === "object") item.have = true;
          }
        }
        if (Array.isArray(obj.data.expire)) obj.data.expire = [];
      }
      return finish();
    }
    if (url.includes("/!/client/light_skin")) {
      if (obj.data && typeof obj.data === "object") obj.data.canUse = 1;
      return finish();
    }
    if (url.includes("/2/client/skin")) {
      obj.mbtype = 12;
      obj.mbrank = 7;
      if (Array.isArray(obj.list)) {
        for (const s of obj.list) {
          if (s && typeof s === "object" && "isvip" in s) s.isvip = 0;
        }
      }
      return finish();
    }
    if (url.includes("/littleskin/preview")) {
      if (obj.data && obj.data.skin_info) obj.data.skin_info.status = 1;
      return finish();
    }
    if (url.includes("/2/device/get")) {
      if (Array.isArray(obj.cards)) obj.cards = [];
      return finish();
    }

    // 8. 登录、本人冷启动资料自检、启动中断配置、全局激活与红点（保活双端个性桌面图标）
    const applySelfVipUser = (u) => {
      if (!u || typeof u !== "object") return;
      Object.assign(u, {
        mbtype: 12, mbrank: 7, member_type: 1, svip: 1, vvip: 1,
        mb_expire_time: SAFE_VIP_EXPIRE
      });
      del(u, ["icons", "avatargj_id", "avatar_extend_info", "cardid"]);
    };
    if (url.includes("/2/account/login")) {
      const loginUid = String(obj.uid || (obj.user && (obj.user.idstr || obj.user.id)) || "");
      if (loginUid) rememberSelfUid(loginUid);
      if (obj.user && typeof obj.user === "object") applySelfVipUser(obj.user);
      obj.interceptad_type = "";
      return finish();
    }
    if (url.includes("/2/users/show")) {
      const objUid = String(obj.idstr || obj.id || "");
      const knownSelf = reqLogUid || readSelfUid();
      const isSelf =
        (objUid && knownSelf && objUid === knownSelf) ||
        /[?&]get_teenager=1(?:&|$)/.test(url) ||
        Object.prototype.hasOwnProperty.call(obj, "email");
      if (!isSelf) return $done({});
      if (objUid) rememberSelfUid(objUid);
      applySelfVipUser(obj);
      return finish();
    }

    if (url.includes("/2/client/interrupt")) {
      // v23：不再改首页默认页，按官方原样放行
      return $done({});
    }

    if (url.includes("/2/push/active")) {
      if (obj.tabbar && Array.isArray(obj.tabbar.uids) && obj.tabbar.uids[0]) rememberSelfUid(obj.tabbar.uids[0]);
      del(obj, [
        "compose_add_guide", "floating_windows_force_show", "interceptad", "interceptad_cardlist",
        "loginconfig", "profile_lotties", "ug_red_paper", "weibo_pic_banner", "pic_viewer_banner",
        "surprise_config", "appointment_info", "vchannel_benefits", "free_traffic_config",
        "evaluation_composer_data", "recom_interest_content"
      ]);
      Object.assign(obj, {
        home_function: 0, sg_show_type: false, home_leftbar_icon: "",
        navigate_extend: { navigate_type: 0, navigate_scheme: "" },
        disable_floating_window: "1", floating_window_for_live_streaming: false,
        floating_window_show_interval: 31536000, floating_windows: [],
        feed_bubbles: { is_show: "0", show_times: [] }, video_edit_button_list: [],
        check_clipboard_switch: 0, open_check_passcode: "0", passcode_rules: [],
        forbid_open_spotlight: 1,
        feed_redpacket: {
          type: "0", icon: "", icon_reverse: "", pre_icon: "", pre_icon_reverse: "", finish_icon: "",
          scheme: "", pre_scheme: "", guide: "", ext: "",
          interval: "31536000", starttime: "2208960000", endtime: "2209046399"
        }
      });
      if (obj.refresh_config) delete obj.refresh_config.groups_interval;
      obj.hot_group_update_time_interval = "525600";
      obj.sys_channel = 0;
      if (obj.video_config && typeof obj.video_config === "object") {
        obj.video_config.red_packet = { enable: "0" };
      }
      del(obj, ["checkin_popup", "video_redpacket", "task_popup"]);
      del(obj, ["hot_channel", "operate_channel", "force_channel"]);
      if (typeof obj.abtest_version_number === "number") obj.abtest_version_number += 12;
      if (typeof obj.abserver_version === "string" && obj.abserver_version && !obj.abserver_version.endsWith("_wp12")) {
        obj.abserver_version = obj.abserver_version.replace(/_wp\d+$/, "") + "_wp12";
      }
      if (args.clean_ai) obj.ai_preload_config = {};
      if (args.clean_message) delete obj.groupscheme;
      if (obj.remind_list && Array.isArray(obj.remind_list.cards)) {
        obj.remind_list.cards = obj.remind_list.cards.filter((c) => {
          if (!c || c.id === "supertopic_unread") return false;
          if (args.clean_message && c.id === "message") c.childnode = [];
          if (c.id === "public_function_entrance" && Array.isArray(c.childnode)) {
            c.childnode = c.childnode.filter((sub) => sub && sub.id !== "home_super_group");
          }
          return true;
        });
      }
      if (obj.video_config) obj.video_config.red_packet = { enable: "0" };
      return finish();
    }

    if (url.includes("/2/remind/unread_count")) {
      obj.featured_channel = 0;
      obj.is_show_hot_dot = 0;
      obj.status_hot = 0;
      obj.status_hot_home = 0;
      if (obj.ext) for (const k of REMIND_JUNK_KEYS) if (k in obj.ext) obj.ext[k] = 0;
      if (obj.ext_new) {
        for (const k of REMIND_JUNK_KEYS) {
          if (obj.ext_new[k] && typeof obj.ext_new[k] === "object") obj.ext_new[k] = { count: 0 };
        }
      }
      return finish();
    }

    if (url.includes("/2/like/set_like")) {
      del(obj, [
        "task", "task_info", "external_task", "ug_info", "ug_task", "ug_red_paper",
        "redpacket", "red_packet", "hongbao", "reward_info", "float_info",
        "toast", "popup", "dialog", "alert", "incentive_info"
      ]);
      if (obj.status && typeof obj.status === "object") cleanMblog(obj.status);
      return finish();
    }

    if (url.includes("/2/checkin/")) {
      obj.status = 40000;
      obj.show = 0;
      obj.show_time = 0;
      obj.msg = "";
      obj.data = {};
      del(obj, ["popup", "popup_new", "popup_202512", "button", "reward", "task"]);
      return finish();
    }

    if (url.includes("/2/client/publisher_list")) {
      const keepNames = new Set(["写微博", "图片", "相册", "视频", "拍摄", "图片/视频", "长文", "文章", "头条文章"]);
      const allowedIds = new Set();
      if (Array.isArray(obj.elements)) {
        obj.elements = obj.elements.filter((el) => {
          if (!el || !keepNames.has(el.app_name) || String(el.scheme || "").includes("content=#")) return false;
          if (el.id) allowedIds.add(String(el.id));
          return true;
        });
      }
      if (obj.config && allowedIds.size > 0) {
        for (const cfg of Object.values(obj.config)) {
          if (cfg && Array.isArray(cfg.element_ids)) {
            cfg.element_ids = cfg.element_ids.filter((id) => allowedIds.has(String(id)));
          }
        }
      }
      obj.tips = [];
      return finish();
    }

    if (url.includes("/2/video/remind_info")) {
      Object.assign(obj, { bubble_dismiss_time: 0, exist_remind: false, image_dismiss_time: 0, image: "", tips: "" });
      return finish();
    }

    // 9. 首页顶栏标签、关注流分组与双端「推荐」子频道强力锁定（阻断微博大赏/精选等官方推送频道插入）
    // 注意：轻享版（isIntl）必须保留 allgroups/v2 的完整 [homeFeed, homeHot] 双栏结构，由 open_app 的 vip_lite_index_recommand=0 原生隐藏推荐，否则轻享版 7.2.9 会卡在灰色「关注」空白页。
    if (url.includes("/2/groups/allgroups")) {
      const lockedHotTitles = parseLockedHotChannels(args.lock_hot_channels);
      if (url.includes("/allgroups/v")) {
        if (Array.isArray(obj.pageDatas)) {
          obj.pageDatas = obj.pageDatas.filter((item) => {
            if (!item || item.pageDataType === "homeExtend") return false;
            const isHomeHot = item.pageDataType === "homeHot" || item.pageId === "homeHot";
            if (!isIntl && args.hide_home_hot && isHomeHot) {
              return false;
            }
            if (isHomeHot) {
              del(item, ["operateCategory", "insertDatas", "recommendCategory", "guide", "bubble", "tips"]);
              if (item.myCategory && Array.isArray(item.myCategory.pageDatas)) {
                const optDatas = (item.optionCategory && Array.isArray(item.optionCategory.pageDatas))
                  ? item.optionCategory.pageDatas
                  : [];
                item.myCategory.pageDatas = lockHotChannelArray(
                  item.myCategory.pageDatas,
                  optDatas,
                  lockedHotTitles,
                  isIntl,
                  true
                );
              }
            }
            return true;
          });
        }
      } else {
        let v1Changed = false;
        if (Array.isArray(obj.groups)) {
          let myHotGrp = null;
          let optHotGrp = null;
          for (const grp of obj.groups) {
            if (!grp) continue;
            if (grp.title === "我的频道" && Array.isArray(grp.group)) {
              myHotGrp = grp;
            } else if ((grp.title === "频道推荐" || grp.title === "全部频道") && Array.isArray(grp.group)) {
              optHotGrp = grp;
            }
          }
          if (myHotGrp) {
            const origHotLen = myHotGrp.group.length;
            const nextHot = lockHotChannelArray(
              myHotGrp.group,
              optHotGrp ? optHotGrp.group : [],
              lockedHotTitles,
              isIntl,
              false
            );
            if (lockedHotTitles.length > 0 || nextHot.length !== origHotLen) {
              myHotGrp.group = nextHot;
              v1Changed = true;
            }
          }
        }
        if (isIntl && !v1Changed) return $done({});
      }
      return finish();
    }

    // 10. 主版长文展开、帖子详情、视频半屏评论区（去除左下角 detail_dynamic AI 智搜圆钮）与评论流
    if (url.includes("/2/statuses/longtext_show_batch")) {
      if (obj.longtexts && Array.isArray(obj.longtexts.data)) {
        for (const lt of obj.longtexts.data) cleanMblog(lt);
      }
      return finish();
    }

    if (
      (url.includes("/2/statuses/container_detail") && !url.includes("container_detail_")) ||
      url.includes("/2/video/comment_half_screen")
    ) {
      if (obj.pageHeader && obj.pageHeader.data && Array.isArray(obj.pageHeader.data.items)) {
        obj.pageHeader.data.items = obj.pageHeader.data.items.filter(
          (i) => i && ((i.category === "detail" && i.type === "status") || (i.category === "cell" && i.type === "span"))
        );
      }
      if (args.clean_ai) {
        del(obj, ["bottom_bar_dyna", "ai_search_config"]);
        // 核心：视频半屏评论区与帖子详情 pageFooter 从 detail_dynamic 降级为 detail_default，直接消除左下角 AI 智搜悬浮圆钮
        if (obj.pageFooter && obj.pageFooter.type === "detail_dynamic") {
          obj.pageFooter.type = "detail_default";
        }
        if (obj.pageTitle) {
          if (obj.pageTitle.data) delete obj.pageTitle.data.hot_search_words;
          if (obj.pageTitle.type === "video_detail_hotwords") {
            obj.pageTitle.type = "detail_default";
            obj.pageTitle.data = {};
          }
        }
      }
      if (obj.detailInfo) {
        if (obj.detailInfo.status) cleanMblog(obj.detailInfo.status);
        if (obj.detailInfo.extend) cleanDetailExtend(obj.detailInfo.extend);
      }
      if (obj.loadedInfo && obj.loadedInfo.serviceMap && obj.loadedInfo.serviceMap.shareData) {
        Object.assign(obj.loadedInfo.serviceMap.shareData, { rp_share_tip: "", rp_alert_scheme: "", rp_passcode: "" });
      }
      del(obj, ["popup", "popup_new", "popup_202512", "redpacket", "red_packet", "hongbao", "reward_info", "task", "task_info"]);
      return finish();
    }

    if (url.includes("/2/statuses/extend")) {
      cleanDetailExtend(obj);
      return finish();
    }

    if (url.includes("/2/statuses/show")) {
      cleanMblog(obj);
      if (obj.text && typeof obj.text === "object") cleanMblog(obj.text);
      delete obj.reward_info;
      return finish();
    }

    if (url.includes("/2/statuses/container_detail_comment") || url.includes("/2/statuses/container_detail_mix")) {
      delete obj.tip_msg;
      if (obj.pageHeader && obj.pageHeader.data && Array.isArray(obj.pageHeader.data.items)) {
        obj.pageHeader.data.items = obj.pageHeader.data.items.filter((i) => i && i.category === "detail");
      }
      if (Array.isArray(obj.items)) {
        obj.items = obj.items.filter((item) => {
          if (!item || item.type === "trend" || item.commentAdType || item.type === "comment_header_tip") return false;
          if (item.category === "card" || item.category === "wboxcard" || item.category === "group") return false;
          const d = item.data;
          if (d) {
            if (!shouldKeepComment(d) || COMMENT_AD_TYPES.has(d.adType || "") || d.card_type === 6 || d.card_type === 236) return false;
            if (!isIntl) cleanCommentItem(d);
          }
          return true;
        });
      }
      return finish();
    }

    if (url.includes("/2/statuses/container_detail_forward")) {
      if (Array.isArray(obj.items)) {
        obj.items = obj.items.filter((item) => item && item.type === "forward" && !isAd(item.data));
        if (!isIntl) for (const item of obj.items) if (item.data) cleanMblog(item.data);
      }
      return finish();
    }

    if (url.includes("/2/comments/build_comments") || url.includes("/2/comments/mix_comments")) {
      let changed = !isIntl;
      if (Array.isArray(obj.datas)) {
        const origLen = obj.datas.length;
        obj.datas = obj.datas.filter((item) => {
          if (!item || COMMENT_AD_TYPES.has(item.adType || "") || item.type === 6 || item.type === 15 || item.type === 41) return false;
          const d = item.data;
          if (d && d.ad_from_comment) return false;
          if (!shouldKeepComment(d)) return false;
          if (!isIntl) cleanCommentItem(d);
          return true;
        });
        if (obj.datas.length !== origLen) changed = true;
      }
      if (Array.isArray(obj.root_comments)) {
        const origLen = obj.root_comments.length;
        obj.root_comments = obj.root_comments.filter((item) => {
          if (!shouldKeepComment(item)) return false;
          if (!isIntl) cleanCommentItem(item);
          return true;
        });
        if (obj.root_comments.length !== origLen) changed = true;
      }
      if (!isIntl) {
        if (Array.isArray(obj.comments)) for (const item of obj.comments) cleanCommentItem(item);
        if (obj.rootComment) cleanCommentItem(obj.rootComment);
        if (obj.status) cleanMblog(obj.status);
      }
      if (isIntl && !changed) return $done({});
      return finish();
    }

    if (url.includes("/2/statuses/repost_timeline")) {
      for (const k of ["reposts", "hot_reposts"]) {
        if (Array.isArray(obj[k])) obj[k] = filterFeedArray(obj[k]);
      }
      return finish();
    }

    // 11. 超话流、热门推荐流与关注流（轻享版仅去广告，不修改博文内部结构）
    if (url.includes("/2/statuses/container_timeline_topicpage")) {
      if (Array.isArray(obj.items)) obj.items = filterFeedArray(obj.items);
      return finish();
    }

    if (url.includes("/2/statuses/unread_topic_timeline")) {
      if (Array.isArray(obj.cards)) {
        obj.cards = obj.cards.filter((c) => {
          if (!c) return false;
          if (c.mblog) {
            if (shouldDropMblog(c.mblog)) return false;
            if (!isIntl) cleanMblog(c.mblog);
            return true;
          }
          if (c.itemid === "bottom_mix_activity" || (c.top && c.top.title === "正在活跃") || (c.card_type === 200 && c.group)) return false;
          if (Array.isArray(c.card_group) && c.card_group.length > 0) {
            const firstId = String((c.card_group[0] && c.card_group[0].itemid) || "");
            if (["guess_like_title", "cats_top_title", "chaohua_home_readpost_samecity_title"].includes(firstId)) return false;
            c.card_group = c.card_group.filter((n) => n && !["chaohua_discovery_banner_1", "bottom_mix_activity"].includes(String(n.itemid || "")));
          }
          return true;
        });
      }
      return finish();
    }

    if (url.includes("/2/statuses/container_timeline_topic")) {
      if (obj.loadedInfo) delete obj.loadedInfo.headers;
      if (obj.header && obj.header.data) delete obj.header.data.follow_guide_info;
      if (Array.isArray(obj.items)) {
        obj.items = obj.items.filter((item) => {
          if (!item || shouldDropMblog(item.data)) return false;
          if (item.category === "feed" && item.data && !isIntl) cleanMblog(item.data);
          if (item.category === "group" && Array.isArray(item.items)) {
            item.items = item.items.filter((sub) => {
              const sd = (sub && sub.data) || {};
              const sid = String(sd.itemid || "");
              const aid = String((sub && sub.itemExt && sub.itemExt.anchorId) || "");
              if (shouldDropMblog(sd) || sid.includes("banner") || aid === "chaohua_discovery_banner_1") return false;
              if (sub.category === "feed" && !isIntl) cleanMblog(sd);
              return true;
            });
            return item.items.length > 0;
          }
          return true;
        });
      }
      return finish();
    }

    if (url.includes("/2/!/huati/discovery_home_bottom_channels")) {
      delete obj.button_configs;
      return finish();
    }

    if (
      url.includes("/2/statuses/container_timeline_hot") ||
      url.includes("/2/statuses/unread_hot_timeline") ||
      url.includes("statuses_unread_hot_timeline")
    ) {
      let changed = stripTimelineEnvelope(obj, false);
      if (Array.isArray(obj.items)) {
        const origLen = obj.items.length;
        obj.items = obj.items.filter((item) => {
          if (!item || item.category !== "feed") return false;
          const src = item.data || item.status;
          if (!src || shouldDropMblog(src)) return false;
          const tText = src.title && src.title.text;
          if (typeof tText === "string" && /(?:的人也关注|你可能感兴趣|热推)/.test(tText)) return false;
          if (!isIntl) cleanMblog(src);
          return true;
        });
        if (obj.items.length !== origLen || !isIntl) changed = true;
      }
      if (isIntl && !changed) return $done({});
      return finish();
    }

    if (
      url.includes("/2/statuses/container_timeline") ||
      url.includes("/2/statuses/unread_friends_timeline") ||
      url.includes("/2/statuses/friends/timeline") ||
      url.includes("/2/statuses/friends_timeline") ||
      url.includes("/2/groups/timeline") ||
      /\/2\/\w{5}\/timeline/.test(url)
    ) {
      let changed = stripTimelineEnvelope(obj, !isIntl);
      if (Array.isArray(obj.items)) {
        const origLen = obj.items.length;
        const out = [];
        for (const item of obj.items) {
          if (!item || isJunkFollowGroup(item)) continue;
          if (item.category === "feed") {
            const src = item.data || item.status;
            if (!src || shouldDropMblog(src)) continue;
            if (src.title && typeof src.title.text === "string" && /(?:为你推荐|热推)/.test(src.title.text)) continue;
            if (!isIntl && src.user && src.user.following === false && !src.retweeted_status) continue;
            if (!isIntl) cleanMblog(src);
            out.push(item);
          } else if (item.category === "feedBiz") {
            out.push(item);
          } else if (item.category === "group" && Array.isArray(item.items)) {
            const subOrigLen = item.items.length;
            item.items = item.items.filter((sub) => {
              if (!sub || sub.category !== "feed") return false;
              const sd = sub.data || sub.status;
              if (!sd || shouldDropMblog(sd)) return false;
              if (!isIntl) cleanMblog(sd);
              return true;
            });
            if (item.items.length !== subOrigLen) changed = true;
            if (item.items.length > 0) out.push(item);
          }
        }
        if (out.length !== origLen || !isIntl) changed = true;
        obj.items = out;
      }
      if (isIntl && !changed) return $done({});
      return finish();
    }

    // 12. 搜索与发现页
    if (url.includes("/2/search/finder")) {
      del(obj, ["insert_data", "push_card"]);
      if (obj.header) {
        delete obj.header.insert_data;
        if (obj.header.data) {
          cleanDiscoverHeaderInfo(obj.header.data.loadedInfo);
          if (Array.isArray(obj.header.data.items)) obj.header.data.items = filterDiscoverItems(obj.header.data.items);
        }
      }
      if (obj.channelInfo && Array.isArray(obj.channelInfo.channels)) {
        obj.channelInfo.channels = obj.channelInfo.channels.filter(
          (ch) => ch && ch.key !== "star_product_channel" && ch.title !== "星品"
        );
        for (const ch of obj.channelInfo.channels) {
          if (ch.params && typeof ch.params === "object") {
            Object.assign(ch.params, {
              hotSearchPushCard: 0, squaretab_advideo_enable: 0, channel_bigday: 0,
              is_bigday_info: 0, square_bigday_enable: 0, square_new_bigday_enable: 0
            });
          }
          if (ch.titleInfo && ch.titleInfo.style) delete ch.titleInfo.style.iconUrl;
          if (ch.payload) {
            cleanDiscoverHeaderInfo(ch.payload.loadedInfo);
            if (ch.payload.moreInfo && ch.payload.moreInfo.params) ch.payload.moreInfo.params.hot_feed_push = 0;
            if (Array.isArray(ch.payload.items)) ch.payload.items = filterDiscoverItems(ch.payload.items);
          }
        }
      }
      return finish();
    }

    if (url.includes("/2/search/container_discover") || url.includes("/2/search/container_timeline")) {
      cleanDiscoverHeaderInfo(obj.loadedInfo);
      if (obj.moreInfo && obj.moreInfo.params) obj.moreInfo.params.hot_feed_push = 0;
      if (obj.header && obj.header.data && Array.isArray(obj.header.data.items)) {
        obj.header.data.items = filterDiscoverItems(obj.header.data.items);
      }
      if (Array.isArray(obj.items)) obj.items = filterDiscoverItems(obj.items);
      return finish();
    }

    if (url.includes("/2/searchall")) {
      if (obj.header && obj.header.data) del(obj.header.data, ["bg_img", "background_scheme", "background_url"]);
      if (obj.loadedInfo && obj.loadedInfo.serviceMap) delete obj.loadedInfo.serviceMap.layer;
      if (obj.footer && obj.footer.data) {
        del(obj.footer.data, ["bg_lottie", "bg_lottie_dark", "discuss_avatars"]);
        if (Array.isArray(obj.footer.data.menus) && args.clean_ai) {
          obj.footer.data.menus = obj.footer.data.menus.filter(
            (m) => m && !/\d+_ai\./.test(m.pic || "") && m.button_style !== "search_expand"
          );
        }
      }
      if (Array.isArray(obj.cards)) cleanCardlistAdOnly(obj);
      if (Array.isArray(obj.items)) obj.items = filterDiscoverItems(obj.items);
      return finish();
    }

    if (url.includes("/2/flowlist")) {
      if (safeDecode(url).includes("heroProduct")) {
        obj.items = [];
      } else if (Array.isArray(obj.items)) {
        obj.items = filterDiscoverItems(obj.items);
      }
      return finish();
    }

    if (url.includes("/2/flowpage") || url.includes("/2/0flowpage") || url.includes("/cardlist") || url.includes("/2/page")) {
      cleanCardlistAdOnly(obj);
      if (Array.isArray(obj.items)) obj.items = filterDiscoverItems(obj.items);
      return finish();
    }

    if (url.includes("/2/container/asyn") || url.includes("/2/container/get_item")) {
      if (obj.card_type_name === "超话里的好友" || /infeed_may_interest_in|infeed_friends_recommend/.test(obj.itemid || "")) {
        obj.card_group = [];
      }
      if (Array.isArray(obj.items)) {
        obj.items = obj.items.filter((item) => {
          if (!item || item.itemId === null || /infeed_may_interest_in/.test(item.itemId || "") || shouldDropMblog(item.data)) return false;
          if (item.data && !isIntl) cleanMblog(item.data);
          return true;
        });
      }
      return finish();
    }

    // 13. 视频频道、视频流与详情顶栏
    if (url.includes("/2/video/home_channels")) {
      if (obj.loadedInfo) delete obj.loadedInfo.redPacketInfo;
      if (obj.pageTitle && obj.pageTitle.data && obj.pageTitle.data.infos) {
        for (const entry of Object.values(obj.pageTitle.data.infos)) {
          if (entry && Array.isArray(entry.button_configs_right)) {
            entry.button_configs_right = entry.button_configs_right.filter(
              (btn) => btn && btn.mold !== 10 && !String(btn.scheme || "").includes("videoHome")
            );
          }
        }
      }
      if (obj.channelInfo && Array.isArray(obj.channelInfo.channels)) {
        obj.channelInfo.channels = obj.channelInfo.channels.filter(
          (c) => c && !String(c.apiPath || "").includes("podcast") && c.title !== "短剧"
        );
      }
      return finish();
    }

    if (url.includes("/2/video/detail_frame")) {
      if (obj.loadedInfo) del(obj.loadedInfo, ["redPacketInfo", "task_info", "reward_info", "popup"]);
      del(obj, ["redPacketInfo", "redpacket", "red_packet", "hongbao", "task", "task_info", "reward_info", "popup", "popup_new", "popup_202512", "float_info", "incentive_info"]);
      if (obj.pageTitle && obj.pageTitle.data && Array.isArray(obj.pageTitle.data.rightButtons)) {
        obj.pageTitle.data.rightButtons = obj.pageTitle.data.rightButtons.filter(
          (btn) => btn && btn.mold !== 10 && !String(btn.scheme || "").includes("videoHome")
        );
      }
      return finish();
    }

    if (
      url.includes("/2/video/flow_video_list") ||
      url.includes("/2/video/flow_stream") ||
      url.includes("/2/video/full_screen_stream") ||
      url.includes("/2/video/tiny_stream_mid_detail") ||
      url.includes("/2/video/community_tab") ||
      url.includes("/2/video/tiny_stream_video_list") ||
      url.includes("/2/statuses/video_mixtimeline")
    ) {
      if (obj.loadedInfo) del(obj.loadedInfo, ["headers", "redPacketInfo", "task_info", "reward_info", "popup"]);
      del(obj, ["redPacketInfo", "redpacket", "red_packet", "hongbao", "task", "task_info", "reward_info", "popup", "popup_new", "popup_202512", "float_info", "incentive_info"]);
      if (Array.isArray(obj.items)) obj.items = filterFeedArray(obj.items);
      if (Array.isArray(obj.statuses)) obj.statuses = filterFeedArray(obj.statuses);
      if (Array.isArray(obj.cards)) cleanCardlistAdOnly(obj);
      return finish();
    }

    // 14. 「我」页面与个人主页（只去不可关推广，完全尊重用户在「更多功能」内的开关选择）
    if (url.includes("/2/profile/me")) {
      handleProfileMe(obj);
      return finish();
    }

    if (url.includes("/2/profile/userinfo")) {
      if (obj.header && obj.header.data && obj.header.data.userInfo) delete obj.header.data.userInfo.avatar_extend_info;
      if (obj.profileSkin) delete obj.profileSkin.data;
      if (obj.footer && obj.footer.data) cleanToolbarMenus(obj.footer.data.toolbar_menus_new);
      return finish();
    }

    if (url.includes("/2/profile/container_timeline")) {
      if (obj.loadedInfo) del(obj.loadedInfo, ["follow_guide_info", "headers"]);
      if (Array.isArray(obj.items)) {
        const out = [];
        for (const item of obj.items) {
          if (!item) continue;
          if (item.category === "group") {
            if ((item.itemId || "").includes("INTEREST_PEOPLE") || item.profile_type_id === "weibo_cardpics") continue;
            if (item.items && item.items[0] && item.items[0].data && item.items[0].data.desc === "可能感兴趣的人") continue;
            if (Array.isArray(item.items)) {
              item.items = item.items.filter((sub) => {
                if (!sub) return false;
                if (sub.category === "feed") {
                  if (shouldDropMblog(sub.data)) return false;
                  if (!isIntl) cleanMblog(sub.data);
                }
                return true;
              });
            }
            out.push(item);
          } else if (item.category === "feed") {
            if (shouldDropMblog(item.data)) continue;
            if (!isIntl) cleanMblog(item.data);
            out.push(item);
          } else {
            out.push(item);
          }
        }
        obj.items = out;
      }
      return finish();
    }

    if (url.includes("/2/profile/statuses/tab")) {
      cleanCardlistAdOnly(obj);
      return finish();
    }

    if (url.includes("/2/profile/dealatt") || url.includes("/2/friendships/")) {
      if (Array.isArray(obj.cards)) obj.cards = [];
      cleanToolbarMenus(obj.toolbar_menus_new);
      return finish();
    }

    // 15. 消息私信与动态页（补齐「微博小秘书」过滤）
    if (url.includes("/2/direct_messages/user_list")) {
      if (args.clean_message) obj.show_clear_trash_button = 0;
      if (Array.isArray(obj.user_list)) {
        obj.user_list = obj.user_list.filter((entry) => {
          const usr = entry && entry.user;
          if (!usr) return true;
          const name = String(usr.name || usr.screen_name || "");
          const uid = String(usr.idstr || usr.id || "");
          if (args.clean_message) return !DM_JUNK_NAMES.has(name) && !DM_JUNK_UIDS.has(uid);
          return name !== "活动通知" && name !== "闪聊";
        });
      }
      return finish();
    }

    if (url.includes("/2/messageflow/notice")) {
      if (Array.isArray(obj.messages)) {
        obj.messages = obj.messages.filter((msg) => msg && !(msg.msg_card && msg.msg_card.ad_tag) && !isTaskMsg(msg));
      }
      return finish();
    }
  } catch (_) {
    return $done({});
  }

  return finish();

  function handleProfileMe(root) {
    if (root.mineinfo && root.mineinfo.uid) rememberSelfUid(root.mineinfo.uid);
    delete root.vipHeaderBgImage;
    if (!Array.isArray(root.items)) return;

    const gridLimit = Number(args.profile_grid) === 4 ? 4 : 8;
    const cleanProfile = Boolean(args.clean_profile);
    const out = [];

    for (const item of root.items) {
      if (!item) continue;
      const iid = String(item.itemId || "");
      const dt = item.data || {};
      const canEdit = String(item.canEdit || "");

      if (iid === "profileme_mine") {
        del(item.header, cleanProfile ? ["vipView", "vipCenter", "vipIcon", "social_status"] : ["vipView", "vipCenter", "vipIcon"]);
        if (Array.isArray(item.items)) {
          for (const d of item.items) {
            const m0 = d && d.itemId === "mainnums_friends" && d.click && Array.isArray(d.click.modules) && d.click.modules[0];
            if (m0 && typeof m0.scheme === "string") {
              m0.scheme = m0.scheme.replace("231093_-_selfrecomm", "231093_-_selffollowed");
            }
          }
        }
        out.push(item);
        continue;
      }

      if (iid === "100505_-_top8") {
        if (Array.isArray(item.items)) {
          if (gridLimit === 4) item.items = item.items.filter((sub) => sub && TOP4_GRID_IDS.has(sub.itemId));
          if (cleanProfile) for (const sub of item.items) if (sub && sub.dot) delete sub.dot;
        }
        out.push(item);
        continue;
      }

      // 广告横幅任何模式下均去除
      if (/^100505_-_ad/.test(iid)) continue;
      // v25：任务中心卡片（「更多功能」里打开过的话会出现在「我」页）一律去除
      if (TASK_CARD_RE.test(iid)) continue;

      if (!cleanProfile) {
        out.push(item);
        continue;
      }

      // 仅去除「更多功能」(mecard/revision) 内无法关闭的固定推广位（如 card_type:236 每日签到/做任务排、新人任务、为你推荐等）
      if (
        (item.category === "card" && dt.card_type === 236) ||
        (canEdit !== "1" && (
          PROFILE_NON_REMOVABLE_DROP.has(iid) ||
          /^100505_-_(?:meattent|hongbao|hongrenjie|weibonight)/.test(iid) ||
          (iid === "100505_-_newcreator" && item.type !== "grid")
        ))
      ) {
        continue;
      }

      // 「更多功能」入口：去掉下方未添加模块的推广预览 body 与橙色大按钮 footer，保留白底圆角 style 与右侧灰箭头 >
      if (iid === "100505_-_manage" || iid === "100505_-_manage2") {
        del(item, ["images", "body", "footer"]);
        if (item.header && item.header.dot) {
          item.header.dot.active = false;
          item.header.dot.dotText = "";
        }
        out.push(item);
        continue;
      }

      // 其余所有用户在「更多功能」里自行开启的模块（canEdit==="1"，如超话社区、我的钱包、超话大赏、最近访问等）100% 完整保留，仅消红点
      if (item.header && item.header.dot) {
        item.header.dot.active = false;
        item.header.dot.dotText = "";
      }
      out.push(item);
    }
    root.items = out;
  }

  function readIntlSimpleSwitches() {
    const defaults = {
      "1": 1, "32": 1, "5": 1, "29": 1, "8": 0, "2": 1, "28": 0, "6": 1, "7": 1,
      "33": 1, "3": 1, "9": 1, "36": 1, "35": args.intl_msg_trends ? 1 : 0, "25": 0
    };
    try {
      if (store && typeof store.read === "function") {
        const raw = store.read("WeiboPure_IntlSimple_v1");
        if (raw && raw.length > 2) {
          const parsed = JSON.parse(raw);
          if (parsed && typeof parsed === "object") {
            for (const k of Object.keys(parsed)) {
              const v = Number(parsed[k]);
              if (v === 0 || v === 1) defaults[k] = v;
            }
          }
        }
      }
    } catch (_) {}
    return defaults;
  }

  function writeIntlSimpleSwitches(sw) {
    try {
      if (store && typeof store.write === "function") {
        store.write(JSON.stringify(sw), "WeiboPure_IntlSimple_v1");
      }
    } catch (_) {}
  }

  function unlockIntlIconItems(node) {
    if (!node || typeof node !== "object") return;
    if (Array.isArray(node)) {
      for (const el of node) unlockIntlIconItems(el);
      return;
    }
    if ("icon_name" in node || "icon_id" in node) {
      node.status = 0;
      node.forbidden = 0;
      if ("img" in node) node.img = "";
    } else if ("status" in node && (node.status === "0" || node.status === 0)) {
      node.status = "10";
    }
    if ("is_vip" in node) node.is_vip = 0;
    if ("need_vip" in node) node.need_vip = 0;
    if ("lock" in node) node.lock = 0;
    if ("is_lock" in node) node.is_lock = 0;
    if ("have" in node && node.have === false) node.have = true;
    if ("img" in node && node.img === "ic_card_supervip") node.img = "";
    for (const k of ["card", "cards", "items", "list", "icons", "data"]) {
      if (node[k] && typeof node[k] === "object") unlockIntlIconItems(node[k]);
    }
  }

  function handleWeiboIntlPortal(reqUrl, root) {
    const d = root && root.data;
    const sw = readIntlSimpleSwitches();

    if (reqUrl.includes("a=open_app") && d && typeof d === "object" && !Array.isArray(d)) {
      delete d.close_ad_setting;
      const msgTrendsOn = sw["35"] ? 1 : 0;
      const anyTrendCard = (sw["29"] || sw["8"] || sw["2"] || sw["28"] || sw["6"] || sw["7"]) ? 1 : 0;
      Object.assign(d, {
        detail_banner_ad: [], uve_feed_ad: 0, uve_hot_ad: 0, uve_feed_ad_block: 1,
        new_ad_uve_android: 0, new_ad_status_timeline: 0, new_ad_status_search: 0, new_ad_status_hot: 0,
        ad_cyt_regist_enable: 0, cytad_show_max_count: 0, httpdns_enable: 0, httpdns_enable_ios: 0,
        httpdns_weibo_enable: 0, show_vipicon: 0, feed_vipicon_level: 0, vip_title_blog: "", vip_title_ad: "",
        vip_lead: 0, intl_vip_lead: 0, show_intl_vip: 0,
        me_intlvip: 1, me_not_intlvip: 0, me_isvip: 1, me_notvip: 0,
        vip_chang_app_icon: 1, show_pdf_button: 1,
        vip_download_img_orignal: 1, share_img_orignal: 1,
        vip_lite_is_enabled: 1,
        vip_lite_index_recommand: sw["1"] ? 1 : 0,
        vip_lite_trend_recommand: anyTrendCard,
        vip_lite_search_ent: sw["3"] ? 1 : 0,
        vip_lite_search_city: sw["9"] ? 1 : 0,
        new_browsing_history: 1, history_tab: 1, new_reload_duration_hot: 1892160000,
        comment_liked_open: 1, like_comment_need_vip_open: 0,
        at_trends_mode: msgTrendsOn, gray_trends_mode: msgTrendsOn
      });
      if (sw["25"] === 0) {
        d.assistant_name = [];
        d.assistant_url = [];
      }
      const mOpenUid = reqUrl.match(/[?&]user_id=(\d+)/);
      if (mOpenUid && mOpenUid[1]) rememberSelfUid(mOpenUid[1]);
      if (!d.vip_info || typeof d.vip_info !== "object") d.vip_info = {};
      Object.assign(d.vip_info, {
        is_intl_vip: 1, is_vip: 1, is_svip: 1, is_at_vip: 1,
        intl_vip_etime: SAFE_VIP_EXPIRE, endtime: SAFE_VIP_EXPIRE, svip_etime: SAFE_VIP_EXPIRE,
        intl_vip_ctime: 1704067200, intl_vip_ment: 1,
        vipicon: { icon: "", scheme: "", days: 3285, text: "", vip_code: 1, level: 7, svip_code: 1, svip_level: 7 }
      });
      if (args.clean_ai) {
        Object.assign(d, {
          search_ai_tab_enable: 0, search_ai_tab_scheme: "",
          detail_top_card_to_ai_disable: 1, detail_top_card_ai_menu_disable: 1
        });
        delete d.ai_search_tips;
      }
      return true;
    }

    if (reqUrl.includes("a=vip") && !reqUrl.includes("a=vip_") && d && typeof d === "object" && Array.isArray(d.cards)) {
      delete d.footer;
      d.cards = d.cards.filter((card) => {
        if (!card || !Array.isArray(card.items)) return false;
        card.items = card.items.filter((it) => {
          if (!it) return false;
          const sid = String(it.id || "");
          // 直接移除冗余「屏蔽信息流广告」(14) 与云端校验无法本地解锁的「PDF备份」(15)
          if (sid === "14" || sid === "15") return false;
          it.status = "10";
          it.img = "";
          return true;
        });
        return card.items.length > 0;
      });
      return true;
    }

    if (reqUrl.includes("a=simple_setting")) {
      const m = reqUrl.match(/[?&]content=([^&]+)/);
      if (m && m[1]) {
        const decoded = safeDecode(m[1]);
        for (const pair of decoded.split(",")) {
          const sep = pair.indexOf(":");
          if (sep > 0) {
            const k = pair.slice(0, sep).trim();
            const v = Number(pair.slice(sep + 1).trim());
            if (k && (v === 0 || v === 1)) sw[k] = v;
          }
        }
        writeIntlSimpleSwitches(sw);
      }
      root.retcode = 0;
      root.info = "操作成功";
      root.data = [];
      return true;
    }

    if (reqUrl.includes("a=simple") && d && typeof d === "object" && Array.isArray(d.cards)) {
      d.title_text = "极简模式（已解锁，拨动即本地生效）";
      d.btn_title = "";
      delete d.footer;
      for (const card of d.cards) {
        if (!card || !Array.isArray(card.items)) continue;
        for (const it of card.items) {
          if (!it) continue;
          it.status = "10";
          it.img = "";
          const sid = String(it.id || "");
          if (sid === "29") it.title = "我常看的人";
          else if (sid === "2") it.title = "榜单丨同城丨超话社区";
          else if (sid === "33") it.title = "我的（探索页丨趋势）";
          if (sid in sw) it.content = sw[sid];
        }
      }
      return true;
    }

    if (reqUrl.includes("a=discover_all") && Array.isArray(d)) {
      root.data = d.filter((x) => {
        if (!x) return false;
        if (x.type === "trends" && sw["33"] === 0) return false;
        if (x.type === "native_topic" && sw["32"] === 0) return false;
        if (x.type === "native_tl" && sw["5"] === 0) return false;
        return true;
      });
      return true;
    }

    if (reqUrl.includes("a=trends") && d && typeof d === "object" && !Array.isArray(d)) {
      const dropTrendKeys = new Set();
      if (sw["29"] === 0) dropTrendKeys.add("user_footprint");
      if (sw["8"] === 0) dropTrendKeys.add("banner");
      if (sw["2"] === 0) dropTrendKeys.add("discover");
      if (sw["28"] === 0) dropTrendKeys.add("profile_accessrecord");
      if (sw["6"] === 0) dropTrendKeys.add("topics");
      if (sw["7"] === 0) dropTrendKeys.add("native_content");
      if (sw["33"] === 0 && sw["3"] === 0 && sw["9"] === 0 && sw["36"] === 0) {
        dropTrendKeys.add("search_topic");
      }
      if (dropTrendKeys.size > 0) {
        del(d, Array.from(dropTrendKeys));
        if (Array.isArray(d.order)) d.order = d.order.filter((k) => !dropTrendKeys.has(k));
      }
      if (Array.isArray(d.discover)) {
        d.discover = d.discover.filter((x) => x && x.schema !== "尊享会员");
      }
      if (d.search_topic && Array.isArray(d.search_topic.cards)) {
        d.search_topic.cards = filterIntlHotAdOnly(d.search_topic.cards);
      }
      return true;
    }

    if (reqUrl.includes("a=search_topic")) {
      if (Array.isArray(d)) root.data = filterIntlHotAdOnly(d);
      else if (d && d.search_topic && Array.isArray(d.search_topic.cards)) {
        d.search_topic.cards = filterIntlHotAdOnly(d.search_topic.cards);
      }
      return true;
    }

    if (reqUrl.includes("a=user_center") && d && Array.isArray(d.cards)) {
      const dropTypes = args.clean_profile
        ? new Set(["personal_vip", "personal_wallpaper", "personal_topic"])
        : new Set(["personal_vip"]);
      if (sw["28"] === 0) dropTypes.add("personal_accessrecord");
      d.cards = d.cards.filter((card) => {
        if (!card || !Array.isArray(card.items)) return false;
        card.items = card.items.filter((it) => {
          if (!it || dropTypes.has(it.type || "")) return false;
          if (it.type === "ic_profile_wallpaper") {
            it.title = "极简模式设置";
            it.sub_title = "";
            it.right_type = "none";
            it.right_text = "";
            it.right_image = "";
            if (it.icon_ext && it.icon_ext.merry) {
              it.icon_ext.merry.icon = "https://h5.sinaimg.cn/upload/100/1378/2023/12/08/ic_profile_setting.png";
            }
          }
          return true;
        });
        return card.items.length > 0;
      });
      return true;
    }

    if (reqUrl.includes("a=get_user_preference") && d && typeof d === "object") {
      if (d.block) d.block.block_keyword_limit = 999;
      if (d.block_limit) Object.assign(d.block_limit, { keyword_limit: 999, user_limit: 999, topic_limit: 999 });
      d.block_msg = "";
      return true;
    }

    if (reqUrl.includes("a=get_coopen_ads")) {
      root.data = {
        ad_list: [], pic_ad: [], gdt_video_ad_ios: [], gdt_video_ad_android: {},
        display_ad: 0, close_cyt: 1, ad_ios_id: null, app_ad_ios_id: null,
        reserve_ad_ios_id: "", reserve_app_ad_ios_id: "", ad_duration: 604800, ad_cd_interval: 604800
      };
      return true;
    }

    if (/[?&]a=[^&]*(?:icon|skin)/i.test(reqUrl)) {
      root.retcode = 0;
      unlockIntlIconItems(root);
      return true;
    }

    if (/[?&]a=[^&]*(?:hot_search|search_cate|hot_cate)/i.test(reqUrl) && Array.isArray(d)) {
      root.data = d.filter((tab) => {
        if (!tab) return false;
        const t = String(tab.title || tab.name || tab.category_name || "");
        if (sw["33"] === 0 && t === "我的") return false;
        if (sw["3"] === 0 && t.includes("文娱")) return false;
        if (sw["9"] === 0 && t.includes("同城")) return false;
        if (sw["36"] === 0 && /^(?:生活|社会|体育|ACG|科技)$/i.test(t)) return false;
        return true;
      });
      return true;
    }

    return false;
  }

  function filterIntlHotAdOnly(cards) {
    if (!Array.isArray(cards)) return [];
    return cards.filter((c) => {
      if (!c || c.type === "ad" || c.is_ad || c.promotion) return false;
      const pic = String(c.pic || c.icon || "");
      return !pic.includes("_ad.") && !pic.includes("_ad_");
    });
  }

  function parseLockedHotChannels(raw) {
    if (raw === undefined || raw === null) return [];
    const s = String(raw).trim();
    if (!s || s === "0" || /^(?:off|false|不锁定|关闭)$/i.test(s)) return [];
    const seen = new Set();
    const out = [];
    for (const part of s.split(/[\/,，、·|\s]+/)) {
      const t = part.trim();
      if (t && !seen.has(t)) {
        seen.add(t);
        out.push(t);
      }
    }
    return out;
  }

  function isForcedEventChannel(ch) {
    if (!ch || typeof ch !== "object") return true;
    if (ch.open_scheme === true || (typeof ch.scheme === "string" && ch.scheme.length > 0)) return true;
    if (ch.pageDataType && ch.pageDataType !== "feedStream") return true;
    const title = String(ch.title || "").trim();
    if (!title) return true;
    return /(?:大赏|之夜|盛典|红人节|精选|双11|双12|618|跨年|春晚|新春|红包|福利|活动|买买|种草)/.test(title);
  }

  function buildFallbackHotChannel(title, isLite, isV2) {
    if (title === "热门") {
      const id = isLite ? "102803" : "232968";
      const base = {
        gid: id, fid: id, containerid: id, title: "热门", navigation_title: "推荐",
        type: "8888", open_scheme: false, frequency: 1, count: 0, sysgroup: 2, can_edit: 0, ad_scene: 3,
        settings: { remind: 0 }
      };
      if (isV2) {
        base.pageDataType = "feedStream";
        base.params = { rec_channel_position: 1 };
      }
      return base;
    }
    if (title === "实时" && !isLite) {
      const base = {
        gid: "102803600343",
        fid: "102803_ctg1_600343_-_ctg1_600343",
        containerid: "102803_ctg1_600343_-_ctg1_600343",
        title: "实时", navigation_title: "推荐",
        type: "8888", open_scheme: false, frequency: 1, count: 0, sysgroup: 2, can_edit: 1, ad_scene: 5,
        settings: { remind: 0 }
      };
      if (isV2) {
        base.pageDataType = "feedStream";
        base.params = { rec_channel_position: 2 };
      }
      return base;
    }
    if (title === "同城") {
      const base = {
        gid: "1028032222", fid: "102803_2222", containerid: "102803_2222",
        title: "同城", navigation_title: "推荐",
        type: "8890", open_scheme: false, frequency: 1, count: 0, sysgroup: 2, can_edit: 1, ad_scene: 5,
        settings: { remind: 0 }
      };
      if (isV2) {
        base.pageDataType = "feedStream";
        base.params = { rec_channel_position: 3 };
      }
      return base;
    }
    return null;
  }

  function lockHotChannelArray(myList, optList, lockedTitles, isLite, isV2) {
    if (!Array.isArray(myList)) return [];
    if (!Array.isArray(lockedTitles) || lockedTitles.length === 0) {
      return myList.filter((ch) => !isForcedEventChannel(ch));
    }
    const byTitle = new Map();
    let sampleUid = "";
    for (const src of [myList, Array.isArray(optList) ? optList : []]) {
      for (const ch of src) {
        if (!ch || typeof ch !== "object") continue;
        if (!sampleUid && ch.uid) sampleUid = String(ch.uid);
        if (ch.open_scheme === true || (typeof ch.scheme === "string" && ch.scheme.length > 0)) continue;
        if (ch.pageDataType && ch.pageDataType !== "feedStream") continue;
        const t = String(ch.title || "").trim();
        if (t && !byTitle.has(t)) byTitle.set(t, ch);
      }
    }
    const out = [];
    for (const wantTitle of lockedTitles) {
      let picked = byTitle.get(wantTitle);
      if (!picked) {
        // 微博轻享版的「实时」为客户端原生内置在「热门」右侧，服务端频道表本就不含该项，切勿重复塞入
        picked = buildFallbackHotChannel(wantTitle, isLite, isV2);
        if (picked && sampleUid) picked.uid = sampleUid;
      }
      if (picked) {
        const clone = Object.assign({}, picked);
        del(clone, ["icon", "icon_url", "dot", "bubble", "scheme"]);
        clone.open_scheme = false;
        if (isV2) {
          clone.pageDataType = clone.pageDataType || "feedStream";
          clone.params = Object.assign({}, clone.params || {}, { rec_channel_position: out.length + 1 });
        }
        out.push(clone);
      }
    }
    return out.length > 0 ? out : myList.filter((ch) => !isForcedEventChannel(ch));
  }

  function cleanToolbarMenus(tb) {
    if (!tb || typeof tb !== "object") return;
    delete tb.lottie_guide;
    if (tb.servicePopup) delete tb.servicePopup.subData;
    if (Array.isArray(tb.items)) {
      tb.items = tb.items.filter((i) => i && i.identifier !== "recommend" && i.identifier !== "urge" && !/^reward_/.test(i.identifier || ""));
    }
  }

  function canFilterVote() {
    return Boolean(args.block_vote) && !url.includes("v_f=2") && !url.includes("history");
  }

  // 精准识别「微博投票」帖子（匹配 page_info.hudongvote / 231716 投票容器 / vote.weibo.com 链接卡 / 转发投票帖；绝不误匹配普通热帖顶层自动挂载的评论罗伯特 ai_vote 与 232706 网页活动卡）
  function isVotePost(mblog, depth) {
    if (!mblog || typeof mblog !== "object" || (depth || 0) > 2) return false;
    const pi = mblog.page_info;
    if (pi && typeof pi === "object") {
      const otype = String(pi.object_type || "").toLowerCase();
      const ptype = String(pi.type || "").toLowerCase();
      const pid = String(pi.page_id || "");
      const oid = String(pi.object_id || "");
      const purl = String(pi.page_url || pi.ori_url || pi.scheme || "");
      const ppic = String(pi.page_pic || "");
      if (
        otype === "hudongvote" ||
        otype === "vote" ||
        ptype === "vote" ||
        /^231716/.test(pid) ||
        /(?:^|:)231716/.test(oid) ||
        /(?:vote\.weibo\.com|sinaweibo:\/\/vote)/i.test(purl) ||
        /\/vote\.png(?:\?|$)/i.test(ppic)
      ) {
        return true;
      }
    }
    if (Array.isArray(mblog.url_struct)) {
      for (const u of mblog.url_struct) {
        if (!u || typeof u !== "object") continue;
        const uPid = String(u.page_id || "");
        const uOtype = String(u.object_type || "").toLowerCase();
        const uUrl = String(u.ori_url || u.long_url || u.short_url || "");
        const uTitle = String(u.url_title || "").trim();
        if (
          uOtype === "hudongvote" ||
          uOtype === "vote" ||
          /^231716/.test(uPid) ||
          /(?:vote\.weibo\.com|sinaweibo:\/\/vote)/i.test(uUrl) ||
          /微博投票$/.test(uTitle)
        ) {
          return true;
        }
      }
    }
    if (mblog.vote_info && typeof mblog.vote_info === "object" && Object.keys(mblog.vote_info).length > 0) {
      return true;
    }
    if (Array.isArray(mblog.struct)) {
      for (const st of mblog.struct) {
        if (st && (st.type === "vote" || /^231716/.test(String(st.page_id || "")))) return true;
      }
    }
    if (mblog.retweeted_status && isVotePost(mblog.retweeted_status, (depth || 0) + 1)) {
      return true;
    }
    return false;
  }

  function shouldDropMblog(mblog) {
    if (!mblog || typeof mblog !== "object") return false;
    if (isAd(mblog)) return true;
    if (canFilterVote() && isVotePost(mblog, 0)) return true;
    return false;
  }

  function stripTimelineEnvelope(target, dropGroupStatus) {
    let changed = delDirty(target, ["ad", "advertises", "trends", "headers", "ad_version_2_weibo"]);
    if (target.loadedInfo && "headers" in target.loadedInfo) {
      delete target.loadedInfo.headers;
      changed = true;
    }
    if (Array.isArray(target.statuses)) {
      const origLen = target.statuses.length;
      target.statuses = target.statuses.filter((s) => {
        if (!s || shouldDropMblog(s) || (dropGroupStatus && s.category === "group")) return false;
        if (!isIntl) cleanMblog(s);
        return true;
      });
      if (target.statuses.length !== origLen || !isIntl) changed = true;
    }
    return changed;
  }

  function filterFeedArray(items) {
    return items.filter((item) => {
      if (!item) return false;
      const dt = item.data || item;
      if (shouldDropMblog(dt)) return false;
      if (!isIntl) cleanMblog(dt);
      return true;
    });
  }

  function isAd(data) {
    if (!data || typeof data !== "object") return false;
    if (data.is_ad === 1 || data.ad_marked === true || data.is_ad_card === 1) return true;
    if (data.ad_state === 1 && !String(data.mark || "").includes("WeiboADNatural") && !(data.user && data.user.following === true)) {
      return true;
    }
    if (typeof data.mblogtypename === "string" && /(?:广告|廣告|热推|熱推|推广)/.test(data.mblogtypename)) return true;
    if (data.promotion && ((typeof data.promotion.type === "string" && data.promotion.type.includes("ad")) || data.promotion.adtype)) return true;
    if (data.page_info && data.page_info.actionlog && data.page_info.actionlog.source === "ad") return true;
    if (data.content_auth_info && typeof data.content_auth_info.content_auth_title === "string" && /(?:广告|廣告)/.test(data.content_auth_info.content_auth_title)) {
      return true;
    }
    return Boolean(data.ads_material_info && data.ads_material_info.is_ads === true);
  }

  function isJunkFollowGroup(item) {
    if (!item || item.category !== "group") return false;
    if (item.trend_name === "super_topic_recommend_card" || item.trend_name === "recommend_video_card") return true;
    const first = Array.isArray(item.items) && item.items[0] && item.items[0].data;
    return Boolean(first && first.desc === "可能感兴趣的人");
  }

  function shouldKeepComment(d) {
    return Boolean(d && typeof d === "object" && !isAd(d) && !isCommentBotOrOfficialJunk(d.user));
  }

  function isCommentBotOrOfficialJunk(user) {
    if (!user || typeof user !== "object") return false;
    const nm = String(user.name || user.screen_name || "");
    if (/^(?:超话社区|微博视频|微博开新年|微博热搜)$/.test(nm)) return true;
    return Boolean(args.clean_ai && (/(?:微博智搜|罗伯特)/.test(nm) || (user.extend && user.extend.ai_type === 1)));
  }

  function removeAvatarAndDecor(data) {
    if (!data || typeof data !== "object") return;
    del(data, [
      "block_card_bg", "cardid", "icons", "icons_material", "like_video_animation",
      "pic_bg_new", "pic_bg_type", "pic_bg_scheme", "pic_bg_biz", "action_button_icon_dic"
    ]);
    const u = data.user;
    if (u && typeof u === "object") {
      del(u, ["avatargj_id", "avatar_extend_info", "cardid", "icons"]);
      if (u.unfollowing_recom_switch === 1) u.unfollowing_recom_switch = 0;
      if (args.clean_comment) {
        Object.assign(u, { mbtype: 0, mbrank: 0, svip: 0, vvip: 0, hardfan_ability: 0, vclub_member: 0 });
        del(u, ["badge", "mb_like_privilege", "svip_verified_detail"]);
      }
    }
  }

  function cleanMblog(mblog) {
    if (!mblog || typeof mblog !== "object") return;
    removeAvatarAndDecor(mblog);
    if (mblog.retweeted_status) cleanMblog(mblog.retweeted_status);
    if (mblog.readtimetype === "adMblog") mblog.readtimetype = "mblog";
    del(mblog, [
      "ad_state", "common_struct", "title_source", "screen_name_suffix_new",
      "semantic_brand_params", "reward_exhibition_type", "reward_scheme", "reward_info"
    ]);
    if (mblog.alchemy_params) mblog.alchemy_params.ug_red_envelope = false;
    if (mblog.extend_info) {
      del(mblog.extend_info, args.clean_ai
        ? ["shopwindow_cards", "ad_semantic_brand", "video_summary", "ai_vote_info"]
        : ["shopwindow_cards", "ad_semantic_brand"]);
    }
    if (args.clean_ai || args.block_vote) delete mblog.ai_vote;
    if (args.clean_ai) del(mblog, ["bottom_bar_dyna", "voice", "ask_zhisou"]);
    if (mblog.page_info) delete mblog.page_info.video_limit;
    if (mblog.video_info) {
      del(mblog.video_info, args.clean_ai
        ? ["forward_redpacket_info", "shopping", "float_info", "video_reward", "hot_search_words"]
        : ["forward_redpacket_info", "shopping", "float_info", "video_reward"]);
    }
  }

  function cleanDetailExtend(ext) {
    if (!ext || typeof ext !== "object") return;
    del(ext, [
      "bubble_guide_data", "button_extra_info", "display_info", "extend_info", "floating_button",
      "follow_data", "head_cards", "highlight", "interaction_extra_info", "page_alerts",
      "reward_info", "reward_scheme", "reward_exhibition_type", "top_cards", "trend",
      "loyal_fans_guide_info", "hot_page_head_card", "comment_guide_placeholder",
      "semantic_brand_params", "ad_tag_nature"
    ]);
    if (args.clean_ai) del(ext, ["voice", "ai_search_config", "bottom_bar_dyna", "ask_zhisou"]);
    if (Array.isArray(ext.dynamic_share_items)) {
      ext.dynamic_share_items = ext.dynamic_share_items.filter((x) => x && x.text !== "超话");
    }
    Object.assign(ext, { has_common_struct: false, enable_comment_guide: false, forbid_bullet_screens: 1 });
    if (ext.alchemy_params) ext.alchemy_params.ug_red_envelope = false;
    if (Array.isArray(ext.custom_action_list)) {
      const actions = [];
      for (const item of ext.custom_action_list) {
        if (!item || MENU_DENY.has(item.type)) continue;
        if (item.type === "mblog_menus_copy_url") actions.unshift(item);
        else actions.push(item);
      }
      ext.custom_action_list = actions;
    }
  }

  function cleanCommentItem(c) {
    if (!c || typeof c !== "object") return;
    del(c, args.clean_comment
      ? ["comment_bubble", "comment_bullet_screens_message", "vip_button", "comment_badge", "hot_icon", "title_tag", "comment_tag", "suffix_icons", "mark_type"]
      : ["comment_bubble", "comment_bullet_screens_message", "vip_button", "comment_badge"]);
    removeAvatarAndDecor(c);
    if (c.reply_comment) cleanCommentItem(c.reply_comment);
    if (Array.isArray(c.comments)) {
      c.comments = c.comments.filter((sub) => sub && !isCommentBotOrOfficialJunk(sub.user));
      for (const sub of c.comments) cleanCommentItem(sub);
    }
  }

  function cleanDiscoverHeaderInfo(loadedInfo) {
    if (!loadedInfo || typeof loadedInfo !== "object") return;
    Object.assign(loadedInfo, { searchBarContent: [], bigDayMax: 0, is_bigDay: 0 });
    del(loadedInfo, ["searchBarStyleInfo", "headerBack"]);
  }

  function cleanHotSearchGroups(groups) {
    if (!Array.isArray(groups)) return;
    for (let i = groups.length - 1; i >= 0; i--) {
      const g = groups[i];
      if (!g) {
        groups.splice(i, 1);
        continue;
      }
      const iid = String(g.itemid || "");
      if (g.promotion || iid.includes("is_ad_pos") || iid.includes("ads_word") || iid.includes("t:51") || iid.includes("c_type:51")) {
        groups.splice(i, 1);
      }
    }
  }

  function filterDiscoverItems(items) {
    if (!Array.isArray(items)) return [];
    const out = [];
    for (const item of items) {
      if (!item || item.type === "picCard" || shouldDropMblog(item.data)) continue;
      if (item.data && item.data.mblog && shouldDropMblog(item.data.mblog)) continue;
      if (canFilterVote() && item.data && (/^231716/.test(String(item.data.itemid || item.itemId || "")) || /(?:vote\.weibo\.com|sinaweibo:\/\/vote)/i.test(String(item.data.scheme || "")))) continue;
      const cat = item.category;
      const dt = item.data || {};
      const ctype = dt.card_type;
      const iid = String(dt.itemid || item.itemId || "");
      const cate = String(dt.cate_id || item.cate_id || "");
      const titleStr = String(dt.title || dt.desc || dt.title_sub || "");

      if (
        ctype === 217 ||
        iid === "hot-search-push-notice" ||
        iid.includes("missed_hot") ||
        iid.includes("hot_search_push") ||
        /错过了.*热[搜词]|你可能错过/.test(titleStr)
      ) {
        continue;
      }
      if (cate === "4009" || cate === "582") continue;
      if (args.clean_ai && (cate === "647" || iid.includes("ai_summary") || ctype === 236)) continue;

      if (cat === "feed") {
        if (!isIntl) cleanMblog(dt);
        out.push(item);
      } else if (cat === "cell") {
        out.push(item);
      } else if (cat === "card" || !cat) {
        if (DISCOVER_DROP_CARDS.has(ctype)) continue;
        if (ctype === 42 && (dt.is_ads || dt.title_extra_text === "广告")) continue;
        if ((ctype === 86 && iid === "ads_slide") || (ctype === 101 && cate === "1114")) continue;
        if (
          iid === "finder_channel" ||
          iid === "finder_window" ||
          iid === "ads_slide" ||
          /^finder_(?:channel|window|banner|bigday|activity|ad)\b/i.test(iid) ||
          Boolean(dt.posid) ||
          dt.is_ads === true ||
          dt.title_extra_text === "广告"
        ) {
          continue;
        }
        const bgImgUrl = String((((item.style || {}).background) || {}).imgUrl || "");
        if (/bigday|\/ads(?:\/|%2F)/i.test(bgImgUrl)) continue;
        if (
          ctype !== 17 &&
          ctype !== 235 &&
          Array.isArray(dt.group) &&
          dt.group.length > 0 &&
          dt.group.some((g) => g && (/(?:^|[|&])adid=/.test(String(g.itemid || "")) || /\/ads(?:\/|%2F)|bigday/i.test(String(g.pic || ""))))
        ) {
          continue;
        }
        if (dt.promotion || iid.includes("c_type:51") || iid.includes("is_ad_pos")) continue;
        if (ctype === 17) {
          cleanHotSearchGroups(dt.group);
          if (args.single_col_hot) dt.col = 1;
        } else if (ctype === 235 && Array.isArray(dt.channel_list)) {
          for (const ch of dt.channel_list) if (ch) cleanHotSearchGroups(ch.group);
        }
        out.push(item);
      } else if (Array.isArray(item.items)) {
        const prevLen = item.items.length;
        item.items = filterDiscoverItems(item.items);
        if (prevLen === 0 || item.items.length > 0) out.push(item);
      } else {
        out.push(item);
      }
    }
    return out;
  }

  function cleanCardlistAdOnly(target) {
    if (!Array.isArray(target.cards)) return;
    target.cards = target.cards.filter((card) => {
      if (!card) return false;
      const iid = String(card.itemid || "");
      if (
        card.card_type === 217 || iid === "hot-search-push-notice" ||
        iid.includes("infeed_weibo_mall") || iid.includes("ads_word") ||
        card.promotion || (card.card_type === 42 && card.title_extra_text === "广告")
      ) {
        return false;
      }
      if (canFilterVote() && (/^231716/.test(iid) || /(?:vote\.weibo\.com|sinaweibo:\/\/vote)/i.test(String(card.scheme || "")))) {
        return false;
      }
      if (card.mblog) {
        if (shouldDropMblog(card.mblog)) return false;
        if (!isIntl) cleanMblog(card.mblog);
      }
      if (Array.isArray(card.card_group)) {
        card.card_group = card.card_group.filter((g) => {
          if (!g || g.card_type === 217) return false;
          const giid = String(g.itemid || "");
          const ext = (g.actionlog && typeof g.actionlog.ext === "string" && g.actionlog.ext) || "";
          if (g.card_type === 42 && g.title_extra_text === "广告") return false;
          if (g.promotion || giid.includes("ads_word") || giid.includes("t:51") || ext.includes("ads_word") || ext.includes("res_from:ads")) {
            return false;
          }
          if (canFilterVote() && (/^231716/.test(giid) || /(?:vote\.weibo\.com|sinaweibo:\/\/vote)/i.test(String(g.scheme || "")))) {
            return false;
          }
          if (g.mblog) {
            if (shouldDropMblog(g.mblog)) return false;
            if (!isIntl) cleanMblog(g.mblog);
          }
          return true;
        });
        return card.card_group.length > 0;
      }
      return true;
    });
  }

  function safeDecode(str) {
    let cur = str;
    for (let i = 0; i < 2; i++) {
      try {
        const next = decodeURIComponent(cur);
        if (next === cur) break;
        cur = next;
      } catch (_) {
        break;
      }
    }
    return cur;
  }
})();
