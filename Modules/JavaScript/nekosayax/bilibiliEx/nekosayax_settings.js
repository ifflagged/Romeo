const SETTINGS_KEY = "BiliBiliEx.Settings";
const SKIN_KEY = "BiliBiliEx.Skin";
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
			["unlockPaidGarment", "解锁付费个性装扮", 1],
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
const PCDN_OPTIONS = ["阿里云 mirrorali", "阿里云 mirroralib", "阿里云 mirroralio1", "阿里云 mirroraliov（海外）", "腾讯云 mirrorcos", "腾讯云 mirrorcosb", "腾讯云 mirrorcoso1", "腾讯云 mirrorcosov（海外）", "华为云 mirrorhw", "华为云 mirrorhwo1", "华为云 mirror08c", "华为云 mirrorhwov（海外）"];

function defaults() {
	const values = {};
	for (const [key, , fallback] of BOOL_ITEMS) values[key] = fallback;
	values.mineServices = [];
	values.moreServices = null;
	values.pcdnHost = 0;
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

function readSkin() {
	const stored = $persistentStore.read(SKIN_KEY);
	if (!stored) return null;
	const skin = JSON.parse(stored);
	return skin && typeof skin.name === "string" ? skin : null;
}

function renderPage(values) {
	const optionsHtml = PCDN_OPTIONS.map(
		(label, index) => `            <option value="${index}"${values.pcdnHost === index ? " selected" : ""}>${index} ${escapeHtml(label)}</option>`,
	).join("\n");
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
		const extra = group.title === "CDN" ? `\n${pcdnRow}` : group.title === "我的" ? `\n${mineSection}\n${moreSection}` : group.title === "首页" ? `\n${homeTabSection}` : "";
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

function garbGet(path, done) {
	$httpClient.get({ url: "https://api.bilibili.com" + path, headers: { "User-Agent": "Mozilla/5.0" }, timeout: 15 }, (error, response, data) => {
		if (error || !response || response.status !== 200) {
			done(null);
			return;
		}
		let parsed = null;
		try {
			parsed = JSON.parse(data);
		} catch {}
		done(parsed);
	});
}

function skinItems(list) {
	return (Array.isArray(list) ? list : [])
		.filter(item => item && item.part_id === 6 && item.item_id && item.name)
		.map(item => ({ item_id: item.item_id, name: item.name, cover: (item.properties && item.properties.image_cover) || "" }));
}

function assembleSkin(detail, mode) {
	const items = detail.data.suit_items;
	if (!items) return null;
	const pick = value => (Array.isArray(value) ? value[0] : value);
	const skins = Array.isArray(items.skin) ? items.skin : [items.skin];
	const skin = mode ? skins.find(item => item.properties.color_mode === mode) : skins[0];
	const loading = pick(items.loading);
	if (!skin) return null;
	const p = skin.properties;
	const ver = Number(p.ver);
	const userEquip = {
		id: skin.item_id,
		name: skin.name,
		preview: p.image_preview || "",
		ver,
		package_url: p.package_url,
		package_md5: p.package_md5 || "",
		data: {
			color_mode: p.color_mode || "light",
			color: p.color || "",
			color_second_page: p.color_second_page || "",
			side_bg_color: "",
			tail_color: p.tail_color || "",
			tail_color_selected: p.tail_color_selected || "",
			tail_icon_ani: false,
			tail_icon_ani_mode: "once",
			head_myself_mp4_play: p.head_myself_mp4_play || "",
			pub_btn_shade_color_top: "",
			pub_btn_shade_color_bottom: "",
			pub_btn_plus_color: "",
			tail_icon_mode: p.tail_icon_mode || "img",
		},
	};
	const loadEquip = loading && loading.properties && loading.properties.loading_url
		? { id: loading.item_id, name: loading.name, ver: loading.properties.ver, loading_url: loading.properties.loading_url }
		: null;
	const play = pick(items.play_icon);
	const playProperties = play && play.properties ? play.properties : {};
	const playerIcon = {
		url1: playProperties.icon || "",
		hash1: playProperties.icon_hash || "",
		url2: playProperties.drag_icon || "",
		hash2: playProperties.drag_icon_hash || "",
		drag_left_png: playProperties.drag_left_png || "",
		middle_png: playProperties.middle_png || "",
		drag_right_png: playProperties.drag_right_png || "",
	};
	return { item_id: detail.data.item_id, name: detail.data.name || skin.name, user_equip: userEquip, load_equip: loadEquip, player_icon: Object.values(playerIcon).some(Boolean) ? playerIcon : null };
}

function skinModes(detail) {
	const items = detail.data.suit_items;
	if (!items) return null;
	const skins = Array.isArray(items.skin) ? items.skin : [items.skin];
	const modes = [...new Set(skins.map(item => item.properties.color_mode).filter(mode => mode === "light" || mode === "dark"))];
	return modes.length === 2 ? modes : [];
}

function trimDetail(detail) {
	const items = detail.data.suit_items;
	const pick = value => (Array.isArray(value) ? value[0] : value);
	const pickProps = (item, keys) => {
		if (!item) return item;
		const properties = {};
		for (const key of keys) {
			if (key in item.properties) properties[key] = item.properties[key];
		}
		return { item_id: item.item_id, name: item.name, properties };
	};
	const skins = Array.isArray(items.skin) ? items.skin : [items.skin];
	return {
		code: detail.code,
		data: {
			item_id: detail.data.item_id,
			name: detail.data.name,
			suit_items: {
				skin: skins.map(item => pickProps(item, ["color_mode", "image_preview", "ver", "package_url", "package_md5", "color", "color_second_page", "tail_color", "tail_color_selected", "head_myself_mp4_play", "tail_icon_mode"])),
				loading: pickProps(pick(items.loading), ["ver", "loading_url"]),
				play_icon: pickProps(pick(items.play_icon), ["icon", "icon_hash", "drag_icon", "drag_icon_hash", "drag_left_png", "middle_png", "drag_right_png"]),
			},
		},
	};
}

function renderSkinPage() {
	const skin = readSkin();
	const filters = labels => labels.map((label, index) => `        <button type="button" value="${index}" aria-pressed="${index === 0}">${label}</button>`).join("\n");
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
    *, *::before, *::after { box-sizing: border-box; }
    * { -webkit-tap-highlight-color: transparent; }
    [hidden] { display: none !important; }
    body {
      margin: 0;
      background: var(--bg);
      color: var(--text);
      font: 15px/1.5 -apple-system, BlinkMacSystemFont, "PingFang SC", "Noto Sans CJK SC", sans-serif;
      -webkit-text-size-adjust: 100%;
    }
    button, input { padding: 0; border: 0; font: inherit; color: inherit; background: none; }
    button { flex: none; white-space: nowrap; cursor: pointer; touch-action: manipulation; }
    button:disabled { opacity: .45; cursor: default; }
    button:enabled:active { opacity: .7; }
    .clip { min-width: 0; overflow: hidden; white-space: nowrap; text-overflow: ellipsis; }
    .page, .bar-inner {
      max-width: 672px;
      margin: auto;
      padding-left: calc(var(--gutter) + env(safe-area-inset-left));
      padding-right: calc(var(--gutter) + env(safe-area-inset-right));
    }
    .page { padding-bottom: calc(16px + env(safe-area-inset-bottom)); }
    .page.choosing { padding-bottom: calc(152px + env(safe-area-inset-bottom)); }
    header {
      margin: 0 calc(-1 * var(--gutter));
      padding: calc(12px + env(safe-area-inset-top)) var(--gutter) 0;
      background: var(--card);
    }
    .title, .current { display: flex; align-items: center; gap: 10px; min-height: 44px; }
    h1 { margin: 0; font-size: 24px; font-weight: 600; }
    .icon-link { display: inline-flex; color: #5b7a90; -webkit-tap-highlight-color: transparent; }
    .icon-link svg { width: 24px; height: 24px; display: block; }
    #search { display: grid; place-items: center; width: 44px; height: 44px; margin: 0 -10px 0 auto; }
    #search[aria-expanded="true"] { color: var(--blue); }
    #searchForm { padding: 8px 0 4px; }
    #keyword {
      display: block;
      width: 100%;
      height: 40px;
      padding: 0 12px;
      border-radius: 9px;
      background: var(--bg);
      font-size: 16px;
      -webkit-appearance: none;
    }
    #keyword:focus { outline: none; }
    #keyword::placeholder { color: var(--muted); font-size: 14px; }
    .current { font-size: 14px; color: var(--muted); }
    .current > span:first-child { flex: none; white-space: nowrap; }
    #current { color: var(--text); }
    #reset { min-height: 44px; margin-left: auto; color: var(--blue); }
    .categories {
      display: flex;
      gap: 8px;
      margin: 0 calc(-1 * var(--gutter));
      padding: 8px var(--gutter) 12px;
      overflow-x: auto;
      scrollbar-width: none;
    }
    .categories::-webkit-scrollbar { display: none; }
    .categories button {
      height: 34px;
      padding: 0 var(--gutter);
      border-radius: 8px;
      background: var(--bg);
      font-size: 14px;
    }
    .categories [aria-pressed="true"], .primary { background: var(--ice); color: #142e42; font-weight: 600; }
    .sort { display: flex; border-top: 1px solid var(--line); color: var(--muted); font-size: 14px; }
    .sort button { position: relative; flex: 1; height: 44px; }
    .sort [aria-pressed="true"] { color: var(--blue); font-weight: 600; }
    .sort [aria-pressed="true"]::after {
      content: "";
      position: absolute;
      inset: auto 0 0;
      margin: auto;
      width: 22px;
      height: 3px;
      border-radius: 2px;
      background: var(--ice);
    }
    .grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 12px; padding-top: 12px; }
    .item {
      position: relative;
      isolation: isolate;
      min-width: 0;
      border-radius: 12px;
      overflow: hidden;
      background: var(--card);
      text-align: left;
      scroll-margin: 80px 0 96px;
    }
    .cover {
      display: grid;
      position: relative;
      place-items: center;
      aspect-ratio: 3 / 4;
      background: var(--line);
      color: var(--muted);
      font-size: 13px;
    }
    .cover img { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; }
    .caption { display: flex; align-items: center; justify-content: space-between; gap: 6px; padding: 10px; font-weight: 500; }
    .item[aria-current="true"]::before {
      content: "使用中";
      position: absolute;
      z-index: 1;
      top: 8px;
      left: 8px;
      padding: 2px 7px;
      border-radius: 6px;
      background: var(--card);
      color: var(--text);
      font-size: 12px;
    }
    .item[aria-pressed="true"]::after { content: ""; position: absolute; inset: 0; border: 2px solid var(--ice); border-radius: inherit; }
    .item[aria-pressed="true"] .caption { background: var(--ice); color: #142e42; font-weight: 600; }
    .item[aria-pressed="true"] .caption::after {
      content: "";
      flex: none;
      width: 7px;
      height: 12px;
      margin: 0 5px 3px 3px;
      border: solid currentColor;
      border-width: 0 2px 2px 0;
      transform: rotate(45deg);
    }
    .tail { padding: 22px 0; color: var(--muted); text-align: center; font-size: 14px; }
    #retry { padding: 8px; color: var(--blue); font-weight: 600; }
    .bar {
      position: fixed;
      z-index: 2;
      bottom: 0;
      left: 0;
      right: 0;
      padding: 10px 0 calc(4px + env(safe-area-inset-bottom) * 0.55);
      border-top: 1px solid var(--line);
      background: var(--card);
    }
    .bar-inner { display: flex; flex-direction: column; gap: 8px; }
    .bar-row { display: flex; align-items: center; gap: 12px; width: 100%; }
    .bar button { height: 46px; padding: 0 14px; border-radius: 9px; font-weight: 600; }
    #modes {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
      padding-top: 7px;
      border-top: 1px solid var(--line);
      color: var(--muted);
      font-size: 13px;
    }
    .mode-options {
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 2px;
      width: 152px;
      padding: 2px;
      border-radius: 9px;
      background: var(--bg);
    }
    #modes button { position: relative; height: 36px; padding: 0; border-radius: 7px; font-size: 14px; font-weight: 500; }
    #modes [aria-pressed="true"] {
      background: var(--card);
      color: var(--blue);
      box-shadow: inset 0 0 0 1px var(--ice);
      font-weight: 600;
    }
    #modes [aria-pressed="true"]::before {
      content: "";
      position: absolute;
      top: 50%;
      left: 14px;
      width: 6px;
      height: 10px;
      border: solid currentColor;
      border-width: 0 2px 2px 0;
      transform: translateY(-60%) rotate(45deg);
    }
    #preview { flex: none; width: 34px; border-radius: 6px; overflow: hidden; }
    #preview:empty { display: none; }
    .choice { flex: 1; min-width: 0; }
    .choice small { display: block; color: var(--muted); font-size: 13px; }
    #cancel { background: var(--bg); }
    #toast {
      position: fixed;
      z-index: 3;
      top: 40%;
      left: 50%;
      transform: translateX(-50%);
      padding: 10px 18px;
      border-radius: 9px;
      background: #252c34;
      color: #fff;
      font-size: 14px;
      white-space: nowrap;
      pointer-events: none;
    }
    #toast:empty { display: none; }
    @media (max-width: 380px) {
      .bar-row:has(+ #modes:not([hidden])) { gap: 8px; }
    }
    @media (max-width: 359px) {
      :root { --gutter: 12px; }
      body { font-size: 14px; }
      .bar-inner { gap: 8px; }
      .bar button { padding: 0 10px; }
    }
  </style>
</head>
<body>
  <main class="page">
    <header>
      <div class="title">
        <h1>bilibiliEx</h1>
        <a class="icon-link" href="https://t.me/nekosayaxChannel" aria-label="Telegram"><svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M21.9 4.4 19 19.1c-.2 1-.8 1.2-1.6.8l-4.5-3.3-2.2 2.1c-.2.2-.4.4-.9.4l.3-4.6 8.4-7.6c.4-.3-.1-.5-.6-.2L7.6 13.2 3.1 11.8c-1-.3-1-1 .2-1.4l17.5-6.7c.8-.3 1.5.2 1.1.7Z"/></svg></a>
        <a class="icon-link" href="https://github.com/nekosayax/bilibiliEx" aria-label="GitHub"><svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 .5A11.5 11.5 0 0 0 .5 12c0 5.1 3.3 9.4 7.9 10.9.6.1.8-.2.8-.6v-2c-3.2.7-3.9-1.4-3.9-1.4-.5-1.3-1.3-1.7-1.3-1.7-1-.7.1-.7.1-.7 1.2.1 1.8 1.2 1.8 1.2 1 1.8 2.8 1.3 3.4 1 .1-.8.4-1.3.7-1.6-2.6-.3-5.3-1.3-5.3-5.7 0-1.3.4-2.3 1.2-3.1-.1-.3-.5-1.5.1-3.1 0 0 1-.3 3.2 1.2a11 11 0 0 1 5.8 0c2.2-1.5 3.2-1.2 3.2-1.2.6 1.6.2 2.8.1 3.1.8.8 1.2 1.8 1.2 3.1 0 4.4-2.7 5.4-5.3 5.7.4.4.8 1.1.8 2.2v3.2c0 .4.2.7.8.6A11.5 11.5 0 0 0 23.5 12 11.5 11.5 0 0 0 12 .5Z"/></svg></a>
        <button type="button" id="search" aria-label="搜索皮肤" aria-expanded="false" aria-controls="searchForm">
          <svg width="23" height="23" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="10.5" cy="10.5" r="7.5"/><path d="m16 16 5 5"/></svg>
        </button>
      </div>
      <form id="searchForm" role="search" hidden>
        <input id="keyword" type="search" placeholder="搜索皮肤名称" aria-label="皮肤名称" enterkeyhint="search" autocomplete="off">
      </form>
      <div class="current">
        <span>当前皮肤</span>
        <span class="clip" id="current">${skin ? escapeHtml(skin.name) : "默认皮肤"}</span>
        <button type="button" id="reset">恢复默认</button>
      </div>
      <div class="categories" id="categories" role="group" aria-label="分类">
${filters(["全部", "游戏", "虚拟", "原创", "动画", "影视综", "自有IP", "赛事", "娱乐"])}
      </div>
      <div class="sort" id="sort" role="group" aria-label="排序">
${filters(["综合排序", "销量", "最新"])}
      </div>
    </header>
    <div class="grid" id="grid" aria-label="皮肤套装"></div>
    <div class="tail" id="tail">
      <span role="status" id="status"></span>
      <button type="button" id="retry" hidden>重试</button>
    </div>
  </main>
  <footer class="bar" id="dock" hidden>
    <div class="bar-inner">
      <div class="bar-row">
        <div class="cover" id="preview"></div>
        <div class="choice" aria-live="polite"><small>已选择</small><div class="clip" id="chosen"></div></div>
        <button type="button" id="cancel">取消</button>
        <button type="button" class="primary" id="save">确认换肤</button>
      </div>
      <div id="modes" role="group" aria-labelledby="mode-label" hidden>
        <span id="mode-label">主题版本</span>
        <div class="mode-options">
          <button type="button" data-mode="light" aria-pressed="false">浅色</button>
          <button type="button" data-mode="dark" aria-pressed="false">深色</button>
        </div>
      </div>
    </div>
  </footer>
  <div id="toast" role="status"></div>
  <script>
    const byId = id => document.getElementById(id);
    const grid = byId("grid");
    const search = byId("search");
    const form = byId("searchForm");
    const keyword = byId("keyword");
    const categories = byId("categories");
    const sort = byId("sort");
    const reset = byId("reset");
    const save = byId("save");
    const cancel = byId("cancel");
    const retry = byId("retry");
    const statusText = byId("status");
    let currentId = ${skin ? Number(skin.item_id) || 0 : 0};
    let currentMode = ${JSON.stringify(skin && skin.user_equip && skin.user_equip.data ? skin.user_equip.data.color_mode || "" : "")};
    let pending = null;
    let pendingMode = "";
    let saving = false;
    let chooseSeq = 0;
    const modeCache = new Map();
    const detailCache = new Map();
    let query;
    let toastTimer;

    function toast(message) {
      clearTimeout(toastTimer);
      byId("toast").textContent = message;
      toastTimer = setTimeout(() => byId("toast").textContent = "", 1800);
    }

    function cover(container, url) {
      const fallback = container.id === "preview" ? "" : "暂无封面";
      container.textContent = "";
      if (!url) {
        container.textContent = fallback;
        return;
      }
      const image = document.createElement("img");
      image.alt = "";
      image.loading = "lazy";
      image.onerror = () => image.replaceWith(fallback);
      image.src = url;
      container.appendChild(image);
    }

    function mark(button) {
      const id = Number(button.dataset.id);
      button.setAttribute("aria-current", id === currentId);
      button.setAttribute("aria-pressed", id === (pending ? pending.item_id : currentId));
    }

    function showModes(modes) {
      const box = byId("modes");
      box.hidden = !modes.length;
      box.querySelectorAll("button").forEach(button => button.setAttribute("aria-pressed", button.dataset.mode === pendingMode));
    }

    function cachePut(cache, key, value) {
      cache.delete(key);
      cache.set(key, value);
      while (cache.size > 20) cache.delete(cache.keys().next().value);
    }

    async function probe(item, seq) {
      if (modeCache.has(item.item_id)) {
        applyModes(item, modeCache.get(item.item_id));
        return;
      }
      save.disabled = true;
      let modes = [];
      let ok = false;
      try {
        const response = await fetch("/bilibiliEx/skin/detail?item_id=" + item.item_id);
        const result = await response.json();
        if (result.ok && Array.isArray(result.modes)) {
          modes = result.modes;
          ok = true;
        }
        if (ok && result.detail) cachePut(detailCache, item.item_id, result.detail);
      } catch {}
      if (ok) cachePut(modeCache, item.item_id, modes);
      if (seq === chooseSeq) applyModes(item, modes);
    }

    function applyModes(item, modes) {
      if (!modes.length && item.item_id === currentId) {
        choose(null);
        return;
      }
      pendingMode = modes.length ? (item.item_id === currentId && modes.includes(currentMode) ? currentMode : matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light") : "";
      showModes(modes);
      save.disabled = false;
    }

    function choose(item) {
      if (saving) return;
      chooseSeq++;
      pending = item && (!pending || item.item_id !== pending.item_id) ? item : null;
      pendingMode = "";
      showModes([]);
      save.disabled = false;
      byId("dock").hidden = !pending;
      document.querySelector("main").classList.toggle("choosing", !!pending);
      if (pending) {
        byId("chosen").textContent = pending.name;
        cover(byId("preview"), pending.cover);
        save.textContent = pending.item_id ? "确认换肤" : "确认恢复";
        if (pending.item_id) probe(pending, chooseSeq);
      }
      grid.querySelectorAll('[aria-pressed="true"], [aria-current="true"], [data-id="' + (pending ? pending.item_id : currentId) + '"]').forEach(mark);
    }

    byId("modes").querySelectorAll("button").forEach(button => {
      button.onclick = () => {
        if (saving) return;
        pendingMode = button.dataset.mode;
        showModes(["light", "dark"]);
      };
    });

    reset.disabled = !currentId;
    reset.onclick = () => choose({ item_id: 0, name: "默认皮肤" });
    cancel.onclick = () => choose(null);
    save.onclick = async () => {
      if (!pending || saving || save.disabled) return;
      saving = true;
      const item = pending;
      const mode = pendingMode;
      const action = item.item_id ? "select?item_id=" + item.item_id + (mode ? "&color_mode=" + mode : "") : "reset";
      save.disabled = cancel.disabled = reset.disabled = true;
      save.textContent = "保存中…";
      let saved = false;
      try {
        const response = await fetch("/bilibiliEx/skin/" + action, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(detailCache.has(item.item_id) ? { detail: detailCache.get(item.item_id) } : {}) });
        const result = await response.json();
        if (!result.ok) throw new Error();
        saved = true;
        currentId = item.item_id;
        currentMode = result.mode || mode;
        byId("current").textContent = result.name || item.name;
        toast(currentId ? "皮肤已保存" : "已恢复默认");
      } catch {
        toast("保存失败，请重试");
      } finally {
        saving = false;
        save.disabled = cancel.disabled = false;
        reset.disabled = !currentId;
        save.textContent = item.item_id ? "确认换肤" : "确认恢复";
        if (saved) choose(null);
      }
    };

    function render(item) {
      const button = document.createElement("button");
      button.type = "button";
      button.className = "item";
      button.dataset.id = item.item_id;
      button.innerHTML = '<span class="cover"></span><span class="caption"><span class="clip"></span></span>';
      cover(button.firstElementChild, item.cover);
      button.querySelector(".clip").textContent = item.name;
      button.onclick = () => choose(item);
      mark(button);
      grid.appendChild(button);
    }

    async function load() {
      const state = query;
      if (state.loading || state.done) return;
      state.loading = true;
      retry.hidden = true;
      statusText.textContent = "加载中…";
      const url = state.keyword
        ? "/bilibiliEx/skin/search?pn=" + state.page + "&key_word=" + encodeURIComponent(state.keyword)
        : "/bilibiliEx/skin/list?group_id_v2=" + state.group + "&sort_type=" + state.sort + "&anchor_id=" + encodeURIComponent(state.anchor);
      try {
        const response = await fetch(url);
        const result = await response.json();
        if (state !== query) return;
        if (!result.ok || !Array.isArray(result.items)) throw new Error();
        const before = state.ids.size;
        for (const item of result.items) {
          item.item_id = Number(item.item_id);
          if (!item.item_id || state.ids.has(item.item_id)) continue;
          state.ids.add(item.item_id);
          render(item);
        }
        if (state.keyword) {
          state.page++;
          state.done = state.ids.size === before;
        } else {
          state.anchors.add(state.anchor);
          state.anchor = result.anchor_id;
          state.done = !result.has_more || !state.anchor || state.anchors.has(state.anchor);
        }
        statusText.textContent = state.done ? (state.ids.size ? "已经到底了" : state.keyword ? "没有找到相关套装" : "暂无套装") : "";
        requestAnimationFrame(checkBottom);
      } catch {
        if (state !== query) return;
        statusText.textContent = "加载失败";
        retry.hidden = false;
      } finally {
        state.loading = false;
      }
    }

    function checkBottom() {
      if (!query.loading && !query.done && retry.hidden && byId("tail").getBoundingClientRect().top < window.innerHeight + 200) load();
    }

    function restart(value, group, order) {
      query = { keyword: value, group, sort: order, page: 1, anchor: "", anchors: new Set(), ids: new Set(), loading: false, done: false };
      grid.textContent = "";
      for (const button of categories.children) button.setAttribute("aria-pressed", !value && button.value === group);
      for (const button of sort.children) button.setAttribute("aria-pressed", !value && button.value === order);
      window.scrollTo(0, 0);
      load();
    }

    function closeSearch() {
      form.hidden = true;
      search.setAttribute("aria-expanded", "false");
      keyword.value = "";
    }

    search.onclick = () => {
      if (form.hidden) {
        form.hidden = false;
        search.setAttribute("aria-expanded", "true");
        keyword.focus();
      } else {
        closeSearch();
        if (query.keyword) restart("", query.group, query.sort);
      }
    };
    form.onsubmit = event => {
      event.preventDefault();
      keyword.blur();
      restart(keyword.value.trim(), query.group, query.sort);
    };
    keyword.oninput = () => {
      if (!keyword.value && query.keyword) restart("", query.group, query.sort);
    };
    for (const row of [categories, sort]) {
      for (const button of row.children) {
        button.onclick = () => {
          closeSearch();
          if (button.getAttribute("aria-pressed") === "true") return;
          if (row === categories) restart("", button.value, query.sort);
          else restart("", query.group, button.value);
        };
      }
    }
    retry.onclick = load;
    window.addEventListener("scroll", checkBottom, { passive: true });
    window.addEventListener("resize", checkBottom);
    restart("", "0", "0");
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
	if (pathname.startsWith("/bilibiliEx/skin/") && !currentValues().unlockPaidGarment) {
		reply(404, "application/json", JSON.stringify({ ok: false }));
		return;
	}
	if (pathname === "/bilibiliEx/skin/") {
		reply(200, "text/html; charset=utf-8", renderSkinPage());
		return;
	}
	if (pathname === "/bilibiliEx/skin/list") {
		const anchor = url.searchParams.get("anchor_id") || "";
		const group = url.searchParams.get("group_id_v2") || "0";
		const sort = url.searchParams.get("sort_type") || "0";
		if (!/^[0-8]$/.test(group) || !/^[0-2]$/.test(sort)) {
			reply(400, "application/json", JSON.stringify({ ok: false }));
			return;
		}
		garbGet(`/x/garb/vas/goods/list?anchor_id=${encodeURIComponent(anchor)}&ps=20&biz_type=1&group_id_v2=${group}&sort_type=${sort}`, body => {
			if (!body || body.code !== 0 || !body.data || !Array.isArray(body.data.list)) {
				reply(500, "application/json", JSON.stringify({ ok: false }));
				return;
			}
			const { list, anchor_id, has_more } = body.data;
			const items = list.filter(item => item && item.item_id && item.name).map(({ item_id, name, cover }) => ({ item_id, name, cover: cover || "" }));
			reply(200, "application/json", JSON.stringify({ ok: true, items, anchor_id: anchor_id == null ? "" : String(anchor_id), has_more: has_more === true || Number(has_more) === 1 }));
		});
		return;
	}
	if (pathname === "/bilibiliEx/skin/search") {
		const pn = Number(url.searchParams.get("pn")) || 1;
		const keyWord = url.searchParams.get("key_word") || "";
		garbGet(`/x/garb/v2/mall/home/search?key_word=${encodeURIComponent(keyWord)}&ps=20&pn=${pn}`, body => {
			if (!body || body.code !== 0 || !body.data) {
				reply(500, "application/json", JSON.stringify({ ok: false }));
				return;
			}
			reply(200, "application/json", JSON.stringify({ ok: true, items: skinItems(body.data.list) }));
		});
		return;
	}
	if (pathname === "/bilibiliEx/skin/detail") {
		const itemId = Number(url.searchParams.get("item_id"));
		garbGet(`/x/garb/v2/mall/suit/detail?item_id=${itemId}`, body => {
			const modes = body && body.code === 0 ? skinModes(body) : null;
			if (!modes) {
				reply(500, "application/json", JSON.stringify({ ok: false }));
				return;
			}
			reply(200, "application/json", JSON.stringify({ ok: true, modes, detail: trimDetail(body) }));
		});
		return;
	}
	if (pathname === "/bilibiliEx/skin/select") {
		const itemId = Number(url.searchParams.get("item_id"));
		const mode = url.searchParams.get("color_mode") === "light" || url.searchParams.get("color_mode") === "dark" ? url.searchParams.get("color_mode") : "";
		let cached = null;
		try {
			const parsed = JSON.parse($request.body || "{}");
			if (parsed && parsed.detail && parsed.detail.data && parsed.detail.data.suit_items) cached = parsed.detail;
		} catch {}
		const saveSkin = skin => {
			const ok = $persistentStore.write(JSON.stringify(skin), SKIN_KEY) !== false;
			reply(ok ? 200 : 500, "application/json", JSON.stringify({ ok, name: skin.name, mode: skin.user_equip.data.color_mode }));
		};
		const finish = detail => {
			const skin = detail ? assembleSkin(detail, mode) : null;
			if (!skin) {
				reply(500, "application/json", JSON.stringify({ ok: false }));
				return;
			}
			saveSkin(skin);
		};
		if (cached) finish(cached);
		else garbGet(`/x/garb/v2/mall/suit/detail?item_id=${itemId}`, body => finish(body && body.code === 0 ? body : null));
		return;
	}
	if (pathname === "/bilibiliEx/skin/reset") {
		const ok = $persistentStore.write(null, SKIN_KEY) !== false;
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
