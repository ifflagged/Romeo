// JDPure.v28.js — 京东 16.2+ / 京东外卖 界面精简与去广告脚本 (Hey-sayiwanna)
// v28（模块 v27）：京东「我的」页：
//      「足迹 / 收藏 / 关注 / 买过」那一排整排原样留下（以前整层 actionTNFloor 都删了）；
//      资产栏（优惠券 / 京豆 / 红包 / E 卡）顶上「新到 3 元券 · 满 4 元可用下单立减」横条去掉：异步接口 personInfoAsync 本地回空（没东西可推时京东自己回的就是这个），
//      主接口资产栏里除了资产本身，其他带跳转链接的也一起去掉。京东外卖 App 不受影响
// v26（模块 v25）：修好秒送页往下滑停在「加载中」。京东每个接口都先走自家私有加密通道，模块必须拦它（放开广告就全回来），App 再退回 HTTPS 重发；
//      在秒送页往下滑时这个「退回」会一直压着不发，切栏或下拉刷新才放出来（2026-12-17、12-30 抓包加录屏，最长压了 14 秒多）。
//      v12 只是把私有通道的开关从 basicConfig 里删掉，但 App 会接着用以前存下的旧开关，等于没关；现在另外写明「关」，App 收到后，下一次冷启动起接口全部直接走 HTTPS
//      （2026-12-30 真机：改之前连着 3 次启动都是先被拦再退回，改完下一次就全部直接发，9 秒翻了 5 页）。脚本 v25 只在测试分支用过
// v24（模块 v23）：编辑参数全部去掉，开关只认 App 里「我的 → 设置 → 去广告设置」保存的值，没保存过就用默认值（和以前参数的默认值一样）；
//      页面处理和 v23 完全一样，一处没动
// v23：「我的」页资产栏（优惠券 / 京豆 / 红包 / E 卡）下面的「礼遇有你 · 超级18 · 12期免息」大促横幅去掉（资产楼层 tnData.bigSaleFloor，
//      没有大促时服务器本来就不带这一项）；首页 welcomeHome 的 futureFloorList 清空：它让 App 在后台把以后要用的首页视频整段预下载
//      （实测一打开首页就后台下了 21.7 MB、持续 24 秒，正好和刷商品流抢网速），清空后到时候用到再现拉
// v22：「秒送 · 保留自提横条」改成「秒送 · 保留顶部两排按钮」：打开后京东 App 秒送页顶部「自营秒送 · 外卖 · 超市秒送…自提 · 领券中心…」两排按钮
//      （hours_home 的 floorStyle 37）连同运营标签横条一起保留（实测这个账号的秒送页根本没有单独的「自提更省」横条，自提在按钮里）；
//      两个秒送开关只管京东 App，京东外卖 App 不管开没开都和 v20 一样；
//      「我的」页订单栏下面的「外卖口味如何？发表评价分享购物体验 · 去评价」条（订单楼层 tnData.commentRemindInfo）去掉
// v21：「去广告设置」页新增两个开关（只在设置页里，不进模块参数，默认关 = 和 v20 一样）：
//      秒送 · 保留自提横条：秒送页「自提更省 · 领券中心 · 签到领豆」那一排（hours_home / hours_feeds 的 Operation_Tags、floorStyle 92）原样保留；
//      秒送 · 保留超级补贴：秒送页「超级补贴」楼层（hours_feeds 的 HourlyGo_HotProductFloor）原样保留；其余净化一概不变
// v20：订单列表每单下面的「恭喜您获得 x 元京东购物券 · 去领券」「PLUS 京东家政保洁服务免费兑换 · 解锁权益」横条去掉（queryListAsyncInfo 的 guide）；
//      撤掉 v19 的「去掉首页东东」开关：实测删掉底栏配置里的东东没用，它由京东自己的「我的 → 设置 → 通用 → APP底部AI入口」开关控制，设置页里写了说明
// v19：订单页顶部「送您 500 元个人补贴金」横幅本地回空（obtainBffGrowingInfo）；首页商品流接口改名 uniformRecommend9c，跟上，「惊喜优惠券」等卡片照旧去掉；
//      提速省内存：basicConfig（约 750 KB）不再整包解析再生成，只把要改的十来个小段取出来改完原样拼回；其他页的商品流（订单页、商品页下面的推荐）不解析直接放行
// v18（钱包开关修复）：补齐京东 16.2 新架构三合一钱包楼层（threeInOneFloor_v26 / jdmine_threeInOneFloor_v26）识别与本地楼层缓存关闭；
//      设置页保存与恢复默认改为 URL 参数 + 请求体双通道（兼容 QX bodyBytes 与 echo-response）并校验读写回显，彻底解决钱包开了关不掉的问题
// v18（含 Loon 兼容）：新增 Loon 插件（JDPure.plugin）与 Quantumult X 原生兼容：支持 Loon 的对象型 $argument 开关绑定、$loon 平台识别与 $persistentStore.write(null, key) 标准重置删除；Surge 与 Quantumult X 行为不变
// v18：同一份脚本兼容 Quantumult X（JDPure.qx.conf）：本地存储走 $prefs，设置页 / 本地应答按 QX 的 $done 格式返回；
//      Surge 里 Map Local 本地应答的几个弹窗 / 角标 / 搜索框推广接口，QX 里改由本脚本按同样内容应答。Surge 下行为不变
// v17：新增开关「我的页保留钱包」（默认关）：打开后京东「我的」的钱包栏（白条 / 金条 / 银行卡 / 钱包）和京东外卖「我的」的钱包楼层原样保留
// v16：京东外卖 App 首页顶部「钓个外卖」横条和「超级补贴」恢复原样（v15 的空楼层占位会多出一条白条），京东 App 秒送页照旧去掉
// v15：修京东外卖 App 首页第一家店被筛选栏盖住（外卖首页顶部楼层删空后 App 排版算错，现在留一个内容为空的楼层占位）
// v14：新品页连分页懒加载的楼层也一起藏（页面数据里的 paginationFlrs 名单）；外卖首页 / 翻页、搜索热榜先看有没有要去的东西，没有就不解析；
//      模块里把商品曝光 / 广告点击上报（sh.jd.com、ccc-x.jd.com）本地回成功，jddebug.com 探测域名直接解析到 0.0.0.0，不再等 DNS 超时
// v13：商品页去底部「您有 1 个红包即将过期」黄条（wareBusiness 的 BottomTipBar）和分享键上的「领福利」气泡（queryWechatDomainActivity_jsf）；
//      新品页改成「只藏不删」：v12 把楼层从页面数据里删掉，和服务器先渲染好的页面对不上，商品流顶上的分类就只剩文字了；
//      现在页面数据只去悬浮广告，其余楼层用样式藏起来；秒送购物页去右下角「下单返现」悬浮窗；
//      商品详情请求去掉 available-dictionary 头（模块里），服务器就不会回 Surge 解不开的字典压缩（dcb），脚本才处理得到
// v12：外卖「我的」去「每日赚钱 · 超级月卡 · 领券中心 · 亲密卡 · 签到领券」一排；
//      首页顶栏「特价」「新品」直接打开商品页，不再套多分栏容器（顶部「推荐 / 特价二手」「新品推荐 / 新奇集市…」那排没了）；
//      新品页只留商品流，去掉新发布 / 十点抢新 / 尖货抽签 / 天天领红包和悬浮广告；
//      秒送翻页接口 hours_feeds_page 也去插播横幅；
//      试关京东私有加密通道（basicConfig JDCronet 开关）：外卖往下滑时翻页请求先走私有通道被拒、要等十来秒才改走 HTTPS，就是「加载中」卡住的原因
// v11：只剩两个开关（顶栏保留「特价」「新品」），首页图标、特价分栏、搜索热榜、秒送常点 / 购物页图标 / 外卖横条全去，按 functionId 分发
// 整个脚本包在 try 里：任何意外都直接放行原响应，绝不让 Surge 干等到超时（那样 App 会卡住）
function jdpure() {
  const url = ($request && $request.url) || "";
  const ua = (() => { const h = ($request && $request.headers) || {}; for (const k of Object.keys(h)) if (k.toLowerCase() === "user-agent") return String(h[k]); return ""; })();

  // 1. 开关：默认值 → 京东「我的 → 设置 → 去广告设置」里保存的值
  const args = { top_keep_tejia: 1, top_keep_new: 0, keep_wallet: 0, ms_keep_ziti: 0, ms_keep_butie: 0 };
  const IS_LOON = typeof $loon !== "undefined";
  const IS_QX = !IS_LOON && (typeof $task !== "undefined" || (typeof $prefs !== "undefined" && typeof $persistentStore === "undefined"));
  const store = typeof $persistentStore !== "undefined" ? {
    read: (k) => $persistentStore.read(k),
    write: (v, k) => $persistentStore.write(v === "" || v == null ? null : String(v), k)
  } : typeof $prefs !== "undefined" ? {
    read: (k) => $prefs.valueForKey(k),
    write: (v, k) => {
      if (v === "" || v == null) {
        try { $prefs.setValueForKey("", k); } catch (_) {}
        try { return $prefs.removeValueForKey(k); } catch (_) { return true; }
      }
      return $prefs.setValueForKey(String(v), k);
    }
  } : null;
  // 本地应答：Surge / Loon 用 {response:{status:200}}，QX 的 script-echo-response 用 {status:"HTTP/1.1 200 OK"}
  const STATUS_TEXT = { 200: "OK", 400: "Bad Request" };
  const echo = (status, headers, b) => IS_QX
    ? $done({ status: "HTTP/1.1 " + status + " " + (STATUS_TEXT[status] || "OK"), headers, body: b })
    : $done({ response: { status, headers, body: b } });
  const readStore = (k) => { try { return store ? store.read(k) : null; } catch (_) { return null; } };
  const writeStore = (v, k) => { try { if (store) store.write(v, k); } catch (_) {} };
  const SETTINGS_KEY = "JDPure_settings";
  let saved = null;
  try { const raw = readStore(SETTINGS_KEY); if (raw) saved = JSON.parse(raw); } catch (_) { saved = null; }
  if (saved && typeof saved === "object") for (const k of Object.keys(args)) if (k in saved) args[k] = Number(saved[k]) ? 1 : 0;

  // 2. 请求阶段：本地设置页；以及（QX 用）Surge 里由 Map Local 本地应答的几个接口
  if (typeof $response === "undefined") {
    if (/^https?:\/\/pro\.m\.jd\.com\/jdpure\//.test(url)) return settingsPage();
    const lm = url.match(/[?&]functionId=([^&#]+)/);
    const lfid = lm ? lm[1] : "";
    const LOCAL = [
      [/^(?:queryPagePopWindow|babelGetGuideTips|getWidgetV\d+|stationPullService|pendant|videoRedPacket|hourOrder_entrance_bubble|discoverCorner\w*|bottomNavigationCorner\w*)$/, '{"code":"0","subCode":"0","isShow":"0","msg":"success","result":{},"success":true}'],
      [/^cornerCarousel$/, '{"code":"0","bizCode":"0","message":"success","data":{"cornerInfoList":[]}}'],
      [/^getBubbleInfo$/, '{"code":"0","result":[]}'],
      [/^searchBoxWord$/, '{"code":"0","data":[],"list":[]}'],
      [/^search_recommendRanking$/, '{"code":"0","result":[]}'],
      [/^cfc_traces$/, '{"result":"请求成功","resultCode":"1"}'],
      [/^obtainBffGrowingInfo$/, '{"code":0,"data":{"floorList":[]},"success":true,"message":"success"}'],
      [/^personInfoAsync$/, '{"code":0,"data":{},"message":"success"}']
    ];
    for (const [re, b] of LOCAL) if (re.test(lfid)) return echo(200, { "Content-Type": "application/json" }, b);
    return $done({});
  }
  const body = $response && typeof $response.body === "string" ? $response.body : "";
  if (body.length < 10) return $done({});

  // 3. H5 活动页（秒送「购物」页 / 新品页）
  if (/\/mall\/active\/(?:3qiRpDyYgnnYFbuzuTatBgbKdtFr|3ejBfFZtaQMQ4RYpBxHekmm9vyrs)\//.test(url)) return h5Page();

  const m = url.match(/[?&]functionId=([^&#]+)/);
  let fid = m ? m[1] : "";
  try { fid = decodeURIComponent(fid); } catch (_) {}
  // 商品详情（约 200 KB，下单主流程）不整包解析再生成，只把「BottomTipBar」这一段原样剪掉，其余一个字节都不动
  if (fid === "wareBusiness") {
    const cut = cutKey(body, "BottomTipBar");
    return $done(cut === body ? {} : { body: cut });
  }
  // v19：basicConfig 约 750 KB，整包解析再生成又慢又占内存（三个大接口同时到时 Surge 容易爆内存），只改要改的那几小段
  if (fid === "basicConfig") {
    let out = patchBasicConfig(body);
    if (out !== body) out = bumpVersion(out);
    return $done(out === body ? {} : { body: out });
  }
  // v19：商品流接口只动首页 / 特价页 / 购物车 / 消息页抽屉，其余（订单页、商品页下面的推荐，常常 200 KB）看一眼就放行，不解析
  if (/^uniformRecommend/.test(fid) && !/[?&]appid=MessageCenter(?:&|$)/i.test(url)) {
    const wanted = /^uniformRecommend(?:6|93|9[a-z]?)$/.test(fid) ||
      (fid === "uniformRecommend" && (body.indexOf("recommend_message_tab") >= 0 || (body.indexOf('"userFlagInfo"') >= 0 && body.indexOf('"isRetry"') >= 0)));
    if (!wanted) return $done({});
  }
  const H = handlers();
  const handler = (Object.prototype.hasOwnProperty.call(H, fid) && H[fid]) || (/^uniformRecommend/.test(fid) ? recommend : /^hours_feeds_\d+$/.test(fid) ? hoursFeeds : /^queryMessages/.test(fid) ? queryMessages : /^(?:payFinish|getPayFinish)\w*$/.test(fid) ? payFinish : /^(?:dp|dianping)/.test(fid) ? dianping : null);
  if (!handler) return $done({});
  // 大响应先看一眼有没有要改的东西，没有就不解析
  const NEED = {
    queryWechatDomainActivity_jsf: /bubbleTextContent/,
    hotSearchTerms: /"rankName"/,
    hours_feeds_page: /CMS_Banner|Retail_Hot_Products/
  };
  const need = NEED[fid] || (/^hours_feeds_\d+$/.test(fid) ? /Operation_Tags|HotProductFloor|CMS_Banner|Retail_Hot_Products|"floorStyle":"?92\b/ : null);
  if (need && !need.test(body)) return $done({});
  const c = body.charAt(0) === "{" ? "{" : body.trimStart().charAt(0);
  if (c !== "{") return $done({});
  let obj;
  try { obj = JSON.parse(body); } catch (_) { return $done({}); }
  if (!obj || typeof obj !== "object") return $done({});
  let changed = false;
  try { changed = handler(obj) === true; } catch (_) { changed = false; }
  return $done(changed ? { body: JSON.stringify(obj) } : {});

  // ───────────────────────── H5 页 ─────────────────────────
  // 页面是服务器先渲染好再由页面脚本接管的，楼层不能从数据里删（删了对不上，样式会乱），只用样式藏：
  //   购物页：顶部两排图标（class=quickLinks）；新品页：除商品流（providerData 里带 tabList 的那层）以外的楼层（class=module_楼层号）。
  // 悬浮广告（「下单返现」「赢明星红包」）不在服务器渲染的页面里，可以安全地从数据里去掉
  function h5Page() {
    if (body.includes("jdpure-h5")) return $done({});
    const shop = url.includes("3qiRpDyYgnnYFbuzuTatBgbKdtFr");
    const hide = shop ? [".quickLinks"] : [];
    let out = body;
    const mark = "window.__react_data__ = ";
    const st = body.indexOf(mark);
    const a = st < 0 ? -1 : st + mark.length;
    const b = a < 0 ? -1 : body.indexOf("\n", a);
    if (b > a) {
      let raw = body.slice(a, b).trimEnd();
      const semi = raw.endsWith(";");
      if (semi) raw = raw.slice(0, -1);
      let d = null;
      try { d = JSON.parse(raw); } catch (_) { d = null; }
      const ad = d && d.activityData;
      if (ad && Array.isArray(ad.floorList)) {
        if (!shop) {
          const isFeed = (f) => f && f.providerData && Array.isArray(f.providerData.tabList);
          const feed = ad.floorList.find(isFeed);
          if (feed) {
            // 页面里已有的楼层 + 分页名单里往下滑才加载的楼层，除了商品流全藏
            const ids = new Set();
            for (const f of ad.floorList) if (f && f !== feed && f.moduleId != null) ids.add(String(f.moduleId));
            try { for (const g of JSON.parse(ad.paginationFlrs || "[]")) if (Array.isArray(g)) for (const id of g) ids.add(String(id)); } catch (_) {}
            ids.delete(String(feed.moduleId));
            for (const id of ids) if (/^\d+$/.test(id)) hide.push(".module_" + id);
          }
        }
        const isFloat = (f) => f && f.template === "floatLayer";
        if (ad.floorList.some(isFloat) || (Array.isArray(ad.floatLayerList) && ad.floatLayerList.length)) {
          ad.floorList = ad.floorList.filter((f) => !isFloat(f));
          if (Array.isArray(ad.orderedFloorList)) ad.orderedFloorList = ad.orderedFloorList.filter((f) => !isFloat(f));
          ad.floatLayerList = [];
          if ("haveFloatLayer" in ad) ad.haveFloatLayer = false;
          // 写回同一行；</ 和 U+2028/2029 要转义，不然会截断页面里的 <script>
          const json = JSON.stringify(d).replace(/<\//g, "<\\/").replace(/\u2028/g, "\\u2028").replace(/\u2029/g, "\\u2029");
          out = body.slice(0, a) + json + (semi ? ";" : "") + body.slice(b);
        }
      }
    }
    const i = out.indexOf("</head>");
    if (hide.length && i > 0) out = out.slice(0, i) + '<style id="jdpure-h5">' + hide.join(",") + "{display:none!important}</style>" + out.slice(i);
    return $done(out === body ? {} : { body: out });
  }

  // ───────────────────────── 工具 ─────────────────────────
  function isAd(it) {
    if (!it || typeof it !== "object") return false;
    if (it.isAd === 1 || it.isAd === true || it.isAd === "1" || it.adFlag === 1 || it.adFlag === true || it.adFlag === "1") return true;
    if (it.ad_info || it.advertInfo || it.adInfo || it.adSource) return true;
    if (typeof it.clickUrl === "string" && /(?:jzt|img-x|c-nfa|cm|bdsp(?:-x)?|dsp-x)\.jd\.com|ad\.3\.cn/i.test(it.clickUrl)) return true;
    return /^(?:recommend_surveyPositive|recommend_surveyProfile|recommend_JDUR_interactive|recommend_ad_\w+)$/i.test(String(it.templateId || it.mId || it.refId || it.floorType || it.moduleId || ""));
  }
  // 删掉对象里存在的键，返回是否删过
  function del(o, keys) {
    let hit = false;
    if (o && typeof o === "object") for (const k of keys) if (k in o) { delete o[k]; hit = true; }
    return hit;
  }
  // 过滤数组字段，返回是否变了
  function filt(o, k, keep) {
    const a = o && o[k];
    if (!Array.isArray(a)) return false;
    const b = a.filter(keep);
    if (b.length === a.length) return false;
    o[k] = b;
    return true;
  }
  // 特价页的 babelChannel：首页顶栏「特价」链接里带（16.2.0 是 ttt49），处理 welcomeHome 时记下来
  function isTejia(o) {
    const cp = o && o.channelPoint;
    if (!cp || !cp.babelChannel) return false;
    const ch = String(cp.babelChannel);
    return ch === "ttt49" || String(readStore("JDPure_tejia_channel") || "").split(",").includes(ch);
  }

  // ───────────────────────── 各接口 ─────────────────────────
  // functionId → 处理函数（函数声明会提升，上面分发时就能用）
  function handlers() {
    return {
      basicConfig, start, queryMessagesV1326: queryMessages, accountButtonV714: accountButton, msgConfig, cart,
      qryAppBabelFloors: babelFloors, queryUpgradeMultiTab: babelTabs, welcomeHome,
      payFinish: payFinish, getPayFinish: payFinish, myOrderInfo, deliverLayer, orderTrackBusiness: deliverLayer,
      personinfoBusiness: personinfo, myjdSetBusiness: myjdSet, jdDiscoveryFloorWithList: discovery, videoHb_newCustomerHbLayer: newCustomerHb,
      hotSearchTerms, queryWechatDomainActivity_jsf: shareBubble, queryListAsyncInfo: orderListGuide, hours_home: hoursHome, hours_feeds_page: hoursFeedsPage, wmHome, getTabHomeInfo: tabHomeInfo, queryFloorDataForColor: floorDataForColor
    };
  }

  // v19：从原文里取出 data 下某个模块的那一小段 JSON，改完原样拼回（只用原生的查找，不逐字扫整包）
  function sectionRange(text, at) {
    const start = text.indexOf("{", at);
    if (start < 0) return null;
    let i = start + 1, depth = 1, inStr = false;
    for (; i < text.length && depth; i++) {
      const ch = text.charCodeAt(i);
      if (inStr) { if (ch === 92) i++; else if (ch === 34) inStr = false; }
      else if (ch === 34) inStr = true;
      else if (ch === 123) depth++;
      else if (ch === 125) depth--;
    }
    return depth ? null : [start, i];
  }
  // v26：内容改了但版本号没变，App 可能当成旧的不收，所以给版本号（毫秒时间戳）加一点点；服务器下次发布新配置时照样比它大。以后再改 basicConfig 的内容，把 25 换成更大的数
  function bumpVersion(text) {
    const end = text.indexOf('"data":{');
    const m = end > 0 ? text.slice(0, end).match(/"version":(\d{13})(?=[,}])/) : null;
    return m ? text.slice(0, m.index + 10) + (Number(m[1]) + 25) + text.slice(m.index + 23) : text;
  }
  function patchBasicConfig(text) {
    const KEYS = ["JDHttpToolKit", "JDFoundationConfig", "JDReact", "JDCart", "JDSearch", "JDUniformRecommend", "JDMyJd", "JDPersonalTN", "JDMessage", "JDXView", "JDCronet"];
    // 回包结构是 {"code","msg","version","data":{…},"traceId","configs","metadata":{…}}，metadata 里有同名的模块（存的是实验编号），
    // 所以只在 data 这一段里找：data 的结尾就是紧跟着的顶层键（traceId / configs / metadata 里最先出现的那个）
    const ds = text.indexOf('"data":{');
    if (ds < 0) return wholeBasicConfig(text);
    let de = -1;
    for (const tail of ['},"traceId":', '},"configs":{', '},"metadata":{']) {
      const p = text.indexOf(tail, ds);
      if (p > ds && (de < 0 || p < de)) de = p + 1;
    }
    if (de < 0) return wholeBasicConfig(text);
    const found = [];
    for (const k of KEYS) {
      // 服务器回的是紧凑 JSON，用原生 indexOf 找（比正则、逐字扫都快得多）
      const needle = '"' + k + '":{';
      const at = text.indexOf(needle, ds);
      if (at < 0 || at >= de) continue;
      // data 里同名对象出现不止一次，分不清哪个是顶层的：退回老办法整包处理，保证结果和以前一样
      const again = text.indexOf(needle, at + needle.length);
      if (again >= 0 && again < de) return wholeBasicConfig(text);
      const r = sectionRange(text, at + needle.length - 1);
      if (!r || r[1] > de) return wholeBasicConfig(text);
      let sub;
      try { sub = JSON.parse(text.slice(r[0], r[1])); } catch (_) { return wholeBasicConfig(text); }
      found.push({ k, r, sub, before: JSON.stringify(sub) });
    }
    if (!found.length) return text;
    for (let a = 1; a < found.length; a++) for (let b = 0; b < a; b++) {
      if (found[a].r[0] < found[b].r[1] && found[b].r[0] < found[a].r[1]) return wholeBasicConfig(text); // 段落套在一起，不冒险
    }
    const d = {};
    for (const f of found) d[f.k] = f.sub;
    basicConfig({ data: d });
    // 只拼回真改了的段；从后往前拼，前面的位置不受影响
    found.sort((x, y) => y.r[0] - x.r[0]);
    let out = text, changed = false;
    for (const f of found) {
      const now = JSON.stringify(d[f.k]);
      if (now === f.before) continue;
      out = out.slice(0, f.r[0]) + now + out.slice(f.r[1]);
      changed = true;
    }
    return changed ? out : text;
  }
  function wholeBasicConfig(text) {
    let obj;
    try { obj = JSON.parse(text); } catch (_) { return text; }
    return obj && typeof obj === "object" && basicConfig(obj) ? JSON.stringify(obj) : text;
  }

  function basicConfig(obj) {
    const d = obj.data;
    if (!d || typeof d !== "object") return false;
    if (d.JDHttpToolKit && d.JDHttpToolKit.httpdns) { d.JDHttpToolKit.httpdns.httpdns = "0"; d.JDHttpToolKit.httpdns.dnsvip = ""; }
    if (d.JDHttpToolKit && d.JDHttpToolKit.dnsvipV6) d.JDHttpToolKit.dnsvipV6.dnsvip_v6 = "";
    const fc = d.JDFoundationConfig;
    if (fc && fc.NetworkConfig) { fc.NetworkConfig.encryptTransmission = "0"; fc.NetworkConfig.encryptFailedThreshold = 1; }
    if (fc && fc.PhcEngineConfig) fc.PhcEngineConfig.phcEngineConfig = "0";
    if (d.JDReact && d.JDReact.JDReactDNS) d.JDReact.JDReactDNS.switch = "0";
    if (d.JDCart && d.JDCart.requestEncryption) d.JDCart.requestEncryption.isRequestBodyEncrypt = "0";
    const s = d.JDSearch;
    if (s && s.couponEncryptBodySwitcher) s.couponEncryptBodySwitcher.shouldOpenEncrypt = "0";
    if (s && s.searchRequest) s.searchRequest.isEncryptBody = "0"; // 搜索请求不加密，走普通 HTTPS
    // 消息页底部推荐抽屉（source 101）本地缓存张数改 0，不然接口回空了还显示上次的
    const cc = d.JDUniformRecommend && d.JDUniformRecommend.cacheCardCount;
    if (cc && cc.value && typeof cc.value === "object") cc.value["101"] = "0";
    if (d.JDMyJd && d.JDMyJd.recommendPreloadSwitchV15110) d.JDMyJd.recommendPreloadSwitchV15110.value = "0";
    const ptn = d.JDPersonalTN;
    if (ptn && ptn.TNOtherFloorPerfOptKeys) {
      if (typeof ptn.TNOtherFloorPerfOptKeys === "object") ptn.TNOtherFloorPerfOptKeys.threeInOneFloorCacheOpt = "0";
      else if (typeof ptn.TNOtherFloorPerfOptKeys === "string" && ptn.TNOtherFloorPerfOptKeys.includes("threeInOneFloorCacheOpt")) {
        try { const o = JSON.parse(ptn.TNOtherFloorPerfOptKeys); if (o && typeof o === "object") { o.threeInOneFloorCacheOpt = "0"; ptn.TNOtherFloorPerfOptKeys = JSON.stringify(o); } } catch (_) {}
      }
    }
    const msg = d.JDMessage;
    if (msg && msg.socketmonitor) { msg.socketmonitor.isSocketEstablishedAhead = 0; msg.socketmonitor.isSocketReport = 0; }
    if (msg && msg.pushguide) { msg.pushguide.popUpTimes = "0"; msg.pushguide.requestTimes = "0"; msg.pushguide.pushDialogStyle4 = "0"; }
    if (d.JDXView && d.JDXView.TejiaTabTip && d.JDXView.TejiaTabTip.config) d.JDXView.TejiaTabTip.config.disable = true;
    if (d.JDXView && d.JDXView.xviewLaunchReqOptA2) d.JDXView.xviewLaunchReqOptA2.close = 1;
    // v12：私有加密通道（抓包里首字节 16 5f 58 的连接，模块一直在拦）的开关和走它的接口名单都在 JDCronet 里（加密的），删掉让请求直接走 HTTPS，
    //      省掉每次启动一百多次被拒的连接，也让秒送翻页不用先失败再等十来秒
    // v26：光删不管用（App 接着用以前存下的），要同时写明「关」
    if (d.JDCronet) {
      del(d.JDCronet, ["enc_switch", "enc_businessTask"]);
      d.JDCronet.switch = { enable: "0", switch: "0" };
      d.JDCronet.businessTask = {};
    }
    return true;
  }

  // 开屏广告
  function start(obj) {
    let ch = false;
    if (Array.isArray(obj.images) && obj.images.length) { obj.images = []; ch = true; }
    if (Array.isArray(obj.data) && obj.data.length) { obj.data = []; ch = true; }
    if ("showTimesDaily" in obj && obj.showTimesDaily !== 0) { obj.showTimesDaily = 0; ch = true; }
    return ch;
  }

  // 推荐接口：只动首页（9）/ 特价页（93）/ 购物车（6）/ 消息页抽屉（101），商品卡片流（38 等）原样放行
  function recommend(obj) {
    if (/[?&]appid=MessageCenter(?:&|$)/i.test(url)) {
      for (const k of Object.keys(obj)) delete obj[k];
      Object.assign(obj, { code: "0", hasNext: false, wareInfoList: [], floors: [], data: [], list: [] });
      return true;
    }
    if (fid === "uniformRecommend") {
      // 消息页抽屉：第 1 页带 recommend_message_tab，往下滑的每一页都带 userFlagInfo + isRetry + title（商品卡片流三个都没有）
      const isMsg = (obj.tabTnInfo && JSON.stringify(obj.tabTnInfo).includes("recommend_message_tab")) || ("userFlagInfo" in obj && "isRetry" in obj && "title" in obj);
      if (!isMsg) return false;
      obj.wareInfoList = []; obj.tabs = []; obj.hasNext = false; delete obj.interactiveTab;
      return true;
    }
    if (fid === "uniformRecommend6") { // 购物车底部「快点来看看」
      if (!Array.isArray(obj.wareInfoList)) return false;
      obj.wareInfoList = []; obj.hasNext = false;
      if ("title" in obj) obj.title = "";
      if ("dmTitle" in obj) obj.dmTitle = "";
      return true;
    }
    const home = /^uniformRecommend9[a-z]?$/.test(fid), tejia = fid === "uniformRecommend93"; // v19：首页接口改名 uniformRecommend9c
    if (!home && !tejia) return false;
    let ch = false;
    // v11：特价页商品流上面那排分类（推荐 / 特价权益 / 数码 / 休闲食品…31 个）整排去掉，只看「推荐」
    if (tejia && Array.isArray(obj.tabs) && obj.tabs.length) { obj.tabs = []; delete obj.tabTnInfo; ch = true; }
    const list = obj.wareInfoList;
    if (Array.isArray(list) && list.length) {
      const kept = list.filter((it) => {
        if (!it || isAd(it)) return false;
        if (it.isMonetized === true || it.isMonetized === "true" || it.isMonetized === "True") return false;
        if (String(it.itemType) === "66") return false;          // 直播间卡片
        if (home && String(it.isStoreGoods) === "1") return false; // 首页里的秒送外卖门店商品
        return true;
      });
      if (kept.length && kept.length !== list.length) { obj.wareInfoList = kept; ch = true; }
      // 首页商品点开走完整商品详情页（去掉 rec_mini 沉浸式卡片跳转）
      if (home) for (const it of obj.wareInfoList) if (it && it.jumpUrlType === "rec_mini") { delete it.jumpUrlType; delete it.jumpDesUrl; delete it.isJumpApp; ch = true; }
    }
    return ch;
  }

  // 消息页：「优惠」「互动」照常显示，点进去是空的；红点清零，活动日历去掉
  function queryMessages(obj) {
    let ch = false;
    const isPromo = (x) => x && (/^(?:Promotion|Interact)$/.test(String(x.tabName)) || String(x.accountType) === "2" || String(x.accountType) === "12" || x.tabId === "1_2" || x.tabId === "1_12");
    if (Array.isArray(obj.topTabList)) {
      for (const p of obj.topTabList.filter(isPromo)) {
        if (p.bubblesCount || p.redPoint || p.oldBubblesCount || p.oldRedPoint) ch = true;
        p.bubblesCount = 0; p.oldBubblesCount = 0; p.redPoint = false; p.oldRedPoint = false;
        if ("msgTitle" in p) p.msgTitle = "";
      }
      const cur = typeof obj.index === "number" ? obj.topTabList[obj.index] : null;
      if (cur && isPromo(cur)) {
        if (Array.isArray(obj.msgEntityList) && obj.msgEntityList.length) { obj.msgEntityList = []; ch = true; }
        if (Array.isArray(obj.msgAccountList) && obj.msgAccountList.length) { obj.msgAccountList = []; ch = true; }
        obj.cursor = null;
      }
    }
    if (obj.activityCard) { obj.activityCard = null; ch = true; }
    if (obj.harmonyShowTabFeeds === true) { obj.harmonyShowTabFeeds = false; ch = true; }
    return ch;
  }
  // 点进「优惠」时右上角的「权益中心」按钮
  function accountButton(obj) {
    if (!Array.isArray(obj.button) || !obj.button.some((b) => b && (/rights\.m\.jd\.com/.test(String(b.landPageUrl || "")) || b.name === "权益中心"))) return false;
    obj.button = null;
    return true;
  }
  // 消息页抽屉不吸底、露出高度 0
  function msgConfig(obj) {
    const ab = obj.abtestResultMap;
    let ch = false;
    if (ab && ab.feedStickyBottom && ab.feedStickyBottom.result && ab.feedStickyBottom.result.hitFeedStickyBottom === "1") { ab.feedStickyBottom.result.hitFeedStickyBottom = "0"; ch = true; }
    if (ab && ab.feedHeightTest && ab.feedHeightTest.result && ab.feedHeightTest.result.feedHeight !== "0") { ab.feedHeightTest.result.feedHeight = "0"; ch = true; }
    return ch;
  }
  // 购物车：去「推荐榜单」、优惠福利券卡
  function cart(obj) {
    if (!obj.cartInfo || typeof obj.cartInfo !== "object") return false;
    let ch = del(obj, ["emptyCartRecommendFloor"]);
    if (obj.coupon && typeof obj.coupon === "object" && obj.coupon.couponId) { delete obj.coupon; ch = true; }
    if (obj.cartInfo.isShieldBottomRecommFlag === false) { obj.cartInfo.isShieldBottomRecommFlag = true; ch = true; }
    return ch;
  }

  // 原生活动页：所有页面去弹出浮层；特价页只留商品流楼层
  function babelFloors(obj) {
    let ch = false;
    if (Array.isArray(obj.floatLayerList) && obj.floatLayerList.length) { obj.floatLayerList = []; ch = true; }
    if (isTejia(obj) && Array.isArray(obj.floorList)) {
      const feeds = obj.floorList.filter((f) => f && f.template === "feeds");
      if (feeds.length && feeds.length !== obj.floorList.length) { obj.floorList = feeds; ch = true; }
    }
    return ch;
  }
  // 特价页顶部分栏（推荐 / 9.9包邮 / 今日特价 / 特价二手…）只留第一个「推荐」
  function babelTabs(obj) {
    const mt = obj.upgradeMultiTab;
    if (!isTejia(obj) || !mt || !Array.isArray(mt.topTabList)) return false;
    let ch = false;
    if (mt.topTabList.length > 1) { mt.topTabList = mt.topTabList.slice(0, 1); mt.topTabIndex = 0; ch = true; }
    if (mt.tabConfig && del(mt.tabConfig, ["beckonLayerConfig"])) ch = true; // 进页面 10 秒后飘出来的动图
    return ch;
  }

  // 首页
  function welcomeHome(obj) {
    let ch = false;
    const mt = obj.multipleTabs && obj.multipleTabs.content;
    if (mt && Array.isArray(mt.data)) {
      // 顶栏：首页、秒送一直在；特价、新品看开关
      const keep = new Set(["首页", "秒送"]);
      if (args.top_keep_tejia) keep.add("特价");
      if (args.top_keep_new) keep.add("新品");
      for (const tb of mt.data) {
        if (tb && String(tb.tabName || "").trim() === "特价" && typeof tb.url === "string") {
          const bc = tb.url.match(/[?&]babelChannel=([A-Za-z0-9_]+)/);
          if (bc && bc[1] !== readStore("JDPure_tejia_channel")) writeStore(bc[1], "JDPure_tejia_channel");
        }
      }
      const kept = mt.data.filter((tb) => tb && (keep.has(String(tb.tabName || "").trim()) || String(tb.tabType) === "0"));
      if (kept.length && kept.length !== mt.data.length) { mt.data = kept; ch = true; }
      // v12：「特价」「新品」的链接去掉 mTabId，直接打开商品页，不再套顶部那排分栏（推荐 / 特价二手…）
      for (const tb of mt.data) {
        if (tb && /^(?:特价|新品)$/.test(String(tb.tabName || "").trim()) && typeof tb.url === "string" && /[?&]mTabId=/.test(tb.url)) {
          tb.url = tb.url.replace(/([?&])mTabId=[^&#]*&?/, "$1").replace(/[?&]$/, "");
          ch = true;
        }
      }
    }
    // 右上角轮播活动、活动日历引导、皮肤 / 浮层
    if (del(obj, ["promotionTabs", "calender", "floatLayer", "topBgImgBig", "pullDownFloor", "skinConfig", "searchIcon"])) ch = true;
    if (Array.isArray(obj.webViewFloorList) && obj.webViewFloorList.length) { obj.webViewFloorList = []; ch = true; }
    // v23：后台整段预下载以后要用的首页视频（type: fullload），清空
    if (Array.isArray(obj.futureFloorList) && obj.futureFloorList.length) { obj.futureFloorList = []; ch = true; }
    // 楼层：活动卡片（hybrid）、图标（dynamicIcon，v11 整排去掉）、各种浮层，只留搜索框和商品流
    const DROP = new Set(["hybrid", "dynamicIcon", "bottomXview", "float", "photoCeiling", "ruleFloat", "searchIcon", "topRotate", "tabBarAtmosphere", "xview", "popWindow", "appcenter", "kingkong", "categoryTab", "category", "subTab", "navTab", "topTab", "headTab", "multiTab"]);
    if (filt(obj, "floorList", (fl) => fl && !DROP.has(String(fl.type || "")) && !isAd(fl))) ch = true;
    return ch;
  }

  // 支付完成页 / 订单 / 物流页里的广告楼层
  function payFinish(obj) {
    const AD = new Set(["pay_finish_waimai_rec_floor", "pay_finish_plus_prize_floor", "pay_finish_three_gift_floor", "pay_finish_pull_weed_floor", "pay_finish_nine_box_floor", "pay_finish_compress_nineBox_floor", "pay_finish_channel_flow_floor", "pay_finish_share_growth_floor", "recommendfloor", "recommendFloor", "bannerFloor"]);
    const keep = (f) => f && !AD.has(String(f.mId || f.refId || f.moduleId || f.floorId || "")) && !isAd(f);
    let ch = filt(obj, "floors", keep);
    if (obj.data && filt(obj.data, "floors", keep)) ch = true;
    if (obj.result && filt(obj.result, "floors", keep)) ch = true;
    return ch;
  }
  function myOrderInfo(obj) {
    const AD = new Set(["bannerFloor", "bpDynamicFloor", "plusFloor", "recommendfloor", "recommendFloor", "order_detail_plant_grass", "plantGrassFloor", "waimaiRecFloor"]);
    return filt(obj, "floors", (f) => f && !AD.has(String(f.mId || f.refId || "")));
  }
  function deliverLayer(obj) {
    const AD = new Set(["banner", "jdDeliveryBanner", "recommendfloor", "recommendFloor", "order_detail_plant_grass", "plantGrassFloor"]);
    const a = del(obj, ["bannerInfo"]);
    return filt(obj, "floors", (f) => f && !AD.has(String(f.mId || f.refId || ""))) || a;
  }

  // 我的页
  function personinfo(obj) {
    const DROP = new Set(["bigSaleFloor", "conciseBigSaleFloor", "conciseBigSaleTNFloor", "conciseBigSaleFloorTNLarge", "newBigSaleFloor", "newBigSaleFloorTN", "behaviorFloor", "behaviorFloor_v26", "jdmine_behavior_move", "buyOften", "newAttentionCard", "newStyleAttentionCard", "wmAttentionTN", "elder_attention", "newsFloor", "noticeFloor", "plusFloor", "recommendfloor", "recommendFloor", "recommendFloorTN", "iconToolFloor", "joyFloor", "gameFloor", "loanFloor", "financeFloor", "actionTNFloor"]);
    const WALLET_FLOORS = new Set(["simpleCardFloorTN", "simpleCardFloor_v26", "threeInOneFloor", "threeInOneFloor_v26", "jdmine_threeInOneFloor_v26", "newWalletIdFloor", "walletFloor", "walletFloor_v26"]);
    const WALLET_TPL_RE = /(?:threeInOneFloor|simpleCardFloor|walletFloor)/i;
    const hideWallet = !args.keep_wallet;
    const POP = ["commonPopup", "commonPopup_dynamic", "floatLayer", "equityTips", "equityWindows", "equityFloatLayer", "page_tips", "page_windows", "vpage_windows", "freqCardInfoList", "lottieFatigue", "lottieFatigueInfo", "sidebarXview", "dialogXview", "tipsXview", "newPlusBlackCard", "plusBlackCard", "studentCard", "titleBarIconBubble", "titleBarIconBubbleHeadGp", "serviceStripInfo"];
    const TN = ["bigSaleFloor", "newBigSaleFloor", "conciseBigSaleFloor", "cardList", "cardListStatic", "giftInfo", "lottieList", "lottieFatigue", "redDotList", "bannerList", "tipsInfo", "newsInfo", "concisePlusInfo"];
    if (hideWallet) TN.push("walletList");
    let ch = false;
    const isWalletFloor = (f) => {
      const mid = String(f.mId || ""), rid = String(f.refId || "");
      if (WALLET_FLOORS.has(mid) || WALLET_FLOORS.has(rid)) return true;
      const tc = (f.data && f.data.tnConfig) || f.tnConfig;
      if (tc && typeof tc === "object" && (WALLET_TPL_RE.test(String(tc.templateId || "")) || WALLET_TPL_RE.test(String(tc.url || "")))) return true;
      return false;
    };
    // v28：足迹（liulanjilu）、收藏（shangpinguanzhu）、关注（dianpuguanzhu）、买过那一排，整排原样留下
    const isJd = !/JDWaimai/i.test(ua);
    const KEEP_ACT = new Set(["liulanjilu", "shangpinguanzhu", "dianpuguanzhu"]);
    const isActRow = (f) => { const t = isJd && f.data && f.data.tnData; return !!t && Array.isArray(t.behaviorList) && t.behaviorList.some((b) => !!b && KEEP_ACT.has(String(b.functionId || ""))); };
    const clean = (floors) => {
      if (!Array.isArray(floors)) return floors;
      const out = [];
      for (const f of floors) {
        if (!f || typeof f !== "object") continue;
        if (!isActRow(f) && (DROP.has(String(f.mId || "")) || DROP.has(String(f.refId || "")))) { ch = true; continue; }
        if (hideWallet && isWalletFloor(f)) { ch = true; continue; }
        const d = f.data;
        if (d && typeof d === "object") {
          if (del(d, POP)) ch = true;
          if (Array.isArray(d.commonTips) && d.commonTips.length) { d.commonTips = []; ch = true; }
          if (Array.isArray(d.commonWindows) && d.commonWindows.length) { d.commonWindows = []; ch = true; }
          if (d.commentRemindInfo && Array.isArray(d.commentRemindInfo.infos) && d.commentRemindInfo.infos.length) { d.commentRemindInfo.infos = []; ch = true; }
          const td = d.tnData;
          if (td && typeof td === "object") {
            // v22：订单栏下面的「去评价」条，16.2 挂在订单楼层的 tnData 里（服务器没东西可提醒时回的就是 infos: []）
            if (td.commentRemindInfo && Array.isArray(td.commentRemindInfo.infos) && td.commentRemindInfo.infos.length) { td.commentRemindInfo.infos = []; ch = true; }
            if (del(td, TN)) ch = true;
            if (hideWallet && filt(td, "nodes", (n) => !(n && Array.isArray(n.walletList)))) ch = true;
            // v11：资产栏里的「秒送」券入口
            if (filt(td, "equityList", (q) => !(q && q.functionId === "couponMiaoSong"))) ch = true;
            // v28：资产栏里除了资产本身和「更多」，其他带跳转链接的都是推广
            if (isJd && Array.isArray(td.equityList) && td.equityList.length) for (const k of Object.keys(td)) {
              if (k !== "equityList" && k !== "more" && td[k] && typeof td[k] === "object" && JSON.stringify(td[k]).includes('"jumpUrl"')) { delete td[k]; ch = true; }
            }
          }
          // v11：右上角「设置」上冒出来的「工具」气泡
          const nav = d.topNavigationBar;
          if (nav && Array.isArray(nav.settingInfos)) for (const s of nav.settingInfos) if (s && s.redDot && s.redDot.bubbleText) { delete s.redDot; ch = true; }
        }
        out.push(f);
      }
      return out;
    };
    if (Array.isArray(obj.floors)) obj.floors = clean(obj.floors);
    if (obj.others && Array.isArray(obj.others.floors)) obj.others.floors = clean(obj.others.floors);
    if (del(obj, ["titleBarIconBubble", "titleBarIconBubbleHeadGp", "equityTips", "equityWindows", "equityFloatLayer"])) ch = true;
    return ch;
  }

  // 设置页：最上面加「去广告设置」入口；头像卡片里「我的生活 · 重要的人…」去掉
  function myjdSet(obj) {
    if (!Array.isArray(obj.floors)) return false;
    let ch = false;
    const menu = obj.floors.find((f) => f && f.data && Array.isArray(f.data.nodes) && f.data.nodes.some((n) => n && n.functionId === "tongyong")) ||
      obj.floors.find((f) => f && f.tnConfig && /setting_menu/.test(String(f.tnConfig.templateId || "")) && f.data && Array.isArray(f.data.nodes));
    if (menu && !menu.data.nodes.some((n) => n && n.functionId === "jdpureSetting")) {
      const ref = menu.data.nodes.find((n) => n && n.functionId === "tongyong") || menu.data.nodes[0] || {};
      menu.data.nodes.unshift({
        functionId: "jdpureSetting", icon: ref.icon || "", iconDark: ref.iconDark || ref.icon || "",
        title: { color: (ref.title && ref.title.color) || "#2e2e2e", value: "去广告设置" },
        subtitle: { color: (ref.subtitle && ref.subtitle.color) || "#848484", value: "JDPure 模块开关" },
        showRedDot: 0, redDotType: 0, updateRedDotTime: 0, jumpStyle: 1,
        jumpInfo: { jumpType: 1, needLogin: 0, jumpUrl: "https://pro.m.jd.com/jdpure/settings" }
      });
      ch = true;
    }
    for (const f of obj.floors) {
      const nodes = f && f.data && Array.isArray(f.data.nodes) ? f.data.nodes : [];
      for (const n of nodes) if (n && typeof n === "object" && "lifeInfo" in n) { delete n.lifeInfo; ch = true; }
    }
    return ch;
  }

  // 「逛」页只留「关注」分栏（底栏「逛」本身是主程序写死的，去不掉）
  function discovery(obj) {
    if (!Array.isArray(obj.indexBanner)) return false;
    const kept = obj.indexBanner.filter((b) => b && String(b.title || "").trim() === "关注");
    if (!kept.length || kept.length === obj.indexBanner.length) return false;
    kept[0].redPointStatus = 0;
    obj.indexBanner = kept; obj.defaultTabId = String(kept[0].id); obj.redShowTabId = "";
    return true;
  }
  function newCustomerHb(obj) {
    const d = obj.data;
    if (!d || typeof d !== "object") return false;
    del(d, ["popAlertInfo", "popSignInfo", "flipDownInfo", "layerConfigInfo", "layerGoldCoinCapsuleInfo", "newCustomerSignPopInfo", "popTipInfo", "guideDto", "interactiveInfoParam"]);
    d.isShow = 0; d.popHb = "0"; d.floatType = 0; d.desktopWidgetFlag = false;
    return true;
  }

  // v11：搜索页底部「京东热榜 / 今日热搜 / 数码极客…」榜单（京东和秒送的搜索页都是这个接口），「搜索发现」不动
  function hotSearchTerms(obj) {
    if (!Array.isArray(obj.data) || !obj.data.length) return false;
    obj.data = [];
    return true;
  }

  // v13：从 JSON 文本里剪掉 "key":{...}（连同一个逗号），只认对象值；找不到或结构不对就原样返回。
  //      商品页底部「您有 1 个红包即将过期，快去使用吧」黄条 = tnOverlayDataMap.BottomTipBar
  function cutKey(text, key) {
    const m = new RegExp('"' + key + '"\\s*:\\s*\\{').exec(text);
    if (!m) return text;
    let i = m.index + m[0].length, depth = 1, inStr = false;
    for (; i < text.length && depth; i++) {
      const ch = text.charCodeAt(i);
      if (inStr) { if (ch === 92) i++; else if (ch === 34) inStr = false; }
      else if (ch === 34) inStr = true;
      else if (ch === 123) depth++;
      else if (ch === 125) depth--;
    }
    if (depth) return text;
    let a = m.index, b = i;
    let j = b; while (j < text.length && /\s/.test(text[j])) j++;
    if (text[j] === ",") b = j + 1;
    else { let k = a - 1; while (k >= 0 && /\s/.test(text[k])) k--; if (text[k] === ",") a = k; else if (!(text[k] === "{" && text[j] === "}")) return text; }
    return text.slice(0, a) + text.slice(b);
  }
  // v13：商品页右上角分享键上冒出来的「领福利」气泡（分享裂变活动），分享本身不受影响
  function shareBubble(obj) {
    const d = obj.data;
    if (!d || typeof d !== "object" || !d.bubbleTextContent) return false;
    d.bubbleTextContent = ""; d.redDotStatus = 0; d.hitActivity = false; d.isHitActivity = false;
    return true;
  }

  // v20：订单列表每单下面的引导横条（领购物券、PLUS 权益兑换），按订单号挂在 data.guide 里，整张清空；订单本身和按钮不在这个接口里
  function orderListGuide(obj) {
    const d = obj.data;
    if (!d || typeof d !== "object" || !d.guide || typeof d.guide !== "object" || !Object.keys(d.guide).length) return false;
    d.guide = {};
    return true;
  }

  // 秒送页（hours_home）
  function hoursHome(obj) {
    const r = obj.result;
    if (!r) return false;
    let ch = false;
    const sf = r.config && r.config.searchFloor;
    if (sf && Array.isArray(sf.data)) for (const s of sf.data) if (s && "searchWords" in s) { delete s.searchWords; ch = true; }
    // 顶部图标（floorStyle 37）和运营标签横条整排去掉；v22：京东 App 里设置页打开「秒送 · 保留顶部两排按钮」时这两样都留着（京东外卖 App 不受开关影响）
    const keepTop = !!args.ms_keep_ziti && !/JDWaimai/i.test(ua);
    if (filt(r, "data", (x) => x && (keepTop || (String(x.floorStyle) !== "37" && !(x.tnConfigVO && x.tnConfigVO.businessCode === "nearby_HourlyGo_Operation_Tags"))) && !isAd(x))) ch = true;
    // v11：独立秒送页顶部「常点 · 首页 · 购物」去掉「常点」
    const tt = r.config && r.config.topTabFloor;
    if (tt && Array.isArray(tt.data) && tt.data.length > 1) {
      const kept = tt.data.filter((t) => !(t && String(t.tabName || t.name || "").trim() === "常点"));
      if (kept.length && kept.length !== tt.data.length) {
        if (!kept.some((t) => t && t.selectFlag)) { const home = kept.find((t) => t && String(t.tabName) === "首页"); if (home && "selectFlag" in home) home.selectFlag = 1; }
        tt.data = kept; ch = true;
      }
    }
    return ch;
  }
  // 外卖首页信息流（hours_feeds_xxxx）
  function hoursFeeds(obj) {
    const r = obj.result;
    if (!r) return false;
    let ch = false;
    // 「钓个外卖 · 再享6折 · 领券中心 · 签到领券」横条（92 / Operation_Tags）、「超级补贴」（38 / HotProductFloor）
    // v21：设置页的两个开关打开时，对应那层不算要去的（下面只对京东 App 删，京东外卖 App 这两层一直保留）
    const keepZiti = !!args.ms_keep_ziti, keepButie = !!args.ms_keep_butie;
    const isAdFloor = (x) => {
      const bc = String((x && x.tnConfigVO && x.tnConfigVO.businessCode) || "");
      if (!x) return false;
      if (bc === "HourlyGo_HotProductFloor") return !keepButie;
      return (String(x.floorStyle) === "92" || bc === "nearby_HourlyGo_Operation_Tags") && !keepZiti;
    };
    // v16：京东外卖 App 里这两层原样保留（删空会让筛选栏盖住第一家店，留空壳又多一条白条）；京东 App 的秒送页照旧去掉
    const hcf = r.homeChannelFloorVOS;
    if (!/JDWaimai/i.test(ua) && Array.isArray(hcf) && hcf.some(isAdFloor)) {
      r.homeChannelFloorVOS = hcf.filter((x) => x && !isAdFloor(x));
      ch = true;
    }
    // v11：插在店铺中间的横幅（今日特价 / 偏好助手 = type 220 CMS_Banner）、超市穿插（type 210 Retail_Hot_Products）
    if (Array.isArray(r.feedsDataList)) {
      for (const tab of r.feedsDataList) {
        if (!tab || !Array.isArray(tab.feedsDataVOList)) continue;
        const before = tab.feedsDataVOList.length;
        const kept = tab.feedsDataVOList.filter(isStoreItem);
        if (kept.length && kept.length !== before) {
          tab.feedsDataVOList = kept;
          if ("feedsTabDataSize" in tab) tab.feedsTabDataSize = typeof tab.feedsTabDataSize === "number" ? kept.length : String(kept.length); // 条数和列表对上（原来是字符串）
          ch = true;
        }
      }
    }
    return ch;
  }
  // 店铺流里插播的横幅（今日特价 / 偏好助手 = CMS_Banner）、超市穿插（Retail_Hot_Products）
  function isStoreItem(x) {
    return !!x && !/^HourlyGo_(?:CMS_Banner|Retail_Hot_Products\w*)$/.test(String((x.tnConfigVO && x.tnConfigVO.businessCode) || ""));
  }
  // v12：往下滑翻页（hours_feeds_page，第 2 页起）同样去插播；feedsTabDataSize 是累计条数，删几条就减几条
  function hoursFeedsPage(obj) {
    const r = obj.result;
    if (!r || !Array.isArray(r.data)) return false;
    const kept = r.data.filter(isStoreItem);
    const n = r.data.length - kept.length;
    if (!n || !kept.length) return false;
    r.data = kept;
    if (r.feedsTabDataSize != null && !isNaN(Number(r.feedsTabDataSize))) {
      const v = Math.max(0, Number(r.feedsTabDataSize) - n);
      r.feedsTabDataSize = typeof r.feedsTabDataSize === "number" ? v : String(v);
    }
    return true;
  }
  function wmHome(obj) {
    if (!Array.isArray(obj.floors)) return false;
    // v12：「每日赚钱 · 超级月卡 · 领券中心 · 亲密卡 · 签到领券」那一排 = newIconfloorTN
    const keepWallet = !!args.keep_wallet;
    const isWmWallet = (f) => f.mId === "newWalletIdFloor" || f.refId === "newWalletIdFloor" || /walletFloor|threeInOneFloor|simpleCardFloor/i.test(String((f.data && f.data.tnConfig && f.data.tnConfig.templateId) || ""));
    obj.floors = obj.floors.filter((f) => f && (keepWallet || !isWmWallet(f)) && f.mId !== "recommendfloor" && f.refId !== "newIconfloorTN");
    const TNW = keepWallet ? ["newsInfo", "cardList", "cardListStatic"] : ["newsInfo", "cardList", "cardListStatic", "walletList"];
    for (const f of obj.floors) if (f.data && f.data.tnData) del(f.data.tnData, TNW);
    return true;
  }
  function dianping(obj) {
    const d = obj.data;
    if (!d || !(d.tabList || d.searchDTO || d.wishlistDTO)) return false;
    let ch = false;
    if (d.searchDTO && del(d.searchDTO, ["searchWords"])) ch = true;
    if (d.wishlistDTO && del(d.wishlistDTO, ["bubbleTip"])) ch = true;
    if (Array.isArray(d.tabList)) {
      d.tabList = d.tabList.filter((t) => t && (t.code === "recommendation" || t.code === "find_food")).map((t) => {
        if (t.code === "recommendation" && Array.isArray(t.dpHomeFeedTabResultDTOList)) t.dpHomeFeedTabResultDTOList = t.dpHomeFeedTabResultDTOList.slice(0, 2);
        t.dpHomeBannerResultDTOList = [];
        return t;
      });
      ch = true;
    }
    return ch;
  }
  function tabHomeInfo(obj) { return obj.result ? del(obj.result, ["iconInfo", "roofTop"]) : false; }
  function floorDataForColor(obj) {
    if (!obj.CHANNEL_FLOOR_RES || !obj.CHANNEL_FLOOR_RES.itemDataMap) return false;
    obj.CHANNEL_FLOOR_RES.itemDataMap = {};
    return true;
  }

  // ───────────────────────── 本地设置页 ─────────────────────────
  // 京东「设置 → 去广告设置」打开 https://pro.m.jd.com/jdpure/settings：请求阶段直接返回页面，不连京东服务器；
  // 保存 POST /jdpure/save 写进 Surge 本地存储 JDPure_settings，/jdpure/reset 删掉它，回到模块参数
  function settingsPage() {
    const ITEMS = [
      { k: "top_keep_tejia", n: "首页顶栏保留「特价」", d: "关掉就没有特价页" },
      { k: "top_keep_new", n: "首页顶栏保留「新品」" },
      { k: "keep_wallet", n: "「我的」页保留钱包", d: "白条、金条、银行卡、钱包那一栏，京东和京东外卖都算" },
      { k: "ms_keep_ziti", n: "秒送 · 保留顶部两排按钮", d: "自营秒送、外卖、超市秒送、咖啡奶茶、买药秒送，京东旅行、自提、领券中心…那两排；只管京东 App" },
      { k: "ms_keep_butie", n: "秒送 · 保留超级补贴", d: "秒送页的「超级补贴」商品楼层；只管京东 App（京东外卖 App 本来就留着）" }
    ];
    const reply = (status, type, b) => echo(status, { "Content-Type": type, "Cache-Control": "no-store, no-cache, must-revalidate" }, b);
    const readReqJson = () => {
      if (!$request) return null;
      let raw = typeof $request.body === "string" ? $request.body : "";
      if (!raw && $request.bodyBytes) {
        try {
          const u8 = $request.bodyBytes instanceof Uint8Array ? $request.bodyBytes : new Uint8Array($request.bodyBytes);
          if (typeof TextDecoder !== "undefined") raw = new TextDecoder("utf-8").decode(u8);
          else { let s = ""; for (let i = 0; i < u8.length; i++) s += String.fromCharCode(u8[i]); raw = decodeURIComponent(escape(s)); }
        } catch (_) { raw = ""; }
      }
      if (!raw) return null;
      try { const o = JSON.parse(raw); return o && typeof o === "object" ? o : null; } catch (_) { return null; }
    };
    if (/\/jdpure\/save(?:\?|$)/.test(url)) {
      const inc = readReqJson() || {};
      const qIdx = url.indexOf("?");
      if (qIdx >= 0) {
        for (const pair of url.slice(qIdx + 1).split("&")) {
          const eq = pair.indexOf("=");
          if (eq <= 0) continue;
          let k = pair.slice(0, eq), v = pair.slice(eq + 1);
          try { k = decodeURIComponent(k); v = decodeURIComponent(v); } catch (_) {}
          if (k && v !== "") inc[k] = Number(v) ? 1 : 0;
        }
      }
      const clean = {};
      for (const it of ITEMS) if (it.k in inc) clean[it.k] = Number(inc[it.k]) ? 1 : 0;
      if (!Object.keys(clean).length) return reply(400, "application/json", '{"ok":false}');
      const payload = JSON.stringify(clean);
      writeStore(payload, SETTINGS_KEY);
      let ok = true;
      if (store) {
        try {
          const check = JSON.parse(readStore(SETTINGS_KEY) || "null");
          ok = !!check && ITEMS.every((it) => !(it.k in clean) || Number(check[it.k]) === clean[it.k]);
        } catch (_) { ok = false; }
      }
      return reply(ok ? 200 : 400, "application/json", JSON.stringify({ ok, cur: clean }));
    }
    if (/\/jdpure\/reset(?:\?|$)/.test(url)) { writeStore(null, SETTINGS_KEY); return reply(200, "application/json", '{"ok":true}'); }
    const data = JSON.stringify({ items: ITEMS, cur: args, saved: !!saved }).replace(/</g, "\\u003c");
    const html = '<!DOCTYPE html><html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><title>去广告设置</title><style>' +
      ':root{--bg:#f2f2f7;--card:#fff;--fg:#1c1c1e;--sub:#8e8e93;--line:#e5e5ea;--acc:#ff3b30}' +
      '@media(prefers-color-scheme:dark){:root{--bg:#000;--card:#1c1c1e;--fg:#f2f2f7;--line:#38383a}}' +
      '*{box-sizing:border-box;-webkit-tap-highlight-color:transparent}body{margin:0;background:var(--bg);color:var(--fg);font:16px -apple-system,"PingFang SC",sans-serif;padding:12px 16px calc(96px + env(safe-area-inset-bottom))}' +
      '.card{background:var(--card);border-radius:12px;overflow:hidden;margin-top:8px}.row{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:12px 16px;border-top:1px solid var(--line)}.row:first-child{border-top:0}' +
      '.d{font-size:12px;color:var(--sub);margin-top:3px}.sw{position:relative;width:51px;height:31px;flex:none}.sw input{display:none}' +
      '.sw i{position:absolute;inset:0;border-radius:31px;background:var(--line)}.sw i:after{content:"";position:absolute;left:2px;top:2px;width:27px;height:27px;border-radius:50%;background:#fff;box-shadow:0 2px 4px rgba(0,0,0,.2);transition:transform .15s}' +
      '.sw input:checked+i{background:#34c759}.sw input:checked+i:after{transform:translateX(20px)}' +
      '.bar{position:fixed;left:0;right:0;bottom:0;display:flex;gap:10px;padding:10px 16px calc(10px + env(safe-area-inset-bottom));background:var(--bg)}' +
      '.bar button{flex:1;height:46px;border:0;border-radius:12px;font-size:16px;font-weight:600;white-space:nowrap}.save{background:var(--acc);color:#fff}.reset{background:var(--card);color:var(--fg)}' +
      '.note{font-size:12px;color:var(--sub);margin:8px 4px}#toast{position:fixed;left:50%;top:40%;transform:translateX(-50%);background:rgba(0,0,0,.8);color:#fff;padding:10px 18px;border-radius:10px;font-size:14px;display:none}' +
      '</style></head><body><div class="note" id="src"></div><div class="card" id="app"></div>' +
      '<div class="note">首页底栏左边的 AI 助手「东东」：在京东「我的 → 设置 → 通用」里关掉「APP底部AI入口」就没了（模块改不了它）。<br>其余去广告功能一直开着。保存后把京东划掉重新打开生效；点「恢复默认」全部回到默认。</div>' +
      '<div class="bar"><button class="reset" id="reset">恢复默认</button><button class="save" id="save">保存</button></div><div id="toast"></div>' +
      '<script>var D=' + data + ';var V={};var CBS={};D.items.forEach(function(it){V[it.k]=D.cur[it.k]?1:0});' +
      'var src=document.getElementById("src");src.textContent=D.saved?"当前用的是这里保存过的设置":"当前用的是默认设置";' +
      'var app=document.getElementById("app");D.items.forEach(function(it){var r=document.createElement("div");r.className="row";' +
      'var t=document.createElement("div");t.textContent=it.n;if(it.d){var s=document.createElement("div");s.className="d";s.textContent=it.d;t.appendChild(s)}r.appendChild(t);' +
      'var l=document.createElement("label");l.className="sw";var cb=document.createElement("input");cb.type="checkbox";cb.checked=!!V[it.k];CBS[it.k]=cb;cb.onchange=function(){V[it.k]=cb.checked?1:0};' +
      'l.appendChild(cb);l.appendChild(document.createElement("i"));r.appendChild(l);app.appendChild(r)});' +
      'function toast(m){var t=document.getElementById("toast");t.textContent=m;t.style.display="block";setTimeout(function(){t.style.display="none"},1600)}' +
      'document.getElementById("save").onclick=function(){D.items.forEach(function(it){if(CBS[it.k])V[it.k]=CBS[it.k].checked?1:0});var qs=D.items.map(function(it){return encodeURIComponent(it.k)+"="+(V[it.k]?1:0)}).join("&")+"&_t="+Date.now();fetch("/jdpure/save?"+qs,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(V)}).then(function(r){return r.json()}).then(function(j){if(j&&j.ok){if(j.cur)D.items.forEach(function(it){if(it.k in j.cur){V[it.k]=j.cur[it.k]?1:0;if(CBS[it.k])CBS[it.k].checked=!!V[it.k]}});toast("已保存，重开京东生效");src.textContent="当前用的是这里保存过的设置"}else{toast("保存失败")}}).catch(function(){toast("保存失败：代理软件没接住请求")})};' +
      'var armed=0;document.getElementById("reset").onclick=function(){var b=this;if(!armed){armed=1;b.textContent="再点一次确认";setTimeout(function(){armed=0;b.textContent="恢复默认"},2500);return}fetch("/jdpure/reset?_t="+Date.now()).then(function(r){return r.json()}).then(function(j){if(j&&j.ok){toast("已恢复默认，重开京东生效");setTimeout(function(){location.replace("/jdpure/settings?_t="+Date.now())},700)}else{toast("恢复默认失败")}}).catch(function(){toast("恢复默认失败：代理软件没接住请求")})};' +
      '</script></body></html>';
    return reply(200, "text/html; charset=utf-8", html);
  }
}
try { jdpure(); } catch (_) { $done({}); }
