const PCDN_HOSTS = [
	"upos-sz-mirrorali.bilivideo.com",
	"upos-sz-mirroralib.bilivideo.com",
	"upos-sz-mirroralio1.bilivideo.com",
	"upos-sz-mirroraliov.bilivideo.com",
	"upos-sz-mirrorcos.bilivideo.com",
	"upos-sz-mirrorcosb.bilivideo.com",
	"upos-sz-mirrorcoso1.bilivideo.com",
	"upos-sz-mirrorcosov.bilivideo.com",
];

function classifyCdn(url) {
	if (/^\/v\d\/resource\//.test(url.pathname) && (/^(\d{1,3}\.){3}\d{1,3}$/.test(url.hostname) || url.hostname.endsWith(".mcdn.bilivideo.cn") || url.hostname.endsWith(".mcdn.bilivideo.com") || url.hostname.endsWith(".mcdn.bilivideo.net"))) return 4;
	if (url.hostname.endsWith(".mountaintoys.cn") && url.pathname.startsWith("/v1/resource/")) return 5;
	if (url.pathname.startsWith("/upgcxcode/")) {
		const os = url.searchParams.get("os") || "";
		if (url.hostname === "upos-sz-mirror14b.bilivideo.com" || ["mcdn", "302ppio", "bcache"].includes(os)) return 2;
		if (/^(?:upos-\w+-(?!302)[^.]+|(?:upos|proxy)-tf-[^.]+)\.(?:bilivideo|akamaized)\.(?:com|net)$/.test(url.hostname)) return url.hostname.includes("mirror") ? 1 : 3;
		return 2;
	}
	return 6;
}

function rewriteCdn(raw, host) {
	let url;
	try {
		url = new URL(raw);
	} catch {
		return { url: raw, priority: 6, hostname: null };
	}
	const priority = classifyCdn(url);
	const hostname = url.hostname;
	if (priority === 2 || (priority === 1 && /^upos-\w+-mirror(?!cos|ali)/.test(url.hostname))) {
		url.protocol = "http:";
		url.port = "";
		url.hostname = host;
		return { url: url.href, priority, hostname };
	}
	if (priority === 4) {
		const next = new URL("http://proxy-tf-all-ws.bilivideo.com/");
		next.searchParams.set("url", url.href);
		return { url: next.href, priority, hostname };
	}
	return { url: raw, priority, hostname };
}

function optimizeUrlList(urls, host) {
	const items = urls.map((raw, index) => ({ ...rewriteCdn(raw, host), raw, index }));
	const existingHosts = new Set([host]);
	let mirrorLike = null;
	for (const item of items) {
		if (item.priority === 1 || item.priority === 2) {
			existingHosts.add(item.hostname);
			if (!mirrorLike) mirrorLike = item.raw;
		}
	}
	let availableHosts = null;
	for (const item of items) {
		if (item.priority !== 5) continue;
		if (!availableHosts) {
			availableHosts = [
				"upos-sz-mirrorcos.bilivideo.com",
				"upos-sz-mirrorcosb.bilivideo.com",
				"upos-sz-mirrorcoso1.bilivideo.com",
				"upos-sz-mirrorali.bilivideo.com",
				"upos-sz-mirroralib.bilivideo.com",
				"upos-sz-mirroralio1.bilivideo.com",
			].filter(candidate => !existingHosts.has(candidate));
		}
		const nextHost = availableHosts.pop();
		if (mirrorLike && nextHost) {
			const next = new URL(mirrorLike);
			next.protocol = "http:";
			next.port = "";
			next.hostname = nextHost;
			item.url = next.href;
		}
	}
	return items
		.sort((a, b) => a.priority - b.priority || a.index - b.index)
		.map(item => item.url);
}

function optimizePreloadUri(raw, host) {
	if (typeof raw !== "string" || !raw.startsWith("bilibili:") || !raw.includes("player_preload=")) return raw;
	let url;
	let preload;
	try {
		url = new URL(raw);
		preload = JSON.parse(url.searchParams.get("player_preload"));
	} catch {
		return raw;
	}
	const dash = preload && preload.dash;
	if (!dash || typeof dash !== "object") return raw;
	const resources = [];
	if (Array.isArray(dash.video)) resources.push(...dash.video);
	if (Array.isArray(dash.audio)) resources.push(...dash.audio);
	if (dash.dolby && Array.isArray(dash.dolby.audio)) resources.push(...dash.dolby.audio);
	if (dash.solution && typeof dash.solution === "object") {
		for (const value of Object.values(dash.solution)) {
			if (value && Array.isArray(value.video)) resources.push(...value.video);
		}
	}
	let changed = false;
	for (const resource of resources) {
		if (!resource || typeof resource.base_url !== "string") continue;
		const original = [resource.base_url, ...(Array.isArray(resource.backup_url) ? resource.backup_url.filter(item => typeof item === "string") : [])];
		const sorted = optimizeUrlList(original, host);
		if (sorted.every((item, index) => item === original[index])) continue;
		resource.base_url = sorted[0];
		resource.backup_url = sorted.slice(1);
		changed = true;
	}
	if (!changed) return raw;
	url.searchParams.set("player_preload", JSON.stringify(preload));
	return url.href;
}

function runAdblockResponse(url) {
	const textDecoder = new TextDecoder();
	const textEncoder = new TextEncoder();

	const DEFAULT_GRPC_SETTINGS = {
		dmCommand: true,
		followingHotTopics: true,
		followingMostVisited: true,
		followingMostVisitedLiveOnly: false,
		hideSearchGamePromo: true,
		hideSearchRelated: true,
		cdnOptimize: true,
		pcdnHost: 0,
		airborne: true,
		airborneDanmaku: true,
		airborneProgress: true,
	};

	function applyGrpcSettings(settings, values) {
		if (!values || typeof values !== "object") return;
		for (const key of Object.keys(DEFAULT_GRPC_SETTINGS)) {
			if (!(key in values)) continue;
			const value = values[key];
			if (key === "pcdnHost") {
				settings[key] = Number.isInteger(value) && value >= 0 && value < PCDN_HOSTS.length ? value : settings[key];
			} else {
				settings[key] = value === true || value === 1;
			}
		}
	}

	function fixHeaders(requestHeaders, responseHeaders) {
		const ua = String(requestHeaders["User-Agent"] ?? requestHeaders["user-agent"] ?? "");
		if (ua.includes("bili-universal/")) {
			if (requestHeaders["x-bili-moss-engine-type"] === "1" && responseHeaders["grpc-status"] === undefined) responseHeaders["grpc-status"] = "0";
			if (requestHeaders["X-Bili-Moss-Engine-Type"] === "1" && responseHeaders["Grpc-Status"] === undefined) responseHeaders["Grpc-Status"] = "0";
		}
		return responseHeaders;
	}

	function grpcDecode(bytes) {
		let body = bytes.subarray(5);
		if (bytes[0] === 1) body = $utils.ungzip(body);
		return body || null;
	}

	const parseCache = new WeakMap();

	function parseFields(bytes) {
		const hit = parseCache.get(bytes);
		if (hit) return hit;
		const fields = [];
		let pos = 0;
		while (pos < bytes.length) {
			const start = pos;
			let tag = 0;
			let shift = 0;
			for (;;) {
				const byte = bytes[pos++];
				tag |= (byte & 0x7f) << shift;
				if (!(byte & 0x80)) break;
				shift += 7;
			}
			const no = tag >>> 3;
			const wt = tag & 7;
			if (wt === 0) {
				let value = 0n;
				let valueShift = 0n;
				for (;;) {
					const byte = bytes[pos++];
					value |= BigInt(byte & 0x7f) << valueShift;
					if (!(byte & 0x80)) break;
					valueShift += 7n;
				}
				fields.push({ no, wt, value, raw: bytes.subarray(start, pos) });
			} else if (wt === 2) {
				let length = 0;
				shift = 0;
				for (;;) {
					const byte = bytes[pos++];
					length |= (byte & 0x7f) << shift;
					if (!(byte & 0x80)) break;
					shift += 7;
				}
				fields.push({ no, wt, value: bytes.subarray(pos, pos + length), raw: bytes.subarray(start, pos + length) });
				pos += length;
			} else if (wt === 1) {
				fields.push({ no, wt, value: bytes.subarray(pos, pos + 8), raw: bytes.subarray(start, pos + 8) });
				pos += 8;
			} else if (wt === 5) {
				fields.push({ no, wt, value: bytes.subarray(pos, pos + 4), raw: bytes.subarray(start, pos + 4) });
				pos += 4;
			} else {
				throw new Error(`Unsupported wire type ${wt}`);
			}
		}
		parseCache.set(bytes, fields);
		return fields;
	}

	function varintBytes(value) {
		const out = [];
		let remaining = BigInt(value);
		for (;;) {
			const byte = Number(remaining & 0x7fn);
			remaining >>= 7n;
			if (remaining === 0n) {
				out.push(byte);
				return Uint8Array.from(out);
			}
			out.push(byte | 0x80);
		}
	}

	function serializeFields(fields, offset = 0) {
		const parts = [];
		let total = offset;
		for (const field of fields) {
			if (field.raw) {
				parts.push(field.raw);
				total += field.raw.length;
				continue;
			}
			const tag = varintBytes((BigInt(field.no) << 3n) | BigInt(field.wt));
			parts.push(tag);
			total += tag.length;
			if (field.wt === 0) {
				const value = varintBytes(field.value);
				parts.push(value);
				total += value.length;
			} else {
				const length = varintBytes(field.value.length);
				parts.push(length, field.value);
				total += length.length + field.value.length;
			}
		}
		const out = new Uint8Array(total);
		let pos = offset;
		for (const part of parts) {
			out.set(part, pos);
			pos += part.length;
		}
		return out;
	}

	function getVarint(fields, no) {
		const field = fields.find(item => item.no === no && item.wt === 0);
		return field ? Number(field.value) : undefined;
	}

	function getString(fields, no) {
		const field = fields.find(item => item.no === no && item.wt === 2);
		return field ? textDecoder.decode(field.value) : undefined;
	}

	function hasField(fields, no) {
		return fields.some(item => item.no === no);
	}

	let changeCount = 0;

	function removeFields(fields, no) {
		if (!fields.some(item => item.no === no)) return fields;
		changeCount++;
		return fields.filter(item => item.no !== no);
	}

	function editMessage(fields, no, edit) {
		let changed = false;
		const out = [];
		for (const field of fields) {
			if (field.no !== no || field.wt !== 2) {
				out.push(field);
				continue;
			}
			const sub = parseFields(field.value);
			const before = changeCount;
			const edited = edit(sub);
			if (edited === null) {
				changed = true;
				continue;
			}
			if (edited === sub && changeCount === before) {
				out.push(field);
			} else {
				changed = true;
				out.push({ no: field.no, wt: 2, value: serializeFields(edited) });
			}
		}
		if (!changed) return fields;
		changeCount++;
		return out;
	}

	function filterRepeated(fields, no, keep) {
		const kept = fields.filter(field => field.no !== no || field.wt !== 2 || keep(parseFields(field.value)));
		if (kept.length === fields.length) return fields;
		changeCount++;
		return kept;
	}

	function editRepeated(fields, no, edit) {
		let changed = false;
		const out = fields.map(field => {
			if (field.no !== no || field.wt !== 2) return field;
			const sub = parseFields(field.value);
			const before = changeCount;
			const edited = edit(sub);
			if (edited === sub && changeCount === before) return field;
			changed = true;
			return { no: field.no, wt: 2, value: serializeFields(edited) };
		});
		if (!changed) return fields;
		changeCount++;
		return out;
	}

	const GRPC_HOSTS = ["grpc.bilibili.com", "grpc.biliapi.net", "app.biliapi.net", "app.bilibili.com", "app.biliapi.com"];
	const COMMERCIAL_URL = /https?:\/\/(?:b23\.tv\/(?:cm|mall)|cm\.bilibili\.com\/ad-showcase-h5\/?#\/goods-select)/i;

	function isLegacyRelateAd(item) {
		const goto = getString(item, 7);
		return goto === "cm" || goto === "game" || hasField(item, 28) || Boolean(getString(item, 32));
	}

	function isUnifiedRelateAd(card) {
		if ([4, 5, 11].includes(getVarint(card, 1))) return true;
		if (hasField(card, 11)) return true;
		const basicInfo = card.find(field => field.no === 12 && field.wt === 2);
		return Boolean(basicInfo) && Boolean(getString(parseFields(basicInfo.value), 6));
	}

	function isCommercialUrl(value) {
		return COMMERCIAL_URL.test(String(value ?? ""));
	}

	function urlEntryIsCommercial(entry) {
		if (isCommercialUrl(getString(entry, 1))) return true;
		const link = entry.find(field => field.no === 2 && field.wt === 2);
		if (!link) return false;
		const linkFields = parseFields(link.value);
		return isCommercialUrl(getString(linkFields, 4)) || isCommercialUrl(getString(linkFields, 13));
	}

	function isCommercialReply(reply) {
		const content = reply.find(field => field.no === 12 && field.wt === 2);
		if (!content) return false;
		const contentFields = parseFields(content.value);
		if (isCommercialUrl(getString(contentFields, 1))) return true;
		return contentFields.some(field => field.no === 5 && field.wt === 2 && urlEntryIsCommercial(parseFields(field.value)));
	}

	function cleanReply(reply) {
		let fields = editMessage(reply, 12, content => filterRepeated(content, 5, entry => !urlEntryIsCommercial(entry)));
		fields = editRepeated(fields, 1, cleanReply);
		return fields;
	}

	function removeCommercialReplies(fields, no) {
		return editMessage(fields, no, reply => isCommercialReply(reply) ? null : cleanReply(reply));
	}


	function optimizeResource(fields, baseNo, backupNo, host) {
		const base = fields.find(field => field.no === baseNo && field.wt === 2);
		if (!base) return fields;
		const original = [
			textDecoder.decode(base.value),
			...fields.filter(field => field.no === backupNo && field.wt === 2).map(field => textDecoder.decode(field.value)),
		];
		const sorted = optimizeUrlList(original, host);
		if (sorted.every((url, index) => url === original[index])) return fields;
		const out = [];
		let inserted = false;
		for (const field of fields) {
			if (field.no === baseNo || field.no === backupNo) {
				if (!inserted) {
					out.push({ no: baseNo, wt: 2, value: textEncoder.encode(sorted[0]) });
					for (const url of sorted.slice(1)) out.push({ no: backupNo, wt: 2, value: textEncoder.encode(url) });
					inserted = true;
				}
				continue;
			}
			out.push(field);
		}
		return out;
	}

	function optimizeStream(stream, host) {
		let edited = editMessage(stream, 2, dash => optimizeResource(dash, 1, 2, host));
		edited = editMessage(edited, 3, segment => editRepeated(segment, 1, item => optimizeResource(item, 4, 5, host)));
		edited = editMessage(edited, 4, multi => editRepeated(multi, 1, dash => optimizeResource(dash, 1, 2, host)));
		return edited;
	}

	const PRELOAD_NEEDLE = textEncoder.encode("player_preload=");

	function containsPreload(bytes) {
		let from = 0;
		for (;;) {
			const i = bytes.indexOf(PRELOAD_NEEDLE[0], from);
			if (i < 0 || i + PRELOAD_NEEDLE.length > bytes.length) return false;
			let matched = true;
			for (let j = 1; j < PRELOAD_NEEDLE.length; j++) {
				if (bytes[i + j] !== PRELOAD_NEEDLE[j]) {
					matched = false;
					break;
				}
			}
			if (matched) return true;
			from = i + 1;
		}
	}

	const URI_PREFIX = textEncoder.encode("bilibili:");

	function optimizePreloadFields(fields, host, depth, cache) {
		let changed = false;
		const out = fields.map(field => {
			if (field.wt !== 2 || !containsPreload(field.value)) return field;
			if (field.value.length >= URI_PREFIX.length && URI_PREFIX.every((byte, index) => field.value[index] === byte)) {
				const text = textDecoder.decode(field.value);
				let hit = cache.get(text);
				if (hit === undefined) {
					const next = optimizePreloadUri(text, host);
					hit = next === text ? null : textEncoder.encode(next);
					cache.set(text, hit);
				}
				if (hit) {
					changed = true;
					return { no: field.no, wt: 2, value: hit };
				}
				return field;
			}
			if (depth < 10 && field.value.length > 2) {
				try {
					const sub = parseFields(field.value);
					const edited = optimizePreloadFields(sub, host, depth + 1, cache);
					if (edited !== sub) {
						changed = true;
						return { no: field.no, wt: 2, value: serializeFields(edited) };
					}
				} catch {}
			}
			return field;
		});
		return changed ? out : fields;
	}

	function optimizePreload(fields, host) {
		const edited = optimizePreloadFields(fields, host, 0, new Map());
		if (edited !== fields) changeCount++;
		return edited;
	}

	function optimizeVod(vod, host) {
		let edited = editRepeated(vod, 5, stream => optimizeStream(stream, host));
		edited = editRepeated(edited, 6, item => optimizeResource(item, 2, 3, host));
		edited = editMessage(edited, 7, dolby => editRepeated(dolby, 2, item => optimizeResource(item, 2, 3, host)));
		edited = editMessage(edited, 9, lossLess => editMessage(lossLess, 2, item => optimizeResource(item, 2, 3, host)));
		edited = editRepeated(edited, 14, entry => editMessage(entry, 2, solution => editRepeated(solution, 1, stream => optimizeStream(stream, host))));
		return edited;
	}


	function normalizeBackgroundPlay(conf) {
		if (getVarint(conf, 1) && !getVarint(conf, 2)) return conf;
		let edited = removeFields(removeFields(conf, 1), 2);
		edited = removeFields(edited, 3);
		edited.push({ no: 1, wt: 0, value: 1n });
		changeCount++;
		return edited;
	}


	function airbornePoints(settings, official) {
		if (!settings.airborne || !settings.airborneProgress) return null;
		const stored = $persistentStore.read("BiliBiliEx.Airborne");
		if (!stored) return null;
		let data;
		try {
			data = JSON.parse(stored);
		} catch {
			return null;
		}
		if (!data || !Array.isArray(data.segments) || !data.segments.length || !(data.duration > 0)) return null;
		if (Date.now() - (data.time || 0) > 1800000) return null;
		const duration = data.duration;
		const marks = data.segments
			.map(([from, to, label]) => ({ from: Math.max(0, from), to: Math.min(duration, to), label }))
			.filter(mark => mark.to > mark.from)
			.sort((a, b) => a.from - b.from);
		if (!marks.length) return null;
		const bounds = new Set([0, duration]);
		for (const mark of marks) {
			bounds.add(mark.from);
			bounds.add(mark.to);
		}
		for (const point of official) {
			if (point.from > 0 && point.from < duration) bounds.add(point.from);
			if (point.to > 0 && point.to < duration) bounds.add(point.to);
		}
		const sorted = [...bounds].sort((a, b) => a - b);
		const pieces = [];
		for (let i = 0; i + 1 < sorted.length; i++) {
			const from = sorted[i];
			const to = sorted[i + 1];
			const mark = marks.find(item => item.from <= from && item.to >= to);
			const officialPoint = official.find(item => item.from <= from && item.to >= to);
			const label = mark ? mark.label : officialPoint ? officialPoint.label : "正片";
			const last = pieces[pieces.length - 1];
			if (last && last.label === label && last.to === from) last.to = to;
			else pieces.push({ from, to, label });
		}
		return pieces.map(piece => [
			{ no: 1, wt: 0, value: 2n },
			{ no: 2, wt: 0, value: BigInt(piece.from) },
			{ no: 3, wt: 0, value: BigInt(piece.to) },
			{ no: 4, wt: 2, value: textEncoder.encode(piece.label) },
			{ no: 5, wt: 2, value: new Uint8Array() },
		]);
	}

	function readOfficialPoints(pointFields) {
		return pointFields
			.filter(field => field.wt === 2)
			.map(field => {
				const sub = parseFields(field.value);
				return { from: getVarint(sub, 2) || 0, to: getVarint(sub, 3) || 0, label: getString(sub, 4) || "正片" };
			})
			.filter(point => point.to > point.from);
	}

	function processGrpc(rawBody, settings, service, method) {
		const host = PCDN_HOSTS[settings.pcdnHost] || PCDN_HOSTS[0];
		let fields;

		switch (service) {
			case "bilibili.app.playurl.v1.PlayURL":
				if (method === "PlayView") {
					fields = parseFields(rawBody);
					if (settings.cdnOptimize) fields = editMessage(fields, 1, vod => optimizeVod(vod, host));
					fields = editMessage(fields, 5, playArc => editMessage(playArc, 1, normalizeBackgroundPlay));
					return fields;
				}
				break;

			case "bilibili.app.playerunite.v1.Player":
				if (method === "PlayViewUnite") {
					fields = parseFields(rawBody);
					if (settings.cdnOptimize) fields = editMessage(fields, 1, vod => optimizeVod(vod, host));
					{
						const before = changeCount;
						try {
							fields = editMessage(fields, 2, playArcConf => editRepeated(playArcConf, 1, entry => {
								if (getVarint(entry, 1) !== 9) return entry;
								return editMessage(entry, 2, normalizeBackgroundPlay);
							}));
						} catch {
							changeCount = before;
						}
					}
					fields = editMessage(fields, 9, viewInfo => removeFields(viewInfo, 2));
					fields = editMessage(fields, 10, fragmentVideo => filterRepeated(fragmentVideo, 1, item => {
						const info = item.find(field => field.no === 1 && field.wt === 2);
						return !info || getVarint(parseFields(info.value), 3) !== 1;
					}));
					return fields;
				}
				break;

			case "bilibili.app.show.v1.Popular":
				if (method === "Index") {
					fields = parseFields(rawBody);
					fields = optimizePreload(fields, host);
					return fields;
				}
				break;

			case "bilibili.app.dynamic.v2.Dynamic":
				if (method === "DynAll") {
					fields = parseFields(rawBody);
					if (settings.cdnOptimize) fields = optimizePreload(fields, host);
					if (settings.followingHotTopics) fields = removeFields(fields, 3);
					if (settings.followingMostVisited) {
						fields = removeFields(fields, 2);
					} else if (settings.followingMostVisitedLiveOnly) {
						fields = editMessage(fields, 2, upList => {
							const list = upList.filter(field => field.no === 2 && field.wt === 2);
							const listSecond = upList.filter(field => field.no === 10 && field.wt === 2);
							if (!list.length && !listSecond.length) return null;
							const kept = [...list, ...listSecond]
								.filter(field => getVarint(parseFields(field.value), 10) === 1)
								.map(field => ({ no: 2, wt: 2, value: field.value }));
							return kept.length ? [...removeFields(removeFields(upList, 2), 10), ...kept] : null;
						});
					}
					fields = editMessage(fields, 1, dynamicList => filterRepeated(dynamicList, 1, item => getVarint(item, 1) !== 15));
					return fields;
				}
				if (method === "DynVideo") {
					fields = parseFields(rawBody);
					if (settings.cdnOptimize) fields = optimizePreload(fields, host);
					fields = editMessage(fields, 1, dynamicList => filterRepeated(dynamicList, 1, item => getVarint(item, 1) !== 15));
					if (settings.followingMostVisited) fields = removeFields(fields, 2);
					return fields;
				}
				if (method === "DynAllPersonal" || method === "DynVideoPersonal") {
					fields = parseFields(rawBody);
					fields = optimizePreload(fields, host);
					return fields;
				}
				break;

			case "bilibili.app.interface.v1.History":
				if (method === "CursorV2") {
					fields = parseFields(rawBody);
					fields = optimizePreload(fields, host);
					return fields;
				}
				break;

			case "bilibili.app.view.v1.View":
				if (method === "View") {
					fields = parseFields(rawBody);
					if (settings.cdnOptimize) fields = optimizePreload(fields, host);
					fields = removeFields(fields, 30);
					fields = filterRepeated(fields, 10, item => !isLegacyRelateAd(item));
					fields = removeFields(removeFields(removeFields(fields, 31), 41), 48);
					fields = editMessage(fields, 32, item => getVarint(item, 2) === 3 || hasField(item, 11) ? null : item);
					return fields;
				}
				if (method === "RelatesFeed" || method === "PlayerRelates") {
					fields = parseFields(rawBody);
					if (settings.cdnOptimize) fields = optimizePreload(fields, host);
					fields = filterRepeated(fields, 1, item => !isLegacyRelateAd(item));
					return fields;
				}
				if (method === "ViewProgress") {
					fields = parseFields(rawBody);
					fields = removeFields(fields, 1);
					const points = airbornePoints(settings, readOfficialPoints(fields.filter(field => field.no === 4)));
					if (points) {
						fields = removeFields(fields, 4);
						for (const point of points) fields.push({ no: 4, wt: 2, value: serializeFields(point) });
						fields = removeFields(fields, 6);
						fields.push({ no: 6, wt: 0, value: 1n });
						changeCount++;
					}
					return fields;
				}
				if (method === "TFInfo") {
					fields = parseFields(rawBody);
					if (getVarint(fields, 1)) fields = removeFields(removeFields(fields, 2), 3);
					return fields;
				}
				break;

			case "bilibili.app.viewunite.v1.View":
				if (method === "View") {
					fields = parseFields(rawBody);
					if (settings.cdnOptimize) fields = optimizePreload(fields, host);
					fields = removeFields(fields, 7);
					let firstTab = true;
					fields = editMessage(fields, 5, tab => {
						let changed = false;
						const out = tab.map(field => {
							if (field.no !== 1 || field.wt !== 2 || !firstTab) return field;
							firstTab = false;
							const sub = parseFields(field.value);
							const edited = editMessage(sub, 2, relate => {
								const orig = relate.filter(item => item.no === 2 && item.wt === 2);
								if (!orig.length) return relate;
								const kept = orig.map(item => {
									const card = parseFields(item.value);
									if (getVarint(card, 1) !== 28) return item;
									const cleaned = editMessage(card, 22, list => filterRepeated(list, 1, entry => !isUnifiedRelateAd(entry)));
									return cleaned === card ? item : { no: item.no, wt: 2, value: serializeFields(cleaned) };
								}).filter(item => ![18, 29, 55].includes(getVarint(parseFields(item.value), 1)));
								return kept.length === orig.length && kept.every((item, index) => item === orig[index])
									? relate
									: [...removeFields(relate, 2), ...kept];
							});
							if (edited === sub) return field;
							changed = true;
							return { no: field.no, wt: 2, value: serializeFields(edited) };
						});
						return changed ? out : tab;
					});
					return fields;
				}
				if (method === "AIRelateAsync") {
					fields = parseFields(rawBody);
					if (settings.cdnOptimize) fields = optimizePreload(fields, host);
					fields = removeFields(fields, 1);
					fields = editMessage(fields, 2, list => editRepeated(list, 1, card =>
						getVarint(card, 1) === 28 && hasField(card, 22)
							? editMessage(card, 22, relate => filterRepeated(relate, 1, entry => !isUnifiedRelateAd(entry)))
							: card));
					return fields;
				}
				if (method === "RelatesFeed") {
					fields = parseFields(rawBody);
					if (settings.cdnOptimize) fields = optimizePreload(fields, host);
					fields = filterRepeated(fields, 1, item => !isUnifiedRelateAd(item));
					return fields;
				}
				if (method === "ViewProgress") {
					fields = parseFields(rawBody);
					const guideField = fields.find(field => field.no === 1 && field.wt === 2);
					const guide = guideField ? parseFields(guideField.value) : [];
					const viewPointField = guide.find(field => field.no === 2 && field.wt === 2);
					const official = viewPointField ? readOfficialPoints(parseFields(viewPointField.value).filter(field => field.no === 1)) : [];
					const points = airbornePoints(settings, official);
					if (points) {
						const viewPoint = [
							...points.map(point => ({ no: 1, wt: 2, value: serializeFields(point) })),
							{ no: 3, wt: 0, value: 1n },
						];
						const nextGuide = [...removeFields(removeFields(guide, 1), 2), { no: 2, wt: 2, value: serializeFields(viewPoint) }];
						fields = [...removeFields(fields, 1), { no: 1, wt: 2, value: serializeFields(nextGuide) }];
						changeCount++;
					} else {
						fields = editMessage(fields, 1, progress => removeFields(progress, 1));
					}
					return fields;
				}
				break;

			case "bilibili.community.service.dm.v1.DM":
				if (method === "DmSegMobile") {
					fields = parseFields(rawBody);
					if (settings.airborne && settings.airborneDanmaku) {
						const dmKey = "BiliBiliEx.AirborneDm." + $request.id;
						const dmStored = $persistentStore.read(dmKey);
						$persistentStore.write(null, dmKey);
						const stored = $persistentStore.read("BiliBiliEx.Airborne");
						if (dmStored && stored) {
							try {
								const dm = JSON.parse(dmStored);
								const data = JSON.parse(stored);
								if (data.cid === dm.oid && Array.isArray(data.segments)) {
									const segFrom = dm.segmentIndex > 0 ? (dm.segmentIndex - 1) * 360 : 0;
									const segTo = dm.segmentIndex > 0 ? dm.segmentIndex * 360 : Infinity;
									data.segments.forEach(([from, to], index) => {
										const progress = from * 1000;
										if (progress < segFrom * 1000 || progress >= segTo * 1000) return;
										const id = String(index + 1);
										const elem = [
											{ no: 1, wt: 0, value: BigInt(id) },
											{ no: 2, wt: 0, value: BigInt(progress) },
											{ no: 3, wt: 0, value: 5n },
											{ no: 4, wt: 0, value: 50n },
											{ no: 5, wt: 0, value: 16777215n },
											{ no: 6, wt: 2, value: textEncoder.encode("1948dd5d") },
											{ no: 7, wt: 2, value: textEncoder.encode("空指部已就位") },
											{ no: 8, wt: 0, value: 1735660800n },
											{ no: 9, wt: 0, value: 11n },
											{ no: 10, wt: 2, value: textEncoder.encode("airborne:" + to * 1000) },
											{ no: 12, wt: 2, value: textEncoder.encode(id) },
											{ no: 13, wt: 0, value: 1310724n },
											{ no: 22, wt: 2, value: new Uint8Array() },
											{ no: 23, wt: 2, value: new Uint8Array() },
											{ no: 25, wt: 0, value: 1n },
											{ no: 26, wt: 0, value: 212364987n },
											{ no: 27, wt: 0, value: 1n },
										];
										fields.push({ no: 1, wt: 2, value: serializeFields(elem) });
										changeCount++;
									});
								}
							} catch {}
						}
					}
					return fields;
				}
				if (method === "DmView") {
					fields = parseFields(rawBody);
					if (settings.dmCommand) fields = editRepeated(fields, 22, command => removeFields(command, 1));
					fields = removeFields(fields, 18);
					return fields;
				}
				break;

			case "bilibili.main.community.reply.v1.Reply":
				if (method === "MainList") {
					fields = parseFields(rawBody);
					fields = removeFields(fields, 11);
					fields = filterRepeated(fields, 28, item => getVarint(item, 1) !== 3);
					fields = editRepeated(fields, 2, cleanReply);
					for (const no of [14, 4, 5, 6]) fields = removeCommercialReplies(fields, no);
					return fields;
				}
				if (method === "DetailList") {
					fields = parseFields(rawBody);
					fields = editMessage(fields, 3, cleanReply);
					return fields;
				}
				if (method === "ReplyInfo") {
					fields = parseFields(rawBody);
					fields = editMessage(fields, 1, cleanReply);
					return fields;
				}
				break;

			case "bilibili.main.community.reply.v2.Reply":
				if (method === "SubjectDescription") {
					fields = parseFields(rawBody);
					fields = editMessage(fields, 2, subject => editMessage(subject, 7, list =>
						filterRepeated(list, 1, item => ![5, 8].includes(getVarint(item, 1)))));
					return fields;
				}
				break;

			case "bilibili.pgc.gateway.player.v2.PlayURL":
				if (method === "PlayView") {
					fields = parseFields(rawBody);
					fields = editMessage(fields, 5, playArc => removeFields(playArc, 8));
					fields = editMessage(fields, 6, info => info.some(field => field.no === 3 && field.wt === 2 && field.value.length)
						? info.map(field => field.no === 3 && field.wt === 2 ? { no: field.no, wt: 2, value: new Uint8Array() } : field)
						: info);
					return fields;
				}
				break;

			case "bilibili.polymer.app.search.v1.Search":
				if (method === "SearchAll") {
					fields = parseFields(rawBody);
					if (settings.cdnOptimize) fields = optimizePreload(fields, host);
					fields = filterRepeated(fields, 4, item => {
						if (hasField(item, 25)) return false;
						const type = getString(item, 3);
						return (!settings.hideSearchGamePromo || (!hasField(item, 11) && type !== "pedia_card_pic"))
							&& (!settings.hideSearchRelated || type !== "related_search");
					});
					return fields;
				}
				break;
		}
		return rawBody;
	}

	const settings = { ...DEFAULT_GRPC_SETTINGS };
	if (typeof $argument === "string" && $argument) applyGrpcSettings(settings, JSON.parse($argument));
	const storedSettings = $persistentStore.read("BiliBiliEx.Settings");
	if (storedSettings) applyGrpcSettings(settings, JSON.parse(storedSettings));

	const contentType = ($response.headers?.["Content-Type"] ?? $response.headers?.["content-type"])?.split(";")?.[0];
	if (contentType !== "application/grpc" && contentType !== "application/grpc+proto") return $done({});
	if (!GRPC_HOSTS.includes(url.hostname)) return $done({});

	const [service, method] = url.pathname.split("/").filter(Boolean);
	if (!settings.cdnOptimize) {
		if ((service === "bilibili.app.show.v1.Popular" && method === "Index")
			|| (service === "bilibili.app.dynamic.v2.Dynamic" && (method === "DynAllPersonal" || method === "DynVideoPersonal"))
			|| (service === "bilibili.app.interface.v1.History" && method === "CursorV2")) return $done({});
	}
	let body = $response.body instanceof Uint8Array ? $response.body : new Uint8Array($response.body);
	body = grpcDecode(body);
	if (!body) return $done({});
	changeCount = 0;
	body = processGrpc(body, settings, service, method);
	if (!changeCount || !Array.isArray(body)) return $done({});
	const framed = serializeFields(body, 5);
	new DataView(framed.buffer).setUint32(1, framed.length - 5, false);

	const headers = fixHeaders($request.headers, { ...$response.headers });
	for (const name of ["Content-Length", "content-length", "Transfer-Encoding", "transfer-encoding"]) delete headers[name];
	if (headers["Content-Encoding"]) headers["Content-Encoding"] = "identity";
	if (headers["content-encoding"]) headers["content-encoding"] = "identity";
	return $done({ body: framed, headers });
}

function runEnhancedResponse(pathname) {

const SETTINGS_STORAGE_KEY = "BiliBiliEx.Settings";
const DEFAULT_SETTINGS = {
	hideCreatorCenter: true,
	hideMineVip: true,
	mineServices: [],
	moreServices: null,
	hideSearchTrending: true,
	hideSearchDiscover: true,
	hideLiveBanner: true,
	homeTabs: ["直播tab", "推荐tab", "hottopic", "bangumi", "bilibili://pgc/cinema-tab"],
	topMore: ["bilibili://main/top_category", "bilibili://search"],
	feedVideoOnly: true,
	hideFeedVertical: true,
	followingHotTopics: true,
	followingMostVisited: true,
	followingMostVisitedLiveOnly: false,
	cdnOptimize: true,
	pcdnHost: 0,
	bottomTabs: ["home", "dynamic", "消息Bottom", "我的Bottom"],
};
const BOTTOM_MESSAGES_TEMPLATE = {
	id: "messages",
	icon: "http://i0.hdslb.com/bfs/archive/93dae0f0fb2c9887effb2840800d5b639be69351.png",
	icon_selected: "http://i0.hdslb.com/bfs/archive/f96bfd9ffea2e51443aed44dba6d76b7b34891c8.png",
	name: "消息",
	uri: "bilibili://im/home_tab",
	tab_id: "消息Bottom",
};


const MORE_EX_TEMPLATE = {
	id: 129515498,
	title: "bilibiliEx",
	uri: "bilibili://web/general?url=https%3A%2F%2Fapp.bilibili.com%2FbilibiliEx%2F",
	icon: "https://raw.githubusercontent.com/nekosayax/bilibiliEx/main/icon/setting.png",
	common_op_item: {},
};

function applyValues(settings, values) {
	for (const key of Object.keys(DEFAULT_SETTINGS)) {
		if (typeof DEFAULT_SETTINGS[key] !== "boolean" || !(key in values)) continue;
		settings[key] = values[key] === true || values[key] === 1;
	}
	if (Number.isInteger(values.pcdnHost) && values.pcdnHost >= 0 && values.pcdnHost < PCDN_HOSTS.length) settings.pcdnHost = values.pcdnHost;
	for (const key of ["mineServices", "moreServices", "homeTabs", "topMore", "bottomTabs"]) {
		if (Array.isArray(values[key])) settings[key] = values[key].filter(value => typeof value === "string");
	}
}

function loadSettings() {
	const settings = { ...DEFAULT_SETTINGS };
	if (typeof $argument === "string" && $argument) applyValues(settings, JSON.parse($argument));
	const stored = $persistentStore.read(SETTINGS_STORAGE_KEY);
	if (stored) applyValues(settings, JSON.parse(stored));
	return settings;
}

function fixBottom(data, settings) {
	if (!Array.isArray(data.bottom)) return false;
	const selected = new Set(settings.bottomTabs);
	selected.add("我的Bottom");
	const items = [];
	for (const serverItem of data.bottom) {
		if (serverItem && selected.has(serverItem.tab_id) && !items.some(item => item.tab_id === serverItem.tab_id)) items.push({ ...serverItem });
	}
	items.sort((a, b) => (Number(a.pos) || 0) - (Number(b.pos) || 0));
	if (selected.has("消息Bottom") && !items.some(item => item.tab_id === "消息Bottom")) {
		const mineIndex = items.findIndex(item => item.tab_id === "我的Bottom");
		if (mineIndex >= 0) items.splice(mineIndex, 0, { ...BOTTOM_MESSAGES_TEMPLATE });
		else items.push({ ...BOTTOM_MESSAGES_TEMPLATE });
	}
	let changed = items.length !== data.bottom.length;
	items.forEach((item, index) => {
		if (item.pos !== index + 1) changed = true;
		item.pos = index + 1;
		if (!data.bottom[index] || data.bottom[index].tab_id !== item.tab_id) changed = true;
	});
	if (changed) data.bottom = items;
	return changed;
}

function recordTabCatalog(data) {
	const catalogItems = (list, key) => (Array.isArray(list) ? list : [])
		.filter(item => item && typeof item[key] === "string" && item.name)
		.map((item, index) => ({ id: item[key], title: item.name, pos: Number(item.pos) || index + 1 }))
		.sort((a, b) => a.pos - b.pos)
		.map(({ id, title }) => ({ id, title }));
	let items = catalogItems(data.tab, "tab_id");
	let topMore = catalogItems(data.top_more, "uri");
	let bottom = catalogItems(data.bottom, "tab_id");
	const existing = $persistentStore.read("BiliBiliEx.TabCatalog");
	if (existing && (!items.length || !topMore.length || !bottom.length)) {
		const old = JSON.parse(existing);
		const keep = list => Array.isArray(list) ? list.filter(item => item && typeof item.id === "string") : [];
		if (!items.length) items = keep(old.tab);
		if (!topMore.length) topMore = keep(old.topMore);
		if (!bottom.length) bottom = keep(old.bottom);
	}
	if (!items.length && !topMore.length && !bottom.length) return;
	const text = JSON.stringify({ tab: items, topMore, bottom });
	if (existing !== text) $persistentStore.write(text, "BiliBiliEx.TabCatalog");
}

function fixTop(data, settings) {
	if (!Array.isArray(data.tab)) return false;
	const selected = new Set(settings.homeTabs);
	selected.add("推荐tab");
	const items = [];
	for (const serverItem of data.tab) {
		if (serverItem && selected.has(serverItem.tab_id) && !items.some(item => item.tab_id === serverItem.tab_id)) items.push({ ...serverItem });
	}
	items.sort((a, b) => (Number(a.pos) || 0) - (Number(b.pos) || 0));
	let changed = items.length !== data.tab.length;
	items.forEach((item, index) => {
		if (item.pos !== index + 1) changed = true;
		item.pos = index + 1;
		if (item.tab_id === "推荐tab") {
			if (item.default_selected !== 1) changed = true;
			item.default_selected = 1;
		} else if ("default_selected" in item && item.default_selected !== null) {
			item.default_selected = null;
			changed = true;
		}
		if (!data.tab[index] || data.tab[index].tab_id !== item.tab_id) changed = true;
	});
	if (changed) data.tab = items;
	return changed;
}

function fixTopButtons(data) {
	if (!Array.isArray(data.top)) return false;
	const items = data.top.filter(item => item && item.tab_id === "消息Top").map(item => ({ ...item }));
	let changed = items.length !== data.top.length;
	items.forEach((item, index) => {
		if (item.pos !== index + 1) changed = true;
		item.pos = index + 1;
	});
	if (changed) data.top = items;
	return changed;
}

function fixFeed(data, settings, isStory) {
	if (!Array.isArray(data.items)) return false;
	const host = PCDN_HOSTS[settings.pcdnHost] || PCDN_HOSTS[0];
	if (isStory) {
		let changed = false;
		if (settings.cdnOptimize) {
			for (const item of data.items) {
				if (!item || typeof item.uri !== "string") continue;
				const next = optimizePreloadUri(item.uri, host);
				if (next !== item.uri) {
					item.uri = next;
					changed = true;
				}
			}
		}
		return changed;
	}
	const before = data.items.length;
	data.items = data.items.filter(item => {
		if (!item || typeof item !== "object") return !settings.feedVideoOnly;
		if (settings.hideFeedVertical && item.goto === "vertical_av") return false;
		if (settings.feedVideoOnly) {
			return !item.banner_item && !item.ad_info && item.goto !== "ad" && item.is_ad !== true && item.is_ad !== 1 && item.is_ad !== "1" &&
				item.card_goto === "av" &&
				["small_cover_v2", "large_cover_single_v9", "large_cover_v1"].includes(item.card_type);
		}
		const cardType = typeof item.card_type === "string" ? item.card_type : "";
		const cardGoto = typeof item.card_goto === "string" ? item.card_goto : "";
		if (["banner_v8", "banner_ipad_v8"].includes(cardType) && cardGoto === "banner") return false;
		if (cardType === "small_cover_v10" && cardGoto === "game") return false;
		return !(cardType.startsWith("cm_") || cardGoto.startsWith("ad_") || item.goto === "ad" || item.is_ad === true || item.is_ad === 1 || item.is_ad === "1");
	});
	let changed = data.items.length !== before;
	if (settings.cdnOptimize) {
		for (const item of data.items) {
			if (!item || typeof item.uri !== "string") continue;
			const next = optimizePreloadUri(item.uri, host);
			if (next !== item.uri) {
				item.uri = next;
				changed = true;
			}
		}
	}
	return changed;
}

function sectionKind(section) {
	if (!section || typeof section !== "object") return null;
	if (section.type === 1) return "creator";
	if (section.type === 4) return "myServices";
	if (section.style === 2) return "more";
	return null;
}

function writeMineCatalog(items) {
	const catalog = {
		mine: items
			.filter(item => item && typeof item.uri === "string" && item.uri !== MORE_EX_TEMPLATE.uri && item.title)
			.map(item => ({ id: item.uri, title: item.title })),
	};
	if (!catalog.mine.length) return;
	const text = JSON.stringify(catalog);
	if ($persistentStore.read("BiliBiliEx.MineCatalog") !== text) $persistentStore.write(text, "BiliBiliEx.MineCatalog");
}

function recordMineCatalog(data) {
	let items = [];
	for (const section of data.sections_v2) {
		if (sectionKind(section) !== "myServices") continue;
		items = Array.isArray(section.items) ? section.items : [];
	}
	writeMineCatalog(items);
}

function sameValue(a, b) {
	if (a === b) return true;
	if (!a || !b || typeof a !== "object" || typeof b !== "object") return false;
	if (Array.isArray(a) !== Array.isArray(b)) return false;
	const aKeys = Object.keys(a);
	if (aKeys.length !== Object.keys(b).length) return false;
	return aKeys.every(key => key in b && sameValue(a[key], b[key]));
}

function sameItems(a, b) {
	return Array.isArray(a) && a.length === b.length && a.every((item, index) => sameValue(item, b[index]));
}

function fixMoreItems(section, selected) {
	const serverItems = Array.isArray(section.items) ? section.items : [];
	const uris = [];
	if (selected !== null && selected.includes("bilibili://user_center/feedback")) uris.push("bilibili://user_center/feedback");
	if (selected !== null && selected.includes("https://www.bilibili.com/h5/teenagers/home?navhide=1")) uris.push("https://www.bilibili.com/h5/teenagers/home?navhide=1");
	uris.push("bilibili://user_center/setting");
	const items = [];
	for (const uri of uris) {
		const serverItem = serverItems.find(item => item && item.uri === uri);
		if (serverItem) items.push({ ...serverItem });
	}
	items.push({ ...MORE_EX_TEMPLATE, common_op_item: {} });
	const changed = !sameItems(section.items, items);
	if (changed) section.items = items;
	return changed;
}

function fixMine(data, settings) {
	let changed = false;
	if (settings.hideMineVip) {
		if ("modular_vip_section" in data && data.modular_vip_section !== null) {
			data.modular_vip_section = null;
			changed = true;
		}
	}
	if (!Array.isArray(data.sections_v2)) {
		if (Array.isArray(data.ipad_more_sections)) {
			if (Array.isArray(data.ipad_recommend_sections)) {
				writeMineCatalog(data.ipad_recommend_sections);
				const items = data.ipad_recommend_sections.filter(item => item && settings.mineServices.includes(item.uri));
				if (items.length !== data.ipad_recommend_sections.length) changed = true;
				data.ipad_recommend_sections = items;
			}
			if (settings.hideCreatorCenter && Array.isArray(data.ipad_upper_sections) && data.ipad_upper_sections.length) {
				data.ipad_upper_sections = [];
				changed = true;
			}
			const more = { items: data.ipad_more_sections };
			if (fixMoreItems(more, settings.moreServices)) {
				data.ipad_more_sections = more.items;
				changed = true;
			}
		}
		return changed;
	}
	recordMineCatalog(data);
	const before = data.sections_v2.length;
	data.sections_v2 = data.sections_v2.filter(section => {
		const kind = sectionKind(section);
		if (kind === "creator") return !settings.hideCreatorCenter;
		if (kind === "myServices") {
			const items = (Array.isArray(section.items) ? section.items : []).filter(item => item && settings.mineServices.includes(item.uri));
			if (items.length !== (Array.isArray(section.items) ? section.items.length : 0)) changed = true;
			section.items = items;
			return items.length > 0;
		}
		if (kind === "more" && fixMoreItems(section, settings.moreServices)) changed = true;
		return true;
	});
	if (data.sections_v2.length !== before) changed = true;
	return changed;
}

function main() {
	const isTab = pathname === "/x/resource/show/tab/v2";
	const isMine = pathname === "/x/v2/account/mine" || pathname === "/x/v2/account/mine/ipad";
	const isSearchSquare = pathname === "/x/v2/search/square";
	const isLiveFeed = pathname === "/xlive/app-interface/v2/index/feed";
	const isFeed = pathname === "/x/v2/feed/index" || pathname === "/x/v2/feed/index/story";
	const isTopic = pathname === "/topic_svr/v1/topic_svr";
	const isUpList = pathname === "/dynamic_svr/v1/dynamic_svr/mix_uplist";
	if (isTopic || isUpList) {
		const settings = loadSettings();
		if (isTopic ? settings.followingHotTopics : settings.followingMostVisited) {
			$done({ body: "{}" });
		} else {
			$done({});
		}
		return;
	}
	if (!isTab && !isMine && !isSearchSquare && !isLiveFeed && !isFeed) {
		$done({});
		return;
	}
	let searchSettings = null;
	if (isSearchSquare) {
		searchSettings = loadSettings();
		if (!searchSettings.hideSearchTrending && !searchSettings.hideSearchDiscover) {
			$done({});
			return;
		}
	}
	const body = JSON.parse($response.body);
	if (!body || typeof body !== "object") {
		$done({});
		return;
	}
	if (isSearchSquare) {
		if (!Array.isArray(body.data)) {
			$done({});
			return;
		}
		const before = body.data.length;
		body.data = body.data.filter(item => {
			if (!item || typeof item !== "object") return true;
			if (item.type === "trending") return !searchSettings.hideSearchTrending;
			if (item.type === "recommend") return !searchSettings.hideSearchDiscover;
			return true;
		});
		if (body.data.length === before) {
			$done({});
			return;
		}
		$done({ body: JSON.stringify(body) });
		return;
	}
	if (isLiveFeed) {
		if (!body.data || typeof body.data !== "object" || !Array.isArray(body.data.card_list)) {
			$done({});
			return;
		}
		const hideBanner = loadSettings().hideLiveBanner;
		const explicit = value => value === true || value === 1 || value === "1";
		const liveAd = card => {
			if (!card || typeof card !== "object") return false;
			if (explicit(card.is_ad) || explicit(card.show_ad_icon)) return true;
			const content = card.ad_transparent_content;
			if (typeof content === "string") return /\S/.test(content);
			if (Array.isArray(content)) return content.length > 0;
			if (content && typeof content === "object") return Object.keys(content).length > 0;
			return content === true || (typeof content === "number" && content !== 0);
		};
		const before = body.data.card_list.length;
		body.data.card_list = body.data.card_list.filter(card => {
			if (!card || typeof card !== "object") return true;
			if (card.card_type === "banner_v2") return !hideBanner;
			if (card.card_type === "activity_card_v1") return false;
			const small = card.card_data && typeof card.card_data === "object" ? card.card_data.small_card_v1 : undefined;
			return !liveAd(small);
		});
		if (body.data.card_list.length === before) {
			$done({});
			return;
		}
		$done({ body: JSON.stringify(body) });
		return;
	}
	if (body.code !== 0 || !body.data || typeof body.data !== "object") {
		$done({});
		return;
	}
	let changed = false;
	if (isFeed) {
		changed = fixFeed(body.data, loadSettings(), pathname === "/x/v2/feed/index/story");
	} else if (isTab) {
		const settings = loadSettings();
		recordTabCatalog(body.data);
		if (fixTop(body.data, settings)) changed = true;
		if (Array.isArray(body.data.top_more)) {
			const before = body.data.top_more.length;
			body.data.top_more = body.data.top_more
				.filter(item => item && settings.topMore.includes(item.uri))
				.map((item, index) => {
					if (item.pos !== index + 1) changed = true;
					return { ...item, pos: index + 1 };
				});
			if (body.data.top_more.length !== before) changed = true;
		}
		if (fixTopButtons(body.data)) changed = true;
		if (fixBottom(body.data, settings)) changed = true;
	} else {
		changed = fixMine(body.data, loadSettings());
	}
	if (!changed) {
		$done({});
		return;
	}
	$done({ body: JSON.stringify(body) });
}
main();
}

(function () {
	const url = new URL($request.url);
	const pathname = url.pathname;
	if (pathname === "/x/resource/show/tab/v2" || pathname === "/x/v2/account/mine" || pathname === "/x/v2/account/mine/ipad" || pathname === "/x/v2/search/square" || pathname === "/xlive/app-interface/v2/index/feed" || pathname === "/x/v2/feed/index" || pathname === "/x/v2/feed/index/story" || pathname === "/topic_svr/v1/topic_svr" || pathname === "/dynamic_svr/v1/dynamic_svr/mix_uplist") {
		runEnhancedResponse(pathname);
	} else {
		runAdblockResponse(url);
	}
})();
