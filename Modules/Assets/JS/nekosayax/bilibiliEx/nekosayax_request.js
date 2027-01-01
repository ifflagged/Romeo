const SETTINGS_STORAGE_KEY = "BiliBiliEx.Settings";
function loadSettings() {
	const settings = {};
	if (typeof $argument === "string" && $argument) Object.assign(settings, JSON.parse($argument));
	const stored = $persistentStore.read(SETTINGS_STORAGE_KEY);
	if (stored) Object.assign(settings, JSON.parse(stored));
	return settings;
}

function enabled(settings, key) {
	return !(key in settings) || settings[key] === true || settings[key] === 1;
}

function emptyGrpc() {
	$done({
		response: {
			status: 200,
			headers: { "Content-Type": "application/grpc", "Content-Length": "5", "grpc-status": "0" },
			body: new Uint8Array(5),
		},
	});
}

function runViewEndRequest(settings) {
	if (!enabled(settings, "hideViewEndPage")) {
		$done({});
		return;
	}
	emptyGrpc();
}

function runLiveQualityRequest(settings) {
	if (!enabled(settings, "liveHighestQuality")) {
		$done({});
		return;
	}
	const raw = $request.url;
	const hashIndex = raw.indexOf("#");
	const head = hashIndex >= 0 ? raw.slice(0, hashIndex) : raw;
	const tail = hashIndex >= 0 ? raw.slice(hashIndex) : "";
	const queryIndex = head.indexOf("?");
	if (queryIndex < 0) {
		$done({});
		return;
	}
	let changed = false;
	const params = head.slice(queryIndex + 1).split("&").map(param => {
		const eq = param.indexOf("=");
		const key = eq >= 0 ? param.slice(0, eq) : param;
		if (key !== "qn") return param;
		if (eq >= 0 && param.slice(eq + 1) === "30000") return param;
		changed = true;
		return "qn=30000";
	});
	if (!changed) {
		$done({});
		return;
	}
	$done({ url: head.slice(0, queryIndex + 1) + params.join("&") + tail });
}

function runSearchWordsRequest(settings, pathname) {
	if (!enabled(settings, "hideSearchDefaultWords")) {
		$done({});
		return;
	}
	if (pathname === "/bilibili.app.interface.v1.Search/DefaultWords") {
		emptyGrpc();
	} else {
		$done({
			response: {
				status: 200,
				headers: { "Content-Type": "application/json" },
				body: "{}",
			},
		});
	}
}

const AIRBORNE_CATEGORIES = { sponsor: "广告" };
const AIRBORNE_PRIORITY = { sponsor: 0, selfpromo: 1, intro: 2, outro: 3 };

function toBvid(aid) {
	const table = "FcwAPNKTMug3GV5Lj7EJnHpWsx4tb8haYeviqBz6rkCy12mUSDQX9RdoZf";
	const bytes = ["B", "V", "1", "0", "0", "0", "0", "0", "0", "0", "0", "0"];
	let tmp = (1n << 51n) | BigInt(aid);
	tmp ^= 23442827791579n;
	let index = bytes.length - 1;
	while (tmp > 0n) {
		bytes[index] = table[Number(tmp % 58n)];
		tmp /= 58n;
		index -= 1;
	}
	[bytes[3], bytes[9]] = [bytes[9], bytes[3]];
	[bytes[4], bytes[7]] = [bytes[7], bytes[4]];
	return bytes.join("");
}

function readGrpcVarints(body) {
	if (!(body instanceof Uint8Array) || body.length < 5) return null;
	let bytes = body.subarray(5);
	if (body[0] === 1) bytes = $utils.ungzip(bytes);
	const out = {};
	let pos = 0;
	while (pos < bytes.length) {
		let tag = 0n;
		let shift = 0n;
		for (;;) {
			const byte = bytes[pos++];
			tag |= BigInt(byte & 0x7f) << shift;
			if (!(byte & 0x80)) break;
			shift += 7n;
		}
		const no = Number(tag >> 3n);
		const wt = Number(tag & 7n);
		if (wt === 0) {
			let value = 0n;
			shift = 0n;
			for (;;) {
				const byte = bytes[pos++];
				value |= BigInt(byte & 0x7f) << shift;
				if (!(byte & 0x80)) break;
				shift += 7n;
			}
			out[no] = value;
		} else if (wt === 2) {
			let length = 0;
			shift = 0n;
			for (;;) {
				const byte = bytes[pos++];
				length |= (byte & 0x7f) << Number(shift);
				if (!(byte & 0x80)) break;
				shift += 7n;
			}
			pos += length;
		} else if (wt === 1) {
			pos += 8;
		} else if (wt === 5) {
			pos += 4;
		} else {
			return null;
		}
	}
	return out;
}

function processSegments(items) {
	const raw = items
		.filter(item => item && item.actionType === "skip" && AIRBORNE_CATEGORIES[item.category] && Array.isArray(item.segment))
		.map(item => ({ from: Math.round(item.segment[0]), to: Math.round(item.segment[1]), category: item.category }))
		.filter(item => item.to > item.from);
	if (!raw.length) return [];
	const bounds = [...new Set(raw.flatMap(item => [item.from, item.to]))].sort((a, b) => a - b);
	const pieces = [];
	for (let i = 0; i + 1 < bounds.length; i++) {
		const from = bounds[i];
		const to = bounds[i + 1];
		let best = null;
		for (const item of raw) {
			if (item.from <= from && item.to >= to && (!best || AIRBORNE_PRIORITY[item.category] < AIRBORNE_PRIORITY[best])) best = item.category;
		}
		if (!best) continue;
		const last = pieces[pieces.length - 1];
		if (last && last.category === best && last.to === from) last.to = to;
		else pieces.push({ from, to, category: best });
	}
	const merged = [];
	for (const piece of pieces) {
		const last = merged[merged.length - 1];
		if (last && piece.from - last.to < 5) {
			if (AIRBORNE_PRIORITY[piece.category] < AIRBORNE_PRIORITY[last.category]) last.category = piece.category;
			last.to = Math.max(last.to, piece.to);
		} else {
			merged.push({ ...piece });
		}
	}
	return merged
		.filter(item => item.to - item.from >= 5)
		.map(item => [item.from, item.to, AIRBORNE_CATEGORIES[item.category]]);
}

function runViewProgressRequest(settings) {
	if (!enabled(settings, "airborne") || (!enabled(settings, "airborneDanmaku") && !enabled(settings, "airborneProgress"))) {
		$done({});
		return;
	}
	const ids = readGrpcVarints($request.body);
	if (!ids || !ids[1]) {
		$done({});
		return;
	}
	const aid = ids[1];
	const cid = ids[2] || 0n;
	let host = typeof settings.airborneServer === "string" && settings.airborneServer.trim() ? settings.airborneServer.trim() : "bsb.prts.cc";
	host = host.replace(/^https?:\/\//, "").replace(/\/.*$/, "");
	const categories = encodeURIComponent(JSON.stringify(Object.keys(AIRBORNE_CATEGORIES)));
	const url = `https://${host}/api/skipSegments?videoID=${toBvid(aid)}&cid=${cid}&categories=${categories}`;
	$httpClient.get({ url, timeout: 3, headers: { "x-ext-version": "1.0.0" } }, (error, response, data) => {
		let segments = [];
		let duration = 0;
		if (!error && response && response.status === 200 && data) {
			try {
				const items = JSON.parse(data);
				if (Array.isArray(items) && items.length) {
					segments = processSegments(items);
					duration = Math.round(items[0].videoDuration) || 0;
				}
			} catch {}
		}
		$persistentStore.write(JSON.stringify({ cid: String(cid), duration, segments, time: Date.now() }), "BiliBiliEx.Airborne");
		$done({});
	});
}


function runDmSegRequest(settings) {
	if (!enabled(settings, "airborne") || !enabled(settings, "airborneDanmaku")) {
		$done({});
		return;
	}
	const ids = readGrpcVarints($request.body);
	if (!ids || !ids[2]) {
		$done({});
		return;
	}
	$persistentStore.write(JSON.stringify({ pid: String(ids[1] || 0n), oid: String(ids[2]), segmentIndex: Number(ids[4] || 0n) }), "BiliBiliEx.AirborneDm." + $request.id);
	const stored = $persistentStore.read("BiliBiliEx.Airborne");
	let matched = false;
	if (stored) {
		try {
			matched = JSON.parse(stored).cid === String(ids[2]);
		} catch {}
	}
	if (matched || !ids[1]) {
		$done({});
		return;
	}
	let host = typeof settings.airborneServer === "string" && settings.airborneServer.trim() ? settings.airborneServer.trim() : "bsb.prts.cc";
	host = host.replace(/^https?:\/\//, "").replace(/\/.*$/, "");
	const url = `https://${host}/api/skipSegments?videoID=${toBvid(ids[1])}&cid=${ids[2]}&categories=%5B%22sponsor%22%5D`;
	$httpClient.get({ url, timeout: 3, headers: { "x-ext-version": "1.0.0" } }, (error, response, data) => {
		let segments = [];
		let duration = 0;
		if (!error && response && response.status === 200 && data) {
			try {
				const items = JSON.parse(data);
				if (Array.isArray(items) && items.length) {
					segments = processSegments(items);
					duration = Math.round(items[0].videoDuration) || 0;
				}
			} catch {}
		}
		$persistentStore.write(JSON.stringify({ cid: String(ids[2]), duration, segments, time: Date.now() }), "BiliBiliEx.Airborne");
		$done({});
	});
}


(function () {
	const pathname = new URL($request.url).pathname;
	const settings = loadSettings();
	if (pathname === "/bilibili.community.service.dm.v1.DM/DmSegMobile") {
		runDmSegRequest(settings);
	} else if (pathname === "/bilibili.app.viewunite.v1.View/ViewProgress" || pathname === "/bilibili.app.view.v1.View/ViewProgress") {
		runViewProgressRequest(settings);
	} else if (pathname === "/bilibili.app.viewunite.v1.View/ViewEndPage") {
		runViewEndRequest(settings);
	} else if (pathname === "/bilibili.app.interface.v1.Search/DefaultWords" || /^\/search_svr\/v\d+\/Search\/recommend_words$/.test(pathname)) {
		runSearchWordsRequest(settings, pathname);
	} else if (pathname === "/xlive/app-room/v2/index/getRoomPlayInfo") {
		runLiveQualityRequest(settings);
	} else {
		$done({});
	}
})();
