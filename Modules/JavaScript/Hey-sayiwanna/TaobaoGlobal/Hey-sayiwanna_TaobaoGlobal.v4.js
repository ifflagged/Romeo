/*
 * Hey淘宝Global！ v4 —— 淘宝（地区选「全球」的国际版界面）去广告与加回淘宝闪购
 * 同一份脚本通用 Surge / Loon。
 * v4：首页顶栏频道可自选（「推荐」固定第一，闪购 / 穿搭 / 家具…按点选顺序）；购物车、订单列表、我的淘宝底部商品推荐
 *     一律去掉，设置页不再有开关（订单列表的是 awesome.recommend 的 recommend_orderlist_*）；
 *     闪购频道底部「N 张外卖红包待使用」条和悬浮红包（upp.tbet.floatrodassetquery，只有淘宝 App 会请求，
 *     淘宝闪购 App 从来不请求）请求阶段本地回空。
 * v3：所有开关改成淘宝 App 里的「去广告设置」页（我的淘宝 → 设置 → 通用，最上面），不再用模块参数：
 *     首页顶栏「闪购」频道；首页顶部活动横幅（bigsales）；「淘宝秒杀 · 直播 · 大牌补贴 · 新品」栏（newbox）；
 *     图标栏（TopPicks / 神店榜 / 飞猪旅行…）全部显示 / 自选显示 / 全部去除；
 *     购物车底部商品推荐（awesome.recommend 的 recommend_cart_main）、我的淘宝底部商品推荐（ultron.get 的 mtbSecScreen）：
 *     这两个在请求阶段就本地回空，不再下载 0.6MB / 1.5MB 的推荐数据。
 *     去掉 v1/v2 在图标栏最前面加的「淘宝闪购（极速版）」。
 * v2：顶栏频道的页面按 content.type 区分（穿搭 _1、家具 _2…），闪购用独立的 _88，否则会显示成穿搭页。
 */
function heyGlobal() {
  const url = (typeof $request !== "undefined" && $request && $request.url) || "";
  const SET_KEY = "TaobaoGlobal_settings", POOL_KEY = "TaobaoGlobal_icon_pool", TAB_POOL_KEY = "TaobaoGlobal_tab_pool";
  const PAGE = "https://guide-acs.m.taobao.com/heyglobal/settings";
  const rStore = (k) => { try { return $persistentStore.read(k); } catch (_) { return null; } };
  const wStore = (v, k) => { try { return $persistentStore.write(v, k); } catch (_) { return false; } };
  const echo = (status, type, body) => $done({ response: { status, headers: { "Content-Type": type, "Cache-Control": "no-store" }, body } });
  const OK = ["SUCCESS::调用成功"];

  // 设置：true = 显示
  const DEF = { tab_mode: "all", tab_list: [], banner: false, box: false, icon_mode: "all", icon_list: [] };
  function getCfg() {
    const c = JSON.parse(JSON.stringify(DEF));
    try {
      const s = JSON.parse(rStore(SET_KEY) || "null");
      if (s && typeof s === "object") {
        for (const k of ["banner", "box"]) if (typeof s[k] === "boolean") c[k] = s[k];
        if (s.tab_mode === "custom") c.tab_mode = "custom";
        if (Array.isArray(s.tab_list)) c.tab_list = s.tab_list.map((x) => String(x || "").trim()).filter((x) => x && x !== "推荐").slice(0, 30);
        if (s.icon_mode === "custom" || s.icon_mode === "none") c.icon_mode = s.icon_mode;
        if (Array.isArray(s.icon_list)) c.icon_list = s.icon_list.map((x) => String(x || "").trim()).filter(Boolean).slice(0, 30);
        if (c.icon_mode === "custom" && !c.icon_list.length) c.icon_mode = "none";
      }
    } catch (_) {}
    return c;
  }

  // ───────────── 请求阶段 ─────────────
  if (typeof $response === "undefined") {
    if (url.indexOf("/heyglobal/") >= 0) return settingsPage();
    let reqText = url;
    try { reqText += " " + decodeURIComponent(String(($request && $request.body) || "").replace(/\+/g, " ")); } catch (_) { reqText += " " + String(($request && $request.body) || ""); }
    // 闪购频道底部「外卖红包待使用」条与悬浮红包：只拦淘宝 App 的（bizCode TAOBAO_WAIMAI / x-appkey 21380790）
    if (/mtop\.alsc\.upp\.tbet\.floatrodassetquery/.test(url)) {
      const qh = ($request && $request.headers) || {};
      let isTB = reqText.indexOf("TAOBAO_WAIMAI") >= 0;
      for (const hk of Object.keys(qh)) if (/^x-appkey$/i.test(hk) && String(qh[hk]).trim() === "21380790") isTB = true;
      if (!isTB) return $done({});
      return echo(200, "application/json;charset=UTF-8", JSON.stringify({
        api: "mtop.alsc.upp.tbet.floatrodassetquery",
        data: { canRetry: false, resultObj: { consumeRightSendDTOS: [], downUnifiedResults: [], upUnifiedResults: [], rightSendDTOS: [], timeOutFreeOrderRightSendDTOS: [], extInfo: {}, status: "SUCCESS" }, systemTimestamp: Date.now() },
        ret: OK, v: "1.0"
      }));
    }
    // 我的淘宝底部商品推荐
    if (/mtop\.ovs\.compass\.cn\.page\.ultron\.get/.test(url) && reqText.indexOf("mtbSecScreen") >= 0) {
      return echo(200, "application/json;charset=UTF-8", JSON.stringify({
        api: "mtop.ovs.compass.cn.page.ultron.get",
        data: {
          container: { data: [] },
          data: { htaofeeds: { type: "dinamicx$mtb_ovs_feeds_container", fields: { ultronSubCardVOS: [] } } },
          endpoint: { osVersion: "iphone", page: "517209", protocolVersion: "3.0", ultronage: "true" },
          global: { echo: { end: "true", pageNo: "1", itemLastCount: "0", pageTotal: "0" }, aurora: "true" },
          hierarchy: { root: "body_1", structure: { mytbExtendBlock_10001: [] } },
          linkage: { common: { compress: "false" } },
          reload: "true"
        },
        ret: OK, v: "1.0"
      }));
    }
    // 购物车 / 订单列表底部商品推荐（国内版首页也用这个接口，按容器名区分，只拦这两种）
    const rcm = /mtop\.taobao\.wireless\.home\.awesome\.recommend/.test(url) && reqText.match(/recommend_(?:cart|orderlist)\w*/);
    if (rcm) {
      const cid = rcm[0], ct = {};
      ct[cid] = {
              base: {
                clientCache: {}, containerDataType: cid + "_base", containerId: cid,
                dataChange: true, dataType: "base", expTimeInterval: 3600000,
                ext: { starkErrorMsg: "no_error", pageSceneCode: "stark_s_" + cid, isStark: true },
                extSections: {}, globalExt: {}, homePagePopDatas: [], insertSections: [], newfacePage0TimeOut: false,
                pageParams: { itemLastCount: 0, pageTotal: 0, isLastPage: "y", pageNum: 0 },
                passParams: {}, rangerParams: {}, sections: [], starkTracks: {}, stayTimeParams: {}, success: true
              }
      };
      return echo(200, "application/json;charset=UTF-8", JSON.stringify({
        api: "mtop.taobao.wireless.home.awesome.recommend",
        data: {
          containers: ct,
          currentPageParams: {}, currentUTParams: {}, ext: {}, globalUTParams: {}
        },
        ret: OK, v: "1.0"
      }));
    }
    return $done({});
  }

  // ───────────── 响应阶段 ─────────────
  const body = $response && $response.body;
  if (!body || typeof body !== "string") return $done({});

  // 设置页入口：我的淘宝 → 设置 → 通用（有「视频自动播放」那一页）最上面
  if (/mtop\.taobao\.reborn\.mclaren\.general\.setting\.get/.test(url)) {
    let obj;
    try { obj = JSON.parse(body); } catch (_) { return $done({}); }
    const items = obj && obj.data && obj.data.settingItems;
    if (!Array.isArray(items) || items.some((g) => g && Array.isArray(g.items) && g.items.some((it) => it && it.key === "hey_global"))) return $done({});
    items.unshift({
      groupTitle: "去广告",
      items: [{
        key: "hey_global", style: "linkStyle", title: "去广告设置",
        subTitle: "首页顶栏频道、活动横幅、图标栏（Hey淘宝Global）",
        showRedPoint: "false", linkStyle: { url: PAGE }
      }]
    });
    return $done({ body: JSON.stringify(obj) });
  }

  // 首页：只处理全球版（容器名带 _intl）
  if (!/newface\.awesome\.(?:get|newget)/.test(url) || body.indexOf("_intl") < 0) return $done({});
  let obj;
  try { obj = JSON.parse(body); } catch (_) { return $done({}); }
  const cs = obj && obj.data && obj.data.containers;
  if (!cs || typeof cs !== "object") return $done({});
  const cfg = getCfg();
  const CODE = "hey_shangou";
  const CHANNEL_INFO = "%7B%22channel%22%3A%22miniapp%22%2C%22subChannel%22%3A%22miniapp.taobao%22%2C%22subSubChannel%22%3A%22miniapp.taobao.et%22%7D";
  const TAB_URL = "https://tb.ele.me/app/TBTakeout/et-home/home?wh_weex=true&weex_mode=dom&tms_force=true&from=miniapp.taobao&channelInfo=" + CHANNEL_INFO + "&alsc_exsrc=ES0006258436&wx_snapshot_key=wx-etHome-cache";

  const numKeys = (d) => Object.keys(d).filter((k) => /^\d+$/.test(k)).sort((x, y) => x - y);
  const collect = (root, test) => {
    const out = [], stack = [[root, 0]];
    while (stack.length) {
      const [o, dep] = stack.pop();
      if (!o || typeof o !== "object" || dep > 40) continue;
      if (test(o)) out.push(o);
      for (const k in o) { const v = o[k]; if (v && typeof v === "object") stack.push([v, dep + 1]); }
    }
    return out;
  };
  let changed = 0;

  // 顶栏频道：subSection.tabBar.item = {"0":推荐,"1":穿搭,...}。全部显示 = 推荐后面加闪购；自选 = 推荐 + 点选的频道（按点选顺序）
  function fixTabs(container) {
    collect(container, (o) => o.tabBar && o.tabBar.item && typeof o.tabBar.item === "object" && !Array.isArray(o.tabBar.item)).forEach((o) => {
      const items = o.tabBar.item, ks = numKeys(items);
      if (!ks.length) return;
      const orig = ks.map((k) => items[k]);
      const titleOf = (it) => String((it && it.content && it.content.title) || "").trim();
      const isHome = (it) => { const c = (it && it.content) || {}; return c.title === "推荐" || c.bizCode === "tab_tuijian" || c.bizCode === "tuijian"; };
      // 记下见过的频道名，给设置页当候选
      try {
        const pool = JSON.parse(rStore(TAB_POOL_KEY) || "[]"), seen = Array.isArray(pool) ? pool.slice() : [];
        let dirty = false;
        for (const it of orig) { const t = titleOf(it); if (t && t !== "推荐" && t !== "闪购" && seen.indexOf(t) < 0) { seen.push(t); dirty = true; } }
        if (dirty) wStore(JSON.stringify(seen.slice(-40)), TAB_POOL_KEY);
      } catch (_) {}
      let arr = orig.slice();
      const wantShangou = cfg.tab_mode !== "custom" || cfg.tab_list.indexOf("闪购") >= 0;
      if (wantShangou && !arr.some((it) => { const c = it && it.content; return c && (c.bizCode === CODE || c.title === "闪购"); })) {
        const tpl = arr[arr.length > 1 ? 1 : 0];
        if (tpl && tpl.content && tpl.content.title) {
          const it = JSON.parse(JSON.stringify(tpl)), c = it.content;
          c.title = "闪购"; c.selectTitle = "闪购"; c.bizCode = CODE; c.scm = CODE; c.bgImage = "";
          // 每个频道的 type 必须独一份，客户端按它找页面
          if (typeof c.type === "string") c.type = /_\d+$/.test(c.type) ? c.type.replace(/_\d+$/, "_88") : c.type + "_88";
          c.targetUrl = TAB_URL;
          it.itemBizCode = CODE;
          it.targetUrl = TAB_URL + "&spm=a2141.8294655.dxnewallsearchbar.1_" + CODE;
          for (const p of [it.clickParam, it.exposureParam]) {
            if (p && p.args && typeof p.args.spm === "string") p.args.spm = p.args.spm.replace(/\.[^.]*$/, ".1_" + CODE);
            if (p && p.args && "nIds" in p.args) p.args.nIds = CODE;
            if (p && "itemId" in p) p.itemId = CODE;
          }
          let pos = 1;
          arr.forEach((x, i) => { if (isHome(x)) pos = i + 1; });
          arr.splice(Math.min(pos, arr.length), 0, it);
        }
      }
      if (cfg.tab_mode === "custom") {
        const home = arr.filter(isHome), out = home.slice();
        for (const name of cfg.tab_list) {
          const hit = arr.find((it) => !isHome(it) && titleOf(it) === name && out.indexOf(it) < 0);
          if (hit) out.push(hit);
        }
        if (out.length) arr = out;
      }
      if (arr.length === orig.length && arr.every((it, i) => it === orig[i])) return;
      ks.forEach((k) => delete items[k]);
      arr.forEach((v, i) => { items[String(i)] = v; });
      changed++;
    });
  }

  // 图标栏：subSection["0"] 第一段、["1"] 第二段，按原来每段的个数重新分配
  function fixIcons(sec) {
    const subKeys = numKeys(sec.subSection), all = [], caps = [];
    subKeys.forEach((k) => {
      const s = sec.subSection[k], ik = s && s.item ? numKeys(s.item) : [];
      caps.push(ik.length);
      ik.forEach((i) => all.push(s.item[i]));
    });
    const titleOf = (it) => String((it && it.smartContent && it.smartContent.title) || "").trim();
    const base = all.filter((it) => !(it && it.smartContent && it.smartContent.bizCode === CODE));   // v1/v2 加的极速版
    // 记下见过的图标名，给设置页当候选
    try {
      const pool = JSON.parse(rStore(POOL_KEY) || "[]"), seen = Array.isArray(pool) ? pool.slice() : [];
      let dirty = false;
      for (const it of base) { const t = titleOf(it); if (t && seen.indexOf(t) < 0) { seen.push(t); dirty = true; } }
      if (dirty) wStore(JSON.stringify(seen.slice(-40)), POOL_KEY);
    } catch (_) {}
    let keep = base;
    if (cfg.icon_mode === "custom") {
      keep = [];
      for (const name of cfg.icon_list) {
        const hit = base.find((it) => titleOf(it) === name && keep.indexOf(it) < 0);
        if (hit) keep.push(hit);
      }
      if (!keep.length) return "empty";
    }
    if (keep.length === all.length && keep.every((it, i) => it === all[i])) return "same";
    if (!keep.length) return "empty";
    let p = 0;
    subKeys.forEach((k, si) => {
      const s = sec.subSection[k];
      const cap = si === subKeys.length - 1 ? keep.length - p : Math.min(caps[si], keep.length - p);
      const part = keep.slice(p, p + cap); p += part.length;
      if (!part.length) { delete sec.subSection[k]; return; }
      const ni = {}; part.forEach((it, i) => { ni[String(i)] = it; });
      s.item = ni;
    });
    return "changed";
  }

  function fixSections(container) {
    collect(container, (o) => Array.isArray(o.sections) && o.sections.some((s) => s && typeof s.sectionBizCode === "string")).forEach((holder) => {
      const before = holder.sections.length;
      holder.sections = holder.sections.filter((s) => {
        const code = s && typeof s.sectionBizCode === "string" ? s.sectionBizCode : "";
        if (code === "bigsales" && !cfg.banner) return false;
        if (code === "newbox" && !cfg.box) return false;
        if (code.indexOf("icon_convert_slide") === 0 && s.subSection) {
          if (cfg.icon_mode === "none") return false;
          const r = fixIcons(s);
          if (r === "empty") return false;
          if (r === "changed") changed++;
        }
        return true;
      });
      changed += before - holder.sections.length;
    });
  }

  for (const name of Object.keys(cs)) {
    if (!/_intl$/.test(name)) continue;
    fixTabs(cs[name]);
    fixSections(cs[name]);
  }
  return changed ? $done({ body: JSON.stringify(obj) }) : $done({});

  // ───────────── 去广告设置页 ─────────────
  function settingsPage() {
    if (/\/heyglobal\/reset/.test(url)) { wStore("", SET_KEY); return echo(200, "application/json; charset=utf-8", '{"ok":true}'); }
    if (/\/heyglobal\/save/.test(url)) {
      let rawP = "";
      const qm = url.match(/[?&]d=([^&#]+)/);
      if (qm && qm[1]) { try { rawP = decodeURIComponent(qm[1]); } catch (_) {} }
      let inc;
      try { inc = JSON.parse(rawP || "{}"); } catch (_) { return echo(400, "application/json; charset=utf-8", '{"ok":false}'); }
      const mode = inc.icon_mode === "custom" || inc.icon_mode === "none" ? inc.icon_mode : "all";
      const list = Array.isArray(inc.icon_list) ? Array.from(new Set(inc.icon_list.map((x) => String(x || "").trim()).filter(Boolean))).slice(0, 30) : [];
      const tlist = Array.isArray(inc.tab_list) ? Array.from(new Set(inc.tab_list.map((x) => String(x || "").trim()).filter((x) => x && x !== "推荐"))).slice(0, 30) : [];
      wStore(JSON.stringify({
        tab_mode: inc.tab_mode === "custom" ? "custom" : "all", tab_list: inc.tab_mode === "custom" ? tlist : [],
        banner: inc.banner === true, box: inc.box === true,
        icon_mode: mode === "custom" && !list.length ? "none" : mode, icon_list: mode === "custom" ? list : []
      }), SET_KEY);
      return echo(200, "application/json; charset=utf-8", '{"ok":true}');
    }
    const cfg = getCfg();
    const names = [], seen = {};
    const addN = (t) => { t = String(t || "").trim(); if (t && !seen[t]) { seen[t] = 1; names.push(t); } };
    ["TopPicks", "神店榜", "看短剧", "淘金币", "飞猪旅行", "物流中心", "支付中心", "88VIP", "大牌补贴", "女装", "运动户外", "家具", "潮玩", "3C数码"].forEach(addN);
    try { const pool = JSON.parse(rStore(POOL_KEY) || "[]"); if (Array.isArray(pool)) pool.forEach(addN); } catch (_) {}
    cfg.icon_list.forEach(addN);
    const tnames = [], tseen = {};
    const addT = (t) => { t = String(t || "").trim(); if (t && t !== "推荐" && !tseen[t]) { tseen[t] = 1; tnames.push(t); } };
    ["闪购", "穿搭", "家具", "运动户外", "3C数码", "潮玩", "清单"].forEach(addT);
    try { const pool = JSON.parse(rStore(TAB_POOL_KEY) || "[]"); if (Array.isArray(pool)) pool.forEach(addT); } catch (_) {}
    cfg.tab_list.forEach(addT);
    const D = JSON.stringify({ cur: cfg, options: names, tabs: tnames }).replace(/</g, "\\u003c");
    const html = '<!DOCTYPE html><html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1,user-scalable=no,viewport-fit=cover"><title>去广告设置</title><style>' +
      ':root{--bg:#f2f2f7;--card:#fff;--fg:#1c1c1e;--sub:#8e8e93;--line:#e5e5ea;--acc:#ff5000;--pill:#f2f2f7;--sel:#ff5000}' +
      '@media(prefers-color-scheme:dark){:root{--bg:#000;--card:#1c1c1e;--fg:#f2f2f7;--sub:#98989f;--line:#38383a;--pill:#2c2c2e}}' +
      '*{box-sizing:border-box;-webkit-tap-highlight-color:transparent}body{margin:0;background:var(--bg);color:var(--fg);font:16px -apple-system,"PingFang SC",sans-serif;padding:12px 16px calc(96px + env(safe-area-inset-bottom))}' +
      '.sec{font-size:13px;color:var(--sub);margin:18px 4px 8px}.sec:first-child{margin-top:6px}.card{background:var(--card);border-radius:12px;overflow:hidden}' +
      '.row{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:13px 16px}.row+.row{border-top:1px solid var(--line)}.row span{font-size:15px}.row small{display:block;font-size:12px;color:var(--sub);margin-top:3px;line-height:1.4}' +
      '.sw{position:relative;flex:none;width:51px;height:31px;border-radius:16px;background:var(--line);transition:background .2s}.sw:after{content:"";position:absolute;top:2px;left:2px;width:27px;height:27px;border-radius:50%;background:#fff;box-shadow:0 2px 4px rgba(0,0,0,.2);transition:transform .2s}.sw.on{background:#34c759}.sw.on:after{transform:translateX(20px)}' +
      '.seg{display:flex;gap:6px;padding:12px 16px}.seg button{flex:1;height:38px;border:1px solid var(--line);border-radius:9px;background:var(--pill);color:var(--fg);font-size:14px;font-weight:500}' +
      '.seg button.on{background:var(--sel);border-color:var(--sel);color:#fff;font-weight:600}.box{padding:0 16px 14px;border-top:1px solid var(--line)}' +
      '.desc{font-size:13px;color:var(--sub);padding:0 16px 13px;line-height:1.45}.tip{font-size:12px;color:var(--sub);padding:10px 0 8px;line-height:1.45}.chips{display:flex;flex-wrap:wrap;gap:8px}' +
      '.chip{padding:7px 11px;border-radius:8px;background:var(--pill);color:var(--fg);font-size:13px;border:1px solid transparent;display:inline-flex;align-items:center;gap:5px;user-select:none}' +
      '.chip.on{background:rgba(255,80,0,.12);border-color:var(--sel);color:var(--sel);font-weight:600}.chip b{display:inline-flex;align-items:center;justify-content:center;min-width:16px;height:16px;padding:0 4px;border-radius:8px;background:var(--sel);color:#fff;font-size:11px}' +
      '.tools{display:flex;gap:8px;margin-top:12px}.tools button{height:30px;padding:0 10px;border-radius:7px;border:1px solid var(--line);background:transparent;color:var(--sub);font-size:12px}' +
      '.bar{position:fixed;left:0;right:0;bottom:0;display:flex;gap:10px;padding:10px 16px calc(10px + env(safe-area-inset-bottom));background:var(--bg);border-top:.5px solid var(--line)}' +
      '.bar button{flex:1;height:46px;border:0;border-radius:12px;font-size:16px;font-weight:600}.save{background:var(--acc);color:#fff}.reset{background:var(--card);color:var(--fg)}' +
      '.note{font-size:12px;color:var(--sub);margin:12px 4px;line-height:1.5}#toast{position:fixed;left:50%;top:42%;transform:translateX(-50%);background:rgba(0,0,0,.82);color:#fff;padding:10px 18px;border-radius:10px;font-size:14px;display:none;z-index:99;white-space:nowrap}' +
      '</style></head><body>' +
      '<div class="sec">首页顶栏频道（地区选「全球」时）</div><div class="card"><div class="seg" id="tseg">' +
      '<button type="button" data-m="all">全部显示</button><button type="button" data-m="custom">自选显示</button>' +
      '</div><div id="tDesc" class="desc"></div><div id="tBox" class="box" style="display:none"><div id="tTip" class="tip"></div><div class="chips" id="tChips"></div>' +
      '<div class="tools"><button type="button" id="tClear">清空重选</button></div></div></div>' +
      '<div class="sec">首页</div><div class="card">' +
      '<div class="row" id="bannerRow"><div><span>顶部活动横幅</span><small>搜索框下面的大促活动那一大块（现在是「双旦礼遇季」）</small></div><div class="sw" id="bannerSw"></div></div>' +
      '<div class="row" id="boxRow"><div><span>秒杀 · 直播 · 大牌补贴 · 新品</span><small>活动横幅下面那一栏</small></div><div class="sw" id="boxSw"></div></div></div>' +
      '<div class="sec">首页图标栏（TopPicks / 神店榜 / 飞猪旅行…）</div><div class="card"><div class="seg" id="seg">' +
      '<button type="button" data-m="all">全部显示</button><button type="button" data-m="custom">自选显示</button><button type="button" data-m="none">全部去除</button>' +
      '</div><div id="modeDesc" class="desc"></div><div id="iconBox" class="box" style="display:none"><div id="orderTip" class="tip"></div><div class="chips" id="chips"></div>' +
      '<div class="tools"><button type="button" id="clearAll">清空重选</button></div></div></div>' +
      '<div class="note">开关打开 = 显示。购物车、订单列表、我的淘宝底部的商品推荐，闪购频道底部的外卖红包条和悬浮红包，一直去掉。保存后回首页下拉刷新，或把淘宝从后台划掉重新打开生效；「恢复默认」= 顶栏全部显示（含闪购）、图标栏全部显示、横幅和秒杀栏去掉。</div>' +
      '<div class="bar"><button type="button" class="reset" id="reset">恢复默认</button><button type="button" class="save" id="save">保存</button></div><div id="toast"></div>' +
      '<script>var D=' + D + ',S={tab_mode:D.cur.tab_mode==="custom"?"custom":"all",tab_list:(D.cur.tab_list||[]).slice(),banner:D.cur.banner===true,box:D.cur.box===true,icon_mode:D.cur.icon_mode||"all",icon_list:(D.cur.icon_list||[]).slice()};' +
      'function $(i){return document.getElementById(i)}' +
      'function chips(el,tip,list,opts,emptyTip,prefix){el.innerHTML="";var n=list.length;tip.textContent=n?("已按顺序选 "+n+" 个："+prefix+list.join(" → ")):emptyTip;' +
      'opts.forEach(function(nm){var idx=list.indexOf(nm),c=document.createElement("div");c.className=idx>=0?"chip on":"chip";' +
      'if(idx>=0){var b=document.createElement("b");b.textContent=String(idx+1);c.appendChild(b)}var sp=document.createElement("span");sp.textContent=nm;c.appendChild(sp);' +
      'c.onclick=function(){var p=list.indexOf(nm);if(p>=0)list.splice(p,1);else list.push(nm);chips(el,tip,list,opts,emptyTip,prefix)};el.appendChild(c)})}' +
      'var tsegs=document.querySelectorAll("#tseg button");' +
      'function rT(){for(var i=0;i<tsegs.length;i++)tsegs[i].className=tsegs[i].getAttribute("data-m")===S.tab_mode?"on":"";' +
      'if(S.tab_mode==="custom"){$("tDesc").style.display="none";$("tBox").style.display="block";chips($("tChips"),$("tTip"),S.tab_list,D.tabs,"「推荐」固定在最前面；按想要的顺序点选后面要显示的频道（一个都不选 = 只留推荐）","推荐 → ")}' +
      'else{$("tBox").style.display="none";$("tDesc").style.display="block";$("tDesc").textContent="推荐 · 闪购 · 其余频道按淘宝原样排。"}}' +
      'for(var i=0;i<tsegs.length;i++)tsegs[i].onclick=function(){S.tab_mode=this.getAttribute("data-m");if(S.tab_mode==="custom"&&!S.tab_list.length)S.tab_list.push("闪购","穿搭","家具");rT()};' +
      '$("tClear").onclick=function(){S.tab_list.length=0;rT()};' +
      'var segs=document.querySelectorAll("#seg button");' +
      'function rSeg(){for(var i=0;i<segs.length;i++)segs[i].className=segs[i].getAttribute("data-m")===S.icon_mode?"on":"";' +
      'if(S.icon_mode==="custom"){$("modeDesc").style.display="none";$("iconBox").style.display="block";chips($("chips"),$("orderTip"),S.icon_list,D.options,"按想要的顺序点选要留下的图标（一个都不选直接保存 = 全部去除）","")}' +
      'else{$("iconBox").style.display="none";$("modeDesc").style.display="block";$("modeDesc").textContent=S.icon_mode==="none"?"整排图标去掉，下面直接是推荐商品。":"图标栏保持原样。"}}' +
      'for(var i=0;i<segs.length;i++)segs[i].onclick=function(){S.icon_mode=this.getAttribute("data-m");if(S.icon_mode==="custom"&&!S.icon_list.length)S.icon_list.push("淘金币","飞猪旅行","物流中心");rSeg()};' +
      '$("clearAll").onclick=function(){S.icon_list.length=0;rSeg()};' +
      'function tg(row,sw,k){var e=$(sw);function r(){e.className=S[k]?"sw on":"sw"}$(row).onclick=function(){S[k]=!S[k];r()};r()}' +
      'tg("bannerRow","bannerSw","banner");tg("boxRow","boxSw","box");' +
      'function toast(m){var t=$("toast");t.textContent=m;t.style.display="block";setTimeout(function(){t.style.display="none"},1700)}' +
      'function req(u,cb){try{var x=new XMLHttpRequest();x.open("GET",u,true);x.timeout=8000;x.onload=function(){var j=null;try{j=JSON.parse(x.responseText)}catch(e){}cb(j)};x.onerror=x.ontimeout=function(){cb(null)};x.send()}catch(e){cb(null)}}' +
      '$("save").onclick=function(){var p={tab_mode:S.tab_mode,tab_list:S.tab_mode==="custom"?S.tab_list:[],banner:S.banner,box:S.box,icon_mode:S.icon_mode==="custom"&&!S.icon_list.length?"none":S.icon_mode,icon_list:S.icon_mode==="custom"?S.icon_list:[]};' +
      'req("/heyglobal/save?d="+encodeURIComponent(JSON.stringify(p))+"&t="+Date.now(),function(j){toast(j&&j.ok?"已保存，回首页下拉刷新生效":"保存失败：代理软件没接管这个页面");if(j&&j.ok){S.icon_mode=p.icon_mode;rSeg()}})};' +
      'var armed=0;$("reset").onclick=function(){var b=this;if(!armed){armed=1;b.textContent="再点一次确认";setTimeout(function(){armed=0;b.textContent="恢复默认"},2500);return}' +
      'req("/heyglobal/reset?t="+Date.now(),function(j){toast(j&&j.ok?"已恢复默认":"恢复失败：代理软件没接管这个页面");if(j&&j.ok)setTimeout(function(){location.reload()},800)})};' +
      'rT();' +
      'rSeg();</script></body></html>';
    return echo(200, "text/html; charset=utf-8", html);
  }
}
try { heyGlobal(); } catch (_) { $done({}); }
