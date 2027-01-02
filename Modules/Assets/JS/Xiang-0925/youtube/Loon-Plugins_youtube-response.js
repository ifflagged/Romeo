/*
 * YouTube 1327 · 中文合并版 · response
 * Based on https://github.com/devchristian1337/loon-plugins/blob/ec10cc869d0d3aac5c3fb32aa1497f9b19adb60c/src/YouTube/response.js
 * Changes: localized settings, diagnostics and channel updates. SponsorBlock after get_watch filtering.

MIT License

Copyright (c) 2025-2026 devchristian1337

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
*/
// Runtime detection: Loon, Quantumult X, Surge, Stash or plain JavaScript.
function ytRuntimePlatform() {
  if (typeof $loon !== "undefined") return "Loon";
  if (typeof $prefs !== "undefined" && typeof $task !== "undefined") return "Quantumult X";
  if (
    typeof $environment === "object" &&
    $environment &&
    ($environment["surge-version"] || $environment["surge-build"])
  )
    return "Surge";
  if (
    typeof $environment === "object" &&
    $environment &&
    ($environment["stash-version"] || $environment["stash-build"])
  )
    return "Stash";
  return "native";
}
// Reads the plugin arguments ($argument object, query string or JSON) into a plain options object.
function ytRuntimeOptions() {
  if (typeof $argument === "object" && $argument) return ytRuntimeLogControl($argument);
  var e = Object.create(null);
  var r = typeof $environment === "object" && $environment ? $environment : {};
  var t =
    typeof r.sourcePath === "string" && r.sourcePath.indexOf("#") >= 0
      ? r.sourcePath.split("#").slice(1).join("#")
      : "";
  var n = [t, r.variables, typeof $argument === "undefined" ? null : $argument];
  for (var a = 0; a < n.length; a++) {
    var i = n[a];
    if (typeof i === "string" && i.trim().charAt(0) === "{") {
      try {
        i = JSON.parse(i);
      } catch (e) {
        i = null;
      }
    }
    if (i && typeof i === "object" && !Array.isArray(i)) {
      var o = Object.keys(i);
      for (var s = 0; s < o.length; s++) {
        if (/^[a-z][a-z0-9_]*$/.test(o[s]) && o[s] !== "constructor" && o[s] !== "prototype")
          e[o[s]] = i[o[s]];
      }
    } else if (typeof i === "string" && i.length <= 8192) {
      var u = i.split("&");
      for (var l = 0; l < u.length; l++) {
        var f = u[l].indexOf("=");
        if (f < 1) continue;
        try {
          var d = decodeURIComponent(u[l].slice(0, f));
          if (/^[a-z][a-z0-9_]*$/.test(d) && d !== "constructor" && d !== "prototype")
            e[d] = decodeURIComponent(u[l].slice(f + 1).replace(/\+/g, "%20"));
        } catch (e) {}
      }
    }
  }
  return ytRuntimeLogControl(e);
}
function ytRuntimeLogControl(e) {
  // Accept both the translated choices and original identifiers.
  e = Object.assign({}, e);
  var zhOptions = {
  "playback_region": {
    "跟随原设置": "original",
    "中国大陆": "CN",
    "中国香港": "HK",
    "中国台湾": "TW",
    "美国": "US",
    "日本": "JP",
    "韩国": "KR",
    "新加坡": "SG",
    "英国": "GB",
    "德国": "DE",
    "俄罗斯": "RU"
  },
  "translation_target": {
    "简体中文": "zh-CN",
    "英语（美国）": "en-US"
  },
  "media_capture_mode": {
    "仅响应头": "headers",
    "完整响应": "full"
  },
  "log_level": {
    "信息": "info",
    "调试": "debug",
    "警告": "warn",
    "错误": "error"
  }
};
  Object.keys(zhOptions).forEach(function (name) {
    if (Object.prototype.hasOwnProperty.call(zhOptions[name],e[name]))
      e[name] = zhOptions[name][e[name]];
  });

  if (ytRuntimePlatform() !== "Stash" || e.log_control !== "page") return e;
  var r = Object.assign({}, e);
  r.log_enabled = false;
  if (
    typeof $request !== "undefined" &&
    /^http:\/\/youtube-logs\.invalid(?::80)?(?:\/|$)/.test(String($request.url || ""))
  ) {
    r.log_enabled = true;
    return r;
  }
  try {
    if (typeof $persistentStore !== "undefined") {
      var t = $persistentStore.read("ytads.logger.config.v1");
      var n = t && t.length <= 8192 ? JSON.parse(t) : null;
      r.log_enabled = !!(
        n &&
        n.enabled === true &&
        typeof n.session === "string" &&
        /^[a-z0-9-]{1,80}$/.test(n.session)
      );
    }
  } catch (e) {}
  return r;
}
// Loon only: registers the entry point of the logging tool when the log switch is on.
function ytRuntimeLoonLogging(e, r) {
  if (ytRuntimePlatform() !== "Loon" || typeof $request === "undefined") return;
  var t = e.log_enabled;
  if (t !== true && t !== "true" && t !== false && t !== "false") return;
  var n = t === true || t === "true",
    a = String($request.url || "");
  var i =
    /^https:\/\/(?:youtubei(?:-att)?\.googleapis\.com|(?:www\.|m\.|music\.)?youtube\.com)\/youtubei\/v1\/(?:browse|next|search|config|log_event|player|player\/ad_break|get_watch|reel\/reel_watch_sequence)(?:\?[^#]*)?$/i.test(
      a,
    );
  var o =
    /^http:\/\/youtube-logs\.invalid(?::80)?\/?(?:\?[^#]*)?$/.test(a) &&
    String($request.method || "GET").toUpperCase() === "GET";
  var s = n && /^https:\/\/[\w-]+\.googlevideo\.com\/(?:videoplayback|initplayback)(?:\?[^#]*)?$/i.test(a);
  if (!i && !o && !s) return;
  try {
    var u = ytRuntimeStore();
    if (!u) return;
    var l = "ytads.logger.loon-control.v1",
      f = u.read(l);
    if (!n) {
      if (f !== "on" && f !== "pending") return;
      var d = r("/clear");
      if (d && d.status === 303) u.write("off", l);
      return;
    }
    if (f !== "on" && f !== "pending") {
      var c = r("/start");
      if (!c || c.status !== 303 || u.write("pending", l) !== true) return;
      f = "pending";
    }
    if (f === "pending" && !o && u.write("on", l) === true) {
      if (typeof $notification !== "undefined" && typeof $notification.post === "function") {
        $notification.post(
          "YouTube 调试日志",
          "已开启调试日志",
          "轻点打开日志页，标记播放状态或下载日志。关闭调试日志后，下次命中接口时会清空记录。",
          { openUrl: "http://youtube-logs.invalid/" },
        );
      }
    }
  } catch (e) {}
}
// Normalizes $request/$response across runtimes (Quantumult X exposes bodyBytes).
function ytRuntimeInput(e, r) {
  if (!e || ytRuntimePlatform() !== "Quantumult X") return e;
  var t = Object.create(e);
  Object.defineProperty(t, "body", {
    get: function () {
      var r = e.bodyBytes;
      return r instanceof ArrayBuffer
        ? new Uint8Array(r)
        : ArrayBuffer.isView(r)
          ? new Uint8Array(r.buffer, r.byteOffset, r.byteLength)
          : e.body;
    },
  });
  if (r)
    Object.defineProperty(t, "status", {
      get: function () {
        return Number(e.statusCode || e.status || 200);
      },
    });
  return t;
}
// Persistent storage wrapper ($persistentStore / $prefs).
function ytRuntimeStore() {
  var e = ytRuntimePlatform();
  if (e === "Quantumult X")
    return {
      read: function (e) {
        return $prefs.valueForKey(e);
      },
      write: function (e, r) {
        return e === undefined || e === null
          ? $prefs.removeValueForKey(r)
          : $prefs.setValueForKey(String(e), r);
      },
    };
  if (typeof $persistentStore === "undefined") return undefined;
  if (e !== "Surge") return $persistentStore;
  return {
    read: function (e) {
      return $persistentStore.read(e);
    },
    write: function (e, r) {
      return $persistentStore.write(e === undefined ? null : e, r);
    },
  };
}
function ytRuntimeQxResult(e) {
  var r = Object.assign({}, e);
  if (r.body instanceof ArrayBuffer) {
    r.bodyBytes = r.body;
    delete r.body;
  } else if (ArrayBuffer.isView(r.body)) {
    r.bodyBytes = r.body.buffer.slice(r.body.byteOffset, r.body.byteOffset + r.body.byteLength);
    delete r.body;
  }
  if (typeof r.status === "number") {
    var t = {
      200: "OK",
      303: "See Other",
      404: "Not Found",
      405: "Method Not Allowed",
      409: "Conflict",
      503: "Service Unavailable",
    };
    r.status = "HTTP/1.1 " + r.status + " " + (t[r.status] || "Response");
  }
  delete r.h2_trailers;
  return r;
}
// Calls $done with the runtime-specific result shape.
function ytRuntimeFinish(e, r) {
  e = e || {};
  var t = ytRuntimePlatform();
  if (
    (t === "Quantumult X" || t === "Surge" || t === "Stash") &&
    typeof $response !== "undefined" &&
    /^https:\/\/[\w-]+\.googlevideo\.com\/(?:videoplayback|initplayback)(?:\?[^#]*)?$/i.test(
      String($request.url || ""),
    )
  ) {
    e = Object.assign({}, e);
    var n = Object.assign({}, $response.headers || {}, e.headers || {});
    var a = Object.keys(n);
    for (var i = 0; i < a.length; i++) if (a[i].toLowerCase() === "alt-svc") delete n[a[i]];
    n["Alt-Svc"] = "clear";
    e.headers = n;
  }
  if (t !== "Quantumult X") return $done(e);
  if (e.response) {
    if (r.echo_response !== true && r.echo_response !== "true") return $done({});
    return $done(ytRuntimeQxResult(e.response));
  }
  var o = ytRuntimeQxResult(e);
  if (o.url) {
    var s = /^(https?:\/\/[^/?#]+)(\/[^#]*)?$/.exec(String($request.url || ""));
    var u = /^(https?:\/\/[^/?#]+)(\/[^#]*)?$/.exec(o.url);
    if (!s || !u || s[1].toLowerCase() !== u[1].toLowerCase()) return $done({});
    o.path = u[2] || "/";
    delete o.url;
  }
  $done(o);
}
// Runs a handler with (request, response, options, store, done).
function ytRuntimeInvoke(e, r) {
  if (r === undefined) r = ytRuntimeOptions();
  var t = ytRuntimeInput(typeof $request === "undefined" ? undefined : $request, false);
  var n = ytRuntimeInput(typeof $response === "undefined" ? undefined : $response, true);
  var a =
    typeof $done === "function"
      ? function (e) {
          return ytRuntimeFinish(e, r);
        }
      : undefined;
  return e(t, n, r, ytRuntimeStore(), a);
}
function ytRuntimeMediaHeaders(e) {
  if (ytRuntimePlatform() === "Loon" || ytRuntimePlatform() === "native" || typeof $response === "undefined")
    return false;
  var r = Object.assign({}, $response.headers || {});
  var t = Object.keys(r);
  for (var n = 0; n < t.length; n++) if (t[n].toLowerCase() === "alt-svc") delete r[t[n]];
  r["Alt-Svc"] = "clear";
  ytRuntimeFinish({ headers: r }, e === undefined ? ytRuntimeOptions() : e);
  return true;
}
// Response handlers, one per endpoint family. The dispatcher at the end of the file picks one by URL.
var ytResponseHandlers = {
  // Feed handler: browse, next and search responses (protobuf for the iOS app, JSON for other clients).
  // Removes ads, sponsored results, Shorts shelves and blocked channels.
  YouTubeFeed: function YouTubeFeed(e, r) {
    return ytRuntimeInvoke(function (e, r, t, n, a) {
      var i = Date.now();
      var o = null;
      try {
        var s = typeof $script !== "undefined" && $script ? $script.startTime : null;
        var u = s && typeof s.getTime === "function" ? s.getTime() : null;
        if (typeof u === "number" && Number.isFinite(u) && u >= 0 && u <= i) o = u;
      } catch (e) {}
      function ytDiagnosticStampTiming(e) {
        var r = Date.now(),
          t = e.timing && typeof e.timing === "object" && !Array.isArray(e.timing) ? e.timing : {};
        var n = r - i;
        if (Number.isFinite(n) && n >= 0 && n <= 6e5) t.jsBeforeIndexCommitMs = n;
        if (o !== null) {
          var a = r - o;
          if (Number.isFinite(a) && a >= 0 && a <= 6e5) t.runtimeBeforeIndexCommitMs = a;
        }
        if (Object.keys(t).length) e.timing = t;
      }
      function ytDiagnosticShouldRecord(e, r, t) {
        var n = r && r.processing;
        var a =
          e.level === "error" ||
          !!(
            r &&
            r.responseBefore &&
            Number(r.responseBefore.status) >= 400 &&
            Number(r.responseBefore.status) <= 599
          ) ||
          !!(n && n.exception) ||
          /inner=(?:authentication_failed|compression_failed|invalid_config_key|protocol_cleanup_failed)/.test(
            e.message,
          );
        if (a) e.level = "error";
        if (t === "error") return a;
        if (t === "warn") return a || e.level === "warn";
        if (t !== "debug" && e.level === "debug") e.level = "info";
        return true;
      }
      function ytDiagnosticCommitEntry(e, r) {
        var t = "ytads.logger.config.v1",
          a = "ytads.logger.entries.v2";
        var i = JSON.parse(n.read(t) || "null");
        if (!i || !i.enabled || i.session !== e.session) throw Error("log-session-inactive");
        var o = n.read(a);
        if (o && o.length > 131072) throw Error("log-index-invalid");
        var s = o ? JSON.parse(o) : null;
        var u =
          s && s.session === e.session && Array.isArray(s.entries)
            ? s
            : { session: e.session, entries: [], captureBytes: 0 };
        var l = e.entries[e.entries.length - 1];
        var f = l.captureRef ? l.captureRef.storedBytes : 0;
        var d = Number(u.captureBytes || 0);
        if (!Number.isFinite(d) || d < 0 || !Number.isFinite(f) || f < 0) throw Error("log-index-invalid");
        var c = u.entries.length >= 600 ? "entry-limit" : d + f > r ? "capture-budget-limit" : null;
        ytDiagnosticStampTiming(l);
        var p = JSON.stringify({ session: e.session, entries: u.entries.concat([l]), captureBytes: d + f });
        if (!c && unescape(encodeURIComponent(p)).length > 131072) c = "log-index-limit";
        if (c) {
          i.enabled = false;
          i.haltReason = c;
          i.haltedAt = new Date().toISOString();
          if (n.write(JSON.stringify(i), t) !== true) throw Error("log-stop-write-failed");
          throw Error(c);
        }
        if (n.write(p, a) !== true) throw Error("log-index-write-failed");
        return true;
      }
      function ytDiagnosticPurgeLegacy() {
        if (typeof n === "undefined") return;
        var e = "ytads.logger.privacy.v1";
        if (n.read(e) === "structure-only-v1") return;
        var r = n.read("ytads.logger.entries.v2"),
          t = r ? JSON.parse(r) : null;
        if (t && Array.isArray(t.entries)) {
          for (var a = 0; a < t.entries.length; a++) {
            var i = t.entries[a],
              o = i && i.captureRef;
            if (!o) continue;
            if (
              typeof o.prefix !== "string" ||
              !/^ytads\.capture\.[a-z0-9-]+\.[a-z0-9-]+\.$/.test(o.prefix) ||
              !Number.isInteger(o.chunks) ||
              o.chunks < 1 ||
              o.chunks > 256
            )
              throw Error("privacy-invalid-reference");
            for (var s = 0; s < o.chunks; s++)
              if (n.write(undefined, o.prefix + s) !== true) throw Error("privacy-delete-failed");
            delete i.captureRef;
            i.message = "legacy capture removed for privacy";
          }
          t.captureBytes = 0;
          if (n.write(JSON.stringify(t), "ytads.logger.entries.v2") !== true)
            throw Error("privacy-index-failed");
        }
        if (n.write("structure-only-v1", e) !== true) throw Error("privacy-marker-failed");
      }
      function ytDiagnosticSanitize(e) {
        if (!e) return e;
        var r =
          /(?:[a-z_]+\.eml-fe\|[0-9a-f]{1,16}|skip_ad_on_block|googleadservices\.com\/pagead\/|youtube\.com\/pagead\/|yt-ads-web-view-id|FEwhat_to_watch|FEsubscriptions|FEshorts)/g;
        function labels(e) {
          return (String(e).match(r) || []).map(function (e) {
            return e.replace(/\|[0-9a-f]{1,16}$/, "|0000000000000000");
          });
        }
        function url(e) {
          var r = /^(https?:\/\/[^/?#]+)(\/[^?#]*)?/.exec(String(e || ""));
          return r ? r[1] + (r[2] || "/") : "[removed]";
        }
        function headers(e) {
          var r = {};
          Object.keys(e || {}).forEach(function (t) {
            var n = String(e[t]);
            if (
              (/^(content-type|content-length|content-encoding|accept-encoding)$/i.test(t) &&
                /^[a-z0-9\s/.,;+_=\-]{0,160}$/i.test(n)) ||
              (/^transfer-encoding$/i.test(t) &&
                /^(?:chunked|gzip|deflate|br|identity)(?:,\s*(?:chunked|gzip|deflate|br|identity))*$/i.test(
                  n,
                )) ||
              (/^accept-ranges$/i.test(t) && /^(?:bytes|none)$/i.test(n)) ||
              (/^content-range$/i.test(t) && /^bytes (?:\d+-\d+|\*)\/(?:\d+|\*)$/.test(n))
            )
              r[t] = n;
          });
          return r;
        }
        function decode(e) {
          var r = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/",
            t = [],
            n = 0,
            a = 0;
          for (var i = 0; i < e.length && e[i] !== "="; i++) {
            var o = r.indexOf(e[i]);
            if (o < 0) throw Error("base64");
            n = (n << 6) | o;
            a += 6;
            if (a >= 8) {
              a -= 8;
              t.push((n >>> a) & 255);
            }
          }
          return new Uint8Array(t);
        }
        var t = 0;
        function proto(e, r) {
          if (r > 32 || t > 3e4) return { bytes: e.length, omitted: true };
          var n = 0,
            a = [];
          function integer() {
            var r = 0,
              t = 1;
            for (var a = 0; a < 10 && n < e.length; a++) {
              var i = e[n++];
              r += (i & 127) * t;
              if (i < 128) return r;
              t *= 128;
            }
            throw Error("varint");
          }
          while (n < e.length) {
            if (++t > 3e4) throw Error("limit");
            var i = integer(),
              o = Math.floor(i / 8),
              s = i % 8;
            if (!o) throw Error("tag");
            var u = { field: o, wire: s };
            if (s === 0) {
              var l = integer();
              u.value = l === 0 || l === 1 ? l : "[removed]";
            } else if (s === 1 || s === 5) {
              var f = s === 1 ? 8 : 4;
              n += f;
              u.bytes = f;
            } else if (s === 2) {
              var d = integer();
              if (!Number.isSafeInteger(d) || d < 0 || d > e.length - n) throw Error("length");
              var c = e.subarray(n, n + d);
              n += d;
              u.bytes = d;
              try {
                u.fields = proto(c, r + 1);
              } catch (e) {
                var p = "";
                for (var v = 0; v < c.length; v++)
                  p += c[v] >= 32 && c[v] < 127 ? String.fromCharCode(c[v]) : " ";
                u.markers = labels(p);
              }
            } else throw Error("wire");
            if (n > e.length) throw Error("truncated");
            a.push(u);
          }
          return a;
        }
        function json(e, r) {
          if (r > 32) return "[omitted]";
          if (typeof e === "string") return { chars: e.length, markers: labels(e) };
          if (typeof e === "number") return e === 0 || e === 1 ? e : "[removed]";
          if (Array.isArray(e))
            return e.map(function (e) {
              return json(e, r + 1);
            });
          if (e && typeof e === "object") {
            var t = {};
            Object.keys(e).forEach(function (n) {
              if (
                !/token|cookie|auth|visitor|account|signature|clientkey|encryptkey|trackingparams|clicktracking/i.test(
                  n,
                ) &&
                /^[a-zA-Z_][a-zA-Z0-9_]{0,80}$/.test(n)
              )
                t[n] = json(e[n], r + 1);
            });
            return t;
          }
          return e;
        }
        function body(r, t, n) {
          if (!r || r.reference || !r.available) return r;
          var a = { available: false, reason: "privacy-structure-only", bytes: r.bytes, redacted: true };
          if (!n && /^(config|log_event|initplayback|ump)$/.test(e.endpoint)) return a;
          try {
            var i =
              r.memoryBytes instanceof Uint8Array
                ? r.memoryBytes
                : r.encoding === "base64"
                  ? decode(r.data)
                  : null;
            if (i) {
              try {
                var o =
                  typeof TextDecoder === "function" && (i[0] === 123 || i[0] === 91)
                    ? new TextDecoder("utf-8", { fatal: true }).decode(i)
                    : null;
                a.structure = o ? json(JSON.parse(o), 0) : proto(i, 0);
              } catch (e) {
                a.structure = { bytes: i.length, omitted: true };
              }
            } else a.structure = json(JSON.parse(r.data), 0);
          } catch (e) {
            a.structure = { omitted: true };
          }
          return a;
        }
        [
          "request",
          "requestAfter",
          "requestInner",
          "requestInnerAfter",
          "responseBefore",
          "responseAfter",
        ].forEach(function (r) {
          var t = e[r];
          if (!t) return;
          var n = {};
          ["status", "method", "synthetic", "changed", "transportHeadersRecomputedByLoon"].forEach(
            function (e) {
              if (t[e] !== undefined) n[e] = t[e];
            },
          );
          if (t.url) n.url = url(t.url);
          if (t.headers) n.headers = headers(t.headers);
          if (t.headerOverrides) n.headerOverrides = headers(t.headerOverrides);
          n.body = body(
            t.body,
            r === "request" || r === "requestAfter",
            r === "requestInner" || r === "requestInnerAfter",
          );
          e[r] = n;
        });
        if (e.processing && e.processing.exception) e.processing.exception = { code: "processing-failed" };
        e.privacy = "structure-only-v1";
        return e;
      }
      (function () {
        "use strict";
        var i = typeof e !== "undefined" ? String(e.url || "") : "";
        var o = typeof r !== "undefined";
        if (o && /\/youtubei\/v1\/(?:browse|next|search)(?:\?[^#]*)?$/i.test(i)) {
          (function () {
            "use strict";
            var i = "2.7.1";
            var o = 3e4;
            var s = 4 * 1024 * 1024;
            var u = 2e4;
            var l = typeof t === "object" && t ? t : {};
            l.log_level = String(l.log_level || "info").toLowerCase();
            if (typeof l.capture_raw === "undefined") l.capture_raw = l.log_enabled;
            var f = l.script_debug === true || l.script_debug === "true";
            var d = l.hide_home_shorts === true || l.hide_home_shorts === "true";
            // hide_shorts_everywhere: extends the Home Shorts shelf removal to every browse response and to search results.
            var dAll = l.hide_shorts_everywhere === true || l.hide_shorts_everywhere === "true";
            if (dAll) d = true;
            var c = l.adaptive_feed_ads !== false && l.adaptive_feed_ads !== "false";
            var p = loadChannelBlocklist();
            var v = !!(p && Object.keys(p.ids).length);
            var g = !!(p && Object.keys(p.handles).length);
            var h = !!(p && Object.keys(p.names).length);
            var y = v || g;
            var m = { fields: 0 };
            var b = null;
            var w = "unknown";
            var S =
              /^https:\/\/(?:youtubei(?:-att)?\.googleapis\.com|(?:www\.|m\.|music\.)?youtube\.com)\/youtubei\/v1\/(browse|next|search)(?:\?[^#]*)?$/i;
            var k = [];
            var x = null;
            function devFailure(e) {
              if (!devFlag(l.capture_raw)) return;
              try {
                x = {
                  name: String(e.name || "Error"),
                  message: String(e.message || ""),
                  stack: typeof e.stack === "string" ? e.stack : null,
                  code: e.ytNoAdsCode || null,
                };
              } catch (e) {}
            }
            var _ = Date.now();
            function devFlag(e) {
              return e === true || e === "true";
            }
            function devConfig() {
              if (!devFlag(l.log_enabled) || typeof n === "undefined") return null;
              var e = n.read("ytads.logger.config.v1");
              var r = e && e.length <= 2048 ? JSON.parse(e) : null;
              return r &&
                r.enabled === true &&
                typeof r.session === "string" &&
                /^[a-z0-9-]{1,80}$/.test(r.session)
                ? r
                : null;
            }
            function devUTF8Size(e) {
              var r = 0;
              for (var t = 0; t < e.length; t++) {
                var n = e.charCodeAt(t);
                if (n < 128) r++;
                else if (n < 2048) r += 2;
                else if (
                  n >= 55296 &&
                  n <= 56319 &&
                  t + 1 < e.length &&
                  e.charCodeAt(t + 1) >= 56320 &&
                  e.charCodeAt(t + 1) <= 57343
                ) {
                  r += 4;
                  t++;
                } else r += 3;
              }
              return r;
            }
            function devBody(e) {
              if (e === undefined || e === null)
                return { available: false, reason: "not-provided-by-runtime" };
              if (typeof e === "string") {
                var r = devUTF8Size(e);
                if (r > 8388608) throw new Error("capture-body-limit");
                return { available: true, encoding: "utf8-text", bytes: r, data: e };
              }
              var t;
              if (e instanceof Uint8Array) t = e;
              else if (e instanceof ArrayBuffer) t = new Uint8Array(e);
              else if (ArrayBuffer.isView(e)) t = new Uint8Array(e.buffer, e.byteOffset, e.byteLength);
              else return { available: false, reason: "unsupported-runtime-body-type" };
              if (t.length > 8388608) throw new Error("capture-body-limit");
              return { available: true, bytes: t.length, memoryBytes: t };
            }
            function devHalt(e, r) {
              if (e) {
                var t = JSON.parse(n.read("ytads.logger.config.v1") || "null");
                if (!t || !t.enabled || t.session !== e.session) return;
                e.enabled = false;
                e.haltReason = r;
                e.haltedAt = new Date().toISOString();
                n.write(JSON.stringify(e), "ytads.logger.config.v1");
              }
              if (typeof console !== "undefined") console.log("[YouTubeLogger] recording-stopped: " + r);
            }
            function devAppend(e, r) {
              var t = Date.now();
              var a = [],
                i = null;
              try {
                i = devConfig();
                if (!i) return false;
                if (!ytDiagnosticShouldRecord(e, r, l.log_level)) return true;
                ytDiagnosticPurgeLegacy();
                var o = n.read("ytads.logger.entries.v2");
                if (o && devUTF8Size(o) > 131072) throw new Error("log-index-invalid");
                var s = o ? JSON.parse(o) : null;
                var u =
                  s && s.session === i.session && Array.isArray(s.entries)
                    ? s
                    : { session: i.session, entries: [], captureBytes: 0 };
                if (u.entries.length >= 600) {
                  devHalt(i, "entry-limit");
                  return false;
                }
                var f = r ? JSON.stringify(ytDiagnosticSanitize(r)) : null;
                if (f && f.length > 33554432) {
                  devHalt(i, "capture-event-limit");
                  return false;
                }
                var d = u.captureBytes || 0;
                var c =
                  [16, 32, 64].indexOf(Number(l.capture_budget)) >= 0
                    ? Number(l.capture_budget) * 1048576
                    : 33554432;
                var p = f ? devUTF8Size(f) : 0;
                if (d + p > c) {
                  devHalt(i, "capture-budget-limit");
                  return false;
                }
                var v = [];
                if (f) {
                  for (var g = 0; g < f.length; ) {
                    var h = Math.min(g + 131072, f.length);
                    if (
                      h < f.length &&
                      f.charCodeAt(h - 1) >= 55296 &&
                      f.charCodeAt(h - 1) <= 56319 &&
                      f.charCodeAt(h) >= 56320 &&
                      f.charCodeAt(h) <= 57343
                    )
                      h--;
                    v.push(f.slice(g, h));
                    g = h;
                  }
                  if (v.length > 256) {
                    devHalt(i, "capture-event-limit");
                    return false;
                  }
                  var y = "ytads.capture." + i.session + "." + r.id + ".";
                  e.captureRef = {
                    prefix: y,
                    chunks: v.length,
                    chars: f.length,
                    storedBytes: p,
                    checksum: devChecksum(f),
                  };
                }
                var m = { session: i.session, entries: u.entries.concat([e]), captureBytes: d + p };
                var b = JSON.stringify(m);
                if (devUTF8Size(b) > 131072) {
                  devHalt(i, "log-index-limit");
                  return false;
                }
                var w = Date.now();
                if (f) {
                  for (var S = 0; S < e.captureRef.chunks; S++) {
                    var k = e.captureRef.prefix + S;
                    if (n.write(v[S], k) !== true) throw new Error("capture-write-failed");
                    a.push(k);
                  }
                }
                var x = Date.now();
                e.timing = {
                  capturePrepareMs: w - t,
                  sampleWriteMs: x - w,
                  scriptBeforeIndexCommitMs: x - _,
                };
                if (ytDiagnosticCommitEntry(m, c) !== true) throw new Error("log-index-write-failed");
                return true;
              } catch (e) {
                a.forEach(function (e) {
                  try {
                    n.write(undefined, e);
                  } catch (e) {}
                });
                try {
                  devHalt(i, "storage-or-serialization-failed");
                } catch (e) {}
                return false;
              }
            }
            function devChecksum(e) {
              var r = 2166136261;
              for (var t = 0; t < e.length; t++) {
                r ^= e.charCodeAt(t);
                r = Math.imul(r, 16777619);
              }
              return "fnv1a32-utf16:" + ("00000000" + (r >>> 0).toString(16)).slice(-8);
            }
            function devCorrelation(e, r) {
              return devChecksum(e + " " + r);
            }
            function devCapture(t, n, a, i, o) {
              if (!devFlag(l.capture_raw)) return;
              var s = null;
              try {
                s = devConfig();
                if (!s || typeof e === "undefined") return;
                var u = new Date().toISOString();
                var f = Date.now().toString(36) + "-" + Math.random().toString(36).slice(2, 14);
                var v = {
                  url: e.url,
                  method: e.method || "GET",
                  headers: e.headers || {},
                  h2_trailers: e.h2_trailers || {},
                  body: devBody(e.body),
                };
                var g = {
                  schema: 1,
                  id: f,
                  time: u,
                  source: t,
                  version: i,
                  phase: n,
                  endpoint: a,
                  runtime: typeof $loon === "string" ? $loon : null,
                  correlation: { urlMethodHash: devCorrelation(v.method, v.url), exactPairing: false },
                  request: v,
                  processing: {
                    exception: x,
                    executionScript: n === "request" ? "YouTubeLogger" : t,
                    elapsedMs: Date.now() - _,
                    messages: k.slice(),
                    arguments: {
                      blocked_channels_count: p ? p.count : 0,
                      hide_home_shorts: d,
                      adaptive_feed_ads: c,
                      log_level: l.log_level || "info",
                    },
                  },
                };
                if (n === "response" && typeof r !== "undefined") {
                  g.responseBefore = {
                    status: r.status,
                    headers: r.headers || {},
                    h2_trailers: r.h2_trailers || {},
                    body: devBody(r.body),
                  };
                  var h = o && Object.prototype.hasOwnProperty.call(o, "body");
                  g.responseAfter = {
                    changed: !!h,
                    status: o && o.status !== undefined ? o.status : r.status,
                    headerOverrides: (o && o.headers) || null,
                    transportHeadersRecomputedByLoon: true,
                    body: h ? devBody(o.body) : { reference: "responseBefore.body" },
                  };
                }
                devAppend(
                  {
                    source: t,
                    version: i,
                    endpoint: a,
                    level: "debug",
                    time: u,
                    phase: n,
                    message:
                      "development capture: " +
                      n +
                      (g.responseAfter ? " changed=" + g.responseAfter.changed : ""),
                  },
                  g,
                );
              } catch (e) {
                try {
                  devHalt(
                    s,
                    e.message === "capture-body-limit"
                      ? "capture-body-limit"
                      : "capture-serialization-failed",
                  );
                } catch (e) {}
              }
            }
            function saveLog(e) {
              k.push(e);
              if (devFlag(l.capture_raw)) return;
              var r = { debug: 0, info: 1, warn: 2, error: 3 };
              var t =
                e.indexOf("changed:") === 0
                  ? "info"
                  : e === "pass: parse/schema check failed"
                    ? "error"
                    : /^(pass: (removed=|mode=|non-UMP))/.test(e)
                      ? "debug"
                      : "warn";
              var n = Object.prototype.hasOwnProperty.call(r, l.log_level) ? l.log_level : "info";
              if (n === "info" || r[t] >= r[n])
                devAppend(
                  {
                    source: "YouTubeFeed",
                    level: t,
                    time: new Date().toISOString(),
                    version: i,
                    endpoint: w,
                    message: e,
                  },
                  null,
                );
            }
            function log(e) {
              saveLog(e);
              if (f && typeof console !== "undefined") {
                console.log("[YouTubeFeed " + i + "] " + w + " " + e);
              }
            }
            function fail(e) {
              var r = new Error(e);
              r.ytNoAdsCode = e;
              throw r;
            }
            function header(e, r) {
              var t = Object.keys(e || {});
              for (var n = 0; n < t.length; n++) {
                if (t[n].toLowerCase() === r) return String(e[t[n]]).toLowerCase();
              }
              return "";
            }
            function bytesOf(e) {
              if (e instanceof Uint8Array) return e;
              if (e instanceof ArrayBuffer) return new Uint8Array(e);
              if (ArrayBuffer.isView(e)) {
                return new Uint8Array(e.buffer, e.byteOffset, e.byteLength);
              }
              return null;
            }
            function read32(e, r) {
              var t = 0;
              var n = 1;
              for (var a = 0; a < 5; a++) {
                if (r.pos >= e.length) fail("truncated-varint");
                var i = e[r.pos++];
                if (a === 4 && i > 15) fail("uint32-overflow");
                t += (i & 127) * n;
                if (!(i & 128)) return t;
                n *= 128;
              }
              fail("invalid-varint");
            }
            function skip64(e, r) {
              for (var t = 0; t < 10; t++) {
                if (r.pos >= e.length) fail("truncated-varint");
                var n = e[r.pos++];
                if (t === 9 && n > 1) fail("uint64-overflow");
                if (!(n & 128)) return;
              }
              fail("invalid-varint");
            }
            // Minimal protobuf reader: returns the list of fields (number, wire type, payload offsets) of one message.
            function parse(e, r, t) {
              if (t) {
                r.fields += t.length;
                if (r.fields > o) {
                  r.fields = o + 1;
                  fail("field-limit");
                }
                return t;
              }
              var n = { pos: 0 };
              var t = [];
              while (n.pos < e.length) {
                if (++r.fields > o) fail("field-limit");
                var a = n.pos;
                var i = read32(e, n);
                var s = Math.floor(i / 8);
                var u = i % 8;
                if (s < 1 || s > 536870911) fail("invalid-tag");
                var l = n.pos;
                var f = n.pos;
                if (u === 0) skip64(e, n);
                else if (u === 1) n.pos += 8;
                else if (u === 2) {
                  var d = read32(e, n);
                  f = n.pos;
                  if (d > e.length - n.pos) fail("truncated-field");
                  n.pos += d;
                } else if (u === 5) n.pos += 4;
                else fail("unsupported-wire-type");
                if (n.pos > e.length) fail("truncated-field");
                t.push({ no: s, wire: u, start: a, tagEnd: l, payloadStart: f, end: n.pos });
              }
              return t;
            }
            function encodeLength(e) {
              var r = [];
              do {
                var t = e % 128;
                e = Math.floor(e / 128);
                r.push(t + (e ? 128 : 0));
              } while (e);
              return new Uint8Array(r);
            }
            function join(e) {
              var r = 0;
              for (var t = 0; t < e.length; t++) r += e[t].length;
              var n = new Uint8Array(r);
              var a = 0;
              for (var i = 0; i < e.length; i++) {
                n.set(e[i], a);
                a += e[i].length;
              }
              return n;
            }
            function replaceChild(e, r, t) {
              return join([e.subarray(r.start, r.tagEnd), encodeLength(t.length), t]);
            }
            var A = {
              browse: { 9: "browseUnion", 10: "continuationUnion" },
              next: { 7: "nextUnion", 8: "continuationUnion" },
              // Search continuation pages (loaded while scrolling) arrive in field 7, the first page in field 4. Added 2026-11-07.
              search: { 4: "browseUnion", 7: "continuationUnion", 10: "continuationUnion" },
              browseUnion: { 49399797: "sectionList", 58173949: "browseColumns", 153515154: "opaqueElement" },
              browseColumns: { 1: "tabUnion" },
              tabUnion: { 58174010: "tab" },
              tab: { 4: "sectionUnion" },
              nextUnion: { 51779735: "nextColumn" },
              nextColumn: { 1: "sectionUnion", 8: "sectionUnion" },
              sectionUnion: { 49399797: "sectionList" },
              continuationUnion: { 49399797: "sectionList", 51779776: "secondaryList" },
              sectionList: { 1: "sectionItem", 32: "deferredUpdate" },
              deferredUpdate: { 1: "deferredItems" },
              deferredItems: { 1: "itemSection", 6: "deferredEntry" },
              // deferredItems field 6 wraps each entry of the deferred Home update (the in-feed ad loaded a few seconds after opening).
              deferredEntry: { 1: "sectionItem" },
              secondaryList: { 1: "secondaryItem" },
              sectionItem: { 50195462: "itemSection" },
              secondaryItem: { 50195462: "itemSection" },
              itemSection: { 1: "contentItem" },
              contentItem: { 153515154: "cardElement" },
            };
            var O = {
              sectionItem: { 424701016: true, 55514441: true },
              secondaryItem: { 424701016: true, 73920376: true },
              contentItem: { 424701016: true, 73920376: true },
            };
            var E = {
              video_display_button_group_layout: {
                model: 491441836,
                command: [19, 8, 10, 4, 169495254, 138681778, 2, 138681066, 3, 449330433],
              },
              full_width_portrait_image_layout: {
                model: 478840678,
                command: [27, 7, 10, 4, 169495254, 138681778, 2, 138681066, 3, 449330433],
              },
              full_width_square_image_layout: {
                model: 461080918,
                command: [55, 7, 10, 4, 169495254, 138681778, 2, 138681066, 3, 449330433],
              },
              full_width_square_image_carousel_layout: {
                model: 33562350,
                command: [5, 5, 10, 4, 169495254, 138681778, 2, 138681066, 3, 449330433],
              },
              carousel_footered_layout: {
                model: 505359416,
                command: [31, 8, 10, 4, 169495254, 138681778, 2, 138681066, 3, 449330433],
              },
              video_display_full_buttoned_layout: {
                model: 454362329,
                command: [32, 8, 10, 4, 169495254, 138681778, 2, 138681066, 3, 449330433],
              },
              video_display_carousel_button_group_layout: {
                model: 33561652,
                command: [14, 8, 10, 4, 169495254, 138681778, 2, 138681066, 3, 449330433],
              },
              banner_text_icon_buttoned_layout: {
                model: 378585263,
                command: [5, 3, 4, 169495254, 138681778, 2, 138681066, 3, 449330433],
              },
              fullscreen_engagement_companion: {
                model: 252081505,
                command: [13, 1, 169495254, 138681778, 2, 138681066, 3, 449330433],
              },
              engagement_header: {
                model: 403122092,
                command: [5, 2, 4, 169495254, 138681778, 2, 138681066, 3, 449330433],
              },
            };
            function child(e, r, t, n) {
              n = n || parse(e, t);
              var a = null;
              for (var i = 0; i < n.length; i++) {
                if (n[i].no !== r) continue;
                if (a || n[i].wire !== 2) fail("eml-single-message-mismatch");
                a = n[i];
              }
              return a ? e.subarray(a.payloadStart, a.end) : null;
            }
            function ascii(e) {
              if (!e || e.length > 160) return "";
              var r = "";
              for (var t = 0; t < e.length; t++) {
                if (e[t] < 32 || e[t] > 126) return "";
                r += String.fromCharCode(e[t]);
              }
              return r;
            }
            function containsASCII(e, r) {
              if (!e || e.length < r.length) return false;
              var t = [];
              for (var n = 0; n < r.length; n++) t.push(r.charCodeAt(n));
              for (var a = 0; a <= e.length - t.length; a++) {
                var i = true;
                for (var o = 0; o < t.length; o++) {
                  if (e[a + o] !== t[o]) {
                    i = false;
                    break;
                  }
                }
                if (i) return true;
              }
              return false;
            }
            function hasAdCommand(e, r, t, n) {
              var a = parse(e, n);
              if (t === r.length) {
                var i = false;
                a.forEach(function (r) {
                  // The command container keeps skip_ad_on_block in field 8, or since app 21.44 (2026-11-07) in field 57 wrapped in one more message (57 -> 1). Both are accepted.
                  if (r.no !== 8 && r.no !== 57) return;
                  if (r.wire !== 2) fail("eml-command-schema-mismatch");
                  var t = e.subarray(r.payloadStart, r.end);
                  if (r.no === 57) {
                    t = child(t, 1, n);
                    if (!t) return;
                  }
                  var a = child(t, 1, n),
                    o = child(t, 2, n);
                  if (a && ascii(a) === "skip_ad_on_block" && o !== null) i = true;
                });
                return i;
              }
              var o = false;
              a.forEach(function (a) {
                if (a.no !== r[t]) return;
                if (a.wire !== 2) fail("eml-command-schema-mismatch");
                if (hasAdCommand(e.subarray(a.payloadStart, a.end), r, t + 1, n)) o = true;
              });
              return o;
            }
            function classifyElement(e, r) {
              var t = parse(e, r),
                n = child(e, 172660663, r, t);
              if (
                !n ||
                parse(e, r, t).some(function (e) {
                  return e.no >= 1e6 && e.no !== 172660663;
                })
              )
                return { ad: false, divider: false };
              var a = parse(n, r);
              if (
                a.some(function (e) {
                  return e.no === 3;
                })
              )
                return { ad: false, divider: false };
              var i = child(n, 1, r, parse(n, r, a));
              if (!i) return { ad: false, divider: false };
              var o = parse(i, r),
                s = child(i, 168777401, r, o);
              if (!s) return { ad: false, divider: false };
              var u = child(s, 3, r);
              if (!u) return { ad: false, divider: false };
              var l = parse(u, r),
                f = child(u, 172035250, r, l);
              if (!f) return { ad: false, divider: false };
              var d = ascii(child(f, 1, r));
              // The hash after eml-fe| is usually 16 hex digits, but leading zeros are dropped (15 digits seen on 2026-11-07).
              var c = /^([a-z_]+)\.eml-fe\|[0-9a-f]{1,16}$/.exec(d);
              if (!c) return { ad: false, divider: false };
              var p = c[1],
                v = E[p];
              if (!v && p !== "cell_divider") return { ad: false, divider: false };
              var g = child(s, 5, r);
              if (!g) return { ad: false, divider: false };
              var h = parse(g, r);
              if (parse(i, r, o).length !== 1 || parse(u, r, l).length !== 1 || h.length !== 1)
                return { ad: false, divider: false };
              var y = v ? v.model : 347043917,
                m = h[0];
              if (m.no !== y) return { ad: false, divider: false };
              if (m.wire !== 2) fail("eml-model-schema-mismatch");
              if (!v) return { ad: false, divider: true };
              return { ad: hasAdCommand(g.subarray(m.payloadStart, m.end), v.command, 0, r), divider: false };
            }
            function watchNextAdAction(e, r) {
              var t = child(e, 361588638, r);
              if (!t) return false;
              var n = child(t, 2, r);
              if (!n) return false;
              var a = child(n, 153515154, r);
              if (!a) return false;
              return classifyElement(a, r).ad;
            }
            function watchNextAdCompanion(e, r, t) {
              var n = e;
              for (var a = 0; a < r.length; a++) {
                n = child(n, r[a], t);
                if (!n) return false;
              }
              var i = child(n, 153515154, t);
              return !!i && classifyElement(i, t).ad;
            }
            function watchNextAdOverlay(e, r) {
              var t = parse(e, r);
              if (t.length !== 1 || t[0].no !== 62960614 || t[0].wire !== 2) return false;
              var n = e.subarray(t[0].payloadStart, t[0].end);
              return (
                containsASCII(n, "googleadservices.com/pagead/") ||
                containsASCII(n, "youtube.com/pagead/") ||
                containsASCII(n, "yt-ads-web-view-id")
              );
            }
            function continuationBrowseId(e, r) {
              if (typeof e !== "string" || e.length > 16384) return "";
              try {
                e = decodeURIComponent(e).replace(/-/g, "+").replace(/_/g, "/");
                if (!/^[A-Za-z0-9+/]*={0,2}$/.test(e) || e.length % 4 === 1) return "";
                var t = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";
                var n = [],
                  a = 0,
                  i = 0;
                for (var o = 0; o < e.length && e[o] !== "="; o++) {
                  a = (a << 6) | t.indexOf(e[o]);
                  i += 6;
                  if (i >= 8) {
                    i -= 8;
                    n.push((a >>> i) & 255);
                  }
                }
                var s = child(new Uint8Array(n), 80226972, r);
                return s ? ascii(child(s, 2, r)) : "";
              } catch (e) {
                if (e.ytNoAdsCode === "field-limit") throw e;
                return "";
              }
            }
            // True when a continuation response belongs to the Home feed (FEwhat_to_watch).
            function protoHomeContinuation(e, r, t) {
              var n = [];
              r.forEach(function (r) {
                if (r.no !== 2 || r.wire !== 2) return;
                var a = e.subarray(r.payloadStart, r.end);
                [52047593, 60487319].forEach(function (e) {
                  var r = child(a, e, t);
                  if (r) {
                    var i = child(r, 1, t);
                    if (i) n.push(continuationBrowseId(asciiToken(i), t));
                  }
                });
              });
              return (
                n.length > 0 &&
                n.every(function (e) {
                  return e === "FEwhat_to_watch";
                })
              );
            }
            function asciiToken(e) {
              if (!e || e.length > 16384) return "";
              var r = "";
              for (var t = 0; t < e.length; t++) {
                if (e[t] < 32 || e[t] > 126) return "";
                r += String.fromCharCode(e[t]);
              }
              return r;
            }
            function shortsCell(e, r) {
              var t = parse(e, r);
              if (
                t.some(function (e) {
                  return e.no >= 1e6 && e.no !== 153515154;
                })
              )
                return false;
              var n = child(e, 153515154, r);
              if (
                !n ||
                parse(n, r).some(function (e) {
                  return e.no >= 1e6 && e.no !== 172660663;
                })
              )
                return false;
              var a = child(n, 172660663, r);
              if (
                !a ||
                parse(a, r).some(function (e) {
                  return e.no === 3;
                })
              )
                return false;
              var i = child(a, 1, r);
              if (!i || parse(i, r).length !== 1) return false;
              var o = child(i, 168777401, r);
              if (!o) return false;
              var s = child(o, 3, r),
                u = child(o, 5, r);
              if (!s || !u || parse(s, r).length !== 1) return false;
              var l = child(s, 172035250, r);
              if (!l || !/^shorts_video_cell\.eml-fe\|[0-9a-f]{1,16}$/.test(ascii(child(l, 1, r))))
                return false;
              var f = parse(u, r);
              return f.length === 1 && f[0].no === 519005951 && f[0].wire === 2;
            }
            // Structural check of a Shorts shelf: a section whose items are all shorts_video_cell layouts.
            function shortsShelf(e, r) {
              var t = child(e, 5, r);
              if (!t || parse(t, r).length !== 1) return false;
              var n = child(t, 51431404, r);
              if (!n) return false;
              var a = parse(n, r),
                i = 0,
                o = true;
              a.forEach(function (e) {
                if (e.no !== 1) return;
                i++;
                if (e.wire !== 2 || !shortsCell(n.subarray(e.payloadStart, e.end), r)) o = false;
              });
              return i > 0 && o;
            }
            // Recursive schema walker: removes ad renderers, Shorts shelves and blocked channel items, then re-encodes the message.
            function cleanProto(e, r, t, n, a) {
              if (n > 32) fail("protobuf-depth-limit");
              var i = parse(e, t),
                o = A[r] || {},
                s = O[r] || {};
              var u = [],
                l = 0,
                f = 0,
                v = 0,
                g = 0,
                h = 0,
                y = 0,
                m = 0,
                b = false,
                S = false;
              if (d && w === "browse") {
                if (r === "tab") a = ascii(child(e, 11, t)) === "FEwhat_to_watch";
                if (r === "sectionList" && !a) a = protoHomeContinuation(e, i, t);
              }
              var k = 0,
                x = 0,
                _ = false,
                E = false;
              i.forEach(function (e) {
                if (s[e.no]) {
                  if (e.wire !== 2) fail("feed-ad-schema-mismatch");
                  b = true;
                }
              });
              if (
                b &&
                i.some(function (e) {
                  return e.no >= 1e6 && !s[e.no];
                })
              )
                fail("feed-mixed-renderer");
              i.forEach(function (b) {
                if (s[b.no]) {
                  l++;
                  S = true;
                  return;
                }
                if (
                  r === "next" &&
                  b.no === 15 &&
                  b.wire === 2 &&
                  watchNextAdAction(e.subarray(b.payloadStart, b.end), t)
                ) {
                  l++;
                  y++;
                  return;
                }
                if (
                  r === "next" &&
                  b.no === 14 &&
                  b.wire === 2 &&
                  watchNextAdOverlay(e.subarray(b.payloadStart, b.end), t)
                ) {
                  l++;
                  y++;
                  return;
                }
                if (
                  r === "next" &&
                  b.wire === 2 &&
                  ((b.no === 37 &&
                    watchNextAdCompanion(e.subarray(b.payloadStart, b.end), [253885845, 1], t)) ||
                    (b.no === 42 &&
                      watchNextAdCompanion(
                        e.subarray(b.payloadStart, b.end),
                        [357104971, 2, 361256913, 1, 138681066, 2, 194605894, 1],
                        t,
                      )))
                ) {
                  l++;
                  y++;
                  return;
                }
                if (
                  d &&
                  ((w === "browse" && a) || (dAll && (w === "browse" || w === "search"))) &&
                  r === "sectionItem" &&
                  b.no === 51845067
                ) {
                  if (b.wire !== 2) fail("shorts-shelf-schema-mismatch");
                  if (
                    shortsShelf(e.subarray(b.payloadStart, b.end), t) &&
                    !i.some(function (e) {
                      return e.no >= 1e6 && e.no !== 51845067;
                    })
                  ) {
                    g++;
                    S = true;
                    return;
                  }
                }
                if (
                  p &&
                  b.no === 50630979 &&
                  b.wire === 2 &&
                  /^(?:sectionItem|secondaryItem|contentItem)$/.test(r) &&
                  !i.some(function (e) {
                    return e.no >= 1e6 && e.no !== 50630979;
                  }) &&
                  blockedProtoModel(e.subarray(b.payloadStart, b.end))
                ) {
                  f++;
                  S = true;
                  return;
                }
                var A = o[b.no];
                if (!A) {
                  u.push(e.subarray(b.start, b.end));
                  return;
                }
                if (b.wire !== 2) fail("feed-envelope-schema-mismatch");
                if (A === "opaqueElement") {
                  h++;
                  u.push(e.subarray(b.start, b.end));
                  return;
                }
                var O;
                if (A === "cardElement") {
                  var C = e.subarray(b.payloadStart, b.end);
                  var T = classifyElement(C, t);
                  if (!T.ad && c && C.length >= 1e3 && containsASCII(C, "pagead")) {
                    T.ad = true;
                    v++;
                  }
                  if (
                    T.ad &&
                    i.some(function (e) {
                      return e.no >= 1e6 && e.no !== 153515154;
                    })
                  )
                    fail("feed-mixed-renderer");
                  if (T.ad) {
                    l++;
                    y++;
                    S = true;
                    return;
                  }
                  if (
                    p &&
                    !i.some(function (e) {
                      return e.no >= 1e6 && e.no !== 153515154;
                    }) &&
                    blockedProtoElement(C)
                  ) {
                    f++;
                    S = true;
                    return;
                  }
                  h++;
                  E = T.divider && i.length === 1;
                  u.push(e.subarray(b.start, b.end));
                  return;
                }
                O = cleanProto(e.subarray(b.payloadStart, b.end), A, t, n + 1, a);
                l += O.removed;
                f += O.blocked || 0;
                v += O.adaptive || 0;
                g += O.shorts;
                h += O.opaque;
                y += O.eml;
                m += O.dividers;
                if (
                  ((r === "sectionList" ||
                    r === "secondaryList" ||
                    r === "itemSection" ||
                    r === "deferredItems") &&
                    b.no === 1) ||
                  (r === "deferredItems" && b.no === 6)
                ) {
                  k++;
                  if (O.drop) {
                    _ = O.removed > 0 || O.blocked > 0;
                    return;
                  }
                  if ((r !== "itemSection" || w === "search") && _ && O.divider) {
                    m++;
                    _ = false;
                    return;
                  }
                  _ = false;
                  x++;
                  if (r === "itemSection") E = k === 1 && O.divider;
                }
                if (r === "sectionItem" || r === "secondaryItem") {
                  if (O.drop) {
                    if (
                      i.some(function (e) {
                        return e.no >= 1e6 && e.no !== 50195462;
                      })
                    )
                      fail("feed-mixed-renderer");
                    S = true;
                  }
                  E = O.divider && i.length === 1;
                }
                if (r === "deferredEntry" && b.no === 1 && O.drop) S = true;
                u.push(
                  O.removed || O.blocked || O.shorts || O.dividers
                    ? replaceChild(e, b, O.body)
                    : e.subarray(b.start, b.end),
                );
              });
              if (r === "itemSection") {
                var C = i.every(function (e) {
                  return e.no === 1 || e.no === 4 || e.no === 8;
                });
                S = (l > 0 || f > 0) && k > 0 && x === 0 && C;
                E = E && k === 1 && C;
              }
              return {
                body: l || f || g || m ? join(u) : e,
                removed: l,
                blocked: f,
                adaptive: v,
                shorts: g,
                opaque: h,
                eml: y,
                dividers: m,
                drop: S,
                divider: E,
              };
            }
            function channelBlocklist(e) {
              if (typeof $loon !== "string" || typeof e !== "string" || !e.trim() || e.length > 8192)
                return null;
              var r = e.trim().split(/\s+/),
                t = {
                  ids: Object.create(null),
                  handles: Object.create(null),
                  names: Object.create(null),
                  count: 0,
                };
              if (r.length > 256) return null;
              for (var n = 0; n < r.length; n++) {
                var a = r[n];
                if (a.length > 160 || /[<>\x00-\x1f]/.test(a)) continue;
                var i = channelKey(a);
                if (!i) continue;
                var o = i.kind === "id" ? t.ids : i.kind === "handle" ? t.handles : t.names;
                if (!o[i.value]) {
                  o[i.value] = true;
                  t.count++;
                }
              }
              return t.count ? t : null;
            }
            // Reads the manual list and the cached remote list of blocked channels (ids, handles, names).
            function loadChannelBlocklist() {
              var e = channelBlocklist(l.blocked_channels);
              if (
                typeof $loon !== "string" ||
                typeof l.blocked_channels_url !== "string" ||
                !l.blocked_channels_url.trim() ||
                typeof n === "undefined"
              )
                return e;
              try {
                var r = n.read("ytads.channels.remote.v1");
                if (typeof r !== "string" || r.length > 16384) return e;
                var t = JSON.parse(r);
                if (
                  !t ||
                  t.schema !== 1 ||
                  t.url !== l.blocked_channels_url.trim() ||
                  !Number.isFinite(t.fetchedAt)
                )
                  return e;
                var a = channelBlocklist(t.text);
                if (!a) return e;
                if (!e) return a;
                ["ids", "handles", "names"].forEach(function (r) {
                  Object.keys(a[r]).forEach(function (t) {
                    if (!e[r][t]) {
                      e[r][t] = true;
                      e.count++;
                    }
                  });
                });
                return e;
              } catch (r) {
                return e;
              }
            }
            function channelKey(e) {
              if (typeof e !== "string") return null;
              var r = e.trim();
              if (!r || r.length > 160) return null;
              if (/^https?:\/\//i.test(r)) {
                var t = /^https?:\/\/(?:www\.|m\.)?youtube\.com\/(channel\/UC[\w-]{22}|@[^/?#\s]+)\/?$/i.exec(
                  r,
                );
                if (!t) return null;
                r = "/" + t[1];
              }
              if (r.indexOf("/channel/") === 0) r = r.slice(9);
              if (r.indexOf("/@") === 0) r = r.slice(1);
              if (typeof r.normalize === "function") r = r.normalize("NFC");
              if (/^UC[\w-]{22}$/.test(r)) return { kind: "id", value: r };
              if (/^@[^\s/?#<>]{1,100}$/.test(r)) return { kind: "handle", value: r.toLowerCase() };
              if (/^(?:[a-z]+:|\/)/i.test(r) || /[\x00-\x1f<>]/.test(r)) return null;
              return { kind: "name", value: r };
            }
            function blockedIdentity(e, r, t) {
              if (!p) return false;
              var n;
              if (v) {
                if (typeof e === "string" && p.ids[e]) return true;
                n = channelKey(e);
                if (n && n.kind === "id" && p.ids[n.value]) return true;
              }
              if (g) {
                n = channelKey(r);
                if (n && n.kind === "handle" && p.handles[n.value]) return true;
              }
              if (h) {
                n = channelKey(t);
                if (n && n.kind === "name" && p.names[n.value]) return true;
              }
              return false;
            }
            var C = {
              videoRenderer: true,
              compactVideoRenderer: true,
              gridVideoRenderer: true,
              reelItemRenderer: true,
              playlistVideoRenderer: true,
              lockupViewModel: true,
              shortsLockupViewModel: true,
            };
            function blockedJSONCard(e, r) {
              if (!p || !object(e) || r > 8) return false;
              var t = Object.keys(e),
                n = "";
              for (var a = 0; a < t.length; a++) {
                if (!/(?:Renderer|ViewModel)$/.test(t[a])) continue;
                if (n) return false;
                n = t[a];
              }
              if (!n) return false;
              var i = e[n];
              if (!object(i)) return false;
              if (n === "richItemRenderer") return blockedJSONCard(i.content, r + 1);
              if (!Object.prototype.hasOwnProperty.call(C, n)) return false;
              if (
                n === "lockupViewModel" &&
                i.contentType !== "LOCKUP_CONTENT_TYPE_VIDEO" &&
                i.contentType !== "LOCKUP_CONTENT_TYPE_SHORT"
              )
                return false;
              if (blockedIdentity(i.channelId, i.channelHandle, null)) return true;
              function author(e) {
                if (!object(e)) return false;
                if (typeof e.simpleText === "string" && blockedIdentity(null, null, e.simpleText))
                  return true;
                var r = Array.isArray(e.runs) ? e.runs : [];
                for (var t = 0; t < r.length && t < 32; t++) {
                  var n = r[t],
                    a = n && n.navigationEndpoint && n.navigationEndpoint.browseEndpoint;
                  if (a && blockedIdentity(a.browseId, a.canonicalBaseUrl, n.text)) return true;
                }
                return false;
              }
              if (
                author(i.ownerText) ||
                author(i.shortBylineText) ||
                author(i.longBylineText) ||
                author(i.bylineText)
              )
                return true;
              var o =
                i.channelThumbnailSupportedRenderers &&
                i.channelThumbnailSupportedRenderers.channelThumbnailWithLinkRenderer;
              var s = o && o.navigationEndpoint && o.navigationEndpoint.browseEndpoint;
              if (s && blockedIdentity(s.browseId, s.canonicalBaseUrl, null)) return true;
              var u = i.metadata && i.metadata.lockupMetadataViewModel;
              var l = u && u.metadata && u.metadata.contentMetadataViewModel;
              var f = l && l.metadataRows;
              if (!Array.isArray(f)) return false;
              for (var d = 0; d < f.length && d < 8; d++) {
                var c = f[d] && f[d].metadataParts;
                if (!Array.isArray(c)) continue;
                for (var v = 0; v < c.length && v < 16; v++) {
                  var g = c[v] && c[v].text;
                  if (!object(g) || !Array.isArray(g.commandRuns)) continue;
                  for (var y = 0; y < g.commandRuns.length && y < 32; y++) {
                    var m = g.commandRuns[y],
                      b = m && m.onTap && m.onTap.innertubeCommand && m.onTap.innertubeCommand.browseEndpoint;
                    if (!b) continue;
                    var w = null,
                      S = m.startIndex,
                      k = m.length;
                    if (
                      h &&
                      typeof g.content === "string" &&
                      Number.isInteger(S) &&
                      Number.isInteger(k) &&
                      S >= 0 &&
                      k > 0 &&
                      S + k <= g.content.length
                    )
                      w = g.content.slice(S, S + k);
                    if (blockedIdentity(b.browseId, b.canonicalBaseUrl, w)) return true;
                  }
                }
              }
              return false;
            }
            function blockedProtoModel(e) {
              if (!y || m.fields >= o) return false;
              var r = null,
                t = 0;
              function text(e) {
                if (!e || e.length > 640 || typeof TextDecoder !== "function") return "";
                try {
                  if (!b) b = new TextDecoder("utf-8", { fatal: true });
                  return b.decode(e);
                } catch (e) {
                  return "";
                }
              }
              function browse(e) {
                var r = parse(e, m),
                  t = "",
                  n = "";
                for (var a = 0; a < r.length; a++) {
                  var i = r[a];
                  if (i.wire !== 2) continue;
                  var o = text(e.subarray(i.payloadStart, i.end));
                  if (i.no === 2 && /^UC[\w-]{22}$/.test(o)) {
                    if (t && t !== o) return null;
                    t = o;
                  }
                  if (g && o.indexOf("/@") === 0) {
                    var s = channelKey(o);
                    if (s && s.kind === "handle") n = o;
                  }
                }
                return t ? { id: t, handle: n } : null;
              }
              function walk(e, n) {
                if (++t > 256 || n > 16) throw Error("channel-scan-limit");
                var a;
                try {
                  a = parse(e, m);
                } catch (e) {
                  if (e.ytNoAdsCode === "field-limit") throw e;
                  return;
                }
                for (var i = 0; i < a.length; i++) {
                  var o = a[i];
                  if (o.wire !== 2) continue;
                  var s = e.subarray(o.payloadStart, o.end);
                  if (o.no === 48687626) {
                    var u = browse(s);
                    if (u) {
                      if (r && r.id !== u.id) throw Error("ambiguous-channel");
                      r = { id: u.id, handle: u.handle || (r && r.handle) || "" };
                    }
                    continue;
                  }
                  walk(s, n + 1);
                }
              }
              try {
                walk(e, 0);
                return !!r && blockedIdentity(r.id, r.handle, null);
              } catch (e) {
                return false;
              }
            }
            function blockedProtoElement(e) {
              if (!y || m.fields >= o) return false;
              try {
                var r = parse(e, m);
                if (
                  r.some(function (e) {
                    return e.no >= 1e6 && e.no !== 172660663;
                  })
                )
                  return false;
                var t = child(e, 172660663, m, parse(e, m, r));
                if (!t) return false;
                var n = parse(t, m);
                if (
                  n.some(function (e) {
                    return e.no === 3;
                  })
                )
                  return false;
                var a = child(t, 1, m, parse(t, m, n));
                if (!a) return false;
                var i = parse(a, m);
                if (
                  i.some(function (e) {
                    return e.no >= 1e6 && e.no !== 168777401;
                  })
                )
                  return false;
                var s = child(a, 168777401, m, parse(a, m, i));
                if (!s) return false;
                var u = parse(s, m);
                var l = child(s, 3, m, u),
                  f = child(s, 5, m, parse(s, m, u));
                if (!l || !f) return false;
                var d = parse(l, m);
                if (d.length !== 1) return false;
                var c = child(l, 172035250, m, parse(l, m, d));
                if (!c) return false;
                var p = ascii(child(c, 1, m));
                if (
                  !/^(?:video_lockup_with_attachment|video_lockup|video_cell|compact_video_cell|shorts_video_cell)\.eml-fe\|[0-9a-f]{1,16}$/.test(
                    p,
                  )
                )
                  return false;
                r = parse(f, m);
                if (r.length !== 1 || r[0].wire !== 2) return false;
                return blockedProtoModel(f.subarray(r[0].payloadStart, r[0].end));
              } catch (e) {
                return false;
              }
            }
            var T = [
              "adSlotRenderer",
              "adPlacementRenderer",
              "inFeedAdLayoutRenderer",
              "displayAdRenderer",
              "promotedVideoRenderer",
              "promotedSparklesWebRenderer",
              "promotedSparklesTextSearchRenderer",
              "compactPromotedItemRenderer",
              "compactPromotedVideoRenderer",
              "gridPromotedVideoRenderer",
              "searchPyvRenderer",
              "carouselAdRenderer",
              "companionAdRenderer",
            ];
            function object(e) {
              return !!e && typeof e === "object" && !Array.isArray(e);
            }
            function adCard(e, r) {
              if (!object(e) || r > 8) return false;
              var t = Object.keys(e),
                n = false;
              t.forEach(function (r) {
                if (T.indexOf(r) >= 0 && object(e[r])) n = true;
              });
              if (n) {
                if (
                  t.some(function (e) {
                    return /(?:Renderer|ViewModel)$/.test(e) && T.indexOf(e) < 0;
                  })
                )
                  fail("feed-mixed-renderer");
                return true;
              }
              if (object(e.richItemRenderer) && adCard(e.richItemRenderer.content, r + 1)) {
                if (
                  t.some(function (e) {
                    return e !== "richItemRenderer" && /(?:Renderer|ViewModel)$/.test(e);
                  })
                )
                  fail("feed-mixed-renderer");
                return true;
              }
              return false;
            }
            // JSON variant of the Home detection, used for non-protobuf clients.
            function jsonHome(e) {
              if (!object(e)) return false;
              if (e.targetId === "browse-feedFEwhat_to_watch") return true;
              var r = [],
                t = e.endpoint && e.endpoint.browseEndpoint;
              if (typeof e.tabIdentifier === "string") r.push(e.tabIdentifier);
              if (t && typeof t.browseId === "string") r.push(t.browseId);
              if (Array.isArray(e.continuations))
                e.continuations.forEach(function (e) {
                  if (!object(e)) return;
                  ["nextContinuationData", "reloadContinuationData"].forEach(function (t) {
                    if (object(e[t])) r.push(continuationBrowseId(e[t].continuation, { fields: 0 }));
                  });
                });
              return (
                r.length > 0 &&
                r.every(function (e) {
                  return e === "FEwhat_to_watch";
                })
              );
            }
            function requestHome() {
              if (!d || w !== "browse") return false;
              try {
                var r = e.body,
                  t = bytesOf(r),
                  n = { fields: 0 };
                if (typeof r === "string") {
                  if (r.length > s) return false;
                  var a = JSON.parse(r);
                  return (
                    a.browseId === "FEwhat_to_watch" ||
                    (!a.browseId && continuationBrowseId(a.continuation, n) === "FEwhat_to_watch")
                  );
                }
                if (!t || t.length > s) return false;
                var i = child(t, 2, n);
                if (i) return ascii(i) === "FEwhat_to_watch";
                return continuationBrowseId(asciiToken(child(t, 7, n)), n) === "FEwhat_to_watch";
              } catch (e) {
                return false;
              }
            }
            function jsonShortsCard(e, r) {
              if (!object(e) || r > 8) return false;
              var t = Object.keys(e),
                n = t.filter(function (e) {
                  return /(?:Renderer|ViewModel)$/.test(e);
                });
              if (n.length !== 1) return false;
              var a = n[0],
                i = e[a];
              if (!object(i)) return false;
              if (a === "richSectionRenderer") return jsonShortsCard(i.content, r + 1);
              if (a === "itemSectionRenderer") {
                return (
                  Object.keys(i).every(function (e) {
                    return ["contents", "trackingParams", "sectionIdentifier", "targetId"].indexOf(e) >= 0;
                  }) &&
                  Array.isArray(i.contents) &&
                  i.contents.length > 0 &&
                  i.contents.every(function (e) {
                    return jsonShortsCard(e, r + 1);
                  })
                );
              }
              function shortsItem(e, r) {
                if (!object(e) || r > 8) return false;
                var t = Object.keys(e).filter(function (e) {
                  return /(?:Renderer|ViewModel)$/.test(e);
                });
                if (t.length !== 1) return false;
                if (t[0] === "richItemRenderer" && object(e.richItemRenderer))
                  return shortsItem(e.richItemRenderer.content, r + 1);
                return (t[0] === "reelItemRenderer" || t[0] === "shortsLockupViewModel") && object(e[t[0]]);
              }
              var o;
              if (a === "reelShelfRenderer") o = i.items;
              else if (a === "richShelfRenderer" && i.icon && i.icon.iconType === "YOUTUBE_SHORTS_BRAND_24")
                o = i.contents;
              else if (
                a === "shelfRenderer" &&
                i.content &&
                object(i.content.horizontalListRenderer) &&
                Object.keys(i.content).length === 1
              )
                o = i.content.horizontalListRenderer.items;
              return (
                Array.isArray(o) &&
                o.length > 0 &&
                o.every(function (e) {
                  return shortsItem(e, 0);
                })
              );
            }
            function cleanJSON(e) {
              var r = JSON.parse(e),
                t = 0,
                n = 0,
                a = 0,
                i = 0,
                o = 0;
              var s = d && w === "browse";
              function walk(e, r, l) {
                if (!e || typeof e !== "object") return;
                if (++t > u || r > 64) fail("json-limit");
                if (Array.isArray(e)) {
                  e.forEach(function (e) {
                    walk(e, r + 1, l);
                  });
                  return;
                }
                if (s && jsonHome(e)) l = true;
                Object.keys(e).forEach(function (t) {
                  var u = e[t];
                  if (t === "elementRenderer") o++;
                  if (
                    (t === "contents" || t === "continuationItems" || t === "results" || t === "items") &&
                    Array.isArray(u)
                  ) {
                    e[t] = u.filter(function (e) {
                      if (adCard(e, 0)) {
                        n++;
                        return false;
                      }
                      if (p && blockedJSONCard(e, 0)) {
                        a++;
                        return false;
                      }
                      if (s && l && jsonShortsCard(e, 0)) {
                        i++;
                        return false;
                      }
                      return true;
                    });
                    u = e[t];
                  }
                  walk(u, r + 1, t === "tabRenderer" ? s && jsonHome(u) : l);
                });
              }
              walk(r, 0, requestHome());
              return {
                body: n || a || i ? JSON.stringify(r) : e,
                removed: n,
                blocked: a,
                shorts: i,
                opaque: o,
              };
            }
            function run() {
              var t = S.exec(typeof e !== "undefined" ? e.url || "" : "");
              if (!t || typeof r === "undefined") return {};
              w = t[1].toLowerCase();
              if (r.status !== undefined && Number(r.status) !== 200) {
                log("pass: non-200");
                return {};
              }
              var n = header(r.headers, "content-type").split(";")[0].trim();
              var a = r.body,
                i = bytesOf(a);
              if (typeof a !== "string" && !i) {
                log("pass: body unavailable");
                return {};
              }
              if ((i ? i.length : devUTF8Size(a)) > s) {
                log("pass: size-limit");
                return {};
              }
              if (!(i ? i.length : a.length)) {
                log("pass: empty");
                return {};
              }
              if (i && i[0] === 31 && i[1] === 139) {
                log("pass: compressed body");
                return {};
              }
              var o = /^(?:application\/(?:json|[\w.+-]+\+json)|text\/json)$/.test(n),
                u;
              if (o || (!n && typeof a === "string")) {
                var l = a;
                if (i) {
                  if (typeof TextDecoder !== "function") {
                    log("pass: no UTF-8 decoder");
                    return {};
                  }
                  l = new TextDecoder("utf-8", { fatal: true }).decode(i);
                }
                u = cleanJSON(l);
                if ((u.removed || u.blocked || u.shorts) && i) {
                  if (typeof TextEncoder !== "function") {
                    log("pass: no UTF-8 encoder");
                    return {};
                  }
                  u.body = new TextEncoder().encode(u.body);
                }
              } else {
                if (
                  !i ||
                  !/^(?:application\/(?:x-protobuf|protobuf|vnd\.google\.protobuf|octet-stream))$/.test(n)
                ) {
                  log("pass: unsupported content type");
                  return {};
                }
                u = cleanProto(i, w, { fields: 0 }, 0, requestHome());
              }
              log(
                (u.removed || u.blocked || u.shorts ? "changed" : "pass") +
                  ": removed=" +
                  u.removed +
                  " adaptive_removed=" +
                  (u.adaptive || 0) +
                  " format=" +
                  (o || typeof a === "string" ? "json" : "protobuf") +
                  " opaque_elements=" +
                  u.opaque +
                  " removed_eml=" +
                  (u.eml || 0) +
                  " removed_dividers=" +
                  (u.dividers || 0) +
                  " hidden_shorts=" +
                  (u.shorts || 0) +
                  " hidden_channels=" +
                  (u.blocked || 0),
              );
              return u.removed || u.blocked || u.shorts ? { body: u.body } : {};
            }
            var R = {};
            try {
              R = run();
            } catch (e) {
              devFailure(e);
              log("pass: " + (e.ytNoAdsCode || "parse/schema check failed"));
            }
            if (typeof e !== "undefined" && typeof r !== "undefined" && S.test(e.url || ""))
              devCapture("YouTubeFeed", "response", w, i, R);
            a(R);
          })();
        } else {
          a({});
        }
      })();
    }, e);
  },
  // Playback handler: player, get_watch and reel_watch_sequence responses. Strips ad placements and enables background playback.
  YouTubePlayback: function YouTubePlayback(e, r) {
    return ytRuntimeInvoke(function (e, r, t, n, a) {
      var i = Date.now();
      var o = null;
      try {
        var s = typeof $script !== "undefined" && $script ? $script.startTime : null;
        var u = s && typeof s.getTime === "function" ? s.getTime() : null;
        if (typeof u === "number" && Number.isFinite(u) && u >= 0 && u <= i) o = u;
      } catch (e) {}
      function ytDiagnosticStampTiming(e) {
        var r = Date.now(),
          t = e.timing && typeof e.timing === "object" && !Array.isArray(e.timing) ? e.timing : {};
        var n = r - i;
        if (Number.isFinite(n) && n >= 0 && n <= 6e5) t.jsBeforeIndexCommitMs = n;
        if (o !== null) {
          var a = r - o;
          if (Number.isFinite(a) && a >= 0 && a <= 6e5) t.runtimeBeforeIndexCommitMs = a;
        }
        if (Object.keys(t).length) e.timing = t;
      }
      function ytDiagnosticShouldRecord(e, r, t) {
        var n = r && r.processing;
        var a =
          e.level === "error" ||
          !!(
            r &&
            r.responseBefore &&
            Number(r.responseBefore.status) >= 400 &&
            Number(r.responseBefore.status) <= 599
          ) ||
          !!(n && n.exception) ||
          /inner=(?:authentication_failed|compression_failed|invalid_config_key|protocol_cleanup_failed)/.test(
            e.message,
          );
        if (a) e.level = "error";
        if (t === "error") return a;
        if (t === "warn") return a || e.level === "warn";
        if (t !== "debug" && e.level === "debug") e.level = "info";
        return true;
      }
      function ytDiagnosticCommitEntry(e, r) {
        var t = "ytads.logger.config.v1",
          a = "ytads.logger.entries.v2";
        var i = JSON.parse(n.read(t) || "null");
        if (!i || !i.enabled || i.session !== e.session) throw Error("log-session-inactive");
        var o = n.read(a);
        if (o && o.length > 131072) throw Error("log-index-invalid");
        var s = o ? JSON.parse(o) : null;
        var u =
          s && s.session === e.session && Array.isArray(s.entries)
            ? s
            : { session: e.session, entries: [], captureBytes: 0 };
        var l = e.entries[e.entries.length - 1];
        var f = l.captureRef ? l.captureRef.storedBytes : 0;
        var d = Number(u.captureBytes || 0);
        if (!Number.isFinite(d) || d < 0 || !Number.isFinite(f) || f < 0) throw Error("log-index-invalid");
        var c = u.entries.length >= 600 ? "entry-limit" : d + f > r ? "capture-budget-limit" : null;
        ytDiagnosticStampTiming(l);
        var p = JSON.stringify({ session: e.session, entries: u.entries.concat([l]), captureBytes: d + f });
        if (!c && unescape(encodeURIComponent(p)).length > 131072) c = "log-index-limit";
        if (c) {
          i.enabled = false;
          i.haltReason = c;
          i.haltedAt = new Date().toISOString();
          if (n.write(JSON.stringify(i), t) !== true) throw Error("log-stop-write-failed");
          throw Error(c);
        }
        if (n.write(p, a) !== true) throw Error("log-index-write-failed");
        return true;
      }
      function ytDiagnosticPurgeLegacy() {
        if (typeof n === "undefined") return;
        var e = "ytads.logger.privacy.v1";
        if (n.read(e) === "structure-only-v1") return;
        var r = n.read("ytads.logger.entries.v2"),
          t = r ? JSON.parse(r) : null;
        if (t && Array.isArray(t.entries)) {
          for (var a = 0; a < t.entries.length; a++) {
            var i = t.entries[a],
              o = i && i.captureRef;
            if (!o) continue;
            if (
              typeof o.prefix !== "string" ||
              !/^ytads\.capture\.[a-z0-9-]+\.[a-z0-9-]+\.$/.test(o.prefix) ||
              !Number.isInteger(o.chunks) ||
              o.chunks < 1 ||
              o.chunks > 256
            )
              throw Error("privacy-invalid-reference");
            for (var s = 0; s < o.chunks; s++)
              if (n.write(undefined, o.prefix + s) !== true) throw Error("privacy-delete-failed");
            delete i.captureRef;
            i.message = "legacy capture removed for privacy";
          }
          t.captureBytes = 0;
          if (n.write(JSON.stringify(t), "ytads.logger.entries.v2") !== true)
            throw Error("privacy-index-failed");
        }
        if (n.write("structure-only-v1", e) !== true) throw Error("privacy-marker-failed");
      }
      function ytDiagnosticQuality(e, r) {
        var t = { schema: 1, purpose: "quality-research", actualRenderedQuality: "not-observed" };
        function number(e, r) {
          return typeof e === "number" && Number.isSafeInteger(e) && e >= 0 && e <= r ? e : null;
        }
        function bytes(e, t) {
          if (!e || e.available !== true || !Number.isSafeInteger(e.bytes) || e.bytes > t) return null;
          return e.memoryBytes instanceof Uint8Array
            ? e.memoryBytes
            : e.encoding === "base64"
              ? r(e.data)
              : null;
        }
        function fields(e) {
          var r = 0,
            t = [];
          function integer() {
            var t = 0,
              n = 1;
            for (var a = 0; a < 10 && r < e.length; a++) {
              var i = e[r++];
              if (a === 9 && i > 1) throw Error("varint");
              t += (i & 127) * n;
              if (i < 128) return Number.isSafeInteger(t) ? t : null;
              n *= 128;
            }
            throw Error("varint");
          }
          while (r < e.length) {
            if (t.length >= 512) throw Error("fields-limit");
            var n = integer();
            if (!n || n > 4294967295) throw Error("tag");
            var a = Math.floor(n / 8),
              i = n % 8,
              o = { field: a, wire: i };
            if (i === 0) o.value = integer();
            else if (i === 1 || i === 5) r += i === 1 ? 8 : 4;
            else if (i === 2) {
              var s = integer();
              if (s === null || s > e.length - r) throw Error("length");
              o.bytes = e.subarray(r, r + s);
              r += s;
            } else throw Error("wire");
            if (r > e.length) throw Error("truncated");
            t.push(o);
          }
          return t;
        }
        function abr(e) {
          var r = fields(e),
            t = {
              status: "schema-candidate",
              schema: "LuanRT/googlevideo VideoPlaybackAbrRequest",
              iosSchemaVerified: false,
            },
            n = {},
            a = { initialization: [], audio: [], video: [] },
            i = false;
          var o = {
            13: ["timeSinceLastManualSelectionMs", 864e5],
            16: ["lastManualSelectedResolution", 8640],
            18: ["viewportWidth", 32768],
            19: ["viewportHeight", 32768],
            20: ["bitrateCapBytesPerSecond", 1e9],
            21: ["stickyResolution", 8640],
            23: ["bandwidthEstimate", 1e12],
            26: ["videoQualitySetting", 3],
            30: ["dataSaverMode", 1],
            62: ["supportsQualityConstraints", 1],
          };
          for (var s = 0; s < r.length; s++) {
            var u = r[s];
            if (u.field === 1 && u.wire === 2) {
              var l = fields(u.bytes);
              for (var f = 0; f < l.length; f++) {
                var d = l[f],
                  c = o[d.field],
                  p = c && d.wire === 0 ? number(d.value, c[1]) : null;
                if (p !== null) {
                  n[c[0]] = p;
                  i = true;
                }
              }
            }
            var v =
              u.field === 2 ? "initialization" : u.field === 16 ? "audio" : u.field === 17 ? "video" : null;
            if (v && u.wire === 2 && a[v].length < 64) {
              var g = fields(u.bytes);
              for (var h = 0; h < g.length; h++)
                if (g[h].field === 1 && g[h].wire === 0) {
                  var y = number(g[h].value, 65535);
                  if (y !== null && y > 0 && a[v].indexOf(y) < 0) a[v].push(y);
                }
            }
            if ((u.field === 22 || u.field === 23) && u.wire === 0) {
              var m = number(u.value, 65535);
              if (m !== null) t[u.field === 22 ? "lastVideoItag" : "lastAudioItag"] = m;
            }
          }
          if (!i) return { status: "unrecognized-schema" };
          t.clientAbrState = n;
          t.formatItags = a;
          return t;
        }
        function formats(e) {
          var r = (e && e.streamingData) || (e && e.playerResponse && e.playerResponse.streamingData);
          if (!r) return { status: "no-json-streaming-data" };
          var t = { status: "observed-json-formats", formats: [] },
            n = {
              itag: 65535,
              width: 32768,
              height: 32768,
              fps: 240,
              bitrate: 1e9,
              averageBitrate: 1e9,
              audioSampleRate: 384e3,
              audioChannels: 32,
            };
          var a = [r.formats, r.adaptiveFormats];
          for (var i = 0; i < a.length; i++) {
            var o = a[i];
            if (!Array.isArray(o)) continue;
            for (var s = 0; s < o.length && t.formats.length < 128; s++) {
              var u = o[s];
              if (!u || typeof u !== "object") continue;
              var l = { source: i === 0 ? "formats" : "adaptiveFormats" };
              for (var f in n) {
                var d = number(u[f], n[f]);
                if (d !== null) l[f] = d;
              }
              if (
                typeof u.qualityLabel === "string" &&
                /^(?:144|240|360|480|720|1080|1440|2160|2880|4320|8640)p(?:48|50|60|90|120)?$/.test(
                  u.qualityLabel,
                )
              )
                l.qualityLabel = u.qualityLabel;
              if (typeof u.mimeType === "string") {
                var c = /^(video|audio)\/(mp4|webm)(?:\s*;|$)/.exec(u.mimeType);
                if (c) l.container = c[1] + "/" + c[2];
              }
              l.hasDirectUrl = typeof u.url === "string" && /^https:\/\//.test(u.url);
              l.hasCipher = typeof u.signatureCipher === "string" || typeof u.cipher === "string";
              if (Object.keys(l).length > 3) t.formats.push(l);
            }
          }
          return t;
        }
        try {
          var n = e.request || {},
            a = String(n.url || "");
          if (e.endpoint === "ump") {
            var i = /[?&]itag=(\d{1,5})(?:&|$)/.exec(a);
            if (i && Number(i[1]) > 0 && Number(i[1]) <= 65535) t.urlItag = Number(i[1]);
            if (e.phase === "request" && String(n.method || "GET").toUpperCase() === "POST") {
              var o = bytes(n.body, 262144);
              t.abr = o ? abr(o) : { status: "request-body-unavailable-or-too-large" };
            }
          }
          if (/^(player|get_watch)$/.test(e.endpoint) && e.phase === "response") {
            var s = e.responseBefore && e.responseBefore.body,
              u = null;
            if (s && s.available === true && s.bytes <= 4194304) {
              if (s.encoding === "utf8-text") u = s.data;
              else {
                var l = bytes(s, 4194304);
                if (l && (l[0] === 123 || l[0] === 91) && typeof TextDecoder === "function")
                  u = new TextDecoder("utf-8", { fatal: true }).decode(l);
              }
            }
            t.player = u
              ? formats(JSON.parse(u))
              : { status: "binary-player-schema-unverified-or-body-unavailable" };
          }
        } catch (e) {
          t.analysisStatus = "unsupported-or-malformed-body";
        }
        return t;
      }
      function ytDiagnosticSanitize(e) {
        if (!e) return e;
        var r =
          /(?:[a-z_]+\.eml-fe\|[0-9a-f]{1,16}|skip_ad_on_block|googleadservices\.com\/pagead\/|youtube\.com\/pagead\/|yt-ads-web-view-id|FEwhat_to_watch|FEsubscriptions|FEshorts)/g;
        function labels(e) {
          return (String(e).match(r) || []).map(function (e) {
            return e.replace(/\|[0-9a-f]{1,16}$/, "|0000000000000000");
          });
        }
        function url(e) {
          var r = /^(https?:\/\/[^/?#]+)(\/[^?#]*)?/.exec(String(e || ""));
          return r ? r[1] + (r[2] || "/") : "[removed]";
        }
        function headers(e) {
          var r = {};
          Object.keys(e || {}).forEach(function (t) {
            var n = String(e[t]);
            if (
              (/^(content-type|content-length|content-encoding|accept-encoding)$/i.test(t) &&
                /^[a-z0-9\s/.,;+_=\-]{0,160}$/i.test(n)) ||
              (/^transfer-encoding$/i.test(t) &&
                /^(?:chunked|gzip|deflate|br|identity)(?:,\s*(?:chunked|gzip|deflate|br|identity))*$/i.test(
                  n,
                )) ||
              (/^accept-ranges$/i.test(t) && /^(?:bytes|none)$/i.test(n)) ||
              (/^content-range$/i.test(t) && /^bytes (?:\d+-\d+|\*)\/(?:\d+|\*)$/.test(n))
            )
              r[t] = n;
          });
          return r;
        }
        function decode(e) {
          var r = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/",
            t = [],
            n = 0,
            a = 0;
          for (var i = 0; i < e.length && e[i] !== "="; i++) {
            var o = r.indexOf(e[i]);
            if (o < 0) throw Error("base64");
            n = (n << 6) | o;
            a += 6;
            if (a >= 8) {
              a -= 8;
              t.push((n >>> a) & 255);
            }
          }
          return new Uint8Array(t);
        }
        var n = 0;
        function proto(e, r) {
          if (r > 32 || n > 3e4) return { bytes: e.length, omitted: true };
          var t = 0,
            a = [];
          function integer() {
            var r = 0,
              n = 1;
            for (var a = 0; a < 10 && t < e.length; a++) {
              var i = e[t++];
              r += (i & 127) * n;
              if (i < 128) return r;
              n *= 128;
            }
            throw Error("varint");
          }
          while (t < e.length) {
            if (++n > 3e4) throw Error("limit");
            var i = integer(),
              o = Math.floor(i / 8),
              s = i % 8;
            if (!o) throw Error("tag");
            var u = { field: o, wire: s };
            if (s === 0) {
              var l = integer();
              u.value = l === 0 || l === 1 ? l : "[removed]";
            } else if (s === 1 || s === 5) {
              var f = s === 1 ? 8 : 4;
              t += f;
              u.bytes = f;
            } else if (s === 2) {
              var d = integer();
              if (!Number.isSafeInteger(d) || d < 0 || d > e.length - t) throw Error("length");
              var c = e.subarray(t, t + d);
              t += d;
              u.bytes = d;
              try {
                u.fields = proto(c, r + 1);
              } catch (e) {
                var p = "";
                for (var v = 0; v < c.length; v++)
                  p += c[v] >= 32 && c[v] < 127 ? String.fromCharCode(c[v]) : " ";
                u.markers = labels(p);
              }
            } else throw Error("wire");
            if (t > e.length) throw Error("truncated");
            a.push(u);
          }
          return a;
        }
        function json(e, r) {
          if (r > 32) return "[omitted]";
          if (typeof e === "string") return { chars: e.length, markers: labels(e) };
          if (typeof e === "number") return e === 0 || e === 1 ? e : "[removed]";
          if (Array.isArray(e))
            return e.map(function (e) {
              return json(e, r + 1);
            });
          if (e && typeof e === "object") {
            var t = {};
            Object.keys(e).forEach(function (n) {
              if (
                !/token|cookie|auth|visitor|account|signature|clientkey|encryptkey|trackingparams|clicktracking/i.test(
                  n,
                ) &&
                /^[a-zA-Z_][a-zA-Z0-9_]{0,80}$/.test(n)
              )
                t[n] = json(e[n], r + 1);
            });
            return t;
          }
          return e;
        }
        function body(r, t, n) {
          if (!r || r.reference || !r.available) return r;
          var a = { available: false, reason: "privacy-structure-only", bytes: r.bytes, redacted: true };
          if (!n && /^(config|log_event|initplayback|ump)$/.test(e.endpoint)) return a;
          try {
            var i = r.encoding === "base64" ? decode(r.data) : null;
            if (i) {
              try {
                var o =
                  typeof TextDecoder === "function" && (i[0] === 123 || i[0] === 91)
                    ? new TextDecoder("utf-8", { fatal: true }).decode(i)
                    : null;
                a.structure = o ? json(JSON.parse(o), 0) : proto(i, 0);
              } catch (e) {
                a.structure = { bytes: i.length, omitted: true };
              }
            } else a.structure = json(JSON.parse(r.data), 0);
          } catch (e) {
            a.structure = { omitted: true };
          }
          return a;
        }
        if (
          !e.privacy &&
          typeof $loon === "string" &&
          typeof t === "object" &&
          t &&
          (t.log_enabled === true || t.log_enabled === "true") &&
          (t.quality_research === true || t.quality_research === "true") &&
          /^(ump|player|get_watch)$/.test(e.endpoint)
        ) {
          e.qualityResearch = ytDiagnosticQuality(e, decode);
        }
        [
          "request",
          "requestAfter",
          "requestInner",
          "requestInnerAfter",
          "responseBefore",
          "responseAfter",
        ].forEach(function (r) {
          var t = e[r];
          if (!t) return;
          var n = {};
          ["status", "method", "synthetic", "changed", "transportHeadersRecomputedByLoon"].forEach(
            function (e) {
              if (t[e] !== undefined) n[e] = t[e];
            },
          );
          if (t.url) n.url = url(t.url);
          if (t.headers) n.headers = headers(t.headers);
          if (t.headerOverrides) n.headerOverrides = headers(t.headerOverrides);
          n.body = body(
            t.body,
            r === "request" || r === "requestAfter",
            r === "requestInner" || r === "requestInnerAfter",
          );
          e[r] = n;
        });
        if (e.processing && e.processing.exception) e.processing.exception = { code: "processing-failed" };
        e.privacy = "structure-only-v1";
        return e;
      }
      (function () {
        "use strict";
        var i = typeof e !== "undefined" ? String(e.url || "") : "";
        var o = typeof r !== "undefined";
        if (o && /\/youtubei\/v1\/(?:player|get_watch)(?:\?[^#]*)?$/i.test(i)) {
          (function () {
            "use strict";
            var i = "2.3.0";
            var o = 3e4;
            var s = typeof t === "object" && t ? t : {};
            s.log_level = String(s.log_level || "info").toLowerCase();
            if (typeof s.capture_raw === "undefined") s.capture_raw = s.log_enabled;
            var u = s.script_debug === true || s.script_debug === "true";
            var l = s.background_playback === true || s.background_playback === "true";
            var f = "unknown";
            var d = 2 * 1024 * 1024;
            var c = 2e4;
            var p =
              /^https:\/\/(?:youtubei(?:-att)?\.googleapis\.com|(?:www\.|m\.|music\.)?youtube\.com)(?::443)?\/youtubei\/v1\/(player|get_watch)(?:\?[^#]*)?$/i;
            var v = [];
            var g = null;
            function devFailure(e) {
              if (!devFlag(s.capture_raw)) return;
              try {
                g = {
                  name: String(e.name || "Error"),
                  message: String(e.message || ""),
                  stack: typeof e.stack === "string" ? e.stack : null,
                  code: e.ytNoAdsCode || null,
                };
              } catch (e) {}
            }
            var h = Date.now();
            function devFlag(e) {
              return e === true || e === "true";
            }
            function devConfig() {
              if (!devFlag(s.log_enabled) || typeof n === "undefined") return null;
              var e = n.read("ytads.logger.config.v1");
              var r = e && e.length <= 2048 ? JSON.parse(e) : null;
              return r &&
                r.enabled === true &&
                typeof r.session === "string" &&
                /^[a-z0-9-]{1,80}$/.test(r.session)
                ? r
                : null;
            }
            function devUTF8Size(e) {
              var r = 0;
              for (var t = 0; t < e.length; t++) {
                var n = e.charCodeAt(t);
                if (n < 128) r++;
                else if (n < 2048) r += 2;
                else if (
                  n >= 55296 &&
                  n <= 56319 &&
                  t + 1 < e.length &&
                  e.charCodeAt(t + 1) >= 56320 &&
                  e.charCodeAt(t + 1) <= 57343
                ) {
                  r += 4;
                  t++;
                } else r += 3;
              }
              return r;
            }
            function devBase64(e) {
              var r = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";
              var t = [],
                n = "";
              for (var a = 0; a < e.length; a += 3) {
                var i = e[a],
                  o = a + 1 < e.length ? e[a + 1] : 0,
                  s = a + 2 < e.length ? e[a + 2] : 0;
                n +=
                  r[i >> 2] +
                  r[((i & 3) << 4) | (o >> 4)] +
                  (a + 1 < e.length ? r[((o & 15) << 2) | (s >> 6)] : "=") +
                  (a + 2 < e.length ? r[s & 63] : "=");
                if (n.length >= 32768) {
                  t.push(n);
                  n = "";
                }
              }
              t.push(n);
              return t.join("");
            }
            function devBody(e) {
              if (e === undefined || e === null)
                return { available: false, reason: "not-provided-by-runtime" };
              if (typeof e === "string") {
                var r = devUTF8Size(e);
                if (r > 8388608) throw new Error("capture-body-limit");
                return { available: true, encoding: "utf8-text", bytes: r, data: e };
              }
              var t;
              if (e instanceof Uint8Array) t = e;
              else if (e instanceof ArrayBuffer) t = new Uint8Array(e);
              else if (ArrayBuffer.isView(e)) t = new Uint8Array(e.buffer, e.byteOffset, e.byteLength);
              else return { available: false, reason: "unsupported-runtime-body-type" };
              if (t.length > 8388608) throw new Error("capture-body-limit");
              return { available: true, encoding: "base64", bytes: t.length, data: devBase64(t) };
            }
            function devHalt(e, r) {
              if (e) {
                var t = JSON.parse(n.read("ytads.logger.config.v1") || "null");
                if (!t || !t.enabled || t.session !== e.session) return;
                e.enabled = false;
                e.haltReason = r;
                e.haltedAt = new Date().toISOString();
                n.write(JSON.stringify(e), "ytads.logger.config.v1");
              }
              if (typeof console !== "undefined") console.log("[YouTubeLogger] recording-stopped: " + r);
            }
            function devAppend(e, r) {
              var t = [],
                a = null;
              try {
                a = devConfig();
                if (!a) return false;
                if (!ytDiagnosticShouldRecord(e, r, s.log_level)) return true;
                ytDiagnosticPurgeLegacy();
                var i = n.read("ytads.logger.entries.v2");
                if (i && devUTF8Size(i) > 131072) throw new Error("log-index-invalid");
                var o = i ? JSON.parse(i) : null;
                var u =
                  o && o.session === a.session && Array.isArray(o.entries)
                    ? o
                    : { session: a.session, entries: [], captureBytes: 0 };
                if (u.entries.length >= 600) {
                  devHalt(a, "entry-limit");
                  return false;
                }
                var l = r ? JSON.stringify(ytDiagnosticSanitize(r)) : null;
                if (l && l.length > 33554432) {
                  devHalt(a, "capture-event-limit");
                  return false;
                }
                var f = u.captureBytes || 0;
                var d =
                  [16, 32, 64].indexOf(Number(s.capture_budget)) >= 0
                    ? Number(s.capture_budget) * 1048576
                    : 33554432;
                var c = l ? devUTF8Size(l) : 0;
                if (f + c > d) {
                  devHalt(a, "capture-budget-limit");
                  return false;
                }
                var p = [];
                if (l) {
                  for (var v = 0; v < l.length; ) {
                    var g = Math.min(v + 131072, l.length);
                    if (
                      g < l.length &&
                      l.charCodeAt(g - 1) >= 55296 &&
                      l.charCodeAt(g - 1) <= 56319 &&
                      l.charCodeAt(g) >= 56320 &&
                      l.charCodeAt(g) <= 57343
                    )
                      g--;
                    p.push(l.slice(v, g));
                    v = g;
                  }
                  if (p.length > 256) {
                    devHalt(a, "capture-event-limit");
                    return false;
                  }
                  var h = "ytads.capture." + a.session + "." + r.id + ".";
                  e.captureRef = {
                    prefix: h,
                    chunks: p.length,
                    chars: l.length,
                    storedBytes: c,
                    checksum: devChecksum(l),
                  };
                }
                var y = { session: a.session, entries: u.entries.concat([e]), captureBytes: f + c };
                var m = JSON.stringify(y);
                if (devUTF8Size(m) > 131072) {
                  devHalt(a, "log-index-limit");
                  return false;
                }
                if (l) {
                  for (var b = 0; b < e.captureRef.chunks; b++) {
                    var w = e.captureRef.prefix + b;
                    if (n.write(p[b], w) !== true) throw new Error("capture-write-failed");
                    t.push(w);
                  }
                }
                if (ytDiagnosticCommitEntry(y, d) !== true) throw new Error("log-index-write-failed");
                return true;
              } catch (e) {
                t.forEach(function (e) {
                  try {
                    n.write(undefined, e);
                  } catch (e) {}
                });
                try {
                  devHalt(a, "storage-or-serialization-failed");
                } catch (e) {}
                return false;
              }
            }
            function devChecksum(e) {
              var r = 2166136261;
              for (var t = 0; t < e.length; t++) {
                r ^= e.charCodeAt(t);
                r = Math.imul(r, 16777619);
              }
              return "fnv1a32-utf16:" + ("00000000" + (r >>> 0).toString(16)).slice(-8);
            }
            function devCorrelation(e, r) {
              return devChecksum(e + " " + r);
            }
            function devCapture(t, n, a, i, o) {
              if (!devFlag(s.capture_raw)) return;
              var u = null;
              try {
                u = devConfig();
                if (!u || typeof e === "undefined") return;
                var f = new Date().toISOString();
                var d = Date.now().toString(36) + "-" + Math.random().toString(36).slice(2, 14);
                var c = {
                  url: e.url,
                  method: e.method || "GET",
                  headers: e.headers || {},
                  h2_trailers: e.h2_trailers || {},
                  body: devBody(e.body),
                };
                var p = {
                  schema: 1,
                  id: d,
                  time: f,
                  source: t,
                  version: i,
                  phase: n,
                  endpoint: a,
                  runtime: typeof $loon === "string" ? $loon : null,
                  correlation: { urlMethodHash: devCorrelation(c.method, c.url), exactPairing: false },
                  request: c,
                  processing: {
                    exception: g,
                    executionScript: n === "request" ? "YouTubeLogger" : t,
                    elapsedMs: Date.now() - h,
                    messages: v.slice(),
                    arguments: { background_playback: l, log_level: s.log_level || "info" },
                  },
                };
                if (n === "response" && typeof r !== "undefined") {
                  p.responseBefore = {
                    status: r.status,
                    headers: r.headers || {},
                    h2_trailers: r.h2_trailers || {},
                    body: devBody(r.body),
                  };
                  var y = o && Object.prototype.hasOwnProperty.call(o, "body");
                  p.responseAfter = {
                    changed: !!y,
                    status: o && o.status !== undefined ? o.status : r.status,
                    headerOverrides: (o && o.headers) || null,
                    transportHeadersRecomputedByLoon: true,
                    body: y ? devBody(o.body) : { reference: "responseBefore.body" },
                  };
                }
                devAppend(
                  {
                    source: t,
                    version: i,
                    endpoint: a,
                    level: "debug",
                    time: f,
                    phase: n,
                    message:
                      "development capture: " +
                      n +
                      (p.responseAfter ? " changed=" + p.responseAfter.changed : ""),
                  },
                  p,
                );
              } catch (e) {
                try {
                  devHalt(
                    u,
                    e.message === "capture-body-limit"
                      ? "capture-body-limit"
                      : "capture-serialization-failed",
                  );
                } catch (e) {}
              }
            }
            function saveLog(e) {
              v.push(e);
              if (devFlag(s.capture_raw)) return;
              var r = { debug: 0, info: 1, warn: 2, error: 3 };
              var t =
                e.indexOf("changed:") === 0
                  ? "info"
                  : e === "pass: parse/schema check failed"
                    ? "error"
                    : /^(pass: (removed=|mode=|non-UMP))/.test(e)
                      ? "debug"
                      : "warn";
              var n = Object.prototype.hasOwnProperty.call(r, s.log_level) ? s.log_level : "info";
              if (n === "info" || r[t] >= r[n])
                devAppend(
                  {
                    source: "YouTubePlayback",
                    level: t,
                    time: new Date().toISOString(),
                    version: i,
                    endpoint: f,
                    message: e,
                  },
                  null,
                );
            }
            function log(e) {
              saveLog(e);
              if (u && typeof console !== "undefined") {
                console.log("[YouTubePlayback " + i + "] " + f + " " + e);
              }
            }
            function fail(e) {
              var r = new Error(e);
              r.ytNoAdsCode = e;
              throw r;
            }
            function header(e, r) {
              var t = Object.keys(e || {});
              for (var n = 0; n < t.length; n++) {
                if (t[n].toLowerCase() === r) return String(e[t[n]]).toLowerCase();
              }
              return "";
            }
            function bytesOf(e) {
              if (e instanceof Uint8Array) return e;
              if (e instanceof ArrayBuffer) return new Uint8Array(e);
              if (ArrayBuffer.isView(e)) {
                return new Uint8Array(e.buffer, e.byteOffset, e.byteLength);
              }
              return null;
            }
            function read32(e, r) {
              var t = 0;
              var n = 1;
              for (var a = 0; a < 5; a++) {
                if (r.pos >= e.length) fail("truncated-varint");
                var i = e[r.pos++];
                if (a === 4 && i > 15) fail("uint32-overflow");
                t += (i & 127) * n;
                if (!(i & 128)) return t;
                n *= 128;
              }
              fail("invalid-varint");
            }
            function skip64(e, r) {
              for (var t = 0; t < 10; t++) {
                if (r.pos >= e.length) fail("truncated-varint");
                var n = e[r.pos++];
                if (t === 9 && n > 1) fail("uint64-overflow");
                if (!(n & 128)) return;
              }
              fail("invalid-varint");
            }
            function parse(e, r) {
              var t = { pos: 0 };
              var n = [];
              while (t.pos < e.length) {
                if (++r.fields > o) fail("field-limit");
                var a = t.pos;
                var i = read32(e, t);
                var s = Math.floor(i / 8);
                var u = i % 8;
                if (s < 1 || s > 536870911) fail("invalid-tag");
                var l = t.pos;
                var f = t.pos;
                if (u === 0) skip64(e, t);
                else if (u === 1) t.pos += 8;
                else if (u === 2) {
                  var d = read32(e, t);
                  f = t.pos;
                  if (d > e.length - t.pos) fail("truncated-field");
                  t.pos += d;
                } else if (u === 5) t.pos += 4;
                else fail("unsupported-wire-type");
                if (t.pos > e.length) fail("truncated-field");
                n.push({ no: s, wire: u, start: a, tagEnd: l, payloadStart: f, end: t.pos });
              }
              return n;
            }
            function encodeLength(e) {
              var r = [];
              do {
                var t = e % 128;
                e = Math.floor(e / 128);
                r.push(t + (e ? 128 : 0));
              } while (e);
              return new Uint8Array(r);
            }
            function encodeField(e, r, t) {
              return join([encodeLength(e * 8 + r), r === 2 ? encodeLength(t.length) : new Uint8Array(0), t]);
            }
            function join(e) {
              var r = 0;
              for (var t = 0; t < e.length; t++) r += e[t].length;
              var n = new Uint8Array(r);
              var a = 0;
              for (var i = 0; i < e.length; i++) {
                n.set(e[i], a);
                a += e[i].length;
              }
              return n;
            }
            function replaceChild(e, r, t) {
              return join([e.subarray(r.start, r.tagEnd), encodeLength(t.length), t]);
            }
            function varintIsTrue(e, r) {
              for (var t = r.tagEnd; t < r.end; t++) {
                if ((e[t] & 127) !== 0) return true;
              }
              return false;
            }
            function enableNestedBoolean(e, r) {
              var t = parse(e, { fields: 0 });
              var n = encodeField(r, 2, new Uint8Array([8, 1]));
              var a = [],
                i = false,
                o = false;
              for (var s = 0; s < t.length; s++) {
                var u = t[s];
                if (u.no !== r) {
                  a.push(e.subarray(u.start, u.end));
                  continue;
                }
                if (u.wire !== 2) fail("background-schema-mismatch");
                i = true;
                var l = e.subarray(u.payloadStart, u.end);
                var f = parse(l, { fields: 0 });
                var d = [],
                  c = false;
                for (var p = 0; p < f.length; p++) {
                  var v = f[p];
                  if (v.no === 1) {
                    if (v.wire !== 0) fail("background-schema-mismatch");
                    if (varintIsTrue(l, v)) c = true;
                    continue;
                  }
                  d.push(l.subarray(v.start, v.end));
                }
                d.push(new Uint8Array([8, 1]));
                var g = join(d);
                a.push(encodeField(r, 2, g));
                if (
                  !c ||
                  f.filter(function (e) {
                    return e.no === 1;
                  }).length !== 1
                )
                  o = true;
              }
              if (!i) {
                a.push(n);
                o = true;
              }
              return { body: o ? join(a) : e, changed: o };
            }
            function enableBackground(e, r) {
              var t = [];
              for (var n = 0; n < r.length; n++) {
                if (r[n].no !== 4) continue;
                if (r[n].wire !== 0) fail("background-schema-mismatch");
                t.push(n);
              }
              var a = new Uint8Array([32, 1]);
              var i = !(t.length === 1 && varintIsTrue(e, r[t[0]]));
              var o = [];
              for (var s = 0; s < r.length; s++) {
                if (r[s].no === 4) {
                  if (s === t[0]) o.push(a);
                } else {
                  o.push(e.subarray(r[s].start, r[s].end));
                }
              }
              if (!t.length) o.push(a);
              var u = i ? join(o) : e;
              var l = parse(u, { fields: 0 });
              var f = false,
                d = false,
                c = [];
              for (var p = 0; p < l.length; p++) {
                var v = l[p];
                if (v.no !== 11) {
                  c.push(u.subarray(v.start, v.end));
                  continue;
                }
                if (v.wire !== 2) fail("background-schema-mismatch");
                f = true;
                var g = enableNestedBoolean(u.subarray(v.payloadStart, v.end), 64657230);
                d = d || g.changed;
                c.push(g.changed ? encodeField(11, 2, g.body) : u.subarray(v.start, v.end));
              }
              if (!f) {
                c.push(encodeField(11, 2, encodeField(64657230, 2, new Uint8Array([8, 1]))));
                d = true;
              }
              return { body: i || d ? join(c) : e, background: i || d ? 1 : 0 };
            }
            function cleanTracking(e, r) {
              var t = parse(e, r),
                n = [],
                a = 0;
              for (var i = 0; i < t.length; i++) {
                var o = t[i];
                if (o.no === 18) {
                  if (o.wire !== 2) fail("tracking-schema-mismatch");
                  a++;
                } else n.push(e.subarray(o.start, o.end));
              }
              return { body: a ? join(n) : e, removed: a };
            }
            function cleanPlayer(e, r) {
              var t = parse(e, r);
              var n = [];
              for (var a = 0; a < t.length && n.length < 24; a++) n.push(t[a].no + "/" + t[a].wire);
              var i = n.join(",") + (t.length > 24 ? ",more" : "");
              var o = false;
              var s = [],
                u = [];
              for (var f = 0; f < t.length; f++) {
                var d = t[f];
                if (d.no === 2) {
                  if (d.wire !== 2) fail("player-schema-mismatch");
                  var c = parse(e.subarray(d.payloadStart, d.end), r);
                  for (var p = 0; p < c.length; p++) {
                    if (c[p].no === 1 && c[p].wire !== 0) fail("status-schema-mismatch");
                  }
                  if (l) s[f] = enableBackground(e.subarray(d.payloadStart, d.end), c);
                  o = true;
                }
                if ((d.no === 7 || d.no === 68) && d.wire !== 2) fail("ad-schema-mismatch");
                if (d.no === 9) {
                  if (d.wire !== 2) fail("tracking-schema-mismatch");
                  u[f] = cleanTracking(e.subarray(d.payloadStart, d.end), r);
                }
              }
              if (!o) return { body: e, removed: 0, tracking: 0, background: 0, fieldSummary: i };
              var v = [];
              var g = 0;
              var h = 0;
              var y = 0;
              for (var m = 0; m < t.length; m++) {
                var b = t[m];
                if (b.no === 7 || b.no === 68) g++;
                else if (u[m] && u[m].removed) {
                  v.push(replaceChild(e, b, u[m].body));
                  g += u[m].removed;
                  h += u[m].removed;
                } else if (s[m] && s[m].background) {
                  v.push(replaceChild(e, b, s[m].body));
                  y += s[m].background;
                } else v.push(e.subarray(b.start, b.end));
              }
              return { body: g || y ? join(v) : e, removed: g, tracking: h, background: y, fieldSummary: i };
            }
            function cleanWatch(e, r, t) {
              var n = parse(e, r);
              var a = t === 0 ? 1 : 2;
              var i = [];
              var o = 0;
              var s = 0;
              var u = 0;
              for (var l = 0; l < n.length; l++) {
                var f = n[l];
                if (f.no !== a) {
                  i.push(e.subarray(f.start, f.end));
                  continue;
                }
                if (f.wire !== 2) fail("watch-schema-mismatch");
                var d = e.subarray(f.payloadStart, f.end);
                var c = t === 0 ? cleanWatch(d, r, 1) : cleanPlayer(d, r);
                o += c.removed;
                s += c.tracking || 0;
                u += c.background;
                i.push(c.removed || c.background ? replaceChild(e, f, c.body) : e.subarray(f.start, f.end));
              }
              return { body: o || u ? join(i) : e, removed: o, tracking: s, background: u };
            }
            function cleanJSON(e) {
              var r = JSON.parse(e);
              if (!r || typeof r !== "object") return { body: e, removed: 0, tracking: 0, background: 0 };
              var t = [{ value: r, depth: 0, player: f === "player", backgroundTarget: f === "player" }];
              var n = 0;
              var a = 0;
              var i = 0;
              var o = 0;
              function enqueue(e, r, a, i) {
                if (n + t.length >= c || r > 64) fail("json-limit");
                t.push({ value: e, depth: r, player: a, backgroundTarget: i });
              }
              while (t.length) {
                var s = t.pop();
                var u = s.value;
                if (++n > c || s.depth > 64) fail("json-limit");
                if (Array.isArray(u)) {
                  for (var d = 0; d < u.length; d++) {
                    if (u[d] && typeof u[d] === "object") {
                      enqueue(u[d], s.depth + 1, s.player, s.backgroundTarget);
                    }
                  }
                  continue;
                }
                var p =
                  s.player ||
                  Object.prototype.hasOwnProperty.call(u, "playabilityStatus") ||
                  Object.prototype.hasOwnProperty.call(u, "streamingData");
                if (p) {
                  var v = ["adPlacements", "adSlots", "playerAds", "adBreakHeartbeatParams", "adParams"];
                  for (var g = 0; g < v.length; g++) {
                    if (Object.prototype.hasOwnProperty.call(u, v[g])) {
                      delete u[v[g]];
                      a++;
                    }
                  }
                  if (
                    u.playbackTracking &&
                    typeof u.playbackTracking === "object" &&
                    Object.prototype.hasOwnProperty.call(u.playbackTracking, "pageadViewthroughconversion")
                  ) {
                    delete u.playbackTracking.pageadViewthroughconversion;
                    a++;
                    i++;
                  }
                  if (
                    u.playerConfig &&
                    typeof u.playerConfig === "object" &&
                    !Array.isArray(u.playerConfig)
                  ) {
                    var h = ["adPlacementConfig", "adSignalsConfig"];
                    for (var y = 0; y < h.length; y++) {
                      if (Object.prototype.hasOwnProperty.call(u.playerConfig, h[y])) {
                        delete u.playerConfig[h[y]];
                        a++;
                      }
                    }
                  }
                }
                if (
                  l &&
                  s.backgroundTarget &&
                  u.playabilityStatus &&
                  typeof u.playabilityStatus === "object" &&
                  !Array.isArray(u.playabilityStatus)
                ) {
                  var m = false;
                  if (u.playabilityStatus.playableInBackground !== true) {
                    u.playabilityStatus.playableInBackground = true;
                    m = true;
                  }
                  var b = u.playabilityStatus.backgroundPlayerRender;
                  if (!b || !b.backgroundAbility || b.backgroundAbility.active !== true) {
                    u.playabilityStatus.backgroundPlayerRender = { backgroundAbility: { active: true } };
                    m = true;
                  }
                  if (m) o++;
                }
                var w = Object.keys(u);
                for (var S = 0; S < w.length; S++) {
                  var k = w[S];
                  var x = u[k];
                  if (x && typeof x === "object") {
                    var _ = k === "playerResponse" || k === "player";
                    enqueue(x, s.depth + 1, _, _);
                  }
                }
              }
              return { body: a || o ? JSON.stringify(r) : e, removed: a, tracking: i, background: o };
            }
            function run() {
              var t = p.exec(typeof e !== "undefined" ? e.url || "" : "");
              if (!t || typeof r === "undefined") return {};
              f = t[1].toLowerCase();
              var n = r.status;
              if (n !== undefined && Number(n) !== 200) {
                log("pass: non-200");
                return {};
              }
              var a = header(r.headers, "content-type").split(";")[0].trim();
              if (a === "application/vnd.yt-ump") {
                log("pass: UMP unsupported");
                return {};
              }
              var i = r.body;
              var o = bytesOf(i);
              if (typeof i !== "string" && !o) {
                log("pass: body unavailable");
                return {};
              }
              if ((o ? o.length : i.length) > d) {
                log("pass: size-limit");
                return {};
              }
              if (!(o ? o.length : i.length)) {
                log("pass: empty");
                return {};
              }
              if (o && o[0] === 31 && o[1] === 139) {
                log("pass: compressed body");
                return {};
              }
              var s = /^(?:application\/(?:json|[\w.+-]+\+json)|text\/json)$/.test(a);
              var u;
              if (typeof i === "string" || s) {
                var l = i;
                if (o) {
                  if (typeof TextDecoder !== "function") {
                    log("pass: no UTF-8 decoder");
                    return {};
                  }
                  l = new TextDecoder("utf-8", { fatal: true }).decode(o);
                }
                u = cleanJSON(l);
                if ((u.removed || u.background) && o) {
                  if (typeof TextEncoder !== "function") {
                    log("pass: no UTF-8 encoder");
                    return {};
                  }
                  u.body = new TextEncoder().encode(u.body);
                }
              } else {
                if (
                  a &&
                  !/^(?:application\/(?:x-protobuf|protobuf|vnd\.google\.protobuf|octet-stream))$/.test(a)
                ) {
                  log("pass: unsupported content type");
                  return {};
                }
                var c = { fields: 0 };
                u = f === "player" ? cleanPlayer(o, c) : cleanWatch(o, c, 0);
              }
              log(
                (u.removed || u.background ? "changed" : "pass") +
                  ": removed=" +
                  u.removed +
                  " tracking_removed=" +
                  (u.tracking || 0) +
                  " background_modified=" +
                  u.background +
                  " format=" +
                  (typeof i === "string" || s ? "json" : "protobuf") +
                  (u.fieldSummary ? " player_fields=" + u.fieldSummary : ""),
              );
              return u.removed || u.background ? { body: u.body } : {};
            }
            var y = {};
            try {
              y = run();
            } catch (e) {
              devFailure(e);
              log("pass: " + (e.ytNoAdsCode || "parse/schema check failed"));
            }
            if (typeof e !== "undefined" && typeof r !== "undefined" && p.test(e.url || ""))
              devCapture("YouTubePlayback", "response", f, i, y);
            if ((s.sponsorblock_enabled === true || s.sponsorblock_enabled === "true") &&
                /\/get_watch(?:\?|$)/i.test(String(e && e.url || ""))) {
              return ytSponsorBlock1327(y, a);
            }
            a(y);
          })();
        } else if (o && /\/youtubei\/v1\/reel\/reel_watch_sequence(?:\?[^#]*)?$/i.test(i)) {
          (function () {
            "use strict";
            var i = "1.0.0";
            var o = 3e4;
            var s = typeof t === "object" && t ? t : {};
            s.log_level = String(s.log_level || "info").toLowerCase();
            if (typeof s.capture_raw === "undefined") s.capture_raw = s.log_enabled;
            var u = s.script_debug === true || s.script_debug === "true";
            var l = s.remove_shorts_ads !== false && s.remove_shorts_ads !== "false";
            var f = "unknown";
            var d = 2 * 1024 * 1024;
            var c = 2e4;
            var p =
              /^https:\/\/(?:youtubei(?:-att)?\.googleapis\.com|(?:www\.|m\.|music\.)?youtube\.com)\/youtubei\/v1\/reel\/reel_watch_sequence(?:\?[^#]*)?$/i;
            var v = [];
            var g = null;
            function devFailure(e) {
              if (!devFlag(s.capture_raw)) return;
              try {
                g = {
                  name: String(e.name || "Error"),
                  message: String(e.message || ""),
                  stack: typeof e.stack === "string" ? e.stack : null,
                  code: e.ytNoAdsCode || null,
                };
              } catch (e) {}
            }
            var h = Date.now();
            function devFlag(e) {
              return e === true || e === "true";
            }
            function devConfig() {
              if (!devFlag(s.log_enabled) || typeof n === "undefined") return null;
              var e = n.read("ytads.logger.config.v1");
              var r = e && e.length <= 2048 ? JSON.parse(e) : null;
              return r &&
                r.enabled === true &&
                typeof r.session === "string" &&
                /^[a-z0-9-]{1,80}$/.test(r.session)
                ? r
                : null;
            }
            function devUTF8Size(e) {
              var r = 0;
              for (var t = 0; t < e.length; t++) {
                var n = e.charCodeAt(t);
                if (n < 128) r++;
                else if (n < 2048) r += 2;
                else if (
                  n >= 55296 &&
                  n <= 56319 &&
                  t + 1 < e.length &&
                  e.charCodeAt(t + 1) >= 56320 &&
                  e.charCodeAt(t + 1) <= 57343
                ) {
                  r += 4;
                  t++;
                } else r += 3;
              }
              return r;
            }
            function devBase64(e) {
              var r = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";
              var t = [],
                n = "";
              for (var a = 0; a < e.length; a += 3) {
                var i = e[a],
                  o = a + 1 < e.length ? e[a + 1] : 0,
                  s = a + 2 < e.length ? e[a + 2] : 0;
                n +=
                  r[i >> 2] +
                  r[((i & 3) << 4) | (o >> 4)] +
                  (a + 1 < e.length ? r[((o & 15) << 2) | (s >> 6)] : "=") +
                  (a + 2 < e.length ? r[s & 63] : "=");
                if (n.length >= 32768) {
                  t.push(n);
                  n = "";
                }
              }
              t.push(n);
              return t.join("");
            }
            function devBody(e) {
              if (e === undefined || e === null)
                return { available: false, reason: "not-provided-by-runtime" };
              if (typeof e === "string") {
                var r = devUTF8Size(e);
                if (r > 8388608) throw new Error("capture-body-limit");
                return { available: true, encoding: "utf8-text", bytes: r, data: e };
              }
              var t;
              if (e instanceof Uint8Array) t = e;
              else if (e instanceof ArrayBuffer) t = new Uint8Array(e);
              else if (ArrayBuffer.isView(e)) t = new Uint8Array(e.buffer, e.byteOffset, e.byteLength);
              else return { available: false, reason: "unsupported-runtime-body-type" };
              if (t.length > 8388608) throw new Error("capture-body-limit");
              return { available: true, encoding: "base64", bytes: t.length, data: devBase64(t) };
            }
            function devHalt(e, r) {
              if (e) {
                var t = JSON.parse(n.read("ytads.logger.config.v1") || "null");
                if (!t || !t.enabled || t.session !== e.session) return;
                e.enabled = false;
                e.haltReason = r;
                e.haltedAt = new Date().toISOString();
                n.write(JSON.stringify(e), "ytads.logger.config.v1");
              }
              if (typeof console !== "undefined") console.log("[YouTubeLogger] recording-stopped: " + r);
            }
            function devAppend(e, r) {
              var t = [],
                a = null;
              try {
                a = devConfig();
                if (!a) return false;
                if (!ytDiagnosticShouldRecord(e, r, s.log_level)) return true;
                ytDiagnosticPurgeLegacy();
                var i = n.read("ytads.logger.entries.v2");
                if (i && devUTF8Size(i) > 131072) throw new Error("log-index-invalid");
                var o = i ? JSON.parse(i) : null;
                var u =
                  o && o.session === a.session && Array.isArray(o.entries)
                    ? o
                    : { session: a.session, entries: [], captureBytes: 0 };
                if (u.entries.length >= 600) {
                  devHalt(a, "entry-limit");
                  return false;
                }
                var l = r ? JSON.stringify(ytDiagnosticSanitize(r)) : null;
                if (l && l.length > 33554432) {
                  devHalt(a, "capture-event-limit");
                  return false;
                }
                var f = u.captureBytes || 0;
                var d =
                  [16, 32, 64].indexOf(Number(s.capture_budget)) >= 0
                    ? Number(s.capture_budget) * 1048576
                    : 33554432;
                var c = l ? devUTF8Size(l) : 0;
                if (f + c > d) {
                  devHalt(a, "capture-budget-limit");
                  return false;
                }
                var p = [];
                if (l) {
                  for (var v = 0; v < l.length; ) {
                    var g = Math.min(v + 131072, l.length);
                    if (
                      g < l.length &&
                      l.charCodeAt(g - 1) >= 55296 &&
                      l.charCodeAt(g - 1) <= 56319 &&
                      l.charCodeAt(g) >= 56320 &&
                      l.charCodeAt(g) <= 57343
                    )
                      g--;
                    p.push(l.slice(v, g));
                    v = g;
                  }
                  if (p.length > 256) {
                    devHalt(a, "capture-event-limit");
                    return false;
                  }
                  var h = "ytads.capture." + a.session + "." + r.id + ".";
                  e.captureRef = {
                    prefix: h,
                    chunks: p.length,
                    chars: l.length,
                    storedBytes: c,
                    checksum: devChecksum(l),
                  };
                }
                var y = { session: a.session, entries: u.entries.concat([e]), captureBytes: f + c };
                var m = JSON.stringify(y);
                if (devUTF8Size(m) > 131072) {
                  devHalt(a, "log-index-limit");
                  return false;
                }
                if (l) {
                  for (var b = 0; b < e.captureRef.chunks; b++) {
                    var w = e.captureRef.prefix + b;
                    if (n.write(p[b], w) !== true) throw new Error("capture-write-failed");
                    t.push(w);
                  }
                }
                if (ytDiagnosticCommitEntry(y, d) !== true) throw new Error("log-index-write-failed");
                return true;
              } catch (e) {
                t.forEach(function (e) {
                  try {
                    n.write(undefined, e);
                  } catch (e) {}
                });
                try {
                  devHalt(a, "storage-or-serialization-failed");
                } catch (e) {}
                return false;
              }
            }
            function devChecksum(e) {
              var r = 2166136261;
              for (var t = 0; t < e.length; t++) {
                r ^= e.charCodeAt(t);
                r = Math.imul(r, 16777619);
              }
              return "fnv1a32-utf16:" + ("00000000" + (r >>> 0).toString(16)).slice(-8);
            }
            function devCorrelation(e, r) {
              return devChecksum(e + " " + r);
            }
            function devCapture(t, n, a, i, o) {
              if (!devFlag(s.capture_raw)) return;
              var u = null;
              try {
                u = devConfig();
                if (!u || typeof e === "undefined") return;
                var f = new Date().toISOString();
                var d = Date.now().toString(36) + "-" + Math.random().toString(36).slice(2, 14);
                var c = {
                  url: e.url,
                  method: e.method || "GET",
                  headers: e.headers || {},
                  h2_trailers: e.h2_trailers || {},
                  body: devBody(e.body),
                };
                var p = {
                  schema: 1,
                  id: d,
                  time: f,
                  source: t,
                  version: i,
                  phase: n,
                  endpoint: a,
                  runtime: typeof $loon === "string" ? $loon : null,
                  correlation: { urlMethodHash: devCorrelation(c.method, c.url), exactPairing: false },
                  request: c,
                  processing: {
                    exception: g,
                    executionScript: n === "request" ? "YouTubeLogger" : t,
                    elapsedMs: Date.now() - h,
                    messages: v.slice(),
                    arguments: { remove_shorts_ads: l, log_level: s.log_level || "info" },
                  },
                };
                if (n === "response" && typeof r !== "undefined") {
                  p.responseBefore = {
                    status: r.status,
                    headers: r.headers || {},
                    h2_trailers: r.h2_trailers || {},
                    body: devBody(r.body),
                  };
                  var y = o && Object.prototype.hasOwnProperty.call(o, "body");
                  p.responseAfter = {
                    changed: !!y,
                    status: o && o.status !== undefined ? o.status : r.status,
                    headerOverrides: (o && o.headers) || null,
                    transportHeadersRecomputedByLoon: true,
                    body: y ? devBody(o.body) : { reference: "responseBefore.body" },
                  };
                }
                devAppend(
                  {
                    source: t,
                    version: i,
                    endpoint: a,
                    level: "debug",
                    time: f,
                    phase: n,
                    message:
                      "development capture: " +
                      n +
                      (p.responseAfter ? " changed=" + p.responseAfter.changed : ""),
                  },
                  p,
                );
              } catch (e) {
                try {
                  devHalt(
                    u,
                    e.message === "capture-body-limit"
                      ? "capture-body-limit"
                      : "capture-serialization-failed",
                  );
                } catch (e) {}
              }
            }
            function saveLog(e) {
              v.push(e);
              if (devFlag(s.capture_raw)) return;
              var r = { debug: 0, info: 1, warn: 2, error: 3 };
              var t =
                e.indexOf("changed:") === 0
                  ? "info"
                  : e === "pass: parse/schema check failed"
                    ? "error"
                    : /^(pass: (removed=|mode=|non-UMP))/.test(e)
                      ? "debug"
                      : "warn";
              var n = Object.prototype.hasOwnProperty.call(r, s.log_level) ? s.log_level : "info";
              if (n === "info" || r[t] >= r[n])
                devAppend(
                  {
                    source: "YouTubePlayback",
                    level: t,
                    time: new Date().toISOString(),
                    version: i,
                    endpoint: f,
                    message: e,
                  },
                  null,
                );
            }
            function log(e) {
              saveLog(e);
              if (u && typeof console !== "undefined") {
                console.log("[YouTubePlayback " + i + "] " + f + " " + e);
              }
            }
            function fail(e) {
              var r = new Error(e);
              r.ytNoAdsCode = e;
              throw r;
            }
            function header(e, r) {
              var t = Object.keys(e || {});
              for (var n = 0; n < t.length; n++) {
                if (t[n].toLowerCase() === r) return String(e[t[n]]).toLowerCase();
              }
              return "";
            }
            function bytesOf(e) {
              if (e instanceof Uint8Array) return e;
              if (e instanceof ArrayBuffer) return new Uint8Array(e);
              if (ArrayBuffer.isView(e)) {
                return new Uint8Array(e.buffer, e.byteOffset, e.byteLength);
              }
              return null;
            }
            function read32(e, r) {
              var t = 0;
              var n = 1;
              for (var a = 0; a < 5; a++) {
                if (r.pos >= e.length) fail("truncated-varint");
                var i = e[r.pos++];
                if (a === 4 && i > 15) fail("uint32-overflow");
                t += (i & 127) * n;
                if (!(i & 128)) return t;
                n *= 128;
              }
              fail("invalid-varint");
            }
            function skip64(e, r) {
              for (var t = 0; t < 10; t++) {
                if (r.pos >= e.length) fail("truncated-varint");
                var n = e[r.pos++];
                if (t === 9 && n > 1) fail("uint64-overflow");
                if (!(n & 128)) return;
              }
              fail("invalid-varint");
            }
            function parse(e, r) {
              var t = { pos: 0 };
              var n = [];
              while (t.pos < e.length) {
                if (++r.fields > o) fail("field-limit");
                var a = t.pos;
                var i = read32(e, t);
                var s = Math.floor(i / 8);
                var u = i % 8;
                if (s < 1 || s > 536870911) fail("invalid-tag");
                var l = t.pos;
                var f = t.pos;
                if (u === 0) skip64(e, t);
                else if (u === 1) t.pos += 8;
                else if (u === 2) {
                  var d = read32(e, t);
                  f = t.pos;
                  if (d > e.length - t.pos) fail("truncated-field");
                  t.pos += d;
                } else if (u === 5) t.pos += 4;
                else fail("unsupported-wire-type");
                if (t.pos > e.length) fail("truncated-field");
                n.push({ no: s, wire: u, start: a, tagEnd: l, payloadStart: f, end: t.pos });
              }
              return n;
            }
            function encodeLength(e) {
              var r = [];
              do {
                var t = e % 128;
                e = Math.floor(e / 128);
                r.push(t + (e ? 128 : 0));
              } while (e);
              return new Uint8Array(r);
            }
            function encodeField(e, r, t) {
              return join([encodeLength(e * 8 + r), r === 2 ? encodeLength(t.length) : new Uint8Array(0), t]);
            }
            function join(e) {
              var r = 0;
              for (var t = 0; t < e.length; t++) r += e[t].length;
              var n = new Uint8Array(r);
              var a = 0;
              for (var i = 0; i < e.length; i++) {
                n.set(e[i], a);
                a += e[i].length;
              }
              return n;
            }
            function replaceChild(e, r, t) {
              return join([e.subarray(r.start, r.tagEnd), encodeLength(t.length), t]);
            }
            function varintIsTrue(e, r) {
              for (var t = r.tagEnd; t < r.end; t++) {
                if ((e[t] & 127) !== 0) return true;
              }
              return false;
            }
            function oneMessage(e, r, t) {
              var n = parse(e, t),
                a = [];
              for (var i = 0; i < n.length; i++) if (n[i].no === r) a.push(n[i]);
              if (a.length !== 1 || a[0].wire !== 2) return null;
              return e.subarray(a[0].payloadStart, a[0].end);
            }
            function protobufAdEntry(e, r) {
              var t = oneMessage(e, 1, r);
              if (!t) return false;
              var n = oneMessage(t, 139608561, r);
              if (!n) return false;
              var a = oneMessage(n, 16, r);
              if (!a) return false;
              var i = parse(a, r),
                o = false;
              for (var s = 0; s < i.length; s++) {
                if (i[s].no !== 1) continue;
                if (i[s].wire !== 0) fail("shorts-ad-schema-mismatch");
                if (varintIsTrue(a, i[s])) o = true;
              }
              return o;
            }
            function cleanProto(e, r) {
              var t = parse(e, r),
                n = [],
                a = 0,
                i = 0;
              for (var o = 0; o < t.length; o++) {
                var s = t[o];
                if (s.no !== 2) {
                  n.push(e.subarray(s.start, s.end));
                  continue;
                }
                i++;
                if (s.wire !== 2) fail("shorts-entry-schema-mismatch");
                if (protobufAdEntry(e.subarray(s.payloadStart, s.end), r)) a++;
                else n.push(e.subarray(s.start, s.end));
              }
              return { body: a ? join(n) : e, removed: a, entries: i };
            }
            function object(e) {
              return !!e && typeof e === "object" && !Array.isArray(e);
            }
            function jsonAdEntry(e) {
              var r = e && e.command && e.command.reelWatchEndpoint;
              return object(r) && object(r.adClientParams) && r.adClientParams.isAd === true;
            }
            function cleanJSON(e) {
              var r = JSON.parse(e),
                t = [r],
                n = 0,
                a = 0,
                i = 0;
              while (t.length) {
                var o = t.pop();
                if (!o || typeof o !== "object") continue;
                if (++n > c) fail("json-limit");
                if (Array.isArray(o)) {
                  for (var s = 0; s < o.length; s++) t.push(o[s]);
                  continue;
                }
                var u = Object.keys(o);
                for (var l = 0; l < u.length; l++) {
                  var f = u[l],
                    d = o[f];
                  if (f === "entries" && Array.isArray(d)) {
                    i += d.length;
                    o[f] = d.filter(function (e) {
                      if (jsonAdEntry(e)) {
                        a++;
                        return false;
                      }
                      return true;
                    });
                    d = o[f];
                  }
                  if (d && typeof d === "object") t.push(d);
                }
              }
              return { body: a ? JSON.stringify(r) : e, removed: a, entries: i };
            }
            function run() {
              var t = p.exec(typeof e !== "undefined" ? e.url || "" : "");
              if (!t || typeof r === "undefined" || !l) return {};
              f = "reel_watch_sequence";
              if (r.status !== undefined && Number(r.status) !== 200) {
                log("pass: non-200");
                return {};
              }
              var n = header(r.headers, "content-type").split(";")[0].trim();
              var a = r.body,
                i = bytesOf(a);
              if (typeof a !== "string" && !i) {
                log("pass: body unavailable");
                return {};
              }
              if ((i ? i.length : a.length) > d) {
                log("pass: size-limit");
                return {};
              }
              if (!(i ? i.length : a.length)) {
                log("pass: empty");
                return {};
              }
              if (i && i[0] === 31 && i[1] === 139) {
                log("pass: compressed body");
                return {};
              }
              var o = /^(?:application\/(?:json|[\w.+-]+\+json)|text\/json)$/.test(n),
                s;
              if (typeof a === "string" || o) {
                var u = a;
                if (i) {
                  if (typeof TextDecoder !== "function") {
                    log("pass: no UTF-8 decoder");
                    return {};
                  }
                  u = new TextDecoder("utf-8", { fatal: true }).decode(i);
                }
                s = cleanJSON(u);
                if (s.removed && i) {
                  if (typeof TextEncoder !== "function") {
                    log("pass: no UTF-8 encoder");
                    return {};
                  }
                  s.body = new TextEncoder().encode(s.body);
                }
              } else {
                if (
                  !i ||
                  !/^(?:application\/(?:x-protobuf|protobuf|vnd\.google\.protobuf|octet-stream))$/.test(n)
                ) {
                  log("pass: unsupported content type");
                  return {};
                }
                s = cleanProto(i, { fields: 0 });
              }
              log(
                (s.removed ? "changed" : "pass") +
                  ": removed=" +
                  s.removed +
                  " entries=" +
                  s.entries +
                  " format=" +
                  (typeof a === "string" || o ? "json" : "protobuf") +
                  (s.fieldSummary ? " player_fields=" + s.fieldSummary : ""),
              );
              return s.removed ? { body: s.body } : {};
            }
            var y = {};
            try {
              y = run();
            } catch (e) {
              devFailure(e);
              log("pass: " + (e.ytNoAdsCode || "parse/schema check failed"));
            }
            if (typeof e !== "undefined" && typeof r !== "undefined" && p.test(e.url || ""))
              devCapture("YouTubePlayback", "response", f, i, y);
            a(y);
          })();
        } else {
          a({});
        }
      })();
    }, e);
  },
  // Config handler: caches the Onesie config from config/log_event responses.
  YouTubeConfig: function YouTubeConfig(e, r) {
    return ytRuntimeInvoke(function (e, r, t, n, a) {
      var i = Date.now();
      var o = null;
      try {
        var s = typeof $script !== "undefined" && $script ? $script.startTime : null;
        var u = s && typeof s.getTime === "function" ? s.getTime() : null;
        if (typeof u === "number" && Number.isFinite(u) && u >= 0 && u <= i) o = u;
      } catch (e) {}
      function ytDiagnosticStampTiming(e) {
        var r = Date.now(),
          t = e.timing && typeof e.timing === "object" && !Array.isArray(e.timing) ? e.timing : {};
        var n = r - i;
        if (Number.isFinite(n) && n >= 0 && n <= 6e5) t.jsBeforeIndexCommitMs = n;
        if (o !== null) {
          var a = r - o;
          if (Number.isFinite(a) && a >= 0 && a <= 6e5) t.runtimeBeforeIndexCommitMs = a;
        }
        if (Object.keys(t).length) e.timing = t;
      }
      function ytDiagnosticShouldRecord(e, r, t) {
        var n = r && r.processing;
        var a =
          e.level === "error" ||
          !!(
            r &&
            r.responseBefore &&
            Number(r.responseBefore.status) >= 400 &&
            Number(r.responseBefore.status) <= 599
          ) ||
          !!(n && n.exception) ||
          /inner=(?:authentication_failed|compression_failed|invalid_config_key|protocol_cleanup_failed)/.test(
            e.message,
          );
        if (a) e.level = "error";
        if (t === "error") return a;
        if (t === "warn") return a || e.level === "warn";
        if (t !== "debug" && e.level === "debug") e.level = "info";
        return true;
      }
      function ytDiagnosticCommitEntry(e, r) {
        var t = "ytads.logger.config.v1",
          a = "ytads.logger.entries.v2";
        var i = JSON.parse(n.read(t) || "null");
        if (!i || !i.enabled || i.session !== e.session) throw Error("log-session-inactive");
        var o = n.read(a);
        if (o && o.length > 131072) throw Error("log-index-invalid");
        var s = o ? JSON.parse(o) : null;
        var u =
          s && s.session === e.session && Array.isArray(s.entries)
            ? s
            : { session: e.session, entries: [], captureBytes: 0 };
        var l = e.entries[e.entries.length - 1];
        var f = l.captureRef ? l.captureRef.storedBytes : 0;
        var d = Number(u.captureBytes || 0);
        if (!Number.isFinite(d) || d < 0 || !Number.isFinite(f) || f < 0) throw Error("log-index-invalid");
        var c = u.entries.length >= 600 ? "entry-limit" : d + f > r ? "capture-budget-limit" : null;
        ytDiagnosticStampTiming(l);
        var p = JSON.stringify({ session: e.session, entries: u.entries.concat([l]), captureBytes: d + f });
        if (!c && unescape(encodeURIComponent(p)).length > 131072) c = "log-index-limit";
        if (c) {
          i.enabled = false;
          i.haltReason = c;
          i.haltedAt = new Date().toISOString();
          if (n.write(JSON.stringify(i), t) !== true) throw Error("log-stop-write-failed");
          throw Error(c);
        }
        if (n.write(p, a) !== true) throw Error("log-index-write-failed");
        return true;
      }
      function ytDiagnosticPurgeLegacy() {
        if (typeof n === "undefined") return;
        var e = "ytads.logger.privacy.v1";
        if (n.read(e) === "structure-only-v1") return;
        var r = n.read("ytads.logger.entries.v2"),
          t = r ? JSON.parse(r) : null;
        if (t && Array.isArray(t.entries)) {
          for (var a = 0; a < t.entries.length; a++) {
            var i = t.entries[a],
              o = i && i.captureRef;
            if (!o) continue;
            if (
              typeof o.prefix !== "string" ||
              !/^ytads\.capture\.[a-z0-9-]+\.[a-z0-9-]+\.$/.test(o.prefix) ||
              !Number.isInteger(o.chunks) ||
              o.chunks < 1 ||
              o.chunks > 256
            )
              throw Error("privacy-invalid-reference");
            for (var s = 0; s < o.chunks; s++)
              if (n.write(undefined, o.prefix + s) !== true) throw Error("privacy-delete-failed");
            delete i.captureRef;
            i.message = "legacy capture removed for privacy";
          }
          t.captureBytes = 0;
          if (n.write(JSON.stringify(t), "ytads.logger.entries.v2") !== true)
            throw Error("privacy-index-failed");
        }
        if (n.write("structure-only-v1", e) !== true) throw Error("privacy-marker-failed");
      }
      function ytDiagnosticSanitize(e) {
        if (!e) return e;
        var r =
          /(?:[a-z_]+\.eml-fe\|[0-9a-f]{1,16}|skip_ad_on_block|googleadservices\.com\/pagead\/|youtube\.com\/pagead\/|yt-ads-web-view-id|FEwhat_to_watch|FEsubscriptions|FEshorts)/g;
        function labels(e) {
          return (String(e).match(r) || []).map(function (e) {
            return e.replace(/\|[0-9a-f]{1,16}$/, "|0000000000000000");
          });
        }
        function url(e) {
          var r = /^(https?:\/\/[^/?#]+)(\/[^?#]*)?/.exec(String(e || ""));
          return r ? r[1] + (r[2] || "/") : "[removed]";
        }
        function headers(e) {
          var r = {};
          Object.keys(e || {}).forEach(function (t) {
            var n = String(e[t]);
            if (
              (/^(content-type|content-length|content-encoding|accept-encoding)$/i.test(t) &&
                /^[a-z0-9\s/.,;+_=\-]{0,160}$/i.test(n)) ||
              (/^transfer-encoding$/i.test(t) &&
                /^(?:chunked|gzip|deflate|br|identity)(?:,\s*(?:chunked|gzip|deflate|br|identity))*$/i.test(
                  n,
                )) ||
              (/^accept-ranges$/i.test(t) && /^(?:bytes|none)$/i.test(n)) ||
              (/^content-range$/i.test(t) && /^bytes (?:\d+-\d+|\*)\/(?:\d+|\*)$/.test(n))
            )
              r[t] = n;
          });
          return r;
        }
        function decode(e) {
          var r = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/",
            t = [],
            n = 0,
            a = 0;
          for (var i = 0; i < e.length && e[i] !== "="; i++) {
            var o = r.indexOf(e[i]);
            if (o < 0) throw Error("base64");
            n = (n << 6) | o;
            a += 6;
            if (a >= 8) {
              a -= 8;
              t.push((n >>> a) & 255);
            }
          }
          return new Uint8Array(t);
        }
        var t = 0;
        function proto(e, r) {
          if (r > 32 || t > 3e4) return { bytes: e.length, omitted: true };
          var n = 0,
            a = [];
          function integer() {
            var r = 0,
              t = 1;
            for (var a = 0; a < 10 && n < e.length; a++) {
              var i = e[n++];
              r += (i & 127) * t;
              if (i < 128) return r;
              t *= 128;
            }
            throw Error("varint");
          }
          while (n < e.length) {
            if (++t > 3e4) throw Error("limit");
            var i = integer(),
              o = Math.floor(i / 8),
              s = i % 8;
            if (!o) throw Error("tag");
            var u = { field: o, wire: s };
            if (s === 0) {
              var l = integer();
              u.value = l === 0 || l === 1 ? l : "[removed]";
            } else if (s === 1 || s === 5) {
              var f = s === 1 ? 8 : 4;
              n += f;
              u.bytes = f;
            } else if (s === 2) {
              var d = integer();
              if (!Number.isSafeInteger(d) || d < 0 || d > e.length - n) throw Error("length");
              var c = e.subarray(n, n + d);
              n += d;
              u.bytes = d;
              try {
                u.fields = proto(c, r + 1);
              } catch (e) {
                var p = "";
                for (var v = 0; v < c.length; v++)
                  p += c[v] >= 32 && c[v] < 127 ? String.fromCharCode(c[v]) : " ";
                u.markers = labels(p);
              }
            } else throw Error("wire");
            if (n > e.length) throw Error("truncated");
            a.push(u);
          }
          return a;
        }
        function json(e, r) {
          if (r > 32) return "[omitted]";
          if (typeof e === "string") return { chars: e.length, markers: labels(e) };
          if (typeof e === "number") return e === 0 || e === 1 ? e : "[removed]";
          if (Array.isArray(e))
            return e.map(function (e) {
              return json(e, r + 1);
            });
          if (e && typeof e === "object") {
            var t = {};
            Object.keys(e).forEach(function (n) {
              if (
                !/token|cookie|auth|visitor|account|signature|clientkey|encryptkey|trackingparams|clicktracking/i.test(
                  n,
                ) &&
                /^[a-zA-Z_][a-zA-Z0-9_]{0,80}$/.test(n)
              )
                t[n] = json(e[n], r + 1);
            });
            return t;
          }
          return e;
        }
        function body(r, t, n) {
          if (!r || r.reference || !r.available) return r;
          var a = { available: false, reason: "privacy-structure-only", bytes: r.bytes, redacted: true };
          if (!n && /^(config|log_event|initplayback|ump)$/.test(e.endpoint)) return a;
          try {
            var i = r.encoding === "base64" ? decode(r.data) : null;
            if (i) {
              try {
                var o =
                  typeof TextDecoder === "function" && (i[0] === 123 || i[0] === 91)
                    ? new TextDecoder("utf-8", { fatal: true }).decode(i)
                    : null;
                a.structure = o ? json(JSON.parse(o), 0) : proto(i, 0);
              } catch (e) {
                a.structure = { bytes: i.length, omitted: true };
              }
            } else a.structure = json(JSON.parse(r.data), 0);
          } catch (e) {
            a.structure = { omitted: true };
          }
          return a;
        }
        [
          "request",
          "requestAfter",
          "requestInner",
          "requestInnerAfter",
          "responseBefore",
          "responseAfter",
        ].forEach(function (r) {
          var t = e[r];
          if (!t) return;
          var n = {};
          ["status", "method", "synthetic", "changed", "transportHeadersRecomputedByLoon"].forEach(
            function (e) {
              if (t[e] !== undefined) n[e] = t[e];
            },
          );
          if (t.url) n.url = url(t.url);
          if (t.headers) n.headers = headers(t.headers);
          if (t.headerOverrides) n.headerOverrides = headers(t.headerOverrides);
          n.body = body(
            t.body,
            r === "request" || r === "requestAfter",
            r === "requestInner" || r === "requestInnerAfter",
          );
          e[r] = n;
        });
        if (e.processing && e.processing.exception) e.processing.exception = { code: "processing-failed" };
        e.privacy = "structure-only-v1";
        return e;
      }
      (function () {
        "use strict";
        var o = typeof e !== "undefined" ? String(e.url || "") : "";
        var s = typeof r !== "undefined";
        if (/\/youtubei\/v1\/(?:config|log_event)(?:\?[^#]*)?$/i.test(o)) {
          (function () {
            "use strict";
            var o = "1.0.1";
            var s = "YouTubeConfig";
            var u = "ytads.onesie.youtube.v1";
            var l = "ytads.logger.config.v1";
            var f = "ytads.logger.entries.v2";
            var d = 2097152;
            var c = 3e4;
            var p = typeof t === "object" && t ? t : {};
            p.log_level = String(p.log_level || "info").toLowerCase();
            if (typeof p.capture_raw === "undefined") p.capture_raw = p.log_enabled;
            var v = flag(p.script_debug);
            var g =
              /^https:\/\/(?:youtubei(?:-att)?\.googleapis\.com|(?:www\.|m\.)?youtube\.com)\/youtubei\/v1\/(config|log_event)(?:\?[^#]*)?$/i;
            function flag(e) {
              return e === true || e === "true";
            }
            function fail(e) {
              var r = new Error(e);
              r.ytNoAdsCode = e;
              throw r;
            }
            function bytesOf(e) {
              if (e instanceof Uint8Array) return e;
              if (e instanceof ArrayBuffer) return new Uint8Array(e);
              if (ArrayBuffer.isView(e)) return new Uint8Array(e.buffer, e.byteOffset, e.byteLength);
              return null;
            }
            function header(e, r) {
              var t = Object.keys(e || {}),
                n = r.toLowerCase();
              for (var a = 0; a < t.length; a++) if (t[a].toLowerCase() === n) return String(e[t[a]] || "");
              return "";
            }
            function isYouTubeApp() {
              var r = header(typeof e !== "undefined" ? e.headers : {}, "user-agent");
              return /(?:^|\s)com\.google\.ios\.youtube\//i.test(r) && !/youtubemusic/i.test(r);
            }
            function readVarint(e, r) {
              var t = 0,
                n = 1,
                a = 0;
              while (r.pos < e.length && a++ < 10) {
                var i = e[r.pos++];
                t += (i & 127) * n;
                if (!Number.isSafeInteger(t)) fail("unsafe-varint");
                if (i < 128) return t;
                n *= 128;
              }
              fail("invalid-varint");
            }
            function parse(e, r) {
              var t = { pos: 0 },
                n = [];
              while (t.pos < e.length) {
                if (++r.fields > c) fail("field-limit");
                var a = t.pos,
                  i = readVarint(e, t),
                  o = Math.floor(i / 8),
                  s = i & 7;
                if (!o) fail("invalid-tag");
                var u = t.pos,
                  l = t.pos,
                  f = null;
                if (s === 0) {
                  f = readVarint(e, t);
                  l = t.pos;
                } else if (s === 1) {
                  t.pos += 8;
                  l = t.pos;
                } else if (s === 2) {
                  var d = readVarint(e, t);
                  if (!Number.isSafeInteger(d) || d < 0 || d > e.length - t.pos) fail("truncated-field");
                  u = t.pos;
                  t.pos += d;
                  l = t.pos;
                } else if (s === 5) {
                  t.pos += 4;
                  l = t.pos;
                } else fail("unsupported-wire");
                if (t.pos > e.length) fail("truncated-field");
                n.push({ no: o, wire: s, start: a, end: t.pos, dataStart: u, dataEnd: l, value: f });
              }
              return n;
            }
            function only(e, r, t) {
              var n = null;
              for (var a = 0; a < e.length; a++)
                if (e[a].no === r && e[a].wire === t) {
                  if (n) fail("duplicate-schema-field");
                  n = e[a];
                }
              return n;
            }
            function descend(e, r, t) {
              var n = only(parse(e, t), r, 2);
              return n ? e.subarray(n.dataStart, n.dataEnd) : null;
            }
            function base64(e) {
              var r = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/",
                t = "";
              for (var n = 0; n < e.length; n += 3) {
                var a = e[n],
                  i = n + 1 < e.length ? e[n + 1] : 0,
                  o = n + 2 < e.length ? e[n + 2] : 0;
                t +=
                  r[a >> 2] +
                  r[((a & 3) << 4) | (i >> 4)] +
                  (n + 1 < e.length ? r[((i & 15) << 2) | (o >> 6)] : "=") +
                  (n + 2 < e.length ? r[o & 63] : "=");
              }
              return t;
            }
            function extractConfig(e) {
              var r = bytesOf(e);
              if (!r || !r.length || r.length > d) fail("unsupported-body");
              var t = { fields: 0 },
                n = r;
              var a = [1, 16, 7, 138536474, 146311580];
              for (var i = 0; i < a.length; i++) {
                n = descend(n, a[i], t);
                if (!n) return null;
              }
              var o = parse(n, t);
              var s = only(o, 1, 2),
                u = only(o, 2, 2);
              if (!s || !u || s.dataEnd === s.dataStart || u.dataEnd === u.dataStart)
                fail("incomplete-onesie-config");
              if (s.dataEnd - s.dataStart > 1024 || u.dataEnd - u.dataStart > 1024)
                fail("oversized-onesie-key");
              var l = only(o, 3, 0),
                f = only(o, 30, 0);
              var c = l && l.value > 0 && l.value <= 604800 ? l.value : 3600;
              var p = Date.now();
              return {
                schema: 1,
                platform: "youtube",
                clientKey: base64(n.subarray(s.dataStart, s.dataEnd)),
                encryptKey: base64(n.subarray(u.dataStart, u.dataEnd)),
                capturedAt: p,
                expiresAt: p + c * 1e3,
                lifetimeSeconds: c,
                useHotConfig: !!(f && f.value),
              };
            }
            function readState() {
              if (typeof n === "undefined") return null;
              try {
                var e = n.read(u),
                  r = e && e.length <= 8192 ? JSON.parse(e) : null;
                if (
                  !r ||
                  r.schema !== 1 ||
                  r.platform !== "youtube" ||
                  typeof r.clientKey !== "string" ||
                  typeof r.encryptKey !== "string"
                )
                  return null;
                if (
                  !r.clientKey.length ||
                  !r.encryptKey.length ||
                  r.clientKey.length > 1368 ||
                  r.encryptKey.length > 1368
                )
                  return null;
                if (!Number.isFinite(r.expiresAt) || r.expiresAt <= Date.now()) {
                  n.write(undefined, u);
                  return null;
                }
                return r;
              } catch (e) {
                return null;
              }
            }
            function writeState(e) {
              if (typeof n === "undefined") return false;
              var r = JSON.stringify(e);
              return r.length <= 8192 && n.write(r, u) === true;
            }
            function filteredHeaders(e, r) {
              var t = {},
                n = false;
              Object.keys(e || {}).forEach(function (a) {
                var i = a.toLowerCase();
                if (i === "content-encoding" || (r && i === "x-youtube-hot-hash-data")) n = true;
                else t[a] = e[a];
              });
              return { headers: t, changed: n };
            }
            function utf8Size(e) {
              return unescape(encodeURIComponent(e)).length;
            }
            function checksum(e) {
              var r = 2166136261;
              for (var t = 0; t < e.length; t++) {
                r ^= e.charCodeAt(t);
                r = Math.imul(r, 16777619);
              }
              return "fnv1a32-utf16:" + ("00000000" + (r >>> 0).toString(16)).slice(-8);
            }
            function captureBody(e) {
              if (e === undefined || e === null)
                return { available: false, reason: "not-provided-by-runtime" };
              if (typeof e === "string")
                return { available: true, encoding: "utf8-text", bytes: utf8Size(e), data: e };
              var r = bytesOf(e);
              return r
                ? { available: true, encoding: "base64", bytes: r.length, data: base64(r) }
                : { available: false, reason: "unsupported-runtime-body-type" };
            }
            function logConfig() {
              if (!flag(p.log_enabled) || typeof n === "undefined") return null;
              try {
                var e = n.read(l),
                  r = e && e.length <= 2048 ? JSON.parse(e) : null;
                return r &&
                  r.enabled === true &&
                  typeof r.session === "string" &&
                  /^[a-z0-9-]{1,80}$/.test(r.session)
                  ? r
                  : null;
              } catch (e) {
                return null;
              }
            }
            function append(e, r) {
              var t = logConfig(),
                a = [];
              if (!t) return false;
              try {
                if (!ytDiagnosticShouldRecord(e, r, p.log_level)) return true;
                ytDiagnosticPurgeLegacy();
                var i = n.read(f),
                  o = i ? JSON.parse(i) : null;
                var s =
                  o && o.session === t.session && Array.isArray(o.entries)
                    ? o
                    : { session: t.session, entries: [], captureBytes: 0 };
                if (s.entries.length >= 600) return false;
                var u = r ? JSON.stringify(ytDiagnosticSanitize(r)) : null,
                  l = u ? utf8Size(u) : 0;
                var d =
                  [16, 32, 64].indexOf(Number(p.capture_budget)) >= 0
                    ? Number(p.capture_budget) * 1048576
                    : 33554432;
                if ((s.captureBytes || 0) + l > d || l > 33554432) return false;
                if (u) {
                  var c = [];
                  for (var v = 0; v < u.length; v += 131072) c.push(u.slice(v, v + 131072));
                  if (c.length > 256) return false;
                  var g = "ytads.capture." + t.session + "." + r.id + ".";
                  e.captureRef = {
                    prefix: g,
                    chunks: c.length,
                    chars: u.length,
                    storedBytes: l,
                    checksum: checksum(u),
                  };
                  for (var h = 0; h < c.length; h++) {
                    var y = g + h;
                    if (n.write(c[h], y) !== true) fail("capture-write-failed");
                    a.push(y);
                  }
                }
                var m = {
                  session: t.session,
                  entries: s.entries.concat([e]),
                  captureBytes: (s.captureBytes || 0) + l,
                };
                var b = JSON.stringify(m);
                if (utf8Size(b) > 131072 || ytDiagnosticCommitEntry(m, d) !== true)
                  fail("index-write-failed");
                return true;
              } catch (e) {
                for (var w = 0; w < a.length; w++)
                  try {
                    n.write(undefined, a[w]);
                  } catch (e) {}
                return false;
              }
            }
            function record(t, n, a, u) {
              var l = new Date().toISOString(),
                f = typeof r === "undefined" ? "request" : "response";
              if (flag(p.capture_raw) && typeof e !== "undefined") {
                var d = Date.now().toString(36) + "-" + Math.random().toString(36).slice(2, 14);
                var c = {
                  schema: 1,
                  id: d,
                  time: l,
                  source: s,
                  version: o,
                  phase: f,
                  endpoint: a,
                  runtime: typeof $loon === "string" ? $loon : null,
                  correlation: {
                    urlMethodHash: checksum((e.method || "GET") + " " + e.url),
                    exactPairing: false,
                  },
                  request: {
                    url: e.url,
                    method: e.method || "GET",
                    headers: e.headers || {},
                    h2_trailers: e.h2_trailers || {},
                    body: captureBody(e.body),
                  },
                  processing: {
                    exception: null,
                    executionScript: s,
                    elapsedMs: Date.now() - i,
                    messages: [t],
                    arguments: { onesie_enabled: true, log_level: p.log_level || "info" },
                  },
                };
                if (typeof r !== "undefined") {
                  c.responseBefore = {
                    status: r.status,
                    headers: r.headers || {},
                    h2_trailers: r.h2_trailers || {},
                    body: captureBody(r.body),
                  };
                  c.responseAfter = {
                    changed: false,
                    status: r.status,
                    headerOverrides: null,
                    transportHeadersRecomputedByLoon: true,
                    body: { reference: "responseBefore.body" },
                  };
                }
                append(
                  {
                    source: s,
                    version: o,
                    endpoint: a,
                    level: "debug",
                    time: l,
                    phase: f,
                    message: "development capture: " + f + " changed=" + !!(u && Object.keys(u).length),
                  },
                  c,
                );
              } else {
                var g = { debug: 0, info: 1, warn: 2, error: 3 },
                  h = Object.prototype.hasOwnProperty.call(g, p.log_level) ? p.log_level : "info";
                if (h === "info" || g[n] >= g[h])
                  append(
                    { source: s, version: o, endpoint: a, level: n, time: l, phase: f, message: t },
                    null,
                  );
              }
              if (v && typeof console !== "undefined") console.log("[" + s + " " + o + "] " + a + " " + t);
            }
            var h = {};
            var y = typeof e !== "undefined" ? g.exec(e.url || "") : null;
            var m = y ? y[1].toLowerCase() : "unknown";
            if (y && isYouTubeApp()) {
              try {
                if (typeof r === "undefined" && m === "log_event") {
                  var b = readState(),
                    w = filteredHeaders(e.headers, !b);
                  if (w.changed) h = { headers: w.headers };
                  record(
                    (b ? "active" : "refresh-requested") +
                      ": transport_headers=" +
                      (w.changed ? "updated" : "unchanged"),
                    b ? "debug" : "info",
                    m,
                    h,
                  );
                } else if (
                  typeof r !== "undefined" &&
                  Number(r.status || 200) >= 200 &&
                  Number(r.status || 200) < 300
                ) {
                  var S = extractConfig(r.body);
                  if (S) {
                    if (!writeState(S)) fail("config-store-failed");
                    record(
                      "updated: lifetime_seconds=" + S.lifetimeSeconds + " hot_config=" + S.useHotConfig,
                      "info",
                      m,
                      h,
                    );
                  } else record("pass: onesie config absent", "debug", m, h);
                }
              } catch (e) {
                record("pass: " + ((e && e.message) || "parse-failed"), "warn", m, h);
                h = {};
              }
            }
            a(h);
          })();
        } else {
          a({});
        }
      })();
    }, e);
  },
  // Logging tool: stores samples and serves the log pages at http://youtube-logs.invalid.
  YouTubeLogger: function YouTubeLogger(e, r) {
    return ytRuntimeInvoke(function (e, t, n, a, i) {
      if (r) {
        e = { url: "http://youtube-logs.invalid" + r.path, method: "POST", headers: {} };
        t = undefined;
        i = r.done;
      }
      var o = Date.now();
      var s = null;
      try {
        var u = typeof $script !== "undefined" && $script ? $script.startTime : null;
        var l = u && typeof u.getTime === "function" ? u.getTime() : null;
        if (typeof l === "number" && Number.isFinite(l) && l >= 0 && l <= o) s = l;
      } catch (e) {}
      function ytDiagnosticStampTiming(e) {
        var r = Date.now(),
          t = e.timing && typeof e.timing === "object" && !Array.isArray(e.timing) ? e.timing : {};
        var n = r - o;
        if (Number.isFinite(n) && n >= 0 && n <= 6e5) t.jsBeforeIndexCommitMs = n;
        if (s !== null) {
          var a = r - s;
          if (Number.isFinite(a) && a >= 0 && a <= 6e5) t.runtimeBeforeIndexCommitMs = a;
        }
        if (Object.keys(t).length) e.timing = t;
      }
      function ytDiagnosticShouldRecord(e, r, t) {
        var n = r && r.processing;
        var a =
          e.level === "error" ||
          !!(
            r &&
            r.responseBefore &&
            Number(r.responseBefore.status) >= 400 &&
            Number(r.responseBefore.status) <= 599
          ) ||
          !!(n && n.exception) ||
          /inner=(?:authentication_failed|compression_failed|invalid_config_key|protocol_cleanup_failed)/.test(
            e.message,
          );
        if (a) e.level = "error";
        if (t === "error") return a;
        if (t === "warn") return a || e.level === "warn";
        if (t !== "debug" && e.level === "debug") e.level = "info";
        return true;
      }
      function ytDiagnosticCommitEntry(e, r) {
        var t = "ytads.logger.config.v1",
          n = "ytads.logger.entries.v2";
        var i = JSON.parse(a.read(t) || "null");
        if (!i || !i.enabled || i.session !== e.session) throw Error("log-session-inactive");
        var o = a.read(n);
        if (o && o.length > 131072) throw Error("log-index-invalid");
        var s = o ? JSON.parse(o) : null;
        var u =
          s && s.session === e.session && Array.isArray(s.entries)
            ? s
            : { session: e.session, entries: [], captureBytes: 0 };
        var l = e.entries[e.entries.length - 1];
        var f = l.captureRef ? l.captureRef.storedBytes : 0;
        var d = Number(u.captureBytes || 0);
        if (!Number.isFinite(d) || d < 0 || !Number.isFinite(f) || f < 0) throw Error("log-index-invalid");
        var c = u.entries.length >= 600 ? "entry-limit" : d + f > r ? "capture-budget-limit" : null;
        ytDiagnosticStampTiming(l);
        var p = JSON.stringify({ session: e.session, entries: u.entries.concat([l]), captureBytes: d + f });
        if (!c && unescape(encodeURIComponent(p)).length > 131072) c = "log-index-limit";
        if (c) {
          i.enabled = false;
          i.haltReason = c;
          i.haltedAt = new Date().toISOString();
          if (a.write(JSON.stringify(i), t) !== true) throw Error("log-stop-write-failed");
          throw Error(c);
        }
        if (a.write(p, n) !== true) throw Error("log-index-write-failed");
        return true;
      }
      function ytDiagnosticPurgeLegacy() {
        if (typeof a === "undefined") return;
        var e = "ytads.logger.privacy.v1";
        if (a.read(e) === "structure-only-v1") return;
        var r = a.read("ytads.logger.entries.v2"),
          t = r ? JSON.parse(r) : null;
        if (t && Array.isArray(t.entries)) {
          for (var n = 0; n < t.entries.length; n++) {
            var i = t.entries[n],
              o = i && i.captureRef;
            if (!o) continue;
            if (
              typeof o.prefix !== "string" ||
              !/^ytads\.capture\.[a-z0-9-]+\.[a-z0-9-]+\.$/.test(o.prefix) ||
              !Number.isInteger(o.chunks) ||
              o.chunks < 1 ||
              o.chunks > 256
            )
              throw Error("privacy-invalid-reference");
            for (var s = 0; s < o.chunks; s++)
              if (a.write(undefined, o.prefix + s) !== true) throw Error("privacy-delete-failed");
            delete i.captureRef;
            i.message = "legacy capture removed for privacy";
          }
          t.captureBytes = 0;
          if (a.write(JSON.stringify(t), "ytads.logger.entries.v2") !== true)
            throw Error("privacy-index-failed");
        }
        if (a.write("structure-only-v1", e) !== true) throw Error("privacy-marker-failed");
      }
      function ytDiagnosticUMPStructure(e, r) {
        var t = 8 * 1048576,
          n = 0,
          i = null;
        var o = { format: "ump", bytes: e.length, parts: [], complete: true };
        function fail(e) {
          throw Error(e);
        }
        function umpInt() {
          if (n >= e.length) fail("ump-truncated-integer");
          var r = e[n++],
            t = r < 128 ? 1 : r < 192 ? 2 : r < 224 ? 3 : r < 240 ? 4 : 5,
            a = 8 - t,
            i = t === 5 ? 0 : r % Math.pow(2, a),
            o = t === 5 ? 1 : Math.pow(2, a);
          for (var s = 1; s < t; s++) {
            if (n >= e.length) fail("ump-truncated-integer");
            i += e[n++] * o;
            o *= 256;
          }
          return i;
        }
        function records(e) {
          var r = 0,
            t = [];
          function integer() {
            var t = 0,
              n = 1;
            for (var a = 0; a < 10 && r < e.length; a++) {
              var i = e[r++];
              t += (i & 127) * n;
              if (i < 128) {
                if (!Number.isSafeInteger(t)) fail("integer-range");
                return t;
              }
              n *= 128;
            }
            fail("protobuf-truncated");
          }
          while (r < e.length) {
            if (t.length >= 3e4) fail("field-limit");
            var n = integer(),
              a = n % 8,
              i = Math.floor(n / 8),
              o = { field: i, wire: a };
            if (!i || i > 536870911) fail("invalid-field");
            if (a === 0) o.value = integer();
            else if (a === 2) {
              var s = integer();
              if (s > e.length - r) fail("protobuf-truncated");
              o.body = e.subarray(r, r + s);
              r += s;
            } else if (a === 1 || a === 5) r += a === 1 ? 8 : 4;
            else fail("unsupported-wire");
            if (r > e.length) fail("protobuf-truncated");
            t.push(o);
          }
          return t;
        }
        function only(e, r, t) {
          var n = null;
          for (var a = 0; a < e.length; a++)
            if (e[a].field === r) {
              if (n || e[a].wire !== t) fail("schema-mismatch");
              n = e[a];
            }
          return n;
        }
        function concat(e) {
          var r = 0,
            t = 0;
          for (var n = 0; n < e.length; n++) r += e[n].length;
          var a = new Uint8Array(r);
          for (n = 0; n < e.length; n++) {
            a.set(e[n], t);
            t += e[n].length;
          }
          return a;
        }
        function localKey() {
          if (typeof a === "undefined") fail("config-absent");
          var e = a.read("ytads.onesie.youtube.v1"),
            r = e && e.length <= 8192 ? JSON.parse(e) : null;
          if (
            !r ||
            r.schema !== 1 ||
            r.platform !== "youtube" ||
            !Number.isFinite(r.expiresAt) ||
            r.expiresAt <= Date.now() ||
            typeof r.clientKey !== "string" ||
            r.clientKey.length !== 44
          )
            fail("config-absent");
          var t = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/",
            n = [],
            i = 0,
            o = 0;
          for (var s = 0; s < r.clientKey.length && r.clientKey[s] !== "="; s++) {
            var u = t.indexOf(r.clientKey[s]);
            if (u < 0) fail("config-invalid");
            i = (i << 6) | u;
            o += 6;
            if (o >= 8) {
              o -= 8;
              n.push((i >>> o) & 255);
            }
          }
          if (n.length !== 32) fail("config-invalid");
          return new Uint8Array(n);
        }
        function rotate(e, r) {
          return (e >>> r) | (e << (32 - r));
        }
        function sha256(e) {
          var r = [
            1116352408, 1899447441, 3049323471, 3921009573, 961987163, 1508970993, 2453635748, 2870763221,
            3624381080, 310598401, 607225278, 1426881987, 1925078388, 2162078206, 2614888103, 3248222580,
            3835390401, 4022224774, 264347078, 604807628, 770255983, 1249150122, 1555081692, 1996064986,
            2554220882, 2821834349, 2952996808, 3210313671, 3336571891, 3584528711, 113926993, 338241895,
            666307205, 773529912, 1294757372, 1396182291, 1695183700, 1986661051, 2177026350, 2456956037,
            2730485921, 2820302411, 3259730800, 3345764771, 3516065817, 3600352804, 4094571909, 275423344,
            430227734, 506948616, 659060556, 883997877, 958139571, 1322822218, 1537002063, 1747873779,
            1955562222, 2024104815, 2227730452, 2361852424, 2428436474, 2756734187, 3204031479, 3329325298,
          ];
          var t = e.length,
            n = Math.ceil((t + 9) / 64) * 64,
            a = new Uint8Array(n),
            i = new DataView(a.buffer),
            o = t * 8;
          a.set(e);
          a[t] = 128;
          i.setUint32(n - 8, Math.floor(o / 4294967296));
          i.setUint32(n - 4, o >>> 0);
          var s = [
              1779033703, 3144134277, 1013904242, 2773480762, 1359893119, 2600822924, 528734635, 1541459225,
            ],
            u = new Uint32Array(64);
          for (var l = 0; l < n; l += 64) {
            for (var f = 0; f < 16; f++) u[f] = i.getUint32(l + f * 4);
            for (f = 16; f < 64; f++) {
              var d = rotate(u[f - 15], 7) ^ rotate(u[f - 15], 18) ^ (u[f - 15] >>> 3),
                c = rotate(u[f - 2], 17) ^ rotate(u[f - 2], 19) ^ (u[f - 2] >>> 10);
              u[f] = (u[f - 16] + d + u[f - 7] + c) >>> 0;
            }
            var p = s[0],
              v = s[1],
              g = s[2],
              h = s[3],
              y = s[4],
              m = s[5],
              b = s[6],
              w = s[7];
            for (f = 0; f < 64; f++) {
              var S = rotate(y, 6) ^ rotate(y, 11) ^ rotate(y, 25),
                k = (y & m) ^ (~y & b),
                x = (w + S + k + r[f] + u[f]) >>> 0,
                _ = rotate(p, 2) ^ rotate(p, 13) ^ rotate(p, 22),
                A = (p & v) ^ (p & g) ^ (v & g),
                O = (_ + A) >>> 0;
              w = b;
              b = m;
              m = y;
              y = (h + x) >>> 0;
              h = g;
              g = v;
              v = p;
              p = (x + O) >>> 0;
            }
            s[0] = (s[0] + p) >>> 0;
            s[1] = (s[1] + v) >>> 0;
            s[2] = (s[2] + g) >>> 0;
            s[3] = (s[3] + h) >>> 0;
            s[4] = (s[4] + y) >>> 0;
            s[5] = (s[5] + m) >>> 0;
            s[6] = (s[6] + b) >>> 0;
            s[7] = (s[7] + w) >>> 0;
          }
          var E = new Uint8Array(32),
            C = new DataView(E.buffer);
          for (f = 0; f < 8; f++) C.setUint32(f * 4, s[f]);
          return E;
        }
        function hmac256(e, r) {
          if (e.length > 64) e = sha256(e);
          var t = new Uint8Array(64 + r.length),
            n = new Uint8Array(96);
          for (var a = 0; a < 64; a++) {
            var i = a < e.length ? e[a] : 0;
            t[a] = i ^ 54;
            n[a] = i ^ 92;
          }
          t.set(r, 64);
          n.set(sha256(t), 64);
          return sha256(n);
        }
        function equal(e, r) {
          if (!e || !r || e.length !== r.length) return false;
          var t = 0;
          for (var n = 0; n < e.length; n++) t |= e[n] ^ r[n];
          return t === 0;
        }
        var s = new Uint8Array([
          99, 124, 119, 123, 242, 107, 111, 197, 48, 1, 103, 43, 254, 215, 171, 118, 202, 130, 201, 125, 250,
          89, 71, 240, 173, 212, 162, 175, 156, 164, 114, 192, 183, 253, 147, 38, 54, 63, 247, 204, 52, 165,
          229, 241, 113, 216, 49, 21, 4, 199, 35, 195, 24, 150, 5, 154, 7, 18, 128, 226, 235, 39, 178, 117, 9,
          131, 44, 26, 27, 110, 90, 160, 82, 59, 214, 179, 41, 227, 47, 132, 83, 209, 0, 237, 32, 252, 177,
          91, 106, 203, 190, 57, 74, 76, 88, 207, 208, 239, 170, 251, 67, 77, 51, 133, 69, 249, 2, 127, 80,
          60, 159, 168, 81, 163, 64, 143, 146, 157, 56, 245, 188, 182, 218, 33, 16, 255, 243, 210, 205, 12,
          19, 236, 95, 151, 68, 23, 196, 167, 126, 61, 100, 93, 25, 115, 96, 129, 79, 220, 34, 42, 144, 136,
          70, 238, 184, 20, 222, 94, 11, 219, 224, 50, 58, 10, 73, 6, 36, 92, 194, 211, 172, 98, 145, 149,
          228, 121, 231, 200, 55, 109, 141, 213, 78, 169, 108, 86, 244, 234, 101, 122, 174, 8, 186, 120, 37,
          46, 28, 166, 180, 198, 232, 221, 116, 31, 75, 189, 139, 138, 112, 62, 181, 102, 72, 3, 246, 14, 97,
          53, 87, 185, 134, 193, 29, 158, 225, 248, 152, 17, 105, 217, 142, 148, 155, 30, 135, 233, 206, 85,
          40, 223, 140, 161, 137, 13, 191, 230, 66, 104, 65, 153, 45, 15, 176, 84, 187, 22,
        ]);
        function aesSchedule(e) {
          if (!e || e.length !== 16) fail("invalid-aes-key");
          var r = new Uint8Array(176);
          r.set(e);
          var t = 16,
            n = 1,
            a = new Uint8Array(4);
          while (t < 176) {
            for (var i = 0; i < 4; i++) a[i] = r[t - 4 + i];
            if (t % 16 === 0) {
              var o = a[0];
              a[0] = s[a[1]] ^ n;
              a[1] = s[a[2]];
              a[2] = s[a[3]];
              a[3] = s[o];
              n = ((n << 1) ^ (n & 128 ? 27 : 0)) & 255;
            }
            for (i = 0; i < 4; i++) {
              r[t] = r[t - 16] ^ a[i];
              t++;
            }
          }
          return r;
        }
        function aesBlock(e, r) {
          var t = new Uint8Array(e),
            n,
            a,
            i,
            o,
            u,
            l,
            f,
            d;
          function addKey(e) {
            for (a = 0; a < 16; a++) t[a] ^= r[e + a];
          }
          function xtime(e) {
            return ((e << 1) ^ (e & 128 ? 27 : 0)) & 255;
          }
          addKey(0);
          for (n = 1; n <= 10; n++) {
            for (a = 0; a < 16; a++) t[a] = s[t[a]];
            d = t[1];
            t[1] = t[5];
            t[5] = t[9];
            t[9] = t[13];
            t[13] = d;
            d = t[2];
            t[2] = t[10];
            t[10] = d;
            d = t[6];
            t[6] = t[14];
            t[14] = d;
            d = t[3];
            t[3] = t[15];
            t[15] = t[11];
            t[11] = t[7];
            t[7] = d;
            if (n < 10)
              for (i = 0; i < 4; i++) {
                a = i * 4;
                o = t[a];
                u = t[a + 1];
                l = t[a + 2];
                f = t[a + 3];
                d = o ^ u ^ l ^ f;
                t[a] = o ^ d ^ xtime(o ^ u);
                t[a + 1] = u ^ d ^ xtime(u ^ l);
                t[a + 2] = l ^ d ^ xtime(l ^ f);
                t[a + 3] = f ^ d ^ xtime(f ^ o);
              }
            addKey(n * 16);
          }
          return t;
        }
        function incrementCounter(e) {
          for (var r = 15; r >= 0; r--) {
            e[r] = (e[r] + 1) & 255;
            if (e[r] !== 0) return;
          }
        }
        function aesCtr(e, r, t) {
          if (!t || t.length !== 16) fail("invalid-aes-iv");
          var n = aesSchedule(r),
            a = new Uint8Array(t),
            i = new Uint8Array(e.length);
          for (var o = 0; o < e.length; o += 16) {
            var s = aesBlock(a, n),
              u = Math.min(16, e.length - o);
            for (var l = 0; l < u; l++) i[o + l] = e[o + l] ^ s[l];
            incrementCounter(a);
          }
          return i;
        }
        function player(e, n) {
          var a = records(n),
            i = only(a, 1, 0);
          if (i && i.value !== 0) return { status: "non-player-onesie" };
          var o = only(a, 4, 2),
            s = e,
            u = "clear";
          if (!o) fail("crypto-params-absent");
          var l = records(o.body),
            f = only(l, 5, 2),
            d = only(l, 4, 2),
            c = only(l, 6, 0);
          if (!f || !d) fail("crypto-params-absent");
          if (f.body.length || d.body.length) {
            if (f.body.length !== 16 || d.body.length !== 32) fail("crypto-params-invalid");
            var p = localKey();
            if (!equal(hmac256(p.subarray(16), concat([e, f.body])), d.body)) fail("authentication-failed");
            s = aesCtr(e, p.subarray(0, 16), f.body);
            u = "authenticated";
          }
          if (s.length > t) fail("player-size-limit");
          if (c && c.value !== 0 && c.value !== 1) fail("compression-unsupported");
          if (c && c.value === 1) {
            if (typeof $utils === "undefined" || typeof $utils.ungzip !== "function")
              fail("gzip-unavailable");
            s = $utils.ungzip(s);
            if (s instanceof ArrayBuffer) s = new Uint8Array(s);
            if (!(s instanceof Uint8Array) || s.length > t) fail("gzip-invalid");
          }
          var v = records(s),
            g = only(v, 2, 0),
            h = only(v, 1, 0),
            y = only(v, 4, 2);
          var m = { status: u, httpStatus: g && g.value, proxyStatus: h && h.value };
          if (y) m.player = r(y.body);
          else m.status = "player-body-absent";
          return m;
        }
        function cues(e) {
          var r = records(e),
            t = [];
          for (var n = 0; n < r.length; n++) {
            if (r[n].field !== 1 || r[n].wire !== 2) continue;
            var a = records(r[n].body),
              i = only(a, 1, 2);
            if (!i) continue;
            var o = records(i.body),
              s = only(o, 1, 0),
              u = only(o, 2, 0);
            if (s && u && s.value >= 0 && s.value <= 255 && u.value >= 0 && u.value <= 255)
              t.push({
                type: s.value,
                event: u.value,
                ad: s.value === 1,
                prefetch: s.value === 1 && u.value === 6,
              });
          }
          return t;
        }
        try {
          while (n < e.length) {
            if (o.parts.length >= 1e4) {
              o.complete = false;
              o.reason = "part-limit";
              break;
            }
            var u = umpInt(),
              l = umpInt(),
              f = Math.min(l, e.length - n),
              d = e.subarray(n, n + f);
            n += f;
            var c = { type: u, bytes: l, observedBytes: f };
            o.parts.push(c);
            if (f !== l) {
              c.omitted = "partial-part";
              o.complete = false;
              o.reason = "partial-part";
              break;
            }
            if (u === 10) {
              i = null;
              if (l > t) {
                c.omitted = "metadata-size-limit";
                continue;
              }
              try {
                var p = records(d),
                  v = only(p, 1, 0);
                c.headerType = v ? v.value : 0;
                i = d;
                c.cryptoPresent = !!only(p, 4, 2);
              } catch (e) {
                c.omitted = "header-invalid";
              }
            } else if (u === 11) {
              if (!i) {
                c.omitted = "header-absent";
                continue;
              }
              if (l > t) {
                c.omitted = "metadata-size-limit";
                i = null;
                continue;
              }
              try {
                c.onesie = player(d, i);
              } catch (e) {
                c.onesie = {
                  status:
                    /^(config-absent|config-invalid|authentication-failed|crypto-params-absent|crypto-params-invalid|compression-unsupported|gzip-unavailable|gzip-invalid|player-size-limit|schema-mismatch|protobuf-truncated|unsupported-wire|invalid-field|field-limit|integer-range)$/.test(
                      e.message,
                    )
                      ? e.message
                      : "player-parse-failed",
                };
              }
              i = null;
            } else if (
              [
                20, 22, 31, 35, 36, 37, 38, 42, 43, 44, 45, 46, 47, 48, 51, 54, 55, 58, 62, 66, 67, 68, 69,
                70, 71, 72,
              ].indexOf(u) >= 0
            ) {
              if (l > t) c.omitted = "metadata-size-limit";
              else {
                c.structure = r(d);
                if (u === 69)
                  try {
                    c.cues = cues(d);
                  } catch (e) {
                    c.cueStatus = "schema-unrecognized";
                  }
              }
            } else
              c.omitted =
                u === 21 ? "media-content" : u === 12 ? "encrypted-media" : "unknown-or-sensitive-part";
          }
        } catch (e) {
          o.complete = false;
          o.reason = "ump-framing-invalid";
        }
        return o;
      }
      function ytDiagnosticQuality(e, r) {
        var t = { schema: 1, purpose: "quality-research", actualRenderedQuality: "not-observed" };
        function number(e, r) {
          return typeof e === "number" && Number.isSafeInteger(e) && e >= 0 && e <= r ? e : null;
        }
        function bytes(e, t) {
          if (!e || e.available !== true || !Number.isSafeInteger(e.bytes) || e.bytes > t) return null;
          return e.memoryBytes instanceof Uint8Array
            ? e.memoryBytes
            : e.encoding === "base64"
              ? r(e.data)
              : null;
        }
        function fields(e) {
          var r = 0,
            t = [];
          function integer() {
            var t = 0,
              n = 1;
            for (var a = 0; a < 10 && r < e.length; a++) {
              var i = e[r++];
              if (a === 9 && i > 1) throw Error("varint");
              t += (i & 127) * n;
              if (i < 128) return Number.isSafeInteger(t) ? t : null;
              n *= 128;
            }
            throw Error("varint");
          }
          while (r < e.length) {
            if (t.length >= 512) throw Error("fields-limit");
            var n = integer();
            if (!n || n > 4294967295) throw Error("tag");
            var a = Math.floor(n / 8),
              i = n % 8,
              o = { field: a, wire: i };
            if (i === 0) o.value = integer();
            else if (i === 1 || i === 5) r += i === 1 ? 8 : 4;
            else if (i === 2) {
              var s = integer();
              if (s === null || s > e.length - r) throw Error("length");
              o.bytes = e.subarray(r, r + s);
              r += s;
            } else throw Error("wire");
            if (r > e.length) throw Error("truncated");
            t.push(o);
          }
          return t;
        }
        function abr(e) {
          var r = fields(e),
            t = {
              status: "schema-candidate",
              schema: "LuanRT/googlevideo VideoPlaybackAbrRequest",
              iosSchemaVerified: false,
            },
            n = {},
            a = { initialization: [], audio: [], video: [] },
            i = false;
          var o = {
            13: ["timeSinceLastManualSelectionMs", 864e5],
            16: ["lastManualSelectedResolution", 8640],
            18: ["viewportWidth", 32768],
            19: ["viewportHeight", 32768],
            20: ["bitrateCapBytesPerSecond", 1e9],
            21: ["stickyResolution", 8640],
            23: ["bandwidthEstimate", 1e12],
            26: ["videoQualitySetting", 3],
            30: ["dataSaverMode", 1],
            62: ["supportsQualityConstraints", 1],
          };
          for (var s = 0; s < r.length; s++) {
            var u = r[s];
            if (u.field === 1 && u.wire === 2) {
              var l = fields(u.bytes);
              for (var f = 0; f < l.length; f++) {
                var d = l[f],
                  c = o[d.field],
                  p = c && d.wire === 0 ? number(d.value, c[1]) : null;
                if (p !== null) {
                  n[c[0]] = p;
                  i = true;
                }
              }
            }
            var v =
              u.field === 2 ? "initialization" : u.field === 16 ? "audio" : u.field === 17 ? "video" : null;
            if (v && u.wire === 2 && a[v].length < 64) {
              var g = fields(u.bytes);
              for (var h = 0; h < g.length; h++)
                if (g[h].field === 1 && g[h].wire === 0) {
                  var y = number(g[h].value, 65535);
                  if (y !== null && y > 0 && a[v].indexOf(y) < 0) a[v].push(y);
                }
            }
            if ((u.field === 22 || u.field === 23) && u.wire === 0) {
              var m = number(u.value, 65535);
              if (m !== null) t[u.field === 22 ? "lastVideoItag" : "lastAudioItag"] = m;
            }
          }
          if (!i) return { status: "unrecognized-schema" };
          t.clientAbrState = n;
          t.formatItags = a;
          return t;
        }
        function formats(e) {
          var r = (e && e.streamingData) || (e && e.playerResponse && e.playerResponse.streamingData);
          if (!r) return { status: "no-json-streaming-data" };
          var t = { status: "observed-json-formats", formats: [] },
            n = {
              itag: 65535,
              width: 32768,
              height: 32768,
              fps: 240,
              bitrate: 1e9,
              averageBitrate: 1e9,
              audioSampleRate: 384e3,
              audioChannels: 32,
            };
          var a = [r.formats, r.adaptiveFormats];
          for (var i = 0; i < a.length; i++) {
            var o = a[i];
            if (!Array.isArray(o)) continue;
            for (var s = 0; s < o.length && t.formats.length < 128; s++) {
              var u = o[s];
              if (!u || typeof u !== "object") continue;
              var l = { source: i === 0 ? "formats" : "adaptiveFormats" };
              for (var f in n) {
                var d = number(u[f], n[f]);
                if (d !== null) l[f] = d;
              }
              if (
                typeof u.qualityLabel === "string" &&
                /^(?:144|240|360|480|720|1080|1440|2160|2880|4320|8640)p(?:48|50|60|90|120)?$/.test(
                  u.qualityLabel,
                )
              )
                l.qualityLabel = u.qualityLabel;
              if (typeof u.mimeType === "string") {
                var c = /^(video|audio)\/(mp4|webm)(?:\s*;|$)/.exec(u.mimeType);
                if (c) l.container = c[1] + "/" + c[2];
              }
              l.hasDirectUrl = typeof u.url === "string" && /^https:\/\//.test(u.url);
              l.hasCipher = typeof u.signatureCipher === "string" || typeof u.cipher === "string";
              if (Object.keys(l).length > 3) t.formats.push(l);
            }
          }
          return t;
        }
        try {
          var n = e.request || {},
            a = String(n.url || "");
          if (e.endpoint === "ump") {
            var i = /[?&]itag=(\d{1,5})(?:&|$)/.exec(a);
            if (i && Number(i[1]) > 0 && Number(i[1]) <= 65535) t.urlItag = Number(i[1]);
            if (e.phase === "request" && String(n.method || "GET").toUpperCase() === "POST") {
              var o = bytes(n.body, 262144);
              t.abr = o ? abr(o) : { status: "request-body-unavailable-or-too-large" };
            }
          }
          if (/^(player|get_watch)$/.test(e.endpoint) && e.phase === "response") {
            var s = e.responseBefore && e.responseBefore.body,
              u = null;
            if (s && s.available === true && s.bytes <= 4194304) {
              if (s.encoding === "utf8-text") u = s.data;
              else {
                var l = bytes(s, 4194304);
                if (l && (l[0] === 123 || l[0] === 91) && typeof TextDecoder === "function")
                  u = new TextDecoder("utf-8", { fatal: true }).decode(l);
              }
            }
            t.player = u
              ? formats(JSON.parse(u))
              : { status: "binary-player-schema-unverified-or-body-unavailable" };
          }
        } catch (e) {
          t.analysisStatus = "unsupported-or-malformed-body";
        }
        return t;
      }
      function ytDiagnosticSanitize(e) {
        if (!e) return e;
        var r =
          /(?:[a-z_]+\.eml-fe\|[0-9a-f]{1,16}|skip_ad_on_block|googleadservices\.com\/pagead\/|youtube\.com\/pagead\/|yt-ads-web-view-id|FEwhat_to_watch|FEsubscriptions|FEshorts)/g;
        function labels(e) {
          return (String(e).match(r) || []).map(function (e) {
            return e.replace(/\|[0-9a-f]{1,16}$/, "|0000000000000000");
          });
        }
        function url(e) {
          var r = /^(https?:\/\/[^/?#]+)(\/[^?#]*)?/.exec(String(e || ""));
          return r ? r[1] + (r[2] || "/") : "[removed]";
        }
        function headers(e) {
          var r = {};
          Object.keys(e || {}).forEach(function (t) {
            var n = String(e[t]);
            if (
              (/^(content-type|content-length|content-encoding|accept-encoding)$/i.test(t) &&
                /^[a-z0-9\s/.,;+_=\-]{0,160}$/i.test(n)) ||
              (/^transfer-encoding$/i.test(t) &&
                /^(?:chunked|gzip|deflate|br|identity)(?:,\s*(?:chunked|gzip|deflate|br|identity))*$/i.test(
                  n,
                )) ||
              (/^accept-ranges$/i.test(t) && /^(?:bytes|none)$/i.test(n)) ||
              (/^content-range$/i.test(t) && /^bytes (?:\d+-\d+|\*)\/(?:\d+|\*)$/.test(n))
            )
              r[t] = n;
          });
          return r;
        }
        function decode(e) {
          var r = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/",
            t = [],
            n = 0,
            a = 0;
          for (var i = 0; i < e.length && e[i] !== "="; i++) {
            var o = r.indexOf(e[i]);
            if (o < 0) throw Error("base64");
            n = (n << 6) | o;
            a += 6;
            if (a >= 8) {
              a -= 8;
              t.push((n >>> a) & 255);
            }
          }
          return new Uint8Array(t);
        }
        var t = 0;
        function proto(e, r) {
          if (r > 32 || t > 3e4) return { bytes: e.length, omitted: true };
          var n = 0,
            a = [];
          function integer() {
            var r = 0,
              t = 1;
            for (var a = 0; a < 10 && n < e.length; a++) {
              var i = e[n++];
              r += (i & 127) * t;
              if (i < 128) return r;
              t *= 128;
            }
            throw Error("varint");
          }
          while (n < e.length) {
            if (++t > 3e4) throw Error("limit");
            var i = integer(),
              o = Math.floor(i / 8),
              s = i % 8;
            if (!o) throw Error("tag");
            var u = { field: o, wire: s };
            if (s === 0) {
              var l = integer();
              u.value = l === 0 || l === 1 ? l : "[removed]";
            } else if (s === 1 || s === 5) {
              var f = s === 1 ? 8 : 4;
              n += f;
              u.bytes = f;
            } else if (s === 2) {
              var d = integer();
              if (!Number.isSafeInteger(d) || d < 0 || d > e.length - n) throw Error("length");
              var c = e.subarray(n, n + d);
              n += d;
              u.bytes = d;
              try {
                u.fields = proto(c, r + 1);
              } catch (e) {
                var p = "";
                for (var v = 0; v < c.length; v++)
                  p += c[v] >= 32 && c[v] < 127 ? String.fromCharCode(c[v]) : " ";
                u.markers = labels(p);
              }
            } else throw Error("wire");
            if (n > e.length) throw Error("truncated");
            a.push(u);
          }
          return a;
        }
        function json(e, r) {
          if (r > 32) return "[omitted]";
          if (typeof e === "string") return { chars: e.length, markers: labels(e) };
          if (typeof e === "number") return e === 0 || e === 1 ? e : "[removed]";
          if (Array.isArray(e))
            return e.map(function (e) {
              return json(e, r + 1);
            });
          if (e && typeof e === "object") {
            var t = {};
            Object.keys(e).forEach(function (n) {
              if (
                !/token|cookie|auth|visitor|account|signature|clientkey|encryptkey|trackingparams|clicktracking/i.test(
                  n,
                ) &&
                /^[a-zA-Z_][a-zA-Z0-9_]{0,80}$/.test(n)
              )
                t[n] = json(e[n], r + 1);
            });
            return t;
          }
          return e;
        }
        function apiStructure(e) {
          try {
            var r =
              typeof TextDecoder === "function" && (e[0] === 123 || e[0] === 91)
                ? new TextDecoder("utf-8", { fatal: true }).decode(e)
                : null;
            return r ? json(JSON.parse(r), 0) : proto(e, 0);
          } catch (r) {
            return { bytes: e.length, omitted: true };
          }
        }
        function body(r, t, n) {
          if (!r || r.reference || !r.available) return r;
          var a = { available: false, reason: "privacy-structure-only", bytes: r.bytes, redacted: true };
          if (!n && /^(config|log_event)$/.test(e.endpoint)) return a;
          if (!n && /^(initplayback|ump)$/.test(e.endpoint)) {
            if (t) return a;
            try {
              var i =
                r.memoryBytes instanceof Uint8Array
                  ? r.memoryBytes
                  : r.encoding === "base64"
                    ? decode(r.data)
                    : null;
              if (i) a.structure = ytDiagnosticUMPStructure(i, apiStructure);
              else a.reason = "unsupported-ump-body";
            } catch (e) {
              a.reason = "ump-analysis-failed";
            }
            return a;
          }
          try {
            var o = r.encoding === "base64" ? decode(r.data) : null;
            if (o) {
              try {
                var s =
                  typeof TextDecoder === "function" && (o[0] === 123 || o[0] === 91)
                    ? new TextDecoder("utf-8", { fatal: true }).decode(o)
                    : null;
                a.structure = s ? json(JSON.parse(s), 0) : proto(o, 0);
              } catch (e) {
                a.structure = { bytes: o.length, omitted: true };
              }
            } else a.structure = json(JSON.parse(r.data), 0);
          } catch (e) {
            a.structure = { omitted: true };
          }
          return a;
        }
        if (
          !e.privacy &&
          typeof $loon === "string" &&
          typeof n === "object" &&
          n &&
          (n.log_enabled === true || n.log_enabled === "true") &&
          (n.quality_research === true || n.quality_research === "true") &&
          /^(ump|player|get_watch)$/.test(e.endpoint)
        ) {
          e.qualityResearch = ytDiagnosticQuality(e, decode);
        }
        [
          "request",
          "requestAfter",
          "requestInner",
          "requestInnerAfter",
          "responseBefore",
          "responseAfter",
        ].forEach(function (r) {
          var t = e[r];
          if (!t) return;
          var n = {};
          ["status", "method", "synthetic", "changed", "transportHeadersRecomputedByLoon"].forEach(
            function (e) {
              if (t[e] !== undefined) n[e] = t[e];
            },
          );
          if (t.url) n.url = url(t.url);
          if (t.headers) n.headers = headers(t.headers);
          if (t.headerOverrides) n.headerOverrides = headers(t.headerOverrides);
          n.body = body(
            t.body,
            r === "request" || r === "requestAfter",
            r === "requestInner" || r === "requestInnerAfter",
          );
          e[r] = n;
        });
        if (e.processing && e.processing.exception) e.processing.exception = { code: "processing-failed" };
        e.privacy = "structure-only-v1";
        return e;
      }
      (function () {
        "use strict";
        var r = "ytads.logger.config.v1";
        var o = "ytads.logger.entries.v2";
        var s = ["YouTubeFeed", "YouTubePlayback", "YouTubeConfig", "YouTubeLogger"];
        var u = [
          "YouTubePlayerRequest",
          "YouTubePlaybackAds",
          "YouTubeStreamAds",
          "YouTubeFeedAds",
          "YouTubeShortsAds",
          "YouTubeAdBreak",
          "YouTubeOnesieConfig",
          "YouTubeInitPlayback",
        ];
        var l = s.concat(u);
        var f = "http://youtube-logs.invalid/";
        var d = "3.3.0";
        var c = 600;
        var p =
          /^https:\/\/(?:youtubei(?:-att)?\.googleapis\.com|(?:www\.|m\.|music\.)?youtube\.com)\/youtubei\/v1\/(player|get_watch|browse|next|search|reel\/reel_watch_sequence|log_event|config)(?:\?[^#]*)?$/i;
        var v = /^https:\/\/[\w-]+\.googlevideo\.com\/(videoplayback|initplayback)(?:\?[^#]*)?$/i;
        var g = typeof n === "object" && n ? n : {};
        g.log_level = String(g.log_level || "info").toLowerCase();
        if (typeof g.capture_raw === "undefined") g.capture_raw = g.log_enabled;
        var h = { debug: 0, info: 1, warn: 2, error: 3 };
        var y = Object.prototype.hasOwnProperty.call(h, g.log_level) ? g.log_level : "info";
        var m = [];
        var b = Date.now();
        function devFlag(e) {
          return e === true || e === "true";
        }
        function devConfig() {
          if (!devFlag(g.log_enabled) || typeof a === "undefined") return null;
          var e = a.read("ytads.logger.config.v1");
          var r = e && e.length <= 2048 ? JSON.parse(e) : null;
          return r &&
            r.enabled === true &&
            typeof r.session === "string" &&
            /^[a-z0-9-]{1,80}$/.test(r.session)
            ? r
            : null;
        }
        function devUTF8Size(e) {
          var r = 0;
          for (var t = 0; t < e.length; t++) {
            var n = e.charCodeAt(t);
            if (n < 128) r++;
            else if (n < 2048) r += 2;
            else if (
              n >= 55296 &&
              n <= 56319 &&
              t + 1 < e.length &&
              e.charCodeAt(t + 1) >= 56320 &&
              e.charCodeAt(t + 1) <= 57343
            ) {
              r += 4;
              t++;
            } else r += 3;
          }
          return r;
        }
        function devBase64(e) {
          var r = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";
          var t = [],
            n = "";
          for (var a = 0; a < e.length; a += 3) {
            var i = e[a],
              o = a + 1 < e.length ? e[a + 1] : 0,
              s = a + 2 < e.length ? e[a + 2] : 0;
            n +=
              r[i >> 2] +
              r[((i & 3) << 4) | (o >> 4)] +
              (a + 1 < e.length ? r[((o & 15) << 2) | (s >> 6)] : "=") +
              (a + 2 < e.length ? r[s & 63] : "=");
            if (n.length >= 32768) {
              t.push(n);
              n = "";
            }
          }
          t.push(n);
          return t.join("");
        }
        function devBody(e) {
          if (e === undefined || e === null) return { available: false, reason: "not-provided-by-runtime" };
          if (typeof e === "string") {
            var r = devUTF8Size(e);
            if (r > 8388608) throw new Error("capture-body-limit");
            return { available: true, encoding: "utf8-text", bytes: r, data: e };
          }
          var t;
          if (e instanceof Uint8Array) t = e;
          else if (e instanceof ArrayBuffer) t = new Uint8Array(e);
          else if (ArrayBuffer.isView(e)) t = new Uint8Array(e.buffer, e.byteOffset, e.byteLength);
          else return { available: false, reason: "unsupported-runtime-body-type" };
          if (t.length > 8388608) throw new Error("capture-body-limit");
          return { available: true, encoding: "base64", bytes: t.length, data: devBase64(t) };
        }
        function devMediaBody(e, r) {
          if (e === undefined || e === null) return { available: false, reason: "not-provided-by-runtime" };
          var t = String((r && (r["Content-Type"] || r["content-type"])) || "");
          if (!/^application\/vnd\.yt-ump(?:\s*;|$)/i.test(t))
            return { available: false, reason: "unexpected-content-type" };
          var n =
            e instanceof Uint8Array
              ? e
              : e instanceof ArrayBuffer
                ? new Uint8Array(e)
                : ArrayBuffer.isView(e)
                  ? new Uint8Array(e.buffer, e.byteOffset, e.byteLength)
                  : null;
          if (!n) return { available: false, reason: "unsupported-runtime-body-type" };
          return { available: true, bytes: n.length, memoryBytes: n };
        }
        function devHalt(e, r) {
          if (e) {
            var t = JSON.parse(a.read("ytads.logger.config.v1") || "null");
            if (!t || !t.enabled || t.session !== e.session) return;
            e.enabled = false;
            e.haltReason = r;
            e.haltedAt = new Date().toISOString();
            a.write(JSON.stringify(e), "ytads.logger.config.v1");
          }
          if (typeof console !== "undefined") console.log("[YouTubeLogger] recording-stopped: " + r);
        }
        function devAppend(e, r) {
          var t = [],
            n = null;
          try {
            n = devConfig();
            if (!n) return false;
            if (!ytDiagnosticShouldRecord(e, r, g.log_level)) return true;
            ytDiagnosticPurgeLegacy();
            var i = a.read("ytads.logger.entries.v2");
            if (i && devUTF8Size(i) > 131072) throw new Error("log-index-invalid");
            var o = i ? JSON.parse(i) : null;
            var s =
              o && o.session === n.session && Array.isArray(o.entries)
                ? o
                : { session: n.session, entries: [], captureBytes: 0 };
            if (s.entries.length >= 600) {
              devHalt(n, "entry-limit");
              return false;
            }
            var u = r ? JSON.stringify(ytDiagnosticSanitize(r)) : null;
            if (u && u.length > 33554432) {
              devHalt(n, "capture-event-limit");
              return false;
            }
            var l = s.captureBytes || 0;
            var f =
              [16, 32, 64].indexOf(Number(g.capture_budget)) >= 0
                ? Number(g.capture_budget) * 1048576
                : 33554432;
            var d = u ? devUTF8Size(u) : 0;
            if (l + d > f) {
              devHalt(n, "capture-budget-limit");
              return false;
            }
            var c = [];
            if (u) {
              for (var p = 0; p < u.length; ) {
                var v = Math.min(p + 131072, u.length);
                if (
                  v < u.length &&
                  u.charCodeAt(v - 1) >= 55296 &&
                  u.charCodeAt(v - 1) <= 56319 &&
                  u.charCodeAt(v) >= 56320 &&
                  u.charCodeAt(v) <= 57343
                )
                  v--;
                c.push(u.slice(p, v));
                p = v;
              }
              if (c.length > 256) {
                devHalt(n, "capture-event-limit");
                return false;
              }
              var h = "ytads.capture." + n.session + "." + r.id + ".";
              e.captureRef = {
                prefix: h,
                chunks: c.length,
                chars: u.length,
                storedBytes: d,
                checksum: devChecksum(u),
              };
            }
            var y = { session: n.session, entries: s.entries.concat([e]), captureBytes: l + d };
            var m = JSON.stringify(y);
            if (devUTF8Size(m) > 131072) {
              devHalt(n, "log-index-limit");
              return false;
            }
            if (u) {
              for (var b = 0; b < e.captureRef.chunks; b++) {
                var w = e.captureRef.prefix + b;
                if (a.write(c[b], w) !== true) throw new Error("capture-write-failed");
                t.push(w);
              }
            }
            if (ytDiagnosticCommitEntry(y, f) !== true) throw new Error("log-index-write-failed");
            return true;
          } catch (e) {
            t.forEach(function (e) {
              try {
                a.write(undefined, e);
              } catch (e) {}
            });
            try {
              devHalt(n, "storage-or-serialization-failed");
            } catch (e) {}
            return false;
          }
        }
        function devChecksum(e) {
          var r = 2166136261;
          for (var t = 0; t < e.length; t++) {
            r ^= e.charCodeAt(t);
            r = Math.imul(r, 16777619);
          }
          return "fnv1a32-utf16:" + ("00000000" + (r >>> 0).toString(16)).slice(-8);
        }
        function devCorrelation(e, r) {
          return devChecksum(e + " " + r);
        }
        function devQualityBody(e) {
          var r =
            e instanceof Uint8Array
              ? e
              : e instanceof ArrayBuffer
                ? new Uint8Array(e)
                : ArrayBuffer.isView(e)
                  ? new Uint8Array(e.buffer, e.byteOffset, e.byteLength)
                  : null;
          return r && r.length <= 262144
            ? { available: true, bytes: r.length, memoryBytes: r }
            : { available: false, reason: "quality-request-body-unavailable-or-too-large" };
        }
        function devCapture(r, n, a, i, o, s) {
          if (!devFlag(g.capture_raw)) return;
          var u = null;
          try {
            u = devConfig();
            if (!u || typeof e === "undefined") return;
            var l = new Date().toISOString();
            var f = Date.now().toString(36) + "-" + Math.random().toString(36).slice(2, 14);
            var d = {
              url: e.url,
              method: e.method || "GET",
              headers: e.headers || {},
              h2_trailers: e.h2_trailers || {},
              body:
                !s &&
                n === "request" &&
                a === "ump" &&
                devFlag(g.quality_research) &&
                typeof $loon === "string"
                  ? devQualityBody(e.body)
                  : s || /^(initplayback|ump)$/.test(a)
                    ? { available: false, reason: "request-not-buffered" }
                    : devBody(e.body),
            };
            var c = {
              schema: 1,
              id: f,
              time: l,
              source: r,
              version: i,
              phase: n,
              endpoint: a,
              runtime: typeof $loon === "string" ? $loon : null,
              correlation: { urlMethodHash: devCorrelation(d.method, d.url), exactPairing: false },
              request: d,
              processing: {
                exception: null,
                executionScript: n === "request" ? "YouTubeLogger" : r,
                bodyBuffering: !s,
                elapsedMs: Date.now() - b,
                messages: m.slice(),
                arguments: {
                  development_capture: devFlag(g.capture_raw),
                  background_playback: devFlag(g.background_playback),
                  log_level: g.log_level || "info",
                },
              },
            };
            if (n === "response" && typeof t !== "undefined") {
              c.responseBefore = {
                status: t.status,
                headers: t.headers || {},
                h2_trailers: t.h2_trailers || {},
                body: s
                  ? { available: false, reason: "headers-only-not-buffered" }
                  : /^(initplayback|ump)$/.test(a)
                    ? devMediaBody(t.body, t.headers)
                    : devBody(t.body),
              };
              var p = o && Object.prototype.hasOwnProperty.call(o, "body");
              c.responseAfter = {
                changed: !!p,
                status: o && o.status !== undefined ? o.status : t.status,
                headerOverrides: (o && o.headers) || null,
                transportHeadersRecomputedByLoon: true,
                body: p ? devBody(o.body) : { reference: "responseBefore.body" },
              };
            }
            var v = "debug";
            if (n === "response" && /^(initplayback|ump)$/.test(a)) {
              c = ytDiagnosticSanitize(c);
              var h = c.responseBefore.body.structure,
                y = [];
              if (h && h.parts)
                for (var w = 0; w < h.parts.length; w++) {
                  var S = h.parts[w].onesie;
                  if (
                    S &&
                    S.status &&
                    !/^(authenticated|clear|non-player-onesie|config-absent)$/.test(S.status)
                  )
                    y.push(S.status);
                }
              if (y.length) {
                v = "error";
                c.processing.samplingErrors = y;
              }
            }
            devAppend(
              {
                source: r,
                version: i,
                endpoint: a,
                level: v,
                time: l,
                phase: n,
                message:
                  "development capture: " +
                  n +
                  (c.responseAfter ? " changed=" + c.responseAfter.changed : ""),
              },
              c,
            );
          } catch (e) {
            try {
              devHalt(
                u,
                e.message === "capture-body-limit" ? "capture-body-limit" : "capture-serialization-failed",
              );
            } catch (e) {}
          }
        }
        function read(e) {
          var r = a.read(e);
          if (!r) return null;
          if (typeof r !== "string" || r.length > 131072) throw new Error("invalid-store");
          return JSON.parse(r);
        }
        function config() {
          var e = read(r);
          if (!e || typeof e.session !== "string" || !/^[a-z0-9-]{1,80}$/.test(e.session)) return null;
          return e;
        }
        function write(e, r) {
          if (a.write(JSON.stringify(e), r) !== true) throw new Error("write-failed");
        }
        function shared(e) {
          ytDiagnosticPurgeLegacy();
          var r = read(o);
          if (r) return r;
          var t = [];
          l.forEach(function (r) {
            var n = read("ytads.logger." + r + ".v1");
            if (!n || n.session !== e.session || !Array.isArray(n.entries)) return;
            n.entries.slice(-300).forEach(function (e) {
              if (!e || typeof e.message !== "string") return;
              var n =
                e.message.indexOf("changed:") === 0
                  ? "info"
                  : e.message === "pass: parse/schema check failed"
                    ? "error"
                    : /^(pass: (removed=|mode=|non-UMP))/.test(e.message)
                      ? "debug"
                      : "warn";
              t.push({
                source: r,
                level: n,
                time: e.time,
                version: e.version,
                endpoint: e.endpoint,
                message: e.message,
              });
            });
          });
          t.sort(function (e, r) {
            return String(e.time).localeCompare(String(r.time));
          });
          var n = JSON.stringify({ session: e.session, entries: t.slice(-c), captureBytes: 0 });
          if (devUTF8Size(n) > 131072) {
            devHalt(e, "legacy-migration-limit");
            return { session: e.session, entries: t, captureBytes: 0, migrationDeferred: true };
          }
          if (a.write(n, o) !== true) throw new Error("write-failed");
          l.forEach(function (e) {
            a.write(undefined, "ytads.logger." + e + ".v1");
          });
          return JSON.parse(n);
        }
        function records(e) {
          var r = [];
          if (!e) return r;
          var t = shared(e);
          if (!t || t.session !== e.session || !Array.isArray(t.entries)) return r;
          t.entries.slice(-c).forEach(function (t) {
            if (
              !t ||
              l.indexOf(t.source) === -1 ||
              !Object.prototype.hasOwnProperty.call(h, t.level) ||
              typeof t.time !== "string" ||
              !/^\d{4}-\d\d-\d\dT[\d:.]+Z$/.test(t.time) ||
              typeof t.version !== "string" ||
              !/^\d+\.\d+\.\d+$/.test(t.version) ||
              !/^(player|get_watch|browse|next|search|reel_watch_sequence|log_event|config|initplayback|ad_break|ump|unknown)$/.test(
                t.endpoint,
              ) ||
              typeof t.message !== "string" ||
              t.message.length > 600 ||
              /[\r\n<>]/.test(t.message)
            )
              return;
            var n = {
              time: t.time,
              source: t.source,
              level: t.level,
              version: t.version,
              endpoint: t.endpoint,
              message: t.message,
            };
            if (t.timing && typeof t.timing === "object") {
              var a = {},
                i = [
                  "capturePrepareMs",
                  "sampleWriteMs",
                  "scriptBeforeIndexCommitMs",
                  "jsBeforeIndexCommitMs",
                  "runtimeBeforeIndexCommitMs",
                ];
              for (var o = 0; o < i.length; o++) {
                var s = t.timing[i[o]];
                if (typeof s === "number" && Number.isFinite(s) && s >= 0 && s <= 6e5) a[i[o]] = s;
              }
              if (Object.keys(a).length) n.timing = a;
            }
            if (
              t.captureRef &&
              typeof t.captureRef.prefix === "string" &&
              /^ytads\.capture\.[a-z0-9-]+\.[a-z0-9-]+\.$/.test(t.captureRef.prefix) &&
              t.captureRef.prefix.indexOf("ytads.capture." + e.session + ".") === 0 &&
              Number.isInteger(t.captureRef.chunks) &&
              t.captureRef.chunks > 0 &&
              t.captureRef.chunks <= 256 &&
              Number.isInteger(t.captureRef.chars) &&
              t.captureRef.chars > 0 &&
              t.captureRef.chars <= 33554432
            ) {
              n.captureRef = t.captureRef;
              n.phase = t.phase;
            } else if (t.captureRef) n.captureError = "invalid-capture-reference";
            r.push(n);
          });
          r.sort(function (e, r) {
            return e.time < r.time ? -1 : e.time > r.time ? 1 : 0;
          });
          return r;
        }
        function response(e, r, t, n) {
          var a = {
            "Content-Type": t || "text/html; charset=utf-8",
            "Cache-Control": "no-store",
            "X-Content-Type-Options": "nosniff",
            "Content-Security-Policy":
              "default-src 'none'; style-src 'unsafe-inline'; form-action 'self'; base-uri 'none'; frame-ancestors 'none'",
          };
          Object.keys(n || {}).forEach(function (e) {
            a[e] = n[e];
          });
          return { response: { status: e, headers: a, body: r } };
        }
        function developmentExport(e, r) {
          var t = [];
          var n = r.map(function (e) {
            var r = { summary: e, capture: null };
            if (!e.captureRef) {
              if (e.captureError) {
                r.captureError = e.captureError;
                t.push({ time: e.time, source: e.source, reason: e.captureError });
              }
              return r;
            }
            try {
              var n = [];
              for (var i = 0; i < e.captureRef.chunks; i++) {
                var o = a.read(e.captureRef.prefix + i);
                if (typeof o !== "string" || o.length > 131072) throw new Error("missing-or-invalid-chunk");
                n.push(o);
              }
              var s = n.join("");
              if (s.length !== e.captureRef.chars) throw new Error("capture-length-mismatch");
              if (devChecksum(s) !== e.captureRef.checksum) throw new Error("capture-checksum-mismatch");
              var u = JSON.parse(s);
              if (u.schema !== 1 || u.source !== e.source || u.time !== e.time || u.phase !== e.phase)
                throw new Error("capture-metadata-mismatch");
              r.capture = u;
            } catch (n) {
              r.captureError = "capture-unavailable-or-corrupt";
              t.push({ time: e.time, source: e.source, reason: r.captureError });
            }
            return r;
          });
          return {
            schema: 1,
            exportedAt: new Date().toISOString(),
            session: (e && e.session) || null,
            recording: !!(e && e.enabled),
            stoppedReason: (e && e.haltReason) || null,
            coverage: coverage(r),
            settings: {
              qualityResearch: typeof $loon === "string" && devFlag(g.quality_research),
              mediaCaptureMode: g.media_capture_mode === "full" ? "full" : "headers",
              rawCapture: devFlag(g.capture_raw),
              summaryMinimumLevel: y,
              budgetMB: [16, 32, 64].indexOf(Number(g.capture_budget)) >= 0 ? Number(g.capture_budget) : 32,
            },
            completeness: {
              allReferencedSamplesReadable: t.length === 0,
              stoppedDueToLimitOrError: !!(e && e.haltReason),
              issues: t,
              limitations: [
                "Only matched player/get_watch/browse/next/search/reel_watch_sequence/log_event/config/initplayback/player/ad_break and enabled UMP response scripts; not all YouTube traffic.",
                "Media headers mode does not buffer media bodies; full mode waits for complete bodies. Each event records its actual bodyBuffering value.",
                "Runtime bodies may already be decoded; these are not TLS/HTTP wire bytes.",
                "Missing runtime bodies are marked unavailable; before/after transport headers are not reconstructed.",
                "URL/method hashes are grouping hints, not guaranteed request/response pairs.",
                "Index is refreshed after sample writes; Loon has no atomic append, so simultaneous final commits may still lose entries.",
                "Script timeouts, TLS failures and requests bypassing MitM are not observed.",
              ],
            },
            events: n,
          };
        }
        function exportPage() {
          var e = "(" + browserExport.toString() + ")();";
          return response(
            200,
            '<!doctype html><html lang="zh-CN"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>导出 YouTube 日志</title><p id="status">正在读取本地记录，请保持 Loon 运行…</p><a id="save" hidden>保存日志文件</a><p>文件生成后，轻点“保存日志文件”。在 Safari 中也可通过“分享”菜单选择“存储到文件”。</p><script>' +
              e +
              "<\/script></html>",
            "text/html; charset=utf-8",
            {
              "Content-Security-Policy":
                "default-src 'none'; script-src 'unsafe-inline'; connect-src 'self'; base-uri 'none'; frame-ancestors 'none'",
            },
          );
        }
        async function browserExport(e) {
          function shanghaiTime(e) {
            var r = typeof e === "string" ? Date.parse(e) : NaN;
            if (!Number.isFinite(r)) return "unavailable";
            var t = new Date(r + 8 * 60 * 60 * 1e3);
            return Number.isFinite(t.getTime()) ? t.toISOString().replace(/Z$/, "+08:00") : "unavailable";
          }
          var r = document.getElementById("status"),
            t = document.getElementById("save"),
            n = document.getElementById("download");
          if (n && n.disabled) return;
          if (n) n.disabled = true;
          try {
            if (e) {
              if (e.preventDefault) e.preventDefault();
              var a = await fetch("/pause", { method: "POST", cache: "no-store" });
              if (!a.ok) throw new Error("暂停失败，请检查 Loon 是否正在运行。");
              var i = document.getElementById("recording-state"),
                o = document.getElementById("start-recording"),
                s = document.getElementById("pause-recording");
              if (i) {
                i.textContent = "已暂停";
                i.className = "status";
              }
              if (o) o.disabled = false;
              if (s) s.disabled = true;
              ["mark-ad", "mark-content", "mark-quality-auto", "mark-quality-highest"].forEach(function (e) {
                var r = document.getElementById(e);
                if (r) r.disabled = true;
              });
              var u = document.getElementById("mark-note");
              if (u) u.textContent = "开始记录后，即可标记正在播放的是广告还是正片。";
            }
            r.textContent = "正在生成日志文件，请保持 Loon 运行…";
            async function get(e) {
              var r = await fetch(e, { cache: "no-store" });
              if (!r.ok)
                throw new Error("读取本地记录失败（" + r.status + "），请暂停记录后重新导出。");
              return await r.json();
            }
            function checksum(e) {
              var r = 2166136261;
              for (var t = 0; t < e.length; t++) {
                r ^= e.charCodeAt(t);
                r = Math.imul(r, 16777619);
              }
              return "fnv1a32-utf16:" + ("00000000" + (r >>> 0).toString(16)).slice(-8);
            }
            function value(e) {
              if (e === null) return "null";
              if (e === undefined) return "unavailable";
              return typeof e === "string" ? e.replace(/\r/g, "\\r").replace(/\n/g, "\\n") : String(e);
            }
            function structure(e, r, t, n) {
              var a = new Array(n + 1).join("  ");
              if (r === null || r === undefined || typeof r !== "object") {
                t.push(a + e + ": " + value(r));
                return;
              }
              if (Array.isArray(r)) {
                t.push(a + e + ": array(" + r.length + ")");
                for (var i = 0; i < r.length; i++) structure("[" + i + "]", r[i], t, n + 1);
                return;
              }
              if (
                Object.prototype.hasOwnProperty.call(r, "field") &&
                Object.prototype.hasOwnProperty.call(r, "wire")
              ) {
                var o = ["field", "wire", "bytes", "value"],
                  s = [],
                  u = Object.keys(r).sort();
                for (var l = 0; l < o.length; l++)
                  if (
                    Object.prototype.hasOwnProperty.call(r, o[l]) &&
                    (r[o[l]] === null || typeof r[o[l]] !== "object")
                  ) {
                    s.push(o[l] + "=" + JSON.stringify(r[o[l]]));
                    u.splice(u.indexOf(o[l]), 1);
                  }
                t.push(a + e + ": " + s.join(" "));
                for (var f = 0; f < u.length; f++) structure(u[f], r[u[f]], t, n + 1);
                return;
              }
              var d = Object.keys(r).sort();
              t.push(a + e + ": object(" + d.length + ")");
              for (var c = 0; c < d.length; c++) structure(d[c], r[d[c]], t, n + 1);
            }
            function body(e, r, t) {
              t.push(e + ":");
              if (r && r.reference) {
                t.push("  Reference: " + value(r.reference));
                return;
              }
              if (!r || r.available !== true) {
                t.push("  Available: false");
                t.push("  Reason: " + value(r && r.reason));
                if (r && r.bytes !== undefined) t.push("  Bytes: " + value(r.bytes));
                if (r && r.structure) structure("Structure", r.structure, t, 1);
                return;
              }
              t.push("  Available: true");
              t.push("  Encoding: " + value(r.encoding));
              t.push("  Bytes: " + value(r.bytes));
              if (Object.prototype.hasOwnProperty.call(r, "data")) {
                var n = r.encoding === "base64" ? "BASE64" : "UTF-8 TEXT";
                t.push("  ----- BEGIN " + n + " -----");
                t.push(String(r.data));
                t.push("  ----- END " + n + " -----");
              }
            }
            function exchange(e, r, t) {
              if (!r) {
                t.push(e + ": unavailable");
                return;
              }
              t.push(e + ":");
              var n = ["url", "method", "status", "synthetic", "changed", "transportHeadersRecomputedByLoon"];
              for (var a = 0; a < n.length; a++)
                if (Object.prototype.hasOwnProperty.call(r, n[a]))
                  t.push("  " + n[a] + ": " + value(r[n[a]]));
              if (Object.prototype.hasOwnProperty.call(r, "headers")) structure("headers", r.headers, t, 1);
              if (Object.prototype.hasOwnProperty.call(r, "h2_trailers"))
                structure("h2_trailers", r.h2_trailers, t, 1);
              if (Object.prototype.hasOwnProperty.call(r, "body")) body("  body", r.body, t);
            }
            function eventText(e, r, t, n) {
              var a = [
                "",
                "================================================================================",
                "EVENT " +
                  (e + 1) +
                  " | " +
                  value(r.endpoint) +
                  " | " +
                  value(r.phase) +
                  " | " +
                  String(r.level).toUpperCase(),
                "================================================================================",
                "Time: " + shanghaiTime(r.time),
                "Level: " + String(r.level).toUpperCase(),
                "Source: " + r.source,
                "Version: " + r.version,
                "Endpoint: " + r.endpoint,
                "Phase: " + value(r.phase),
                "Summary: " + r.message,
              ];
              if (r.timing) structure("Capture-Timing-Ms", r.timing, a, 0);
              if (n) a.push("Capture-Error: " + n);
              if (!t) {
                a.push("Capture: unavailable");
                return a.join("\n") + "\n";
              }
              a.push("Runtime: " + value(t.runtime));
              structure("Correlation", t.correlation, a, 0);
              structure("Processing", t.processing, a, 0);
              if (t.qualityResearch) structure("Quality-Research", t.qualityResearch, a, 0);
              exchange("Request-Inner-Before", t.requestInner, a);
              exchange("Request-Inner-After", t.requestInnerAfter, a);
              exchange("Request-Before", t.request, a);
              exchange("Request-After", t.requestAfter, a);
              exchange("Response-Before", t.responseBefore, a);
              exchange("Response-After", t.responseAfter, a);
              return a.join("\n") + "\n";
            }
            function eventGap(e, r) {
              if (r === 0) return "unavailable";
              var t = Date.parse(e[r].time),
                n = Date.parse(e[r - 1].time);
              return Number.isFinite(t) && Number.isFinite(n) && t >= n ? t - n : "unavailable";
            }
            var l = await get("/export-manifest.json");
            var f = l.rows,
              d = l.data,
              c = [],
              p = [];
            c.push(
              [
                "YouTube full diagnostic log",
                "Format-Version: 4",
                "Time-Zone: Asia/Shanghai (UTC+08:00)",
                "Exported-Time: " + shanghaiTime(d.exportedAt),
                "Session: " + value(d.session),
                "Recording: " + (d.recording ? "on" : "paused"),
                "Stopped-Reason: " + value(d.stoppedReason),
                "Entries: " + f.length,
                "Recorded-Endpoints: " + d.coverage.summary,
                "Playback-Initialization-Observed: " + d.coverage.hasPlaybackInitialization,
                "Initialization-Versions: " + d.coverage.initializationVersions.join(","),
                "Structure-Capture-Enabled: " + value(d.settings.rawCapture),
                "Media-Capture-Mode-At-Export: " + value(d.settings.mediaCaptureMode),
                "Quality-Research-At-Export: " + value(d.settings.qualityResearch),
                "Summary-Minimum-Level: " + value(d.settings.summaryMinimumLevel),
                "Capture-Budget-MB: " + value(d.settings.budgetMB),
                "Scope: browse, refresh/config, player, initplayback, ad-break, Shorts and UMP media events matched by the plugin",
                "Body-Storage: redacted protocol structure only",
                "Privacy: credentials, raw bodies, config keys, media content and unknown values are removed before storage; quality research retains only whitelisted format metadata, not signed query values",
                "Completeness: best-effort Loon script capture; see LIMITATIONS at end",
                "",
              ].join("\n"),
            );
            c.push(
              "\nEvent timeline / TIMELINE\n" +
                "Note: Δ  is the interval since the previous event, not the request duration; the number matches the EVENT below.\n" +
                "No. | Shanghai time | Level | API | Phase | Δ(ms) | Summary\n",
            );
            for (var v = 0; v < f.length; v++) {
              var g = f[v];
              c.push(
                [
                  v + 1,
                  shanghaiTime(g.time),
                  String(g.level).toUpperCase(),
                  value(g.endpoint),
                  value(g.phase),
                  eventGap(f, v),
                  value(g.message),
                ].join(" | ") + "\n",
              );
            }
            c.push("\nEvent details / DETAILS\n");
            for (var h = 0; h < f.length; h++) {
              var y = f[h],
                m = null,
                b = y.captureError || null;
              r.textContent = "正在读取记录 " + (h + 1) + " / " + f.length;
              if (y.captureRef) {
                var w = y.captureRef,
                  S = [];
                for (var k = 0; k < w.chunks; k++) {
                  var x = await get("/export-chunk/" + l.session + "/" + h + "/" + k);
                  if (typeof x.chunk !== "string")
                    throw new Error("本地样本分块无效，请重新导出。");
                  S.push(x.chunk);
                }
                var _ = S.join("");
                if (_.length !== w.chars || checksum(_) !== w.checksum)
                  throw new Error("样本校验失败，请保留现有记录并检查存储空间。");
                m = JSON.parse(_);
                if (m.schema !== 1 || m.source !== y.source || m.time !== y.time || m.phase !== y.phase)
                  throw new Error("样本元数据不匹配，请重新导出。");
              } else if (b) p.push(shanghaiTime(y.time) + " " + y.source + " " + b);
              c.push(eventText(h, y, m, b));
            }
            c.push(
              "\n================================================================================\nLIMITATIONS\n================================================================================\n",
            );
            for (var A = 0; A < d.completeness.limitations.length; A++)
              c.push(A + 1 + ". " + d.completeness.limitations[A] + "\n");
            c.push("All-Referenced-Samples-Readable: " + (p.length === 0) + "\n");
            for (A = 0; A < p.length; A++) c.push("Issue: " + p[A] + "\n");
            var O = new Blob(c, { type: "text/plain;charset=utf-8" });
            if (t.href && t.href.indexOf("blob:") === 0) URL.revokeObjectURL(t.href);
            t.href = URL.createObjectURL(O);
            t.download = "YouTube-" + shanghaiTime(d.exportedAt).replace(/[:.]/g, "-") + ".log";
            t.hidden = false;
            r.textContent =
              "日志文件已生成，共 " +
              f.length +
              " 条记录。正在下载，如 Safari 未提示下载，请轻点“保存日志文件”。";
            t.click();
          } catch (E) {
            r.textContent = E.message || "导出失败，请检查 Loon 是否正在运行。";
            t.hidden = true;
          } finally {
            if (n) n.disabled = false;
          }
        }
        function exportRows(e) {
          return records(e);
        }
        function coverage(e) {
          var r = [
            "browse",
            "next",
            "search",
            "config",
            "log_event",
            "initplayback",
            "player",
            "get_watch",
            "ad_break",
            "reel_watch_sequence",
            "ump",
          ];
          var t = {},
            n = [],
            a = [],
            i = false;
          for (var o = 0; o < r.length; o++) t[r[o]] = 0;
          for (o = 0; o < e.length; o++) {
            var s = e[o];
            if (!Object.prototype.hasOwnProperty.call(t, s.endpoint)) continue;
            t[s.endpoint]++;
            if (/^(initplayback|player|get_watch)$/.test(s.endpoint)) {
              i = true;
              if (s.endpoint === "initplayback" && s.phase === "response" && s.source === "YouTubeLogger")
                continue;
              if (/^\d+\.\d+\.\d+$/.test(s.version) && n.indexOf(s.version) < 0) n.push(s.version);
            }
          }
          for (o = 0; o < r.length; o++) a.push(r[o] + "=" + t[r[o]]);
          return {
            counts: t,
            summary: a.join(" / "),
            hasPlaybackInitialization: i,
            initializationVersions: n,
          };
        }
        function page(e, r) {
          function escape(e) {
            return String(e).replace(/[&<>"']/g, function (e) {
              return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[e];
            });
          }
          function time(e) {
            var r = Date.parse(e),
              t = new Date(r + 8 * 36e5);
            return Number.isFinite(r) && Number.isFinite(t.getTime())
              ? t.toISOString().slice(5, 23).replace("T", " ")
              : "时间未知";
          }
          var t = !!(e && e.enabled === true),
            n = !!(e && e.haltReason),
            a = 0,
            i = 0;
          var o = [16, 32, 64].indexOf(Number(g.capture_budget)) >= 0 ? Number(g.capture_budget) : 32;
          var s = {
            "user mark: ad-playing": "已标记正在播放广告",
            "user mark: content-playing": "已标记正在播放正片",
            "user mark: quality-auto-selected": "已标记切换到自动画质",
            "user mark: quality-highest-manually-selected": "已标记手动选择最高画质",
          };
          var u = {
            YouTubeFeed: "信息流",
            YouTubePlayback: "播放器",
            YouTubeConfig: "配置",
            YouTubeLogger: "调试日志",
          };
          for (var l = 0; l < r.length; l++) {
            if (r[l].level === "error") a++;
            if (Object.prototype.hasOwnProperty.call(s, r[l].message)) i++;
          }
          var f = r
            .slice(-20)
            .reverse()
            .map(function (e) {
              var r = Object.prototype.hasOwnProperty.call(s, e.message),
                t = r ? s[e.message] : e.message;
              var n = e.phase === "request" ? "请求" : e.phase === "response" ? "响应" : "摘要";
              return (
                '<article class="record"><div class="record-head"><time datetime="' +
                escape(e.time) +
                '">' +
                escape(time(e.time)) +
                '</time><span class="result ' +
                (e.level === "error" ? "error" : e.level === "warn" ? "warn" : "") +
                '">' +
                escape(e.level.toUpperCase()) +
                '</span></div><p class="endpoint">' +
                (r ? "手动标记" : escape(e.endpoint)) +
                '</p><p class="record-message">' +
                escape(t) +
                '</p><div class="record-meta"><span>' +
                escape(u[e.source] || "历史记录") +
                "</span><span>" +
                n +
                "</span>" +
                (e.captureRef ? "<span>含脱敏结构</span>" : "") +
                "</div></article>"
              );
            })
            .join("");
          var c =
            '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 256 256"><rect width="256" height="256" rx="56" fill="#f03"/><rect x="38" y="66" width="180" height="124" rx="34" fill="#fff"/><path d="M110 98l51 30-51 30z" fill="#f03"/></svg>';
          var p =
            ':root{color-scheme:light dark;--bg:#f6f7fb;--panel:#fff;--text:#202532;--muted:#6d7485;--line:#e8ebf1;--accent:#ce1738;--soft:#fff0f2;--green:#138356;--danger:#bd3045;--amber:#99600b}*{box-sizing:border-box}body{margin:0;background:var(--bg);color:var(--text);font:15px/1.6 -apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif}main{max-width:760px;margin:0 auto;padding:24px 18px 40px;padding-bottom:calc(40px + env(safe-area-inset-bottom))}.brand-icon{width:48px;height:48px;flex:none}.brand-icon svg{display:block;width:100%;height:100%}.heading{display:flex;align-items:center;gap:12px}header{display:flex;align-items:center;justify-content:space-between;gap:12px;margin:8px 0 22px}h1{font-size:24px;letter-spacing:-.5px;margin:0}.eyebrow{color:var(--accent);font-size:12px;font-weight:700;letter-spacing:2px;margin:0 0 5px}.status{font-size:12px;white-space:nowrap;border-radius:24px;padding:6px 12px;background:var(--line);color:var(--muted)}.status.on{background:#e5f5ed;color:var(--green)}.stats{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px;margin-bottom:16px}.stat,.panel{background:var(--panel);border:1px solid var(--line);border-radius:18px}.stat{padding:16px 12px}.stat strong{display:block;font-size:27px;line-height:1.2}.stat span{display:block;margin-top:7px;color:var(--muted);font-size:12px}.panel{padding:18px;margin-top:16px}h2{font-size:17px;margin:0 0 12px}.section-title{display:flex;justify-content:space-between;align-items:center;gap:8px}.section-title small{font-size:12px;color:var(--muted);font-weight:400}p{margin:8px 0;color:var(--muted)}.actions{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}a,button{-webkit-tap-highlight-color:transparent;display:block;width:100%;border:1px solid var(--line);border-radius:12px;background:var(--panel);color:var(--text);font:inherit;font-weight:600;text-decoration:none;text-align:center;padding:12px;min-height:48px;cursor:pointer}.primary{background:var(--accent);color:white;border-color:var(--accent)}form{margin:0}.clear{color:var(--danger);background:var(--soft);border-color:transparent}.clear-form{grid-column:1/-1}.note{font-size:13px;margin-top:14px}.settings{display:flex;flex-wrap:wrap;gap:6px 14px;margin-top:14px;color:var(--muted);font-size:12px}.notice{padding:12px 16px;background:var(--soft);color:var(--danger);border-radius:12px;margin-bottom:16px;font-size:13px}.empty{text-align:center;padding:18px 10px}.empty strong{display:block;margin-bottom:8px}.record{border-top:1px solid var(--line);padding:14px 0}.record:last-child{padding-bottom:0}.record-head,.record-meta{display:flex;justify-content:space-between;gap:8px;color:var(--muted);font-size:12px}.result{color:var(--accent)}.result.error{color:var(--danger)}.result.warn{color:var(--amber)}.endpoint{color:var(--text);font:13px/1.6 ui-monospace,monospace;overflow-wrap:anywhere;margin:9px 0 4px}.record-message{font-size:13px;overflow-wrap:anywhere;margin:4px 0 9px}.record-meta{justify-content:flex-start;flex-wrap:wrap;gap:8px 16px}details{color:var(--muted);font-size:13px}details+details{border-top:1px solid var(--line);margin-top:14px;padding-top:14px}summary{cursor:pointer;color:var(--text);font-weight:600}footer{font-size:12px;color:var(--muted);text-align:center;margin-top:22px}button:disabled{opacity:.45;cursor:default}button:focus-visible,a:focus-visible,summary:focus-visible{outline:2px solid var(--accent);outline-offset:3px}[hidden]{display:none!important}#status{font-size:13px;overflow-wrap:anywhere}#status:empty{display:none}#save{margin-top:10px}.quality-actions{margin-top:10px}@media(prefers-color-scheme:dark){:root{--bg:#14151b;--panel:#20222c;--text:#f1f2f7;--muted:#a4aabd;--line:#343744;--soft:#35232a;--accent:#ff6e87;--danger:#ff9ba9;--amber:#f0c16f}.status.on{background:#18372d;color:#8de0b8}.primary{color:#29141a}}@media(max-width:360px){main{padding:16px 12px}h1{font-size:21px}.stat{padding:14px 9px}.panel{padding:14px}.actions button,.actions a{padding:11px 8px;font-size:14px}}';
          return (
            '<!doctype html><html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="light dark"><title>YouTube 调试日志</title><link rel="icon" type="image/svg+xml" href="data:image/svg+xml,' +
            encodeURIComponent(c) +
            '"><style>' +
            p +
            "</style></head><body><main>" +
            '<header><div class="heading"><div class="brand-icon" aria-hidden="true">' +
            c +
            '</div><div><p class="eyebrow">YOUTUBE</p><h1>调试日志</h1></div></div><span id="recording-state" class="status' +
            (t ? " on" : "") +
            '">' +
            (t ? "● 记录中" : n ? "已停止" : "已暂停") +
            "</span></header>" +
            (n
              ? '<div class="notice" role="status">日志已满或存储异常，记录已停止。请先下载日志，再清空重试。</div>'
              : "") +
            '<section class="stats" aria-label="日志统计"><div class="stat"><strong>' +
            r.length +
            '</strong><span>已保存记录</span></div><div class="stat"><strong>' +
            a +
            '</strong><span>错误记录</span></div><div class="stat"><strong>' +
            i +
            "</strong><span>手动标记</span></div></section>" +
            '<section class="panel"><h2>日志管理</h2><div class="actions"><button class="primary" id="download" type="button">下载日志</button><a href="/">刷新记录</a><form method="post" action="/start"><button id="start-recording" type="submit"' +
            (t ? " disabled" : "") +
            '>开始记录</button></form><form method="post" action="/pause"><button id="pause-recording" type="submit"' +
            (!t ? " disabled" : "") +
            '>暂停记录</button></form><form class="clear-form" method="post" action="/clear"><button class="clear" type="submit">清空日志并暂停</button></form></div><p id="status" role="status" aria-live="polite"></p><a id="save" hidden>保存日志文件</a><div class="settings"><span>日志级别 ' +
            escape(y.toUpperCase()) +
            "</span><span>媒体采样 " +
            (g.media_capture_mode === "full" ? "完整采样" : "仅响应头") +
            "</span><span>容量上限 " +
            o +
            ' MB</span></div><p class="note">下载时会自动暂停记录，并在本页生成 .log 文件。开始记录会保留已有日志，清空后无法恢复。</p>' +
            (typeof $loon === "string"
              ? '<p class="note">在主插件中关闭调试日志后，下次命中接口时会自动清空日志。如需保留，请先下载。</p>'
              : "") +
            "</section>" +
            '<section class="panel"><h2>播放状态标记</h2><div class="actions"><form method="post" action="/mark-ad"><button id="mark-ad" type="submit"' +
            (!t ? " disabled" : "") +
            '>正在播放广告</button></form><form method="post" action="/mark-content"><button id="mark-content" type="submit"' +
            (!t ? " disabled" : "") +
            ">正在播放正片</button></form></div>" +
            (typeof $loon === "string" && devFlag(g.quality_research)
              ? '<div class="actions quality-actions"><form method="post" action="/mark-quality-auto"><button id="mark-quality-auto" type="submit"' +
                (!t ? " disabled" : "") +
                '>已切换到自动画质</button></form><form method="post" action="/mark-quality-highest"><button id="mark-quality-highest" type="submit"' +
                (!t ? " disabled" : "") +
                ">已选最高画质</button></form></div>"
              : "") +
            '<p class="note" id="mark-note">' +
            (t
              ? "轻点上方按钮标记当前播放状态，方便在日志中定位问题。"
              : "开始记录后，即可标记正在播放的是广告还是正片。") +
            "</p></section>" +
            '<section class="panel"><h2 class="section-title">最近记录 <small>最多显示 20 条</small></h2>' +
            (f ||
              '<div class="empty"><strong>暂无记录</strong><p>' +
                (t
                  ? "打开 YouTube，刷新首页或播放视频，然后返回本页刷新记录。"
                  : "轻点“开始记录”，在 YouTube 中复现问题，然后返回本页刷新记录。") +
                "</p></div>") +
            "</section>" +
            '<section class="panel"><details><summary>采样设置与日志级别</summary><p>调试采样' +
            (devFlag(g.capture_raw) ? "已开启，保存脱敏后的数据结构" : "已关闭，仅保存摘要") +
            "。默认只记录媒体响应头，无需等待响应正文。完整采样用于开发分析，可能增加播放延迟。</p><p>可在主插件中选择日志级别。info 保留完整的脱敏记录，debug 还会保留调试信息，warn 仅保留警告和错误，error 仅保留错误。调整级别只影响新记录。</p><p>共享索引最多保存 600 条记录，大小上限为 128 KiB。脱敏样本的容量上限由你设置。达到上限后会停止记录并保留已有数据，请先下载再清空。</p><p>在 Loon 中，暂停记录只会停止写入日志。关闭调试日志可同时停止媒体采样，切换到仅记录响应头可停止缓冲媒体正文。在 Stash 页面暂停记录也会停止媒体采样。</p>" +
            (typeof $loon === "string" && devFlag(g.quality_research)
              ? "<p>已开启画质调试采样。SABR 候选字段无法反映实际播放画质，请对照菜单选项和设备显示效果。采样会读取较小的媒体 POST 请求正文，完成后请关闭画质调试采样。</p>"
              : "") +
            "</details><details><summary>隐私与记录范围</summary><p>记录只保存在本机，包含安全的传输头字段、脱敏后的协议结构、广告标记和处理结果。写入前会移除令牌、Cookie、账号标识、密钥和媒体正文。</p><p>仅记录脚本实际匹配的请求。脚本无法读取代理连接、证书和脚本超时记录。并发写入时可能遗漏部分事件。</p><p>下载后可在 Safari 中保存，也可通过“分享”菜单选择“存储到文件”。</p></details></section>" +
            "<footer>上海时间 · Asia/Shanghai · UTC+08:00 · 精确到毫秒<br>YouTube 调试日志 " +
            d +
            '</footer></main><script>document.getElementById("download").onclick=' +
            browserExport.toString() +
            ";<\/script></body></html>"
          );
        }
        function run() {
          if (g.log_enabled !== true && g.log_enabled !== "true") {
            if (typeof e !== "undefined") {
              if (/^http:\/\/youtube-logs\.invalid(?::80)?(?:\/|$)/.test(e.url || ""))
                return response(
                  403,
                  "请先在主插件中开启调试日志。",
                  "text/plain; charset=utf-8",
                );
              return {};
            }
            return {
              title: "YouTube 调试日志",
              content: "请先在主插件中开启调试日志。",
            };
          }
          if (typeof e !== "undefined") {
            var n = p.exec(e.url || "");
            var i = v.exec(e.url || "");
            if (n || i) {
              var s = n ? n[1].toLowerCase() : i[1].toLowerCase();
              var u = /^(browse|next|search)$/i.test(s)
                ? "YouTubeFeed"
                : /^(log_event|config|initplayback)$/i.test(s)
                  ? "YouTubeConfig"
                  : n || s === "videoplayback"
                    ? "YouTubePlayback"
                    : "YouTubeLogger";
              var h =
                s === "reel/reel_watch_sequence" ? "reel_watch_sequence" : s === "videoplayback" ? "ump" : s;
              var y =
                typeof $loon === "string" &&
                devFlag(g.quality_research) &&
                !!i &&
                s === "videoplayback" &&
                String(e.method || "GET").toUpperCase() === "POST" &&
                typeof t === "undefined";
              var b = !y && (typeof t === "undefined" || (!!i && g.media_capture_mode !== "full"));
              if (i)
                m.push(
                  (s === "initplayback" ? "initialization_response" : "media") +
                    (b
                      ? ": headers_only=true body_buffering=false"
                      : y
                        ? ": quality_request=true body_buffering=true"
                        : ": development_response=true body_buffering=true"),
                );
              if (i && s === "initplayback" && typeof t !== "undefined") u = "YouTubeLogger";
              devCapture(u, typeof t !== "undefined" ? "response" : "request", h, d, {}, b);
              return {};
            }
          }
          if (typeof e === "undefined") {
            if (typeof $notification !== "undefined")
              $notification.post(
                "YouTube 调试日志",
                "轻点打开日志页",
                "可开始或暂停记录，也可下载 .log 文件。",
                { openUrl: f },
              );
            return {
              title: "YouTube 调试日志",
              content:
                "请在浏览器中打开 " + f + "，轻点“开始记录”，复现问题后下载日志。",
            };
          }
          var w = /^http:\/\/youtube-logs\.invalid(?::80)?(\/[^?#]*)?(?:\?[^#]*)?$/.exec(e.url || "");
          if (!w) return {};
          var S = w[1] || "/";
          var k = String(e.method || "GET").toUpperCase();
          if (k !== "GET" && k !== "POST")
            return response(405, "不支持此请求方法", "text/plain; charset=utf-8", { Allow: "GET, POST" });
          if (k === "POST") {
            var x = e.headers || {},
              _ = Object.keys(x);
            for (var A = 0; A < _.length; A++) {
              var O = _[A].toLowerCase(),
                E = String(x[_[A]]);
              if (
                (O === "origin" &&
                  E !== "http://youtube-logs.invalid" &&
                  E !== "http://youtube-logs.invalid:80") ||
                (O === "sec-fetch-site" && E.toLowerCase() === "cross-site")
              )
                return response(403, "已拒绝跨站请求", "text/plain; charset=utf-8");
            }
          }
          var C = S === "/clear" ? null : config();
          if (
            S === "/start" ||
            S === "/pause" ||
            S === "/clear" ||
            S === "/mark-ad" ||
            S === "/mark-content" ||
            S === "/mark-quality-auto" ||
            S === "/mark-quality-highest"
          ) {
            if (k !== "POST")
              return response(405, "请使用日志页上的按钮操作。", "text/plain; charset=utf-8", {
                Allow: "POST",
              });
            if (
              S === "/mark-ad" ||
              S === "/mark-content" ||
              S === "/mark-quality-auto" ||
              S === "/mark-quality-highest"
            ) {
              if (/^\/mark-quality-/.test(S) && !(typeof $loon === "string" && devFlag(g.quality_research)))
                return response(
                  403,
                  "请先在 Loon 主插件中开启画质调试采样。",
                  "text/plain; charset=utf-8",
                );
              if (!C || C.enabled !== true)
                return response(
                  409,
                  "请先开始记录，再标记播放状态。",
                  "text/plain; charset=utf-8",
                );
              if (
                !devAppend(
                  {
                    source: "YouTubeLogger",
                    version: d,
                    endpoint: "unknown",
                    time: new Date().toISOString(),
                    level: "info",
                    message:
                      "user mark: " +
                      (S === "/mark-ad"
                        ? "ad-playing"
                        : S === "/mark-content"
                          ? "content-playing"
                          : S === "/mark-quality-auto"
                            ? "quality-auto-selected"
                            : "quality-highest-manually-selected"),
                  },
                  null,
                )
              )
                return response(
                  507,
                  "标记保存失败，请先导出记录，再检查记录停止的原因。",
                  "text/plain; charset=utf-8",
                );
              return response(303, "", "text/plain; charset=utf-8", { Location: f });
            }
            if (S === "/clear") {
              C = {
                enabled: false,
                session: Date.now().toString(36) + "-" + Math.random().toString(36).slice(2, 12),
              };
              write(C, r);
              var T = null;
              try {
                T = read(o);
              } catch (e) {}
              if (T && Array.isArray(T.entries))
                T.entries.slice(0, c).forEach(function (e) {
                  var r = e && e.captureRef;
                  if (
                    !r ||
                    typeof r.prefix !== "string" ||
                    !/^ytads\.capture\.[a-z0-9-]+\.[a-z0-9-]+\.$/.test(r.prefix) ||
                    !Number.isInteger(r.chunks) ||
                    r.chunks < 1 ||
                    r.chunks > 256
                  )
                    return;
                  for (var t = 0; t < r.chunks; t++)
                    if (a.write(undefined, r.prefix + t) !== true) throw new Error("clear-chunk-failed");
                });
              write({ session: C.session, entries: [], captureBytes: 0 }, o);
              l.forEach(function (e) {
                if (a.write(undefined, "ytads.logger." + e + ".v1") !== true)
                  throw new Error("clear-legacy-failed");
              });
            } else {
              if (!C)
                C = { session: Date.now().toString(36) + "-" + Math.random().toString(36).slice(2, 12) };
              C.enabled = S === "/start";
              if (C.enabled) {
                delete C.haltReason;
                delete C.haltedAt;
              }
              shared(C);
              write(C, r);
            }
            return response(303, "", "text/plain; charset=utf-8", { Location: f });
          }
          if (k !== "GET")
            return response(405, "不支持此请求方法", "text/plain; charset=utf-8", { Allow: "GET" });
          if (S === "/export") return exportPage();
          if (S === "/export-manifest.json") {
            if (C && C.enabled)
              return response(
                409,
                "请先在日志页暂停记录，再导出日志。",
                "text/plain; charset=utf-8",
              );
            var R = exportRows(C);
            var j = developmentExport(C, []);
            j.coverage = coverage(R);
            return response(
              200,
              JSON.stringify({ session: (C && C.session) || "none", rows: R, data: j }),
              "application/json; charset=utf-8",
            );
          }
          var B = /^\/export-chunk\/([a-z0-9-]{1,80})\/(\d{1,3})\/(\d{1,3})$/.exec(S);
          if (B) {
            if (!C || C.enabled || C.session !== B[1])
              return response(
                409,
                "记录状态已变更，请暂停记录后重新导出。",
                "text/plain; charset=utf-8",
              );
            var N = Number(B[2]),
              $ = Number(B[3]);
            var I = exportRows(C);
            var U = I[N] && I[N].captureRef;
            if (!U || $ >= U.chunks) return response(404, "找不到样本", "text/plain; charset=utf-8");
            var L = a.read(U.prefix + $);
            if (typeof L !== "string" || L.length > 131072)
              return response(
                503,
                "样本分块缺失或损坏，已停止导出，以免生成不完整的文件。",
                "text/plain; charset=utf-8",
              );
            return response(200, JSON.stringify({ chunk: L }), "application/json; charset=utf-8");
          }
          if (S !== "/" && S !== "/download.log")
            return response(404, "找不到页面", "text/plain; charset=utf-8");
          var q = records(C);
          if (S === "/")
            return response(200, page(C, q), "text/html; charset=utf-8", {
              "Content-Security-Policy":
                "default-src 'none'; img-src data:; style-src 'unsafe-inline'; script-src 'unsafe-inline'; connect-src 'self'; form-action 'self'; base-uri 'none'; frame-ancestors 'none'",
            });
          return response(303, "", "text/plain; charset=utf-8", { Location: f + "export" });
        }
        var w;
        try {
          w = run();
        } catch (r) {
          if (
            typeof e !== "undefined" &&
            /^http:\/\/youtube-logs\.invalid(?::80)?(?:\/|$)/.test(e.url || "")
          ) {
            w = response(
              503,
              "无法存取日志。请确认脚本已更新，或在 Loon 日志中查看存储错误。",
              "text/plain; charset=utf-8",
            );
          } else
            w = { title: "YouTube 调试日志", content: "无法打开日志页，请检查脚本。" };
        }
        i(w);
      })();
    }, e);
  },
};
// Guide handler: the bottom bar of the iOS app. Removes the Shorts tab (pivot-shorts) and the Create button
// (pivot-creation) from the pivot bar when the matching switch is on; everything else is kept byte for byte.
ytResponseHandlers.YouTubeGuide = function YouTubeGuide(e) {
  return ytRuntimeInvoke(function (e, r, t, n, a) {
    var i = t && typeof t === "object" ? t : {};
    function flag(e) {
      return e === true || e === "true";
    }
    var o = [];
    if (flag(i.hide_shorts_tab)) o.push("pivot-shorts");
    if (flag(i.hide_create_button)) o.push("pivot-creation");
    var s = e && e.headers ? e.headers : {};
    var u = "";
    for (var l in s)
      if (Object.prototype.hasOwnProperty.call(s, l) && String(l).toLowerCase() === "user-agent") {
        u = String(s[l] || "");
        break;
      }
    var f = /(?:^|\s)com\.google\.ios\.youtube\//i.test(u) && !/youtubemusic/i.test(u);
    if (!o.length || !f || !r || Number(r.status || 200) < 200 || Number(r.status || 200) >= 300)
      return a({});
    var d = r.body;
    if (typeof d === "string") return a({});
    if (d instanceof ArrayBuffer) d = new Uint8Array(d);
    else if (ArrayBuffer.isView(d) && !(d instanceof Uint8Array))
      d = new Uint8Array(d.buffer, d.byteOffset, d.byteLength);
    if (!(d instanceof Uint8Array) || !d.length || d.length > 4194304) return a({});
    function readVarint(e, r) {
      var t = 0,
        n = 1,
        a = 0;
      while (r.pos < e.length && a++ < 10) {
        var i = e[r.pos++];
        t += (i & 127) * n;
        if (!Number.isSafeInteger(t)) throw Error("unsafe-varint");
        if (i < 128) return t;
        n *= 128;
      }
      throw Error("invalid-varint");
    }
    function fields(e) {
      var r = { pos: 0 },
        t = [];
      while (r.pos < e.length) {
        var n = r.pos,
          a = readVarint(e, r),
          i = Math.floor(a / 8),
          o = a % 8,
          s = null;
        if (o === 0) readVarint(e, r);
        else if (o === 1) r.pos += 8;
        else if (o === 5) r.pos += 4;
        else if (o === 2) {
          var u = readVarint(e, r);
          if (r.pos + u > e.length) throw Error("truncated");
          s = e.subarray(r.pos, r.pos + u);
          r.pos += u;
        } else throw Error("wire-type");
        if (r.pos > e.length) throw Error("truncated");
        t.push({ no: i, wire: o, raw: e.subarray(n, r.pos), value: s });
      }
      return t;
    }
    function encodeVarint(e) {
      var r = [];
      do {
        var t = e % 128;
        e = Math.floor(e / 128);
        r.push(e ? t | 128 : t);
      } while (e);
      return r;
    }
    function concat(e) {
      var r = 0;
      for (var t = 0; t < e.length; t++) r += e[t].length;
      var n = new Uint8Array(r),
        a = 0;
      for (var i = 0; i < e.length; i++) {
        n.set(e[i], a);
        a += e[i].length;
      }
      return n;
    }
    function field(e, r) {
      return concat([Uint8Array.from(encodeVarint(e * 8 + 2)), Uint8Array.from(encodeVarint(r.length)), r]);
    }
    function text(e) {
      var r = "";
      for (var t = 0; t < e.length; t++) r += String.fromCharCode(e[t]);
      return r;
    }
    // Reads the target id of a pivot bar item: pivotBarItemRenderer field 10 or creation button field 2.
    function targetId(e) {
      var r = fields(e);
      for (var t = 0; t < r.length; t++) {
        if (r[t].wire !== 2) continue;
        var n = r[t].no === 117501096 ? 10 : r[t].no === 318370163 ? 2 : 0;
        if (!n) continue;
        var a = fields(r[t].value);
        for (var i = 0; i < a.length; i++)
          if (a[i].no === n && a[i].wire === 2 && a[i].value.length < 64) return text(a[i].value);
      }
      return "";
    }
    var c = 0;
    // Drops the items whose target id is in the removal list and rebuilds the pivot bar message.
    function pivotBar(e) {
      var r = fields(e),
        t = [],
        n = false;
      for (var a = 0; a < r.length; a++) {
        var i = r[a];
        if (i.no === 1 && i.wire === 2 && o.indexOf(targetId(i.value)) >= 0) {
          n = true;
          c++;
          continue;
        }
        t.push(i.raw);
      }
      return n ? concat(t) : null;
    }
    // Top-level fields 4 and 6 carry the pivot bar (117866661); the rest of the response is copied unchanged.
    function root(e) {
      var r = fields(e),
        t = [],
        n = false;
      for (var a = 0; a < r.length; a++) {
        var i = r[a];
        if ((i.no === 4 || i.no === 6) && i.wire === 2) {
          var o2 = fields(i.value);
          if (o2.length === 1 && o2[0].no === 117866661 && o2[0].wire === 2) {
            var s = pivotBar(o2[0].value);
            if (s) {
              n = true;
              t.push(field(i.no, field(117866661, s)));
              continue;
            }
          }
        }
        t.push(i.raw);
      }
      return n ? concat(t) : null;
    }
    var p = null;
    try {
      p = root(d);
    } catch (e) {
      p = null;
    }
    if (!p) return a({});
    return a({ body: p });
  }, e);
};

// 1327 runs after the playback filter, before its single response callback.
// The lookup never receives YouTube credentials. On any failure keep the
// already cleaned player. Only eligible iOS get_watch responses use this path.
function ytSponsorBlock1327(baseResult, complete) {
"use strict";
  function fingerprint(id) {
    const k = [
      0x428a2f98,0x71374491,0xb5c0fbcf,0xe9b5dba5,0x3956c25b,0x59f111f1,0x923f82a4,0xab1c5ed5,
      0xd807aa98,0x12835b01,0x243185be,0x550c7dc3,0x72be5d74,0x80deb1fe,0x9bdc06a7,0xc19bf174,
      0xe49b69c1,0xefbe4786,0x0fc19dc6,0x240ca1cc,0x2de92c6f,0x4a7484aa,0x5cb0a9dc,0x76f988da,
      0x983e5152,0xa831c66d,0xb00327c8,0xbf597fc7,0xc6e00bf3,0xd5a79147,0x06ca6351,0x14292967,
      0x27b70a85,0x2e1b2138,0x4d2c6dfc,0x53380d13,0x650a7354,0x766a0abb,0x81c2c92e,0x92722c85,
      0xa2bfe8a1,0xa81a664b,0xc24b8b70,0xc76c51a3,0xd192e819,0xd6990624,0xf40e3585,0x106aa070,
      0x19a4c116,0x1e376c08,0x2748774c,0x34b0bcb5,0x391c0cb3,0x4ed8aa4a,0x5b9cca4f,0x682e6ff3,
      0x748f82ee,0x78a5636f,0x84c87814,0x8cc70208,0x90befffa,0xa4506ceb,0xbef9a3f7,0xc67178f2
    ];
    const w = new Uint32Array(64);
    for (let i = 0; i < 11; i++) w[i >>> 2] |= id.charCodeAt(i) << (24 - 8 * (i % 4));
    w[2] |= 128;
    w[15] = 88;
    function rot(x, n) { return (x >>> n) | (x << (32 - n)); }
    for (let i = 16; i < 64; i++) {
      const u = w[i - 15], v = w[i - 2];
      w[i] = w[i - 16] + (rot(u,7) ^ rot(u,18) ^ (u >>> 3)) + w[i - 7]
        + (rot(v,17) ^ rot(v,19) ^ (v >>> 10));
    }
    let a=0x6a09e667,b=0xbb67ae85,c=0x3c6ef372,d=0xa54ff53a;
    let e=0x510e527f,f=0x9b05688c,g=0x1f83d9ab,h=0x5be0cd19;
    for (let i = 0; i < 64; i++) {
      const t1 = h + (rot(e,6)^rot(e,11)^rot(e,25)) + ((e&f)^(~e&g)) + k[i] + w[i];
      const t2 = (rot(a,2)^rot(a,13)^rot(a,22)) + ((a&b)^(a&c)^(b&c));
      h=g; g=f; f=e; e=(d+t1)|0; d=c; c=b; b=a; a=(t1+t2)|0;
    }
    const hex = n => ("00000000" + (n >>> 0).toString(16)).slice(-8);
    return hex(0x6a09e667 + a) + hex(0xbb67ae85 + b);
  }


function check(ok) { if (!ok) throw Error("Unsupported sample"); }
function pack(parts) {
  const out = new Uint8Array(parts.reduce((n,p) => n+p.length,0));
  let pos=0;
  for (const p of parts) { out.set(p,pos); pos+=p.length; }
  return out;
}
function num(n) {
  check(Number.isSafeInteger(n) && n>=0);
  const a=[];
  while (n>=128) { a.push((n%128)+128); n=Math.floor(n/128); }
  a.push(n);
  return Uint8Array.from(a);
}
function delimited(k,value) { return pack([num(k*8+2),num(value.length),value]); }
function int(k,value) { return pack([num(k*8),num(value)]); }

// Retain every unknown field as its original bytes, including 64-bit scalars.
function parse(buf) {
  check(buf instanceof Uint8Array);
  const fields=[];
  let i=0;
  function read() {
    let n=0, power=1;
    for (let j=0;j<10;j++) {
      check(i<buf.length);
      const c=buf[i++];
      check(j!==9 || c<=1);
      n+=(c%128)*power;
      if (c<128) return n;
      power*=128;
    }
    throw Error("Invalid protobuf");
  }
  while (i<buf.length) {
    const start=i, tag=read(), k=Math.floor(tag/8), wire=tag%8;
    check(k>0 && k<=536870911 && fields.length<20000);
    let v;
    if (wire===0) v=read();
    else {
      check(wire===1 || wire===2 || wire===5);
      const len=wire===2 ? read() : wire===1 ? 8 : 4;
      check(len<=buf.length-i);
      v=buf.subarray(i,i+len);
      i+=len;
    }
    fields.push({k,wire,v,raw:buf.subarray(start,i)});
  }
  return fields;
}
function one(buf,k,wire=2) {
  const xs=parse(buf).filter(f=>f.k===k);
  check(xs.length===1 && xs[0].wire===wire);
  return xs[0].v;
}
function branch(buf,...path) { return path.reduce((b,k)=>one(b,k),buf); }
function getId(bytes) {
  check(bytes.length===11);
  const id=String.fromCharCode(...bytes);
  check(/^[a-zA-Z0-9_-]{11}$/.test(id));
  return id;
}
function all(buf,path) {
  let nodes=[buf];
  for (const key of path) {
    const more=[];
    for (const b of nodes) for (const f of parse(b)) {
      if (f.k===key && f.wire===2) { check(more.length<4096); more.push(f.v); }
    }
    nodes=more;
  }
  return nodes;
}
function spansFor(rows,id,total) {
  check(Array.isArray(rows));
  const matches=rows.filter(x=>x && x.videoID===id);
  check(matches.length===1 && Array.isArray(matches[0].segments));
  const hits=[];
  for (const x of matches[0].segments) {
    if (!x || x.actionType!=="skip" || x.category!=="sponsor") continue;
    const s=x.segment;
    if (!Array.isArray(s) || s.length!==2 || !s.every(Number.isFinite)) continue;
    const a=Math.round(s[0]*1000), b=Math.round(s[1]*1000);
    if (a<0 || b<=a || a>=total || b>total+1000) continue;
    if (x.videoDuration>0 && Math.abs(x.videoDuration*1000-total)>2000) continue;
    hits.push([a,Math.min(b,total)]);
  }
  check(hits.length>0 && hits.length<=100);
  hits.sort((a,b)=>a[0]-b[0]);
  const parts=[];
  for (const [a,b] of hits) {
    const last=parts[parts.length-1];
    if (last && a<=last[1]) last[1]=Math.max(last[1],b);
    else parts.push([a,b]);
  }
  return parts;
}
function getList(payload) {
  const list=[];
  let cursor=0;
  for (const entry of parse(payload).filter(f=>f.k===2)) {
    check(entry.wire===2 && list.length<512);
    const b=entry.v;
    const at=parse(b).some(f=>f.k===3) ? one(b,3,0) : 0;
    const duration=one(b,4,0);
    check(at===cursor && duration>0 && duration<=604800000 && branch(b,2,1,1).length>0);
    list.push({a:at, b:at+duration, src:b});
    cursor+=duration;
  }
  check(list.length>0);
  return list;
}
function layout(chapters,spans,total) {
  const cuts=Array.from(new Set([0,total,...chapters.map(c=>c.a),...spans.flat()])).sort((a,b)=>a-b);
  const plan=[];
  for (let i=1;i<cuts.length;i++) {
    const a=cuts[i-1], b=cuts[i], n=spans.findIndex(([s,e])=>s<=a && b<=e)+1;
    const prev=plan[plan.length-1];
    if (n && prev && prev.n===n) { prev.b=b; continue; }
    const ref=chapters.find(c=>c.a<=a && a<c.b);
    check(ref);
    plan.push({a,b,n,ref});
  }
  // Preserve the 1321 layout when a cut leaves a short chapter fragment.
  // Never drop a short sponsor or bridge a gap between two sponsors.
  for (let i=0;i<plan.length;) {
    const c=plan[i], left=plan[i-1], right=plan[i+1];
    if (c.n || c.b-c.a>=10000 || (c.a===c.ref.a && c.b===c.ref.b)) { i++; continue; }
    if (left && !left.n) left.b=c.b;
    else if (right && !right.n) right.a=c.a;
    else { i++; continue; }
    plan.splice(i,1);
  }
  check(plan.length>=1 && plan.length<=512);
  return plan;
}
// 1325: visible native chapter cues. No system notification, no fake ads.
// The stock client owns track colors. The green square is part of the label.
function clockText(ms) {
  const sec=Math.floor(ms/1000);
  const pair=n=>(n<10?"0":"")+n;
  return (sec>=3600?pair(Math.floor(sec/3600))+":":"")+
    pair(Math.floor(sec/60)%60)+":"+pair(sec%60);
}
function timeLabel(a,b,tail) {
  // Constant UTF-8 bytes work in JSCore without TextEncoder.
  return pack([Uint8Array.from([0xf0,0x9f,0x9f,0xa9,32,0xe8,0xb5,0x9e,0xe5,0x8a,0xa9,32]),
    ascii(clockText(a)),Uint8Array.from([0xe2,0x80,0x93]),ascii(clockText(b)),
    Uint8Array.from([32,0xc2,0xb7,32]),tail]);
}
function addCues(plan,count) {
  const rows=[];
  const upcoming=Uint8Array.from([0xe5,0x8d,0xb3,0xe5,0xb0,0x86,0xe8,0xb7,0xb3,0xe8,0xbf,0x87]);
  let extra=512-plan.length;
  for (let i=0;i<plan.length;i++) {
    const c=plan[i], next=plan[i+1];
    if (c.n) {
      rows.push({...c,label:timeLabel(c.a,c.b,ascii(c.n+"/"+count))});
    } else if (next && next.n) {
      if (c.b-c.a>=20000 && extra>0) {
        const split=c.b-10000;
        rows.push({...c,b:split});
        // One additional ordinary boundary, with no player activation command.
        rows.push({...c,a:split,preview:true,label:timeLabel(next.a,next.b,upcoming)});
        extra--;
      } else {
        // Keep the title and action for short lead-ins, without adding a sliver.
        const original=branch(c.ref.src,2,1,1);
        rows.push({...c,label:timeLabel(next.a,next.b,original)});
      }
    } else rows.push(c);
  }
  return rows;
}
function item(c,count) {
  if (!c.label && !c.n && c.a===c.ref.a && c.b===c.ref.b) return delimited(2,c.ref.src);
  const parts=[];
  let hasStart=false;
  for (const f of parse(c.ref.src)) {
    if (f.k===2 && c.label) parts.push(delimited(2,delimited(1,delimited(1,c.label))));
    else if (c.preview && f.k!==3 && f.k!==4 && f.k!==6) continue;
    else if (f.k===3) { hasStart=true; parts.push(int(3,c.a)); }
    else if (f.k===4) parts.push(int(4,c.b-c.a));
    else parts.push(f.raw);
  }
  if (!hasStart && c.a) parts.push(int(3,c.a));
  return delimited(2,pack(parts));
}
// A chapter activation can address the current video and a time in seconds.
// Only replace the activation of a newly generated sponsor row. The ordinary
// chapter actions, including their selection indexes, remain in their own rows.
function jumpRow(c,count,video,limit) {
  const current=one(item(c,count),2);
  const offset=new Uint8Array(4);
  const float=new DataView(offset.buffer);
  // Stay on this video and don't advance into the next sponsor. Round to a
  // representable float before checking the boundary for long videos.
  const dest=c.n===count ? Math.min(limit,c.b+250) : Math.min(c.b+250,c.b+Math.floor((limit-c.b)/2));
  float.setFloat32(0,dest/1000,true);
  if (float.getFloat32(0,true)*1000>limit) float.setUint32(0,float.getUint32(0,true)-1,true);
  const endpoint=pack([delimited(1,video),int(3,0),int(6,1),num(7*8+5),offset]);
  const command=delimited(7,delimited(169495254,delimited(48687757,endpoint)));
  const result=[];
  let added=false;
  for (const p of parse(current)) {
    if (p.k!==7) result.push(p.raw);
    else if (!added) { result.push(command); added=true; }
  }
  if (!added) result.push(command);
  const row=pack(result);
  const target=branch(row,7,169495254,48687757);
  const t=one(target,7,5);
  const actual=new DataView(t.buffer,t.byteOffset,4).getFloat32(0,true)*1000;
  check(getId(one(target,1))===getId(video) && actual>c.a && actual<=limit && Math.abs(actual-dest)<80);
  return delimited(2,row);
}
function ascii(s) { return Uint8Array.from(s,c=>c.charCodeAt(0)); }
function sameBytes(a,b) { return a.length===b.length && a.every((x,i)=>x===b[i]); }
function replaceAt(buf,keys,fn) {
  if (!keys.length) return fn(buf);
  let changed=false;
  const fields=parse(buf).map(f=>{
    if (f.k!==keys[0] || f.wire!==2) return f.raw;
    const value=replaceAt(f.v,keys.slice(1),fn);
    if (value===f.v) return f.raw;
    changed=true;
    return delimited(f.k,value);
  });
  return changed?pack(fields):buf;
}
const entity=[777,1,1,3,274];
const barPath=[14,78882851,23,286900302];
const sourcePath=[21,407683780];
// Non-personal DESCRIPTION_CHAPTERS entity key, shared by the stock client.
const chapterKey=ascii("EhRERVNDUklQVElPTl9DSEFQVEVSUyCSAigB");
function analyze(bytes) {
  const players=all(bytes,[1,2,11]), pages=all(bytes,[1,3]);
  check(players.length===1 && pages.length===1);
  const video=one(players[0],1), id=getId(video), seconds=one(players[0],16,0);
  check(seconds>0 && seconds<=604800);
  const page=pages[0], markers=all(page,entity);
  const found=markers.filter(x=>getId(one(x,3))===id && one(one(x,4),1,0)===2);
  if (found.length) {
    check(found.length===1);
    const old=getList(one(found[0],4)), total=old[old.length-1].b;
    check(Math.abs(total-seconds*1000)<=1500);
    return {video,id,old,total,synthetic:false};
  }
  // Only build a missing timeline on the known chapter-less watch layout.
  // A partial player response, live stream or ambiguous key must pass through.
  check(markers.every(x=>getId(one(x,3))===id && one(one(x,4),1,0)!==2));
  const bar=branch(page,...barPath);
  check(one(bar,5,0)===2 && !parse(bar).some(f=>f.k===1));
  const mutations=branch(page,777,1);
  check(!all(mutations,[1,1]).some(key=>sameBytes(key,chapterKey)));
  const sources=all(page,sourcePath);
  check(sources.length<=1);
  if (sources.length) check(!parse(sources[0]).some(f=>f.wire===2 && sameBytes(f.v,chapterKey)));
  const total=seconds*1000;
  const label=Uint8Array.from([0xe6,0xad,0xa3,0xe7,0x89,0x87]); // 正片
  const src=pack([delimited(2,delimited(1,delimited(1,label))),int(3,0),int(4,total)]);
  return {video,id,old:[{a:0,b:total,src}],total,synthetic:true};
}
function addChapterEntity(page,payload,video) {
  const marker=pack([delimited(1,chapterKey),delimited(3,video),delimited(4,payload)]);
  const mutation=delimited(1,pack([delimited(1,chapterKey),int(2,1),delimited(3,delimited(274,marker))]));
  let next=replaceAt(page,[777,1],b=>pack([mutation,b]));
  const binding=delimited(1,delimited(328571098,delimited(1,delimited(1,chapterKey))));
  next=replaceAt(next,barPath,b=>pack([binding,...parse(b).map(f=>f.k===5?int(5,1):f.raw)]));
  const refs=pack([delimited(1,chapterKey),delimited(2,chapterKey)]);
  if (all(next,sourcePath).length) {
    // Both lists are repeated in native watch responses (heat + chapters).
    // Keep the existing key order within each list, including the heatmap.
    next=replaceAt(next,sourcePath,b=>{
      const before=parse(b);
      check(before.every(f=>(f.k===1 || f.k===2) && f.wire===2));
      const parts=[];
      for (const k of [1,2]) {
        for (const f of before) if (f.k===k) parts.push(f.raw);
        parts.push(delimited(k,chapterKey));
      }
      return pack(parts);
    });
  } else {
    next=pack([next,delimited(21,delimited(407683780,refs))]);
  }
  check(sameBytes(branch(next,...barPath,1,328571098,1,1),chapterKey));
  for (const k of [1,2]) check(all(next,[...sourcePath,k]).filter(x=>sameBytes(x,chapterKey)).length===1);
  return next;
}
// 1326: iOS YTIMultiMarkersPlayerBarRenderer. Use the bar's existing
// visibleOnLoad key without switching off the macro marker timeline.
// markersMap maps a string to a YTIChapteredPlayerBarRenderer. Its field 5
// holds repeated YTIRenderer entries with the YTISegmentRenderer extension.
// A color on YTIStringRun applies to its text only. A SegmentMarker view's
// fill is chosen by the client; don't set progressColor (the entire bar).
function attachSegments(checked,spans,plan,id) {
  const original={body:checked,segments:0};
  try {
    const multiPath=[1,3,...barPath,1,328571098];
    const multi=all(checked,multiPath);
    check(multi.length===1);
    const source=multi[0], key=branch(source,1,1);
    check(key.length>0 && key.length<=512);
    const links=all(checked,[1,3,...entity]).filter(m=>
      getId(one(m,3))===id && one(one(m,4),1,0)===2);
    check(links.length===1 && sameBytes(one(links[0],1),key));
    const mapping=all(source,[2]);
    // Never replace a real map entry, annotations, or the user's heatmap.
    check(!mapping.some(m=>sameBytes(one(m,1),key)));
    const sponsored=plan.filter(c=>c.n);
    check(sponsored.length===spans.length && sponsored.length>0);
    const ext=286401062, green=0xff00d400;
    const ranges=sponsored.map((c,i)=>{
      const [start,end]=spans[i];
      check(start===c.a && end===c.b && start>=0 && end>start && end<=2147483647);
      const run=pack([delimited(1,c.label),int(8,green),int(11,green)]);
      const title=delimited(1,delimited(1,run));
      // Never repeat the auto-skip endpoint on the visual marker.
      const segment=pack([title,int(2,start),int(3,end-start)]);
      return delimited(5,delimited(ext,segment));
    });
    const entry=delimited(2,pack([delimited(1,key),delimited(2,pack(ranges))]));
    const result=replaceAt(checked,multiPath,m=>pack([m,entry]));
    check(result.length<=8388608);
    const after=all(result,multiPath);
    check(after.length===1 && sameBytes(after[0].subarray(0,source.length),source));
    const decoded=all(after[0],[2]).filter(m=>sameBytes(one(m,1),key));
    check(decoded.length===1);
    const items=all(decoded[0],[2,5,ext]);
    check(items.length===spans.length);
    items.forEach((segment,i)=>{
      const [a,b]=spans[i], run=branch(segment,1,1);
      check(one(segment,2,0)===a && one(segment,3,0)===b-a);
      check(one(run,8,0)===green && one(run,11,0)===green);
      check(sameBytes(one(run,1),sponsored[i].label));
      check(!parse(segment).some(f=>f.k===5));
    });
    return {body:result,segments:items.length};
  } catch (_) {
    return original; // Preserve all 1325 processing even if this trial fails.
  }
}

// 1327: conditional YTIPlayerBarDecorationModel trial. These messages also
// exist entirely on-device. There is NO assumed get_watch field number for
// YTIModularPlayerBarModel. Never invent an extension or alter the ad slots.
function barDouble(k,n) {
  const v=new Uint8Array(8);
  new DataView(v.buffer).setFloat64(0,n,true);
  return pack([num(k*8+1),v]);
}
function barSeconds(data,k) {
  const x=one(data,k,1);
  const n=new DataView(x.buffer,x.byteOffset,8).getFloat64(0,true);
  check(Number.isFinite(n));
  return n;
}
function signedBarColor(k) {
  // #00D400 with full opacity. GPB int32 uses sign-extended varints.
  const n=0xff00d400, digits=num(n);
  check(digits.length===5);
  digits[4]|=0xf0;
  return pack([num(k*8),digits,Uint8Array.from([255,255,255,255,1])]);
}
function greenDecoration(a,b,shape) {
  const color=pack([signedBarColor(1),signedBarColor(2),signedBarColor(3)]);
  const item=pack([barDouble(1,a/1000),barDouble(2,b/1000)]);
  const style=pack([int(1,shape),delimited(2,color)]);
  const model=pack([delimited(1,item),delimited(4,style)]);
  check(Math.round(1000*barSeconds(one(model,1),1))===a);
  check(Math.round(1000*barSeconds(one(model,1),2))===b);
  check(sameBytes(branch(model,4,2),color));
  return delimited(3,model);
}
function containsBarKey(b,key) {
  outer: for (let p=b.indexOf(key[0]);p>=0 && p+key.length<=b.length;p=b.indexOf(key[0],p+1)) {
    for (let i=1;i<key.length;i++) if (b[p+i]!==key[i]) continue outer;
    return true;
  }
  return false;
}
function tryDecorations(body,spans,total) {
  const retain=why=>({body,mode:why,painted:0});
  try {
    // The client manages separate collections for chapters, clips, heat and
    // timestamp markers. Only append visual items to a verified marker list.
    const key=ascii("modular_player_bar_timestamp_collection_key");
    if (!containsBarKey(body,key)) return retain("no-key");
    const candidates=[];
    let budget=160;
    function visit(data,chain) {
      check(--budget>0 && chain.length<=16);
      const fs=parse(data);
      const entries=fs.filter(f=>f.k===2 && f.wire===2 && containsBarKey(f.v,key));
      if (entries.length && fs.every(f=>f.wire===2 && (f.k===1 || f.k===2))) {
        for (const entry of entries) {
          let match=false;
          try { match=sameBytes(one(entry.v,1),key); } catch (_) {}
          if (!match) continue;
          check(entries.length===1);
          const state=one(data,1), seconds=barSeconds(state,5);
          check(seconds>0 && Math.abs(seconds*1000-total)<=1500);
          const collection=one(entry.v,2);
          const nativeState=one(collection,1);
          check(one(nativeState,1,0)>0);
          const items=all(collection,[3]);
          check(items.length>0 && items.length+spans.length<=512);
          let shape;
          for (const d of items) {
            const bounds=one(d,1),style=one(d,4),colors=one(style,2);
            const start=barSeconds(bounds,1),end=barSeconds(bounds,2);
            check(start>=0 && start<end && end<=seconds+1.5);
            check(!spans.some(([a,b])=>Math.abs(a-start*1000)<1 && Math.abs(b-end*1000)<1));
            const form=one(style,1,0);
            check(form>0 && form<256 && (shape===undefined || shape===form));
            for (let k=1;k<=3;k++) one(colors,k,0);
            shape=form;
          }
          candidates.push({chain,entry,collection,shape,items});
          return;
        }
      }
      for (const f of fs) if (f.wire===2 && containsBarKey(f.v,key)) {
        visit(f.v,[...chain,f]);
      }
    }
    // Search only the player and its overlay. Repack the one matching object
    // by original byte offset; siblings, callbacks and unknown fields survive.
    function select(data,keys,chain) {
      if (!keys.length) return visit(data,chain);
      for (const f of parse(data)) {
        if (f.k===keys[0] && f.wire===2 && containsBarKey(f.v,key))
          select(f.v,keys.slice(1),[...chain,f]);
      }
    }
    select(body,[1,2],[]);
    select(body,[1,3,14,78882851],[]);
    if (candidates.length!==1) return retain("no-unique-model");
    const {chain,entry,collection,shape,items}=candidates[0];
    const more=spans.map(([a,b])=>greenDecoration(a,b,shape));
    const updated=pack([collection,...more]);
    check(all(updated,[3]).length===items.length+more.length);
    const node=pack(parse(entry.v).map(f=>f.k===2?delimited(2,updated):f.raw));
    const route=[...chain,entry];
    function replace(data,i) {
      const target=route[i];
      let hits=0;
      const result=pack(parse(data).map(f=>{
        if (f.raw.byteOffset!==target.raw.byteOffset) return f.raw;
        check(f.k===target.k && f.wire===2 && f.v.length===target.v.length);
        hits++;
        return delimited(f.k,i+1===route.length?node:replace(f.v,i+1));
      }));
      check(hits===1);
      return result;
    }
    const result=replace(body,0);
    check(result.length<=8388608);
    return {body:result,mode:"encoded",painted:more.length};
  } catch (_) {
    return retain("unverified-model");
  }
}

function mark(bytes,rows,ctx) {
  try {
    const {video,id,old,total,synthetic}=ctx;
    const spans=spansFor(rows,id,total), plan=addCues(layout(old,spans,total),spans.length);
    const entries=[];
    let armed=0;
    for (const c of plan) {
      if (!c.n) entries.push(item(c,spans.length));
      else {
        check(c.n===armed+1);
        const limit=c.n<spans.length ? spans[c.n][0] : total;
        entries.push(jumpRow(c,spans.length,video,limit));
        armed++;
      }
    }
    check(armed===spans.length);
    let changed=0;
    const body=replaceAt(bytes,[1,3],page=>{
      if (synthetic) {
        const payload=pack([int(1,2),...entries,delimited(4,delimited(1,delimited(1,Uint8Array.from([0xe7,0xab,0xa0,0xe8,0x8a,0x82]))))]);
        changed++;
        return addChapterEntity(page,payload,video);
      }
      return replaceAt(page,entity,b=>{
        if (getId(one(b,3))!==id || one(one(b,4),1,0)!==2) return b;
        changed++;
        return replaceAt(b,[4],payload=>{
          const pieces=[];
          let inserted=false;
          for (const f of parse(payload)) {
            if (f.k!==2) pieces.push(f.raw);
            else if (!inserted) { pieces.push(...entries); inserted=true; }
          }
          return pack(pieces);
        });
      });
    });
    check(changed===1 && body.length<=8388608);
    const checkRows=all(body,[1,3,...entity]).filter(x=>getId(one(x,3))===id && one(one(x,4),1,0)===2);
    check(checkRows.length===1);
    const test=getList(one(checkRows[0],4));
    check(test.length===plan.length && test.every((x,i)=>x.a===plan[i].a && x.b===plan[i].b));
    const cues=plan.filter(c=>c.label && !c.n).length;
    for(let i=0;i<plan.length;i++) {
      const c=plan[i];
      if(c.label) check(sameBytes(c.label,branch(test[i].src,2,1,1)));
      if(c.preview) check(!parse(test[i].src).some(f=>f.k===7));
    }
    const marked=attachSegments(body,spans,plan,id);
    const decorated=tryDecorations(marked.body,spans,total);
    return {body:decorated.body,model:decorated.mode,decorations:decorated.painted,segments:marked.segments,armed,cues,before:synthetic?0:old.length,after:plan.length,count:spans.length};
  } catch (_) { return null; }
}

let finished = false;
function finish(reason, altered) {
  if (finished) return;
  finished = true;
  try { console.log("[YT SponsorBlock 1327] " + reason); } catch (_) {}
  complete(altered ? Object.assign({},baseResult,altered) : baseResult);
}
function hdr(source, key) {
  const headers=source.headers || {};
  const k=Object.keys(headers).find(x=>x.toLowerCase()===key);
  return String(headers[k] || "");
}
function bytesOf(value) {
  if (value instanceof Uint8Array) return value;
  if (value instanceof ArrayBuffer) return new Uint8Array(value);
  if (ArrayBuffer.isView(value)) return new Uint8Array(value.buffer,value.byteOffset,value.byteLength);
  return null;
}
try {
  if (!/^https:\/\/youtubei\.googleapis\.com(?::443)?\/youtubei\/v1\/get_watch(?:\?|$)/i.test(String($request.url||""))
    || String($request.method||"").toUpperCase()!=="POST"
    || !/(?:^|\s)com\.google\.ios\.youtube\//i.test(hdr($request,"user-agent"))
    || Number($response.status || $response.statusCode)!==200
    || !/^application\/(?:x-protobuf|protobuf|vnd\.google\.protobuf|octet-stream)(?:\s*;|$)/i.test(hdr($response,"content-type")))
    return finish("outside scope");
  const original=bytesOf(baseResult.body || $response.body);
  if (!original || !original.length || original.length>8388608 || (original[0]===31 && original[1]===139))
    return finish("unsupported response");
  const input=original;
  let context;
  try { context=analyze(input); } catch (_) { return finish("no compatible timeline"); }
  const id=context.id;
  // No cross-request state. Only the first four hex characters leave this script.
  if (typeof setTimeout==="function") setTimeout(()=>finish("lookup timed out"),2400);
  $httpClient.get({
    url:"https://sponsor.ajay.app/api/skipSegments/"+fingerprint(id).slice(0,4)+"?category=sponsor&actionType=skip",
    headers:{"Accept":"application/json"}, timeout:2000,
    "auto-redirect":false, "auto-cookie":false, insecure:false
  },function(error,response,data) {
    if (finished) return;
    try {
      if (error || !response) return finish("lookup unavailable");
      const status=Number(response.status || response.statusCode);
      if (status!==200 || typeof data!=="string" || data.length>1048576)
        return finish(status===404?"no sponsor data":"lookup unavailable");
      const rows=JSON.parse(data);
      const result=mark(input,rows,context);
      if (!result) return finish("no compatible sponsor range");
      return finish("sponsors="+result.count+" chapters="+result.before+"->"+result.after+" cues="+result.cues+" jumps="+result.armed+" segments="+result.segments+" model="+result.model+" decorations="+result.decorations+" synthetic="+(context.synthetic?1:0),{body:result.body});
    } catch (_) { return finish("invalid lookup"); }
  });
} catch (_) { return finish("preserve playback"); }
}

// Dispatcher: picks the handler from the request URL.
if (typeof $done === "function")
  (function () {
    if (typeof $response === "undefined") return $done({});
    var e = typeof $request !== "undefined" ? String($request.url || "") : "";
    var r = /^https:\/\/[\w-]+\.googlevideo\.com\/(?:videoplayback|initplayback)(?:\?[^#]*)?$/i.test(e);
    var t = ytRuntimeOptions();
    ytRuntimeLoonLogging(t, function (e) {
      var r;
      ytResponseHandlers.YouTubeLogger(
        { log_enabled: true },
        {
          path: e,
          done: function (e) {
            r = e && e.response;
          },
        },
      );
      return r;
    });
    if (r && !(t.log_enabled === true || t.log_enabled === "true")) {
      if (true && ytRuntimeMediaHeaders(t)) return;
      return $done({});
    }
    if (/\/youtubei\/v1\/(?:config|log_event)(?:\?[^#]*)?$/i.test(e))
      return ytResponseHandlers.YouTubeConfig(t);
    if (/\/youtubei\/v1\/guide(?:\?[^#]*)?$/i.test(e)) return ytResponseHandlers.YouTubeGuide(t);
    if (/\/youtubei\/v1\/(?:browse|next|search)(?:\?[^#]*)?$/i.test(e))
      return ytResponseHandlers.YouTubeFeed(t);
    if (/\/youtubei\/v1\/(?:player|get_watch|reel\/reel_watch_sequence)(?:\?[^#]*)?$/i.test(e))
      return ytResponseHandlers.YouTubePlayback(t);
    return ytResponseHandlers.YouTubeLogger(t);
  })();
