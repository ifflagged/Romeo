const SETTINGS_KEY = "BiliBiliEx.Settings";
const CATALOG_KEY = "BiliBiliEx.MineCatalog";
const TAB_CATALOG_KEY = "BiliBiliEx.TabCatalog";
const HOME_TAB_DEFAULT = ["直播tab", "推荐tab", "hottopic", "bangumi", "bilibili://pgc/cinema-tab"];
const MORE_ITEMS = [
	["bilibili://user_center/feedback", "联系客服"],
	["https://www.bilibili.com/h5/teenagers/home?navhide=1", "未成年人守护"],
];

const GROUPS = [
	{
		title: "首页",
		items: [
			["feedVideoOnly", "过滤推荐页视频流", 1],
			["hideFeedVertical", "过滤推荐页竖屏视频", 1],
			["hideLiveBanner", "隐藏直播页顶部轮播图", 1],
			["liveHighestQuality", "直播强制最高画质", 1],
		],
	},
	{
		title: "搜索",
		items: [
			["hideSearchTrending", "隐藏搜索页热搜", 1],
			["hideSearchDefaultWords", "隐藏搜索框热词", 1],
			["hideSearchDiscover", "隐藏搜索页搜索发现", 1],
			["hideSearchGamePromo", "隐藏搜索结果页游戏推广", 1],
			["hideSearchRelated", "隐藏搜索结果页相关搜索", 1],
		],
	},
	{
		title: "播放",
		items: [
			["hideViewEndPage", "隐藏播放结束页广告", 1],
			["dmCommand", "隐藏交互式弹幕", 1],
			["airborne", "空降助手", 1],
			["airborneDanmaku", "空降弹幕", 1],
			["airborneProgress", "进度条标记", 1],
		],
	},
	{
		title: "关注",
		items: [
			["followingHotTopics", "隐藏关注页热门话题", 1],
			["followingMostVisited", "隐藏关注页最常访问", 1],
			["followingMostVisitedLiveOnly", "关注页最常访问仅显示直播", 0],
		],
	},
	{
		title: "我的",
		items: [
			["hideCreatorCenter", "隐藏我的页创作中心", 1],
			["hideMineVip", "隐藏我的页开通会员", 1],
		],
	},
	{
		title: "CDN",
		items: [
			["cdnOptimize", "CDN 优化", 1],
		],
	},
];
const BOOL_ITEMS = GROUPS.flatMap(group => group.items);
const BOTTOM_DEFAULT = ["home", "dynamic", "消息Bottom", "我的Bottom"];
const PCDN_OPTIONS = ["阿里云 mirrorali", "阿里云 mirroralib", "阿里云 mirroralio1", "阿里云 mirroraliov（海外）", "腾讯云 mirrorcos", "腾讯云 mirrorcosb", "腾讯云 mirrorcoso1", "腾讯云 mirrorcosov（海外）"];

function defaults() {
	const values = {};
	for (const [key, , fallback] of BOOL_ITEMS) values[key] = fallback;
	values.mineServices = [];
	values.moreServices = null;
	values.pcdnHost = 0;
	values.airborneServer = "bsb.prts.cc";
	values.bottomTabs = [...BOTTOM_DEFAULT];
	values.homeTabs = [...HOME_TAB_DEFAULT];
	values.topMore = ["bilibili://main/top_category", "bilibili://search"];
	return values;
}

function applyValues(values, source) {
	if (!source || typeof source !== "object") return;
	for (const [key] of BOOL_ITEMS) {
		if (!(key in source)) continue;
		const value = source[key];
		values[key] = value === true || value === 1 ? 1 : 0;
	}
	if (Array.isArray(source.bottomTabs)) {
		const picked = [...new Set(source.bottomTabs.filter(id => typeof id === "string" && id !== "我的Bottom"))].slice(0, 4);
		values.bottomTabs = [...picked, "我的Bottom"];
	}
	for (const key of ["mineServices", "moreServices", "homeTabs", "topMore"]) {
		if (Array.isArray(source[key])) values[key] = source[key].filter(value => typeof value === "string");
	}
	if (typeof source.airborneServer === "string" && source.airborneServer.trim()) values.airborneServer = source.airborneServer.trim();
	if (Number.isInteger(source.pcdnHost) && source.pcdnHost >= 0 && source.pcdnHost < PCDN_OPTIONS.length) values.pcdnHost = source.pcdnHost;
}

function currentValues() {
	const values = defaults();
	if (typeof $argument === "string" && $argument) applyValues(values, JSON.parse($argument));
	const stored = $persistentStore.read(SETTINGS_KEY);
	if (stored) applyValues(values, JSON.parse(stored));
	if (values.followingMostVisited && values.followingMostVisitedLiveOnly) values.followingMostVisitedLiveOnly = 0;
	return values;
}

function reply(status, type, body) {
	$done({ response: { status, headers: { "Content-Type": type, "Cache-Control": "no-store" }, body } });
}

function escapeHtml(text) {
	return String(text).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

function readCatalog() {
	const stored = $persistentStore.read(CATALOG_KEY);
	if (stored) {
		const catalog = JSON.parse(stored);
		if (Array.isArray(catalog.mine)) return { mine: catalog.mine.filter(item => item && typeof item.id === "string") };
	}
	return { mine: [] };
}

function readTabCatalog() {
	const stored = $persistentStore.read(TAB_CATALOG_KEY);
	if (stored) {
		const catalog = JSON.parse(stored);
		if (catalog && typeof catalog === "object") {
			const keep = list => Array.isArray(list) ? list.filter(item => item && typeof item.id === "string" && item.title) : [];
			return { tab: keep(catalog.tab), topMore: keep(catalog.topMore), bottom: keep(catalog.bottom) };
		}
	}
	return { tab: [], topMore: [], bottom: [] };
}

function bottomCatalogItems() {
	const items = readTabCatalog().bottom.filter(item => item.id !== "消息Bottom");
	if (!items.some(item => item.id === "我的Bottom")) items.push({ id: "我的Bottom", title: "我的" });
	const mineIndex = items.findIndex(item => item.id === "我的Bottom");
	items.splice(mineIndex, 0, { id: "消息Bottom", title: "消息" });
	return items;
}

function renderPage(values) {
	const optionsHtml = PCDN_OPTIONS.map(
		(label, index) => `            <option value="${index}"${values.pcdnHost === index ? " selected" : ""}>${index} ${escapeHtml(label)}</option>`,
	).join("\n");
	const airborneRow = `        <div class="row"><span>空降助手服务器</span><input class="text-input" id="airborneServer" aria-label="空降助手服务器" value="${escapeHtml(values.airborneServer)}" autocapitalize="off" autocorrect="off" spellcheck="false"></div>`;
	const pcdnRow = `        <div class="row"><span>CDN 主机名</span><select class="select" id="pcdnHost" aria-label="CDN 主机名">\n${optionsHtml}\n        </select></div>`;
	const bottomHtml = bottomCatalogItems().map(
		item => `        <label class="check"><input type="checkbox" data-bottom="${escapeHtml(item.id)}"${values.bottomTabs.includes(item.id) ? " checked" : ""}${item.id === "我的Bottom" ? " disabled" : ""}><span>${escapeHtml(item.title)}</span></label>`,
	).join("\n");
	const bottomSection = `    <section>\n      <h2>底栏</h2>\n      <div class="card">\n        <div class="grid">\n${bottomHtml}\n        </div>\n      </div>\n    </section>`;
	const renderGroup = group => {
		const rows = group.items
			.map(
				([key, name]) => `        <div class="row"><span>${escapeHtml(name)}</span><label class="sw"><input type="checkbox" role="switch" data-key="${key}"${values[key] ? " checked" : ""}><span class="track" aria-hidden="true"></span></label></div>`,
			)
			.join("\n");
		const extra = group.title === "CDN" ? `\n${pcdnRow}` : group.title === "播放" ? `\n${airborneRow}` : group.title === "我的" ? `\n${mineSection}\n${moreSection}` : group.title === "首页" ? `\n${homeTabSection}` : "";
		return `    <section>\n      <h2>${escapeHtml(group.title)}</h2>\n      <div class="card">\n${rows}${extra}\n      </div>\n    </section>`;
	};
	const catalog = readCatalog();
	const renderChecks = (title, items, selected, attr, fixed = [], fixedIds = [], gridClass = "grid grid-2") => {
		const boxes = items.map(item => `        <label class="check"><input type="checkbox" data-${item.attr || attr}="${escapeHtml(item.id)}"${selected.includes(item.id) || fixedIds.includes(item.id) ? " checked" : ""}${fixedIds.includes(item.id) ? " disabled" : ""}><span>${escapeHtml(item.title)}</span></label>`);
		for (const name of fixed) boxes.push(`        <label class="check"><input type="checkbox" checked disabled><span>${escapeHtml(name)}</span></label>`);
		return `        <div class="subhead">${title}</div>\n        <div class="${gridClass}">\n${boxes.join("\n")}\n        </div>`;
	};
	const tabCatalog = readTabCatalog();
	const homeTabItems = [
		...tabCatalog.tab.map(item => ({ ...item, selected: values.homeTabs.includes(item.id) })),
		...tabCatalog.topMore.map(item => ({ ...item, attr: "top-more", selected: values.topMore.includes(item.id) })),
	];
	const homeTabSection = renderChecks("首页标签栏", homeTabItems, homeTabItems.filter(item => item.selected).map(item => item.id), "home-tab", [], ["推荐tab"], "grid");
	const mineSection = renderChecks("我的服务", catalog.mine, values.mineServices, "mine-service");
	const moreItems = MORE_ITEMS.map(([id, title]) => ({ id, title }));
	const moreSelected = values.moreServices === null ? [] : values.moreServices;
	const moreSection = renderChecks("更多服务", moreItems, moreSelected, "more-service", ["设置", "bilibiliEx"]);
	const groupsHtml = [...GROUPS.slice(0, 5).map(renderGroup), bottomSection, ...GROUPS.slice(5).map(renderGroup)].join("\n");
	return `<!DOCTYPE html>
<html lang="zh-CN">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
  <title>bilibiliEx</title>
  <style>
    :root {
      color-scheme: light;
      --ice: #82C4EF;
      --bg: #f5f6f8;
      --card: #fff;
      --text: #1c232b;
      --muted: #586472;
      --line: #e6e9ed;
      --off: #d6dce2;
      --blue: #235e85;
      --gutter: 16px;
    }
    @media (prefers-color-scheme: dark) {
      :root {
        color-scheme: dark;
        --bg: #101215;
        --card: #1c2025;
        --text: #eef1f5;
        --muted: #acb6c1;
        --line: #32383f;
        --off: #525c68;
        --blue: var(--ice);
      }
    }
    *, *::after { box-sizing: border-box; }
    html { scroll-padding-bottom: calc(84px + env(safe-area-inset-bottom)); }
    * { -webkit-tap-highlight-color: transparent; }
    body {
      margin: 0;
      background: var(--bg);
      color: var(--text);
      font: 15px/1.5 -apple-system, BlinkMacSystemFont, "PingFang SC", "Noto Sans CJK SC", sans-serif;
      -webkit-text-size-adjust: 100%;
    }
    button, select { border: 0; font: inherit; cursor: pointer; }
    button:active { opacity: .7; }
    :focus-visible { outline: 2px solid var(--blue); outline-offset: 2px; }
    .page, .bar-inner {
      max-width: 672px;
      margin: auto;
      padding-left: calc(var(--gutter) + env(safe-area-inset-left));
      padding-right: calc(var(--gutter) + env(safe-area-inset-right));
    }
    .page {
      padding-top: calc(24px + env(safe-area-inset-top));
      padding-bottom: calc(96px + env(safe-area-inset-bottom));
    }
    .title-row { display: flex; align-items: center; gap: 14px; }
    .icon-link { display: inline-flex; color: #5b7a90; -webkit-tap-highlight-color: transparent; }
    .icon-link svg { width: 24px; height: 24px; display: block; }
    h1 { margin: 0; font-size: 24px; font-weight: 600; }
    h2 { margin: 22px 0 8px; color: var(--muted); font-size: 14px; font-weight: 600; }
    .card { padding: 0 var(--gutter); background: var(--card); border-radius: 12px; }
    .row {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 10px;
      min-height: 50px;
    }
    .row > span:first-child { min-width: 0; overflow-wrap: anywhere; }
    .row + .row { border-top: 1px solid var(--line); }
    .sw { position: relative; flex: none; width: 44px; height: 26px; cursor: pointer; }
    .sw input { position: absolute; inset: 0; width: 100%; height: 100%; margin: 0; opacity: 0; cursor: pointer; }
    .track {
      position: absolute;
      inset: 0;
      border-radius: 13px;
      background: var(--off);
      pointer-events: none;
    }
    .track::after {
      content: "";
      display: block;
      margin: 2px;
      width: 22px;
      height: 22px;
      border-radius: 50%;
      background: #fff;
      box-shadow: 0 1px 3px rgba(0,0,0,.15);
    }
    .sw input:checked + .track { background: var(--ice); }
    .sw input:checked + .track::after { transform: translateX(18px); }
    .sw input:focus-visible + .track { outline: 2px solid var(--blue); outline-offset: 3px; }
    @media (prefers-reduced-motion: no-preference) {
      .track { transition: background-color .15s; }
      .track::after { transition: transform .15s; }
    }
    .grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 12px 8px; padding: 14px 0; }
    .grid-2 { grid-template-columns: repeat(2, 1fr); padding: 10px 0 14px; }
    .subhead { padding-top: 14px; border-top: 1px solid var(--line); color: var(--muted); font-size: 14px; font-weight: 600; }
    .check { display: flex; align-items: center; gap: 6px; cursor: pointer; }
    .check span { white-space: nowrap; }
    .check input {
      width: 20px;
      height: 20px;
      flex: none;
      accent-color: var(--ice);
      margin: 0;
      cursor: pointer;
    }
    .check input:disabled { cursor: default; }
    .check:has(input:disabled:not(:checked)) { opacity: .45; cursor: default; }
    .select {
      flex: none;
      max-width: 55%;
      min-height: 36px;
      padding: 4px 8px;
      border-radius: 8px;
      background: var(--bg);
      color: var(--text);
    }
    .text-input {
      flex: none;
      width: 55%;
      min-height: 36px;
      padding: 4px 8px;
      border: 0;
      border-radius: 8px;
      background: var(--bg);
      color: var(--text);
      font: inherit;
      text-align: right;
      outline: none;
      -webkit-appearance: none;
      appearance: none;
      -webkit-tap-highlight-color: transparent;
    }
    .text-input:focus { outline: none; }
    .bar {
      position: fixed;
      bottom: 0;
      left: 0;
      right: 0;
      padding: 10px 0 calc(4px + env(safe-area-inset-bottom) * 0.55);
      border-top: 1px solid var(--line);
      background: var(--card);
    }
    .bar-inner { display: grid; grid-template-columns: 1fr 1.3fr; gap: 12px; }
    .bar button { height: 46px; padding: 0 6px; border-radius: 9px; font-weight: 600; white-space: nowrap; }
    .reset { background: var(--bg); color: var(--text); }
    .save { background: var(--ice); color: #142e42; }
    #toast {
      display: none;
      position: fixed;
      top: 40%;
      left: 50%;
      transform: translateX(-50%);
      padding: 10px 18px;
      border-radius: 9px;
      background: #252c34;
      color: #fff;
      font-size: 14px;
      white-space: nowrap;
    }
    @media (max-width: 359px) {
      :root { --gutter: 12px; }
      body { font-size: 14px; }
    }
  </style>
</head>
<body>
  <main class="page">
    <div class="title-row">
      <h1>bilibiliEx</h1>
      <a class="icon-link" href="https://t.me/nekosayaxChannel" aria-label="Telegram"><svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M21.9 4.4 19 19.1c-.2 1-.8 1.2-1.6.8l-4.5-3.3-2.2 2.1c-.2.2-.4.4-.9.4l.3-4.6 8.4-7.6c.4-.3-.1-.5-.6-.2L7.6 13.2 3.1 11.8c-1-.3-1-1 .2-1.4l17.5-6.7c.8-.3 1.5.2 1.1.7Z"/></svg></a>
      <a class="icon-link" href="https://github.com/nekosayax/bilibiliEx" aria-label="GitHub"><svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 .5A11.5 11.5 0 0 0 .5 12c0 5.1 3.3 9.4 7.9 10.9.6.1.8-.2.8-.6v-2c-3.2.7-3.9-1.4-3.9-1.4-.5-1.3-1.3-1.7-1.3-1.7-1-.7.1-.7.1-.7 1.2.1 1.8 1.2 1.8 1.2 1 1.8 2.8 1.3 3.4 1 .1-.8.4-1.3.7-1.6-2.6-.3-5.3-1.3-5.3-5.7 0-1.3.4-2.3 1.2-3.1-.1-.3-.5-1.5.1-3.1 0 0 1-.3 3.2 1.2a11 11 0 0 1 5.8 0c2.2-1.5 3.2-1.2 3.2-1.2.6 1.6.2 2.8.1 3.1.8.8 1.2 1.8 1.2 3.1 0 4.4-2.7 5.4-5.3 5.7.4.4.8 1.1.8 2.2v3.2c0 .4.2.7.8.6A11.5 11.5 0 0 0 23.5 12 11.5 11.5 0 0 0 12 .5Z"/></svg></a>
    </div>
${groupsHtml}
  </main>
  <footer class="bar">
    <div class="bar-inner">
      <button type="button" class="reset" id="reset">恢复默认</button>
      <button type="button" class="save" id="save">保存</button>
    </div>
  </footer>
  <div id="toast" role="status"></div>
  <script>
    function toast(m){var t=document.getElementById("toast");t.textContent=m;t.style.display="block";setTimeout(function(){t.style.display="none"},1600)}
    function limitBottom(){
      var boxes=document.querySelectorAll("input[data-bottom]");
      var count=0;
      boxes.forEach(function(cb){if(cb.checked)count++});
      boxes.forEach(function(cb){cb.disabled=cb.getAttribute("data-bottom")==="我的Bottom"||(!cb.checked&&count>=5)});
    }
    document.querySelectorAll("input[data-bottom]").forEach(function(cb){cb.onchange=limitBottom});
    limitBottom();
    var mostVisited=document.querySelector('input[data-key="followingMostVisited"]');
    var mostVisitedLiveOnly=document.querySelector('input[data-key="followingMostVisitedLiveOnly"]');
    mostVisited.onchange=function(){if(mostVisited.checked)mostVisitedLiveOnly.checked=false};
    mostVisitedLiveOnly.onchange=function(){if(mostVisitedLiveOnly.checked)mostVisited.checked=false};
    document.getElementById("save").onclick=function(){
      var parts=[];
      document.querySelectorAll("input[data-key]").forEach(function(cb){parts.push(encodeURIComponent(cb.getAttribute("data-key"))+"="+(cb.checked?1:0))});
      var bottom=[];
      document.querySelectorAll("input[data-bottom]").forEach(function(cb){if(cb.checked)bottom.push(cb.getAttribute("data-bottom"))});
      parts.push("bottomTabs="+encodeURIComponent(JSON.stringify(bottom)));
      var homeTabs=[];document.querySelectorAll("input[data-home-tab]").forEach(function(cb){if(cb.checked)homeTabs.push(cb.getAttribute("data-home-tab"))});
      parts.push("homeTabs="+encodeURIComponent(JSON.stringify(homeTabs)));
      var topMore=[];document.querySelectorAll("input[data-top-more]").forEach(function(cb){if(cb.checked)topMore.push(cb.getAttribute("data-top-more"))});
      parts.push("topMore="+encodeURIComponent(JSON.stringify(topMore)));
      var mineServices=[];document.querySelectorAll("input[data-mine-service]").forEach(function(cb){if(cb.checked)mineServices.push(cb.getAttribute("data-mine-service"))});
      parts.push("mineServices="+encodeURIComponent(JSON.stringify(mineServices)));
      var moreServices=[];document.querySelectorAll("input[data-more-service]").forEach(function(cb){if(cb.checked)moreServices.push(cb.getAttribute("data-more-service"))});
      parts.push("moreServices="+encodeURIComponent(JSON.stringify(moreServices)));
      parts.push("pcdnHost="+encodeURIComponent(document.getElementById("pcdnHost").value));
      parts.push("airborneServer="+encodeURIComponent(document.getElementById("airborneServer").value));
      fetch("/bilibiliEx/save?"+parts.join("&")+"&_t="+Date.now(),{method:"POST"}).then(function(r){return r.json()}).then(function(j){toast(j&&j.ok?"已保存":"保存失败")}).catch(function(){toast("保存失败")});
    };
    var armed=0;
    document.getElementById("reset").onclick=function(){
      var b=this;
      if(!armed){armed=1;b.textContent="再点一次确认";setTimeout(function(){armed=0;b.textContent="恢复默认"},2500);return}
      fetch("/bilibiliEx/reset?_t="+Date.now(),{method:"POST"}).then(function(r){return r.json()}).then(function(j){
        if(j&&j.ok){toast("已恢复默认");setTimeout(function(){location.replace("/bilibiliEx/?_t="+Date.now())},700)}
        else toast("恢复默认失败");
      }).catch(function(){toast("恢复默认失败")});
    };
  </script>
</body>
</html>`;
}

function main() {
	const url = new URL($request.url);
	const pathname = url.pathname;
	if (pathname === "/bilibiliEx/save") {
		const values = currentValues();
		const before = {
			mineServices: [...values.mineServices],
			homeTabs: [...values.homeTabs],
			topMore: [...values.topMore],
			bottomTabs: [...values.bottomTabs],
		};
		const incoming = {};
		for (const [key, value] of url.searchParams) {
			if (["mineServices", "moreServices", "homeTabs", "topMore", "bottomTabs"].includes(key)) incoming[key] = JSON.parse(value);
			else if (key === "airborneServer") incoming[key] = value;
			else incoming[key] = Number(value);
		}
		applyValues(values, incoming);
		const tabCatalog = readTabCatalog();
		const catalogs = {
			mineServices: readCatalog().mine.map(item => item.id),
			homeTabs: tabCatalog.tab.map(item => item.id),
			topMore: tabCatalog.topMore.map(item => item.id),
			bottomTabs: bottomCatalogItems().map(item => item.id),
		};
		for (const key of Object.keys(catalogs)) {
			const rendered = catalogs[key];
			if (!rendered.length) {
				values[key] = before[key];
			} else if (key === "bottomTabs") {
				const preserved = before[key].filter(id => !rendered.includes(id));
				const picked = values[key].filter(id => id !== "我的Bottom" && !preserved.includes(id));
				values[key] = [...preserved, ...picked].slice(0, 4);
				values[key].push("我的Bottom");
			} else {
				values[key] = [...values[key], ...before[key].filter(id => !rendered.includes(id))];
			}
		}
		const ok = $persistentStore.write(JSON.stringify(values), SETTINGS_KEY) !== false;
		reply(ok ? 200 : 500, "application/json", JSON.stringify({ ok }));
		return;
	}
	if (pathname === "/bilibiliEx/reset") {
		const ok = $persistentStore.write(null, SETTINGS_KEY) !== false;
		reply(ok ? 200 : 500, "application/json", JSON.stringify({ ok }));
		return;
	}
	if (pathname === "/bilibiliEx/") {
		reply(200, "text/html; charset=utf-8", renderPage(currentValues()));
		return;
	}
	$done({});
}

main();
