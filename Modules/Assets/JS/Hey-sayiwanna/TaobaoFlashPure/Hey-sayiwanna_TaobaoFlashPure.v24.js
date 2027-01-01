// TaobaoFlashPure.v24.js — 淘宝闪购（饿了么 12.11+）去广告与界面精简 v24 (Hey-sayiwanna)
// v24：首页店铺流里带「广告」标的店（商家买的排位，都是能正常点外卖的真店）不再删，原样显示；横幅、轮播等广告卡片照旧去掉。
//      广告店多的地区（成都实测 6～9 成）删完每页只剩一两家，内容不满一屏滑不动，App 就不加载下一页。
// v23：首页店铺流某一页全是竞价广告店时，删空后 App 不再往下翻、一直「加载中」；这种页补回上一家刚显示过的正常店，翻页继续。
// 同一份脚本通用 Surge / Loon / Quantumult X；Surge 的 Map Local 在 Loon / QX 由请求阶段本地应答代替。
// v22：淘宝「闪购」频道顶部「订单 · 我的闪购」前面加「搜索」（淘宝里这个页面不画自己的搜索框；地址用淘宝国内版闪购搜索框的官方入口）。
//      在淘宝里打开去广告设置页时，多一行跳到 Hey淘宝Global！ 的设置。淘宝闪购 App 不变。
// v21：爆品团频道页（channel.pagequery）去顶部「疯爆价 · 官方加补 全站低价」大卡片和右下「满 2 立减」悬浮图。
//      淘宝 App 里的「闪购」频道（请求头 x-appkey=21380790，淘宝闪购 App 是 24894833，下面三项只认淘宝）：
//      去「免单 / 奶茶自由」悬浮球（frontend_float_template）；顶部按钮（miniapp_xsd_kingkong）按去广告设置处理；
//      「我的闪购 → 去广告设置」改用淘宝能打开的 https 地址（原来的 eleme:// 淘宝打不开）。
// v20：订单详情页去三样：地图右下角「免单 / 开卡领取」浮标（ALSC_ELEMAP_GAMEWINDOW 广告位，在 header 的 triggerService 和
//      afterPurchaseService 里）、「本单限时福利」跨频道红包（order.detail.tb.window）、页面底部商品推荐流（order_detail_feeds）。
//      订单状态、地图、骑手、商品、客服 / 刷新 / 分享按钮、店铺集点返红包都不动。
// v19：底栏 AI 点外卖查清了：服务器底栏接口把中间自带的「爆红包」换成 AI 点外卖，App 把它存在本地；
//      模块一直本地回空这个接口，所以开着模块卸载重装一次，中间就变回爆红包。v16–v18 的实验开关、
//      eleme_tabbar 改写、Surge 参数 tab_api 全部撤掉；设置页和模块说明里写明「卸载重装一次」。
//      开过旧开关的手机：启动配置原样放行一次底栏开关，App 自己换回服务器原值。
// v18：抓到底栏接口真实返回了：AI 点外卖是 fields.tab2rdConfig（第二栏换成 AICHAT）加 fields.AICHAT[].ifChange="true"。
//      「去掉底栏 AI 点外卖」打开且模块参数 tab_api=off 时，删掉 tab2rdConfig、把 ifChange 改成 "false"；
//      默认（tab_api=bottomtab）底栏接口照旧本地回空，和 v17 一样。
// v17：AI 点外卖底栏实验第二步（只在 Surge 上、只对改了模块参数的人生效）：模块参数 tab_api 默认 bottomtab，
//      底栏接口照旧本地回空，和 v16 完全一样；改成 off 后底栏接口放行到服务器，这里把返回里的 AI 那一栏删掉
//      （「去掉底栏 AI 点外卖」开着时），并附上 _tbpure_diag（底栏原文和删了什么），方便抓包看格式。
// v16：去广告设置新增「去掉底栏 AI 点外卖（实验）」：打开后把启动配置里的底栏开关 eleme_tabbar 换成
//      eleme_tabbar_update=0（本地给出，md5 对得上），让 App 不再用服务器下发的底栏；默认关，行为和 v15 一样
//      开过再关，会原样放行服务器的底栏开关，App 自己换回来。
// v15：去广告设置新增两个开关：搜索页「搜索发现」和推荐榜单（专属好店 / 为你精选，默认显示）；
//      「我的」页「我的关注 · 常点的店」卡片（AI 点外卖版排在更多功能上面，默认去掉）。
// v14：会员页（悦享频道、超级吃货卡等）不管开关都原样放行，关着开关从「我的」页的「超级吃货卡」点进去也不再白屏；
//      「悦享会员」开关只管「我的」页顶部会员卡和「购卡即享优惠」字样。「天天红包」领券中心一直只留领券和券列表。
// v13：「悦享会员」开关（去广告设置 →「我的」页）。
//      首页下拉露出的深蓝底是「二楼」互动中心：去掉 AB 实验里的二楼地址，下拉只剩普通刷新。
//      精简：设置只读一次；网关本地应答的正则共用前缀；历史版本说明移到 git 提交记录
function tbpure() {
  const IS_LOON = typeof $loon !== "undefined";
  const IS_QX = !IS_LOON && (typeof $task !== "undefined" || (typeof $prefs !== "undefined" && typeof $persistentStore === "undefined"));
  const url = (typeof $request !== "undefined" && $request && $request.url) || "";
  const rStore = (k) => { try { return IS_QX ? $prefs.valueForKey(k) : $persistentStore.read(k); } catch (_) { return null; } };
  const wStore = (v, k) => {
    try {
      if (IS_QX) return v ? $prefs.setValueForKey(v, k) : $prefs.removeValueForKey(k);
      return $persistentStore.write(v, k);
    } catch (_) { return false; }
  };
  const echo = (status, type, body) => {
    const headers = { "Content-Type": type, "Cache-Control": "no-store" };
    return IS_QX ? $done({ status: "HTTP/1.1 " + status + (status === 200 ? " OK" : " Bad Request"), headers, body })
                 : $done({ response: { status, headers, body } });
  };
  const SET_KEY = "TaobaoFlashPure_settings", POOL_KEY = "TaobaoFlashPure_kk_pool", FILT_KEY = "TaobaoFlashPure_filter_cache_mini", TB_POOL_KEY = "TaobaoFlashPure_kk_pool_tb";

  // ── 请求阶段：去广告设置页；Loon / QX 的本地应答（Surge 用 Map Local，不会走到这里）──
  if (typeof $response === "undefined") {
    if (url.includes("/tbpure/")) return settingsPage();
    const OK = '"ret":["SUCCESS::调用成功"]';
    const EMPTY_PAGE = '{"data":{"data":{},"structure":{"root":[]}},' + OK + ',"v":"1.0"}';
    const GW = (p) => new RegExp("^https?:\\/\\/(?:[\\w-]+\\.)?ele\\.me\\/gw\\/mtop\\." + p);
    const LOCAL = [
      [GW("alsc\\.eleme\\.bootup\\.screen\\.data\\.get\\/"), '{"data":{"code":0,"data":{"fields":{"cacheStrategy":1,"items":[],"ext":{},"content":{"compareThresholdValue":0}},"items":[]},"message":"SUCCESS"},' + OK + ',"v":"1.0"}'],
      [GW("alsc\\.eleme\\.trigger\\.respond(?:\\.v\\d+)?\\/"), '{"data":{"code":"500","errorName":"TRIGGER_DECISION_EMPTY","isSuccess":false,"msg":"触点供给决策空"},' + OK + ',"v":"1.0"}'],
      [GW("alsc\\.eleme\\.trigger\\.opportunity\\.query\\/"), '{"data":{"code":"200","data":{"events":{},"features":[],"opportunities":[]},"errorName":"SUCCESS","isSuccess":true,"msg":"请求成功"},' + OK + ',"v":"1.0"}'],
      [GW("alsc\\.card\\.carddatarecallfacade\\/.+?%22bizSource%22%3A%22app_popup%22"), '{"data":{"data":{},"resulFlag":true,"resultMsg":"SUCCESS"},' + OK + ',"v":"1.0"}'],
      [GW("alsc\\.eleme\\.(?:secondfloor|cart\\.feeds)\\/"), EMPTY_PAGE],
      [GW("alsc\\.eleme\\.bottomtab\\/"), '{"data":{"fields":{},"userTracks":{}},' + OK + ',"v":"1.0"}'],
      [GW("(?:o2o\\.ad(?:\\.(?:exposure|click)\\.get)?|life\\.ad\\.click\\.get|alsc\\.kbtcdp\\.ele\\.(?:feedback|batchfeedback)|alsc\\.notify\\.marketbanneruserfeedback|alsc\\.playgame\\.widget\\.token\\.query|alsc\\.eleme\\.miniapp\\.popup|eleme\\.bulletin|taobao\\.upp\\.service\\.gateway)\\/"), '{"data":{},' + OK + '}'],
      [/^https?:\/\/(?:acs|guide-acs)\.m\.taobao\.com\/gw\/mtop\.(?:o2o\.ad\.gateway\.get|alibaba\.advertisementservice\.getadv|etao\.noah\.query\/.*tao_splash|fliggy\.crm\.screen\.(?:allresource|predict)|alimama\.etao\.config\.query\/.+?etao_advertise|film\.mtopadvertiseapi\.queryadvertise|taobao\.(?:wireless\.home\.splash|cloudvideo\.video\.query))/, '{"data":{},' + OK + '}']
    ];
    for (const [re, body] of LOCAL) if (re.test(url)) return echo(200, body[0] === "{" ? "application/json" : "text/plain", body);
    return $done({});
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
  const hasAny = (s, arr) => arr.some((x) => s.includes(x));
  // 淘宝 App（不是淘宝闪购 App）发的请求
  const IS_TB = (() => {
    const h = (typeof $request !== "undefined" && $request && $request.headers) || {};
    for (const k of Object.keys(h)) if (k.toLowerCase() === "x-appkey") return String(h[k]) === "21380790";
    return false;
  })();
  // 在 JSON 原文 [from, to) 范围里找 "key": 后面的对象 / 数组，返回 {k: 键的起点, start, end}（跳过字符串里的括号）
  const span = (s, from, to, key) => {
    const kq = '"' + key + '"';
    let i = s.indexOf(kq, from);
    while (i >= 0 && i < to) {
      let j = i + kq.length;
      while (s[j] === " ") j++;
      if (s[j] === ":") {
        j++;
        while (s[j] === " ") j++;
        if (s[j] === "{" || s[j] === "[") {
          let depth = 0, inStr = false;
          for (let q = j; q < to; q++) {
            const c = s[q];
            if (inStr) { if (c === "\\") q++; else if (c === '"') inStr = false; continue; }
            if (c === '"') inStr = true;
            else if (c === "{" || c === "[") depth++;
            else if (c === "}" || c === "]") { if (--depth === 0) return { k: i, start: j, end: q + 1 }; }
          }
          return null;
        }
      }
      i = s.indexOf(kq, i + kq.length);
    }
    return null;
  };
  // 数组原文 [start, end) 里每个元素的起止位置
  const elems = (s, start, end) => {
    const out = [];
    let depth = 0, inStr = false, b = -1;
    for (let q = start + 1; q < end - 1; q++) {
      const c = s[q];
      if (inStr) { if (c === "\\") q++; else if (c === '"') inStr = false; continue; }
      if (c === " " || c === "\n" || c === "\r" || c === "\t") continue;
      if (b < 0) b = q;
      if (c === '"') inStr = true;
      else if (c === "{" || c === "[") depth++;
      else if (c === "}" || c === "]") depth--;
      else if (c === "," && depth === 0) { out.push([b, q]); b = -1; }
    }
    if (b >= 0) { let e = end - 1; while (e > b && /\s/.test(s[e - 1])) e--; out.push([b, e]); }
    return out;
  };
  // 删掉一个 "key": 值 成员，连带它前面或后面的逗号
  const dropMember = (s, sp) => {
    let a = sp.k, b = sp.end;
    let r = b; while (s[r] === " ") r++;
    if (s[r] === ",") return s.slice(0, a) + s.slice(r + 1);
    let l = a - 1; while (l >= 0 && s[l] === " ") l--;
    if (s[l] === ",") return s.slice(0, l) + s.slice(b);
    return s.slice(0, a) + s.slice(b);
  };
  const send = (obj, dropHeaders) => {
    const body = JSON.stringify(obj);
    if (!dropHeaders) return $done({ body });
    const headers = Object.assign({}, $response.headers || {});
    for (const hk of Object.keys(headers)) if (dropHeaders.test(hk)) delete headers[hk];
    return $done({ headers, body });
  };
  const KK_DROP = new Set(["0元领水果", "免费领水果", "天天抽奖", "天天赚现金", "天天夺宝", "赚吃货豆", "借钱", "信用卡", "数字藏品", "先享后付", "下单返"]);
  const isDropKk = (n, bc) => KK_DROP.has(n) || bc.startsWith("JR#") || ["XXHF#1", "YH#1", "YH#4", "YH#7", "YH#9"].includes(bc);
  const DROP_FUNC = new Set(["下单返", "天天赚现金", "天天夺宝", "天天抽奖", "免费领水果", "0元领水果", "邀友跑单", "合作开店", "先享后付", "小饿评审", "碳账户", "我的公益", "借钱", "信用卡"]);

  // ── 配置下发：全局弹窗引擎、天降红包刷新 ──
  if (url.includes("expired-exp-config.json")) {
    if (!hasAny(raw, ["globalTriggerEngine", "eleme_global_trigger_jgs_popup_template", "home_recommendList_refreshEnable_tianjiang"])) return $done({});
    const next = raw
      .replace(/"globalTriggerEngine"\s*:\s*"(?:\\.|[^"\\])*"/g, '"globalTriggerEngine":"{}"')
      .replace(/"eleme_global_trigger_jgs_popup_template\\":\\"1\\"/g, '"eleme_global_trigger_jgs_popup_template\\":\\"0\\"')
      .replace(/"home_recommendList_refreshEnable_tianjiang"\s*:\s*"(?:\\.|[^"\\])*"/g, '"home_recommendList_refreshEnable_tianjiang":"{\\"enable\\":\\"0\\"}"');
    if (next === raw) return $done({});
    const headers = Object.assign({}, $response.headers || {});
    for (const hk of Object.keys(headers)) if (/^(?:content-length|etag|content-md5|x-oss-hash-crc64ecma|last-modified)$/i.test(hk)) delete headers[hk];
    return $done({ headers, body: next });
  }

  if (url.includes("alsc-config.ele.me/api/config/app/route")) {
    const NS = ["popupWindow_globalConfig", "et_home_return", "ios_extlink_page", "extlink_page", "bootup_screen_config", "eleme_splash_config", "eleme_tabbar", "ele_tab_container", "eleme_iOS_H3", "lmagex_prepush_config_home", "lmagex_prepush_config"];
    if (!hasAny(raw, NS)) return $done({});
    const obj = JSON.parse(raw), DROP_NS = new Set(NS);
    if (!obj || !obj.data || !Array.isArray(obj.data.allNamespaces)) return $done({});
    let ch = false;
    // 开过 v16–v18 实验开关的手机：底栏开关原样放行，让 App 换回服务器原值（eleme_tabbar_update=1）
    if (rStore("TaobaoFlashPure_tab_touched") === "1") DROP_NS.delete("eleme_tabbar");
    if (filt(obj.data, "allNamespaces", (it) => !DROP_NS.has(String((it && it.namespace) || "")))) ch = true;
    return ch ? send(obj, /^(?:content-length|etag)$/i) : $done({});
  }

  // ── 订单详情页：地图上的免单 / 开卡浮标、「本单限时福利」红包、底部商品推荐流 ──
  // 只在原文上精确删这几段，其余内容一个字节不动（整包重新序列化会把 1.0 写成 1，订单页数字多，不冒这个险）
  if (url.includes("mtop.alsc.eleme.order.detail.")) {
    const AD_MARK = "ALSC_ELEMAP_GAMEWINDOW";
    let out = raw;
    if (url.includes("order.detail.tb.window")) {
      const sp = span(out, 0, out.length, "orderDetailTbWindow");
      if (sp && out[sp.start] === "[" && sp.end - sp.start > 2) out = out.slice(0, sp.start) + "[]" + out.slice(sp.end);
    } else {
      if (!hasAny(raw, [AD_MARK, '"order_detail_feeds"'])) return $done({});
      // 页头里的地图浮标：triggerService 只删带浮标广告位的那几项；afterPurchaseService（购后浮标）带广告位才整段删
      let svc = span(out, 0, out.length, "order_detail_services");
      if (svc && out.slice(svc.start, svc.end).includes(AD_MARK)) {
        const tr = span(out, svc.start, svc.end, "triggerService");
        if (tr && out[tr.start] === "[") {
          const els = elems(out, tr.start, tr.end);
          const keep = els.filter((e) => !out.slice(e[0], e[1]).includes(AD_MARK));
          if (keep.length !== els.length) out = out.slice(0, tr.start) + "[" + keep.map((e) => out.slice(e[0], e[1])).join(",") + "]" + out.slice(tr.end);
        }
        svc = span(out, 0, out.length, "order_detail_services");
        const ap = svc && span(out, svc.start, svc.end, "afterPurchaseService");
        if (ap && out.slice(ap.start, ap.end).includes(AD_MARK)) out = dropMember(out, ap);
      }
      // 页面底部商品推荐流：清空列表并告诉 App 没有下一页
      const fd = span(out, 0, out.length, "order_detail_feeds");
      if (fd) {
        const it = span(out, fd.start, fd.end, "items");
        if (it && out[it.start] === "[" && it.end - it.start > 2) {
          out = out.slice(0, it.start) + "[]" + out.slice(it.end);
          const fd2 = span(out, 0, out.length, "order_detail_feeds");
          const eb = fd2 && span(out, fd2.start, fd2.end, "extendBlock");
          if (eb) {
            const seg = out.slice(eb.start, eb.end), seg2 = seg.replace(/"hasMore":\s*true/, '"hasMore":false');
            if (seg2 !== seg) out = out.slice(0, eb.start) + seg2 + out.slice(eb.end);
          }
        }
      }
    }
    if (out === raw) return $done({});
    try { JSON.parse(out); } catch (_) { return $done({}); }
    return $done({ body: out });
  }

  // ── 消息：底栏红点、消息中心推广、红包助手 ──
  if (url.includes("notify.querymisthomecenterbyuserid")) {
    const next = raw.replace(/"activityMsgUnReadCount"\s*:\s*"[1-9]\d*"/g, '"activityMsgUnReadCount":"0"');
    return next !== raw ? $done({ body: next }) : $done({});
  }

  if (url.includes("notify.msgcenterfirstpageinfo") || url.includes("notify.msgcentersecondpageinfo")) {
    const keepHb = getCfg().keep_hb;
    if (!hasAny(raw, ['"marketBanner"', '"热门活动"', '"accountId":349', '"subjectId":"130321"', '"exposureMsgAccountInfoList":[{'].concat(keepHb ? [] : ["红包助手"]))) return $done({});
    const obj = JSON.parse(raw), d = obj && obj.data;
    if (!d || typeof d !== "object") return $done({});
    let ch = del(d, ["marketBanner"]);
    if (Array.isArray(d.exposureMsgAccountInfoList) && d.exposureMsgAccountInfoList.length) { d.exposureMsgAccountInfoList = []; ch = true; }
    if (filt(d, "notifyMsgs", (m) => m && m.accountName !== "热门活动" && String(m.accountId || "") !== "349" && String(m.subjectId || "") !== "130321")) ch = true;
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
    // 红包助手：设置里关掉「保留」才去掉（平台消息清空后 App 只会显示「暂无消息」空白）
    if (!keepHb && raw.includes("红包助手")) dropHb(d, 0);
    return ch ? send(obj) : $done({});
  }

  // ── 商超子底栏「领福利」、天天红包推销、首页弹窗投放 ──
  if (url.includes("pizzaservice.getresourcesdata")) {
    if (!raw.includes("retail_bottom_tab")) return $done({});
    const obj = JSON.parse(raw), inner = obj && obj.data && obj.data.data;
    return inner && filt(inner, "retail_bottom_tab", (t) => {
      if (!t || typeof t !== "object") return false;
      const n = String(t.tabName || "").trim(), td = t.tabData || {}, pt = String(td.pageTitle || "").trim();
      return !(n === "领福利" || pt === "领福利" || td.data === "retail_welfare" || n.includes("红包") || n.includes("福利"));
    }) ? send(obj) : $done({});
  }

  if (url.includes("upp.tbet.send")) {
    if (!(url.includes("_POP") || raw.includes("popupWindow") || raw.includes("ALSC_ELEPOPUP"))) return $done({});
    const obj = JSON.parse(raw);
    if (!(obj && obj.data && obj.data.resultObj && Object.keys(obj.data.resultObj).length)) return $done({});
    obj.data.resultObj = {}; obj.data.canRetry = false;
    return send(obj);
  }

  if (url.includes("rights.page.recall") || url.includes("rights.component.recall")) {
    const obj = JSON.parse(raw), inner = obj && obj.data && obj.data.data;
    if (!inner || typeof inner !== "object") return $done({});
    const KEEP = new Set(["emod-eat-coupon-center-get-coupon", "emod-coupon-center-coupon-list"]);
    const isPage = url.includes("rights.page.recall");
    const tgt = isPage ? inner.componentListRecallResult : inner;
    if (!tgt || !Array.isArray(tgt.componentData)) return $done({});
    // 只净化「天天红包」领券中心；悦享频道（svip-vic）、超级吃货卡（svip-mall）等会员页原样放行，清空会白屏或显示「活动太火爆啦」
    const rh = ($request && $request.headers) || {};
    let pageUrl = "";
    for (const hk of Object.keys(rh)) if (/^(?:x-page-url|referer)$/i.test(hk)) pageUrl += " " + String(rh[hk] || "");
    try { pageUrl = decodeURIComponent(pageUrl); } catch (_) {}
    const pageName = String((inner.pageConfig && inner.pageConfig.name) || "");
    if (!(pageUrl.includes("eat-coupon-center") || pageName === "天天红包" || tgt.componentData.some((c) => c && KEEP.has(String(c.componentName || ""))))) return $done({});
    let ch = false;
    const kept = [], ids = [];
    for (const c of tgt.componentData) {
      if (!(c && KEEP.has(String(c.componentName || "")))) { ch = true; continue; }
      const arr = c.componentName === "emod-eat-coupon-center-get-coupon" && c.resourceRecallDataMap && c.resourceRecallDataMap.item && c.resourceRecallDataMap.item.data;
      if (Array.isArray(arr)) for (const e of arr) {
        const rc = e && e.ET_RIGHTS_CENTER_PAGE && e.ET_RIGHTS_CENTER_PAGE.RC_RED_PACKET_DAILY_RIGHTS_CENTER;
        if (del(rc, ["skuSellResult"])) ch = true;
      }
      kept.push(c);
      if (c.spComponentId) ids.push(String(c.spComponentId));
    }
    if (kept.length !== tgt.componentData.length) {
      tgt.componentData = kept;
      if (isPage) {
        if (Array.isArray(inner.recalledComponentIdList)) inner.recalledComponentIdList = ids;
        inner.hasMoreComponents = false;
      }
    }
    return ch ? send(obj) : $done({});
  }

  // ── 搜索页（点搜索框后的中间页）：「搜索发现」热词和推荐榜单（专属好店 / 为你精选…），设置里关掉才去 ──
  if (url.includes("elemetinyapprecommend.recommend")) {
    if (getCfg().show_search || !hasAny(raw, ['"SEARCH_HOT_WORDS"', '"HOT_BOARDS"'])) return $done({});
    const obj = JSON.parse(raw), res = obj && obj.data && obj.data.result;
    if (!Array.isArray(res)) return $done({});
    let ch = false;
    for (const r of res) if (r && filt(r, "blocks", (b) => !(b && (b.code === "SEARCH_HOT_WORDS" || b.code === "HOT_BOARDS")))) ch = true;
    return ch ? send(obj) : $done({});
  }

  if (url.includes("kingkong.querykingkongs")) {
    const obj = JSON.parse(raw), inner = obj && obj.data && obj.data.data;
    return inner && filt(inner, "kingkongs", (it) => !isDropKk(String((it && (it.name || it.title)) || "").trim(), String((it && it.bizCode) || ""))) ? send(obj) : $done({});
  }

  if (url.includes("abtest.app.query")) {
    if (!hasAny(raw, ["GlobalCartsFeeds", "popShow", "ASTRA_POP_TIMES", "浮层", "isSecondFloor"])) return $done({});
    const obj = JSON.parse(raw), scenes = obj && obj.data && Array.isArray(obj.data.abScenes) ? obj.data.abScenes : null;
    if (!scenes) return $done({});
    let ch = false;
    for (const sc of scenes) {
      if (!sc || !Array.isArray(sc.abExperiments)) continue;
      if (sc.sceneCode === "ELEME_HOME_PAGE" && filt(sc, "abExperiments", (e) => {
        const bv = String((e && e.bucketValue) || ""), bn = String((e && e.bucketName) || "");
        return !(bv.includes("popShow") || bv.includes("ASTRA_POP_TIMES") || bn.includes("浮层"));
      })) ch = true;
      // 首页「二楼」（互动中心）：下拉时露出的深蓝底就是它，去掉地址后下拉只剩普通刷新
      if (filt(sc, "abExperiments", (e) => !String((e && e.bucketValue) || "").includes("isSecondFloor=true"))) ch = true;
      for (const exp of sc.abExperiments) {
        if (exp && exp.experimentCode === "GlobalCartsFeeds" && exp.bucketValue !== '{"enable":"0"}') { exp.bucketValue = '{"enable":"0"}'; ch = true; }
      }
    }
    return ch ? send(obj) : $done({});
  }

  // ── 爆品团频道页：顶部「疯爆价 · 官方加补」大卡片、右下「满 2 立减」悬浮图 ──
  if (url.includes("waimai.channel.pagequery")) {
    if (!hasAny(raw, ['"pintuan_et_head"', '"pintuan_float_template"'])) return $done({});
    const obj = JSON.parse(raw), pd = obj && obj.data;
    if (!pd || typeof pd !== "object") return $done({});
    const PT = ["pintuan_et_head", "pintuan_float_template"];
    let ch = false;
    if (pd.structure && filt(pd.structure, "root", (n) => !PT.includes(String((n && n.code) || n || "")))) ch = true;
    if (pd.data && del(pd.data, PT)) ch = true;
    return ch ? send(obj) : $done({});
  }

  // ── 首页（miniapp.homepagev1 / .meishi / miniapp.collection.homepagev1）──
  if (url.includes("homepagev")) {
    const isFeed = url.includes("collection.homepagev") || url.includes("homepagev1.meishi");
    if (isFeed && !hasAny(raw, ['"bizCode":"banner"', '"cardType":"banner"', "_ad_", '_ad"', "ad_carousel", "brand_1tN"])) return $done({});
    const cfg = getCfg(), isStatic = url.includes(".static");
    const obj = JSON.parse(raw), pd = obj && obj.data;
    if (!pd || typeof pd !== "object") return $done({});
    const dm = pd.data && typeof pd.data === "object" ? pd.data : null;
    let ch = false;
    const DROP = new Set([
      "suspension_template", "homepage_floating_template", "anonymous_float_template", "flexible_jgs_float", "flexible_jgs_float_popup",
      "home_float_redpacket_v1", "tab_guide_v1", "bottomTabGuideV2", "homepage_shake_action", "home_secondFloor_guide_template",
      "top_magnetic_template", "frontend_magnetic_template", "magnetic_1t2_template_cdp", "sync_magnetic_template",
      "miniapp_xsd_super_subsidy_new", "home_sceneCard_container_v3", "home_sceneCardV3_timelinerefresh", "homepage_redpackage_use_banner_v1",
      "home_navigation_atmosphere"
    ]);
    if (IS_TB) DROP.add("frontend_float_template");
    if (pd.structure && filt(pd.structure, "root", (n) => !DROP.has(String((n && n.code) || "")))) ch = true;
    if (dm && del(dm, DROP)) ch = true;

    if (dm && !isFeed) {
      // 打开页面自带的下拉刷新头（二楼由 AB 实验那边关掉）
      const ptr = pd.pageInfo && pd.pageInfo.pullToRefresh;
      if (ptr && ptr.show !== true) { ptr.show = true; ch = true; }

      const FK = "frontend_page_filter_recommend";
      if (!isStatic && cfg.kk_mode === "none" && dm[FK] && dm[FK].fields) wStore(JSON.stringify(dm[FK]), FILT_KEY);
      else if (isStatic && !(dm[FK] && dm[FK].fields)) {
        try { const fc = JSON.parse(rStore(FILT_KEY) || "null"); if (fc && fc.fields) { dm[FK] = fc; ch = true; } } catch (_) {}
      }

      const hwComp = dm.frontend_top_search_bar || dm.home_hotplace_words;
      const hw = hwComp && hwComp.fields;
      if (hw) {
        for (const k of ["homeBgTextList", "homeHotTextList", "bgWordsCands", "homeCornerHotTextList"]) if (Array.isArray(hw[k]) && hw[k].length) { hw[k] = []; ch = true; }
        if (hw.extras && hw.extras.abConfigs && hw.extras.abConfigs.refreshSwitchPageHome) { hw.extras.abConfigs.refreshSwitchPageHome = false; ch = true; }
      }

      const KK = "miniapp_xsd_kingkong_new";
      const mk = dm[KK] && dm[KK].fields;
      if (mk) {
        const stripB = (it) => {
          let h = del(it, ["alsc_ad_infos", "cdpFeedBackCode", "cdpFeedBackId", "label", "labelObjectId", "labelImgUrl", "labelImgUrlV2", "labelStyleInfo", "iconTag", "bubble", "superscript", "cornerMark", "badge", "kingKongTag"]);
          if (it.isNeedCDPFeedBack === true || it.isNeedCDPFeedBack === "true") { it.isNeedCDPFeedBack = false; h = true; }
          return h;
        };
        // 第一屏 5 个大图标 + 5 个小图标，第二屏其余小图标；数量变了要同步排版
        const fixLayout = () => {
          const s = (mk.staticKingKong || []).length, d = (mk.dynamicKingKong || []).length;
          const first = { countPerRow: 5.0, dynamicKingKongRange: [0, Math.min(d, 5)], staticKingKongRange: [0, Math.min(s, 5)] };
          mk.splitScreenLayout = d > 5 ? [first, { countPerRow: 5.0, dynamicKingKongRange: [5, Math.min(d, 15)] }] : [first];
        };
        const rawS = Array.isArray(mk.staticKingKong) ? mk.staticKingKong : [];
        const rawD = Array.isArray(mk.dynamicKingKong) ? mk.dynamicKingKong : [];
        const titleOf = (it) => String(it.title || it.entryName || it.name || "").trim();
        // 记下见过的按钮，给设置页「自选显示」当候选
        let pool = [];
        try { pool = JSON.parse(rStore(POOL_KEY) || "[]"); } catch (_) { pool = []; }
        const pMap = new Map();
        for (const b of getBuiltinKk()) pMap.set(b.title, b);
        if (Array.isArray(pool)) for (const p of pool) if (p && p.title) pMap.set(String(p.title).trim(), p);
        let dirty = false;
        for (const it of rawS.concat(rawD)) {
          if (!it || typeof it !== "object") continue;
          const t = titleOf(it);
          if (!t || isDropKk(t, String(it.bizCode || "")) || !it.herfUrl || !it.actionUrl) continue;
          const pv = pMap.get(t);
          if (!pv || pv.actionUrl !== it.actionUrl || pv.herfUrl !== it.herfUrl) {
            pMap.set(t, { title: t, actionUrl: it.actionUrl, herfUrl: it.herfUrl, bizCode: it.bizCode, id: it.id });
            dirty = true;
          }
        }
        if (dirty) wStore(JSON.stringify(Array.from(pMap.values()).slice(0, 32)), POOL_KEY);

        const hideKk = () => {
          if (pd.structure) filt(pd.structure, "root", (n) => String((n && n.code) || "") !== KK);
          delete dm[KK];
          ch = true;
        };
        if (cfg.kk_mode === "none") hideKk();
        else if (cfg.kk_mode === "custom") {
          const ALIAS = { "买药": "看病买药", "买菜": "水果买菜", "鲜花": "鲜花礼品", "水果鲜花": "鲜花礼品", "天天爆红包": "天天红包", "红包": "天天红包", "更多": "全部" };
          const lMap = new Map();
          for (const it of rawS.concat(rawD)) {
            if (!it || typeof it !== "object") continue;
            const t = titleOf(it);
            if (t && !lMap.has(t)) { const cp = Object.assign({}, it, { title: t }); stripB(cp); lMap.set(t, cp); }
          }
          const picked = [], used = new Set();
          for (const rn of cfg.kk_list) {
            const tgt = ALIAS[rn] || rn, cand = lMap.get(rn) || lMap.get(tgt) || pMap.get(rn) || pMap.get(tgt);
            if (cand && !used.has(cand.title)) { used.add(cand.title); picked.push(Object.assign({}, cand)); }
          }
          if (!picked.length) hideKk();
          else {
            mk.staticKingKong = picked.slice(0, 5).map((x) => Object.assign(x, { type: "statickingkong" }));
            mk.dynamicKingKong = picked.slice(5, 20).map((x) => Object.assign(x, { type: "dynamickingkong" }));
            mk.fallback = false;
            fixLayout();
            ch = true;
          }
        } else {
          for (const it of rawS) if (it && typeof it === "object" && stripB(it)) ch = true;
          const nd = rawD.filter((it) => it && typeof it === "object" && !isDropKk(titleOf(it), String(it.bizCode || "")));
          for (const it of nd) if (stripB(it)) ch = true;
          if (nd.length !== rawD.length) { mk.dynamicKingKong = nd; fixLayout(); ch = true; }
        }
      }
    }

    // 淘宝「闪购」频道顶部「订单 · 我的闪购」那一排最前面加「搜索」
    const LK = IS_TB && dm && !isFeed && dm.miniapp_xsd_links && dm.miniapp_xsd_links.fields;
    if (LK && Array.isArray(LK.landingPageList) && !LK.landingPageList.some((x) => x && (x.bizType === "hey_search" || x.pageText === "搜索"))) {
      LK.landingPageList.unshift({
        bizType: "hey_search", isNeedCDPFeedBack: false, pageText: "搜索",
        pageIcon: "https://raw.githubusercontent.com/Hey-sayiwanna/Surge-Modules/main/TaobaoFlash/search.png",
        pageUrl: "https://h5.ele.me/minisearch?uniapp_id=1100347&uniapp_page=eleme_tb_search&channel_code=20202&from=miniapp.taobao&channelInfo=%7B%22subSubChannel%22%3A%22miniapp.taobao.et%22%7D&disableNav=YES&forceThemis=true&alsc_exsrc=ES0006273380"
      });
      ch = true;
    }

    // 淘宝「闪购」频道的顶部按钮：同一份设置；按钮地址要淘宝能打开（https），候选池单独存，不混进淘宝闪购 App 的
    const TK = "miniapp_xsd_kingkong", tk = IS_TB && dm && !isFeed && dm[TK] && dm[TK].fields;
    if (tk) {
      const tS = Array.isArray(tk.staticKingKong) ? tk.staticKingKong : [], tD = Array.isArray(tk.dynamicKingKong) ? tk.dynamicKingKong : [];
      const tOf = (it) => String(it.title || it.entryName || it.name || "").trim();
      const stripT = (it) => {
        let h = del(it, ["alsc_ad_infos", "cdpFeedBackCode", "cdpFeedBackId", "label", "labelColor", "labelObjectId", "labelImgUrl", "labelImgUrlV2", "labelStyleInfo", "iconTag", "bubble", "superscript", "cornerMark", "badge", "kingKongTag"]);
        if (it.isNeedCDPFeedBack === true || it.isNeedCDPFeedBack === "true") { it.isNeedCDPFeedBack = false; h = true; }
        return h;
      };
      const items = tS.concat(tD).filter((it) => it && typeof it === "object");
      let tp = [];
      try { tp = JSON.parse(rStore(TB_POOL_KEY) || "[]"); } catch (_) { tp = []; }
      const tMap = new Map();
      if (Array.isArray(tp)) for (const x of tp) if (x && x.title) tMap.set(String(x.title).trim(), x);
      let tDirty = false;
      for (const it of items) {
        const t = tOf(it);
        if (!t || isDropKk(t, String(it.bizCode || "")) || !it.herfUrl || !it.actionUrl) continue;
        const pv = tMap.get(t);
        if (!pv || pv.actionUrl !== it.actionUrl || pv.herfUrl !== it.herfUrl) { tMap.set(t, { title: t, actionUrl: it.actionUrl, herfUrl: it.herfUrl, bizCode: it.bizCode, id: it.id }); tDirty = true; }
      }
      if (tDirty) wStore(JSON.stringify(Array.from(tMap.values()).slice(0, 32)), TB_POOL_KEY);
      const hideT = () => {
        if (pd.structure) filt(pd.structure, "root", (n) => String((n && n.code) || "") !== TK);
        delete dm[TK];
        ch = true;
      };
      if (cfg.kk_mode === "none") hideT();
      else if (cfg.kk_mode === "custom") {
        // 淘宝闪购 App 自带的按钮里，网页类（eleme://web?url=https…）取出 https 地址给淘宝用；App 专用的跳转淘宝打不开，不用
        const bMap = new Map();
        for (const b of getBuiltinKk()) {
          const m = /^eleme:\/\/web\?[^#]*?[?&]url=([^&]+)/.exec(b.actionUrl);
          if (m) { try { bMap.set(b.title, { title: b.title, herfUrl: b.herfUrl, actionUrl: decodeURIComponent(m[1]), bizCode: b.bizCode }); } catch (_) {} }
        }
        const ALIAS = { "买药": "看病买药", "买菜": "水果买菜", "鲜花": "鲜花礼品", "水果鲜花": "鲜花礼品", "天天爆红包": "天天红包", "红包": "天天红包" };
        const lMap = new Map();
        for (const it of items) { const t = tOf(it); if (t && !lMap.has(t)) { const cp = Object.assign({}, it, { title: t }); stripT(cp); lMap.set(t, cp); } }
        const tpl = tS[0] && tS[0].type, picked = [], used = new Set();
        for (const rn of cfg.kk_list) {
          const tgt = ALIAS[rn] || rn, cand = lMap.get(rn) || lMap.get(tgt) || tMap.get(rn) || tMap.get(tgt) || bMap.get(rn) || bMap.get(tgt);
          if (cand && !used.has(cand.title)) {
            used.add(cand.title);
            const o = Object.assign({}, cand);
            if (tpl !== undefined && o.type === undefined) o.type = tpl;
            picked.push(o);
          }
        }
        if (!picked.length) hideT();
        else { tk.staticKingKong = picked; tk.dynamicKingKong = []; ch = true; }
      } else {
        const keep = (it) => it && typeof it === "object" && !isDropKk(tOf(it), String(it.bizCode || ""));
        if (filt(tk, "staticKingKong", keep)) ch = true;
        if (filt(tk, "dynamicKingKong", keep)) ch = true;
        for (const it of (tk.staticKingKong || []).concat(tk.dynamicKingKong || [])) if (it && typeof it === "object" && stripT(it)) ch = true;
      }
    }

    // 信息流：横幅、竞价广告店
    const AD_RE = /(?:^banner$|_ad_(?:1tn|cell|magex)|ad_carousel|puzzle_ad|brand_1tN|coupons_plus_ad|creative_erect_ad|creative_extra_ad|newretail_ad|hot_pot_lover_ad)/i;
    const isAd = (it) => {
      if (!it || typeof it !== "object") return false;
      const bc = String(it.bizCode || ""), f = it.fields, ct = String((f && f.cardType) || "");
      // v24：带广告标的店铺（restaurant 里 adInfo / adShopExt / recommend 标了广告）是真店，不删
      return bc === "banner" || ct === "banner" || AD_RE.test(bc) || AD_RE.test(ct);
    };
    // v23：有的地区整页 10 家全是竞价广告店（Loon 用户成都实测连续两页），删空后 App 当这页没东西、不再往下翻，首页一直「加载中」。
    // 删空的那页补回同一列表（同一个 rankId）里上一家刚显示过的正常店，不放广告；有正常店的页一律不变
    const FILL_KEY = "TaobaoFlashPure_feed_last";
    if (dm) for (const k of Object.keys(dm)) {
      const f = dm[k] && dm[k].fields;
      if (!f) continue;
      const n0 = Array.isArray(f.items) ? f.items.length : 0;
      if (!filt(f, "items", (it) => !isAd(it))) continue;
      ch = true;
      const rid = String((dm[k].customized && dm[k].customized.rankId) || (dm[k].extendBlock && dm[k].extendBlock.rankId) || "");
      if (!rid || !/shop_list/.test(k)) continue;
      if (f.items.length) wStore(JSON.stringify({ rid, it: f.items[f.items.length - 1] }), FILL_KEY);
      else if (n0) {
        let last = null;
        try { last = JSON.parse(rStore(FILL_KEY) || "null"); } catch (_) { last = null; }
        if (last && last.rid === rid && last.it && typeof last.it === "object") f.items.push(last.it);
      }
    }
    return ch ? send(obj) : $done({});
  }

  // ── 「我的」页（queryminecenter）与推荐流翻页（queryminecenterfeeds / collectminecenterfeeds）──
  if (url.includes("personal.queryminecenter") || url.includes("personal.collectminecenterfeeds")) {
    const obj = JSON.parse(raw), pd = obj && obj.data;
    if (!pd || typeof pd !== "object") return $done({});
    const dm = pd.data && typeof pd.data === "object" ? pd.data : null;
    const isFeedApi = url.includes("minecenterfeeds");
    let ch = false;
    const MINE_DROP = new Set(["personal_my_wallet", "eleme_personal_game_center", "eat_personal_feeds", "eat_personal_operation_strip", "eat_personal_promotiona_popup"]);
    // 「我的关注 · 常点的店」卡片（AI 点外卖版有内容、排在更多功能上面；普通版是空的不显示），设置里可打开
    if (!getCfg().show_follow) MINE_DROP.add("eat_personal_myfollow");
    // 翻页接口保留空的 eat_personal_feeds 节点（只清空内容），避免整页结构为空被 App 当成出错重试
    if (pd.structure && filt(pd.structure, "root", (n) => {
      const c = String((n && n.code) || "");
      return !MINE_DROP.has(c) || (isFeedApi && c === "eat_personal_feeds");
    })) ch = true;
    if (!dm) return ch ? send(obj) : $done({});

    if (isFeedApi) {
      const fd = dm.eat_personal_feeds;
      if (fd && typeof fd === "object") {
        if (fd.fields && Array.isArray(fd.fields.items) && fd.fields.items.length) { fd.fields.items = []; ch = true; }
        if (fd.extendBlock && typeof fd.extendBlock === "object") {
          if (fd.extendBlock.hasMore !== false) { fd.extendBlock.hasMore = false; ch = true; }
          if (del(fd.extendBlock, ["tasteProfileCard"])) ch = true;
        }
        if (fd.customized && fd.customized.hasNext !== false) { fd.customized.hasNext = false; ch = true; }
      }
      for (const k of Object.keys(dm)) if (k !== "eat_personal_feeds" && MINE_DROP.has(k)) { delete dm[k]; ch = true; }
      return ch ? send(obj) : $done({});
    }

    if (del(dm, MINE_DROP)) ch = true;
    // 顶部会员区 = vipRankInfo：非会员是「闪购会员 高端权益全新上线 去看看」，悦享会员是「悦享SVIP」权益卡；「悦享会员」开关打开就保留
    const keepVip = getCfg().keep_vip, uc = dm.eat_personal_userinfo_multi;
    if (uc && uc.fields && !keepVip) {
      if (del(uc.fields, ["vipRankInfo", "bodyBgIcon", "floatBgIcon", "smallBodyBgIcon"])) ch = true;
      if (uc.props && uc.props.supportSkin === "true") { uc.props.supportSkin = "false"; ch = true; }
    }
    // 超级吃货卡「购卡即享优惠」（开关打开时保留）
    const rc = dm.eat_personal_cards_multi && dm.eat_personal_cards_multi.fields;
    if (rc && Array.isArray(rc.items)) for (const it of rc.items) {
      if (!it) continue;
      if (del(it, ["badge", "cdpLogExtInfo", "cdpLogExtInfos"])) ch = true;
      if (!keepVip && it.bizType === "vipCard" && Array.isArray(it.subTitles) && filt(it, "subTitles", (x) => !(x && String(x.title || "").includes("购卡")))) ch = true;
    }
    // 「全部功能」：去活动中心与推广项，第一个放「去广告设置」
    const nf = dm.eat_personal_more_functions && dm.eat_personal_more_functions.fields;
    if (nf && typeof nf === "object") {
      if (Array.isArray(nf.items) && filt(nf, "items", (it) => it && (it.allFunctionsEntry || !DROP_FUNC.has(String(it.title || "").trim())))) ch = true;
      const setItem = {
          bizId: "tbpure_settings", entry: false, needLogin: "0", position: 1, title: "去广告设置",
          image: "https://nr-op.elemecdn.com/image/mussel-1776429866260677.png",
          jumpUrl: IS_TB ? "https://shopping.ele.me/tbpure/settings" : "eleme://web?target_name=&navType=0&animation_type=1&title=%E5%8E%BB%E5%B9%BF%E5%91%8A%E8%AE%BE%E7%BD%AE&navColor=&url=https%3A%2F%2Fshopping.ele.me%2Ftbpure%2Fsettings",
          userTrack: { bizParamMap: { groupName: "常用功能", realtitle: "去广告设置" } }
      };
      // v10：翻页布局（moreFunctionsInlineMode 不是 true）直接显示 items 全部功能，没有「全部功能」入口，设置项放进 items 第一个
      if (nf.moreFunctionsInlineMode !== true && Array.isArray(nf.items) && !nf.items.some((it) => it && it.allFunctionsEntry)) {
        const rest = nf.items.filter((it) => it && it.title !== "去广告设置");
        nf.items = [Object.assign({}, setItem)].concat(rest);
        nf.items.forEach((it, idx) => { it.position = idx + 1; });
        ch = true;
      }
      if (Array.isArray(nf.allFunctions)) {
        const groups = [];
        for (const g of nf.allFunctions) {
          if (!g || typeof g !== "object") continue;
          const gt = String(g.title || "").trim();
          if (gt === "活动中心" || gt === "互动娱乐" || gt === "为你推荐" || !Array.isArray(g.items)) continue;
          const ci = g.items.filter((it) => {
            const t = String((it && it.title) || "").trim();
            if (!t || t === "去广告设置" || DROP_FUNC.has(t)) return false;
            del(it, ["badge"]);
            return true;
          });
          if (!groups.length) ci.unshift(Object.assign({}, setItem));
          if (ci.length) { g.items = ci; groups.push(g); }
        }
        let pos = 1;
        for (const g of groups) for (const it of g.items) it.position = pos++;
        nf.allFunctions = groups; ch = true;
      }
    }
    return ch ? send(obj) : $done({});
  }

  return $done({});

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

  function getCfg() {
    if (getCfg.c) return getCfg.c;
    const c = { kk_mode: "default", kk_list: [], keep_hb: true, keep_vip: false, show_search: true, show_follow: false };
    try {
      const sv = JSON.parse(rStore(SET_KEY) || "null");
      if (sv && sv.keep_hb === false) c.keep_hb = false;
      if (sv && sv.keep_vip === true) c.keep_vip = true;
      if (sv && sv.show_search === false) c.show_search = false;
      if (sv && sv.show_follow === true) c.show_follow = true;
      if (sv && (sv.kk_mode === "none" || sv.kk_mode === "custom")) {
        c.kk_mode = sv.kk_mode;
        c.kk_list = Array.isArray(sv.kk_list) ? sv.kk_list.map((x) => String(x || "").trim()).filter(Boolean) : [];
        if (c.kk_mode === "custom" && !c.kk_list.length) c.kk_mode = "none";
      }
    } catch (_) {}
    return (getCfg.c = c);
  }

  function settingsPage() {
    const reply = echo;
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
        kk_list: mode === "custom" ? list.slice(0, 20) : [],
        keep_hb: inc.keep_hb !== false,
        keep_vip: inc.keep_vip === true,
        show_search: inc.show_search !== false,
        show_follow: inc.show_follow === true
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
    try { const tp = JSON.parse(rStore(TB_POOL_KEY) || "[]"); if (Array.isArray(tp)) for (const p of tp) addN(p && p.title); } catch (_) {}
    for (const t of cfg.kk_list) addN(t);
    const D = JSON.stringify({ cur: cfg, options: names }).replace(/</g, "\\u003c");
    const ua = (() => { const h = ($request && $request.headers) || {}; for (const k of Object.keys(h)) if (k.toLowerCase() === "user-agent") return String(h[k]); return ""; })();
    const tbLink = /AliApp\(TB\//.test(ua) ? '<a class="card link" href="https://guide-acs.m.taobao.com/heyglobal/settings"><span>淘宝首页的去广告设置</span><small>顶栏频道、活动横幅、图标栏（需要装 Hey淘宝Global！）</small><i>›</i></a>' : "";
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
      '.row{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:13px 16px}.row span{font-size:15px}.row small{display:block;font-size:12px;color:var(--sub);margin-top:3px;line-height:1.4}' +
      '.sw{position:relative;flex:none;width:51px;height:31px;border-radius:16px;background:var(--line);transition:background .2s}.sw:after{content:"";position:absolute;top:2px;left:2px;width:27px;height:27px;border-radius:50%;background:#fff;box-shadow:0 2px 4px rgba(0,0,0,.2);transition:transform .2s}.sw.on{background:#34c759}.sw.on:after{transform:translateX(20px)}' +
      '.link{display:flex;flex-wrap:wrap;align-items:center;padding:13px 16px;margin-bottom:14px;color:var(--fg);text-decoration:none}.link span{flex:1;font-size:15px}.link i{font-style:normal;color:var(--sub);font-size:20px}.link small{order:3;width:100%;font-size:12px;color:var(--sub);margin-top:3px}' +
      '.note{font-size:12px;color:var(--sub);margin:10px 4px;line-height:1.5}#toast{position:fixed;left:50%;top:42%;transform:translateX(-50%);background:rgba(0,0,0,.82);color:#fff;padding:10px 18px;border-radius:10px;font-size:14px;display:none;z-index:99;white-space:nowrap}' +
      '</style></head><body>' + tbLink + '<div class="sec">首页顶部按钮</div>' +
      '<div class="card"><div class="seg" id="seg">' +
      '<button type="button" data-m="default">默认精简</button><button type="button" data-m="custom">自选显示</button><button type="button" data-m="none">全部去除</button>' +
      '</div><div id="modeDesc"></div><div id="kkBox" style="display:none"><div id="orderTip"></div><div class="chips" id="chips"></div>' +
      '<div class="tools"><button type="button" id="preset5">只留首排常用 5 项</button><button type="button" id="clearAll">清空重选</button></div>' +
      '<input class="extra" id="extraIn" placeholder="补充其他按钮名（可选，逗号分隔）"></div></div>' +
      '<div class="sec" style="margin-top:18px">消息页</div><div class="card"><div class="row" id="hbRow"><div><span>平台消息保留「红包助手」</span><small>关掉会去掉红包到账提醒，但 App 会在那里留一块「暂无消息」空白</small></div><div class="sw" id="hbSw"></div></div></div>' +
      '<div class="sec" style="margin-top:18px">「我的」页</div><div class="card"><div class="row" id="vipRow"><div><span>悦享会员</span><small>打开：显示顶部悦享会员卡和超级吃货卡「购卡即享优惠」；关闭：不显示。会员页（悦享频道、领红包）开关都能点进去</small></div><div class="sw" id="vipSw"></div></div>' +
      '<div class="row" id="followRow" style="border-top:1px solid var(--line)"><div><span>我的关注 · 常点的店</span><small>AI 点外卖版排在更多功能上面的那块卡片，普通版本来就不显示</small></div><div class="sw" id="followSw"></div></div></div>' +
      '<div class="sec" style="margin-top:18px">底栏</div><div class="card"><div class="row"><div><span>底栏中间是「AI 点外卖」？</span><small>这是服务器早先下发、App 存在手机里的。开着本模块把淘宝闪购卸载重装一次，打开后中间就变回自带的「爆红包」，之后不会再变回来</small></div></div></div>' +
      '<div class="sec" style="margin-top:18px">搜索页</div><div class="card"><div class="row" id="searchRow"><div><span>搜索发现和推荐榜单</span><small>点搜索框后下面的热词和「专属好店 / 为你精选」榜单；历史搜索一直保留</small></div><div class="sw" id="searchSw"></div></div></div>' +
      '<div class="note">其余去广告与底栏精简一直开着。「首页顶部按钮」同时管淘宝里「闪购」频道顶部那一排。保存后把淘宝闪购（或淘宝）从后台划掉重新打开生效；点「恢复默认」切回默认精简。</div>' +
      '<div class="bar"><button type="button" class="reset" id="reset">恢复默认</button><button type="button" class="save" id="save">保存</button></div><div id="toast"></div>' +
      '<script>var D=' + D + ',S={kk_mode:D.cur.kk_mode||"default",kk_list:(D.cur.kk_list||[]).slice(),keep_hb:D.cur.keep_hb!==false,keep_vip:D.cur.keep_vip===true,show_search:D.cur.show_search!==false,show_follow:D.cur.show_follow===true};' +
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
      'function tg(row,sw,k){var e=document.getElementById(sw);function r(){e.className=S[k]?"sw on":"sw"}document.getElementById(row).onclick=function(){S[k]=!S[k];r()};r()}' +
      'tg("hbRow","hbSw","keep_hb");tg("vipRow","vipSw","keep_vip");tg("followRow","followSw","show_follow");tg("searchRow","searchSw","show_search");' +
      'function toast(m){var t=document.getElementById("toast");t.textContent=m;t.style.display="block";setTimeout(function(){t.style.display="none"},1700)}' +
      'document.getElementById("save").onclick=function(){var list=S.kk_list.slice();if(S.kk_mode==="custom"&&extraEl.value.trim()){extraEl.value.split(/[,，、;\\s]+/).forEach(function(x){x=x.trim();if(x&&list.indexOf(x)<0){list.push(x);if(D.options.indexOf(x)<0)D.options.push(x)}});extraEl.value="";S.kk_list=list;rChips()}' +
      'var p={kk_mode:S.kk_mode==="custom"&&!list.length?"none":S.kk_mode,kk_list:S.kk_mode==="custom"?list:[],keep_hb:S.keep_hb,keep_vip:S.keep_vip,show_search:S.show_search,show_follow:S.show_follow};' +
      'req("/tbpure/save?d="+encodeURIComponent(JSON.stringify(p))+"&t="+Date.now(),function(j){toast(j&&j.ok?"已保存，划掉 App 重开生效":"保存失败：代理软件没接管这个页面");if(j&&j.ok){S.kk_mode=p.kk_mode;rSeg()}})};' +
      // XMLHttpRequest 比 fetch 兼容性好（App 内置网页和 Safari 都能用）
      'function req(u,cb){try{var x=new XMLHttpRequest();x.open("GET",u,true);x.timeout=8000;x.onload=function(){var j=null;try{j=JSON.parse(x.responseText)}catch(e){}cb(j)};x.onerror=x.ontimeout=function(){cb(null)};x.send()}catch(e){cb(null)}}' +
      'var armed=0;document.getElementById("reset").onclick=function(){var b=this;if(!armed){armed=1;b.textContent="再点一次确认";setTimeout(function(){armed=0;b.textContent="恢复默认"},2500);return}' +
      'req("/tbpure/reset?t="+Date.now(),function(j){toast(j&&j.ok?"已恢复默认":"恢复失败：代理软件没接管这个页面");if(j&&j.ok)setTimeout(function(){location.reload()},800)})};' +
      'rSeg();</script></body></html>';
    return reply(200, "text/html; charset=utf-8", html);
  }
}
try { tbpure(); } catch (_) { $done({}); }
