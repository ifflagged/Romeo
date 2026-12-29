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

(function () {
	const pathname = new URL($request.url).pathname;
	const settings = loadSettings();
	if (pathname === "/bilibili.app.viewunite.v1.View/ViewEndPage") {
		runViewEndRequest(settings);
	} else if (pathname === "/bilibili.app.interface.v1.Search/DefaultWords" || /^\/search_svr\/v\d+\/Search\/recommend_words$/.test(pathname)) {
		runSearchWordsRequest(settings, pathname);
	} else if (pathname === "/xlive/app-room/v2/index/getRoomPlayInfo") {
		runLiveQualityRequest(settings);
	} else {
		$done({});
	}
})();
