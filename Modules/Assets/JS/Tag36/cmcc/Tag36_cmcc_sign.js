//2026/12/23
/*
@Name：中国移动签到
@Author：TG@ZenMoFiShi
@Version：1.0.0
[rewrite_local]
^https:\/\/wx\.10086\.cn\/qwhdhub\/api\/mark\/ url script-request-header https://raw.githubusercontent.com/ZenmoFeiShi/Qx/refs/heads/main/cmcc_sign.js?v=1.0.0
^https:\/\/wx\.10086\.cn\/qwhdhub\/qwhdmark\/ url script-response-header https://raw.githubusercontent.com/ZenmoFeiShi/Qx/refs/heads/main/cmcc_sign.js?v=1.0.0
^https:\/\/wx\.10086\.cn\/qwhdsso\/appTokenLogin url script-request-body https://raw.githubusercontent.com/ZenmoFeiShi/Qx/refs/heads/main/cmcc_sign.js?v=1.0.0
^https:\/\/wx\.10086\.cn\/qwhdsso\/appTokenLogin url script-response-body https://raw.githubusercontent.com/ZenmoFeiShi/Qx/refs/heads/main/cmcc_sign.js?v=1.0.0
^https:\/\/client\.app\.coc\.10086\.cn\/biz-orange\/LN\/.+autoLogin url script-request-body https://raw.githubusercontent.com/ZenmoFeiShi/Qx/refs/heads/main/cmcc_sign.js?v=1.0.0
^https:\/\/client\.app\.coc\.10086\.cn\/biz-orange\/LN\/.+autoLogin url script-response-body https://raw.githubusercontent.com/ZenmoFeiShi/Qx/refs/heads/main/cmcc_sign.js?v=1.0.0

[task_local]
5 8 * * * https://raw.githubusercontent.com/ZenmoFeiShi/Qx/refs/heads/main/cmcc_sign.js?v=1.0.0, tag=中国移动签到, enabled=true

[MITM]
hostname = wx.10086.cn, client.app.coc.10086.cn
*/

// === Surge 兼容层（将 QX API 适配至 Surge 官方 Scripting API）===
(function (g) {
  if (typeof g.$prefs === "undefined" && typeof g.$persistentStore !== "undefined") {
    g.$prefs = {
      valueForKey: function (key) {
        return g.$persistentStore.read(key);
      },
      setValueForKey: function (val, key) {
        return g.$persistentStore.write(val == null ? "" : String(val), key);
      },
      removeValueForKey: function (key) {
        return g.$persistentStore.write(null, key);
      }
    };
  }
  if (typeof g.$notify === "undefined" && typeof g.$notification !== "undefined") {
    g.$notify = function (title, subtitle, message) {
      g.$notification.post(String(title || ""), String(subtitle || ""), String(message || ""));
    };
  }
  if (typeof g.$task === "undefined" && typeof g.$httpClient !== "undefined") {
    function resolveRedirectUrl(base, loc) {
      if (/^https?:\/\//i.test(loc)) return loc;
      var m = /^(https?:\/\/[^\/]+)(\/[^?#]*)?/.exec(base);
      if (!m) return loc;
      if (loc.indexOf("//") === 0) return base.slice(0, base.indexOf(":") + 1) + loc;
      if (loc.charAt(0) === "/") return m[1] + loc;
      var dir = (m[2] || "/").replace(/[^\/]*$/, "");
      return m[1] + dir + loc;
    }
    function normalizeRespHeaders(raw, inheritedCookies) {
      var out = {};
      var cookies = (inheritedCookies || []).slice();
      var location = "";
      if (Array.isArray(raw)) {
        for (var i = 0; i < raw.length; i++) {
          var item = raw[i];
          if (!item || !item.field) continue;
          var k = String(item.field);
          var kl = k.toLowerCase();
          var v = item.value == null ? "" : String(item.value);
          if (kl === "set-cookie") {
            if (v) cookies.push(v);
          } else {
            out[k] = v;
            if (kl === "location") location = v;
          }
        }
      } else if (raw && typeof raw === "object") {
        var keys = Object.keys(raw);
        for (var j = 0; j < keys.length; j++) {
          var rk = keys[j];
          var rkl = rk.toLowerCase();
          var rv = raw[rk];
          if (rkl === "set-cookie") {
            if (Array.isArray(rv)) {
              for (var c = 0; c < rv.length; c++) if (rv[c]) cookies.push(String(rv[c]));
            } else if (rv != null && rv !== "") {
              cookies.push(String(rv));
            }
          } else {
            var sv = rv == null ? "" : String(rv);
            out[rk] = sv;
            if (rkl === "location") location = sv;
          }
        }
      }
      if (cookies.length) out["Set-Cookie"] = cookies;
      return { headers: out, cookies: cookies, location: location };
    }
    g.$task = {
      fetch: function (opts) {
        return new Promise(function (resolve, reject) {
          var followRedirect = !(opts && opts.opts && opts.opts.redirection === false);
          var baseHeaders = Object.assign({}, (opts && opts.headers) || {});
          var timeoutSec = opts && opts.timeout ? opts.timeout / 1000 : 15;
          function send(url, method, body, hops, accCookies) {
            var m = (method || "GET").toLowerCase();
            var req = {
              url: url,
              headers: Object.assign({}, baseHeaders),
              timeout: timeoutSec,
              "auto-cookie": false,
              "auto-redirect": false,
              "full-header-mode": true
            };
            if (body !== undefined && body !== null && m !== "get" && m !== "head") {
              req.body = body;
            }
            var fn = g.$httpClient[m] || g.$httpClient.get;
            fn.call(g.$httpClient, req, function (err, resp, data) {
              if (err) return reject({ error: String(err) });
              var status = resp ? (resp.status || resp.statusCode || 0) : 0;
              var norm = normalizeRespHeaders(resp && resp.headers, accCookies);
              var isRedirect = status === 301 || status === 302 || status === 303 || status === 307 || status === 308;
              if (followRedirect && isRedirect && norm.location && hops < 5 && (m === "get" || m === "head" || status === 303)) {
                var nextUrl = resolveRedirectUrl(url, norm.location);
                var nextMethod = status === 303 ? "get" : m;
                return send(nextUrl, nextMethod, undefined, hops + 1, norm.cookies);
              }
              resolve({
                statusCode: status,
                headers: norm.headers,
                body: data == null ? "" : String(data)
              });
            });
          }
          send(opts.url, opts.method || "GET", opts.body, 0, []);
        });
      }
    };
  }
})(typeof globalThis !== "undefined" ? globalThis : this);
// === Surge 兼容层结束 ===

function cmHex(s) {
  var o = new Uint8Array(s.length / 2);
  for (var i = 0; i < o.length; i++) o[i] = parseInt(s.substr(i * 2, 2), 16);
  return o;
}

var CM_AES = (function () {
  var S = new Uint8Array(256), I = new Uint8Array(256), d = new Uint8Array(256);
  var i, x = 0, xi = 0;
  for (i = 0; i < 256; i++) d[i] = i < 128 ? i << 1 : (i << 1) ^ 0x11b;
  for (i = 0; i < 256; i++) {
    var s = xi ^ (xi << 1) ^ (xi << 2) ^ (xi << 3) ^ (xi << 4);
    s = (s >>> 8) ^ (s & 255) ^ 0x63;
    S[x] = s;
    I[s] = x;
    var x2 = d[x], x4 = d[x2], x8 = d[x4];
    if (!x) { x = xi = 1; } else { x = x2 ^ d[d[d[x8 ^ x2]]]; xi ^= d[d[xi]]; }
  }
  var T = [new Uint32Array(256), new Uint32Array(256), new Uint32Array(256), new Uint32Array(256)];
  var U = [new Uint32Array(256), new Uint32Array(256), new Uint32Array(256), new Uint32Array(256)];
  for (i = 0; i < 256; i++) {
    var a = S[i], a2 = d[a], a3 = a2 ^ a;
    var t = ((a2 << 24) | (a << 16) | (a << 8) | a3) >>> 0;
    T[0][i] = t; T[1][i] = ((t >>> 8) | (t << 24)) >>> 0; T[2][i] = ((t >>> 16) | (t << 16)) >>> 0; T[3][i] = ((t >>> 24) | (t << 8)) >>> 0;
    var b = I[i], b2 = d[b], b4 = d[b2], b8 = d[b4];
    var m9 = b8 ^ b, mb = b8 ^ b2 ^ b, md = b8 ^ b4 ^ b, me = b8 ^ b4 ^ b2;
    var u = ((me << 24) | (m9 << 16) | (md << 8) | mb) >>> 0;
    U[0][i] = u; U[1][i] = ((u >>> 8) | (u << 24)) >>> 0; U[2][i] = ((u >>> 16) | (u << 16)) >>> 0; U[3][i] = ((u >>> 24) | (u << 8)) >>> 0;
  }
  function expand(k) {
    var w = new Uint32Array(44), r = 1;
    for (var n = 0; n < 4; n++) w[n] = ((k[n * 4] << 24) | (k[n * 4 + 1] << 16) | (k[n * 4 + 2] << 8) | k[n * 4 + 3]) >>> 0;
    for (n = 4; n < 44; n++) {
      var v = w[n - 1];
      if (n % 4 === 0) {
        v = ((S[(v >>> 16) & 255] << 24) | (S[(v >>> 8) & 255] << 16) | (S[v & 255] << 8) | S[v >>> 24]) ^ (r << 24);
        r = d[r] & 255;
      }
      w[n] = (w[n - 4] ^ v) >>> 0;
    }
    return w;
  }
  function invExpand(w) {
    var o = new Uint32Array(44);
    for (var r = 0; r <= 10; r++) {
      for (var c = 0; c < 4; c++) {
        var v = w[(10 - r) * 4 + c];
        o[r * 4 + c] = (r === 0 || r === 10) ? v : (U[0][S[v >>> 24]] ^ U[1][S[(v >>> 16) & 255]] ^ U[2][S[(v >>> 8) & 255]] ^ U[3][S[v & 255]]) >>> 0;
      }
    }
    return o;
  }
  function be(b, p) { return ((b[p] << 24) | (b[p + 1] << 16) | (b[p + 2] << 8) | b[p + 3]) >>> 0; }
  function put(b, p, v) { b[p] = v >>> 24; b[p + 1] = (v >>> 16) & 255; b[p + 2] = (v >>> 8) & 255; b[p + 3] = v & 255; }
  function encrypt(pt, key, iv) {
    var w = expand(key), pad = 16 - (pt.length % 16), n = pt.length + pad, out = new Uint8Array(n);
    out.set(pt);
    for (var i = pt.length; i < n; i++) out[i] = pad;
    var c0 = be(iv, 0), c1 = be(iv, 4), c2 = be(iv, 8), c3 = be(iv, 12);
    var T0 = T[0], T1 = T[1], T2 = T[2], T3 = T[3];
    for (var p = 0; p < n; p += 16) {
      var a = (be(out, p) ^ c0 ^ w[0]) >>> 0, b = (be(out, p + 4) ^ c1 ^ w[1]) >>> 0, c = (be(out, p + 8) ^ c2 ^ w[2]) >>> 0, e = (be(out, p + 12) ^ c3 ^ w[3]) >>> 0;
      var k = 4;
      for (var r = 1; r < 10; r++) {
        var a1 = T0[a >>> 24] ^ T1[(b >>> 16) & 255] ^ T2[(c >>> 8) & 255] ^ T3[e & 255] ^ w[k++];
        var b1 = T0[b >>> 24] ^ T1[(c >>> 16) & 255] ^ T2[(e >>> 8) & 255] ^ T3[a & 255] ^ w[k++];
        var c1x = T0[c >>> 24] ^ T1[(e >>> 16) & 255] ^ T2[(a >>> 8) & 255] ^ T3[b & 255] ^ w[k++];
        var e1 = T0[e >>> 24] ^ T1[(a >>> 16) & 255] ^ T2[(b >>> 8) & 255] ^ T3[c & 255] ^ w[k++];
        a = a1 >>> 0; b = b1 >>> 0; c = c1x >>> 0; e = e1 >>> 0;
      }
      c0 = (((S[a >>> 24] << 24) | (S[(b >>> 16) & 255] << 16) | (S[(c >>> 8) & 255] << 8) | S[e & 255]) ^ w[k++]) >>> 0;
      c1 = (((S[b >>> 24] << 24) | (S[(c >>> 16) & 255] << 16) | (S[(e >>> 8) & 255] << 8) | S[a & 255]) ^ w[k++]) >>> 0;
      c2 = (((S[c >>> 24] << 24) | (S[(e >>> 16) & 255] << 16) | (S[(a >>> 8) & 255] << 8) | S[b & 255]) ^ w[k++]) >>> 0;
      c3 = (((S[e >>> 24] << 24) | (S[(a >>> 16) & 255] << 16) | (S[(b >>> 8) & 255] << 8) | S[c & 255]) ^ w[k++]) >>> 0;
      put(out, p, c0); put(out, p + 4, c1); put(out, p + 8, c2); put(out, p + 12, c3);
    }
    return out;
  }
  function decrypt(ct, key, iv) {
    if (!ct.length || ct.length % 16) return null;
    var w = invExpand(expand(key)), out = new Uint8Array(ct.length);
    var c0 = be(iv, 0), c1 = be(iv, 4), c2 = be(iv, 8), c3 = be(iv, 12);
    var U0 = U[0], U1 = U[1], U2 = U[2], U3 = U[3];
    for (var p = 0; p < ct.length; p += 16) {
      var n0 = be(ct, p), n1 = be(ct, p + 4), n2 = be(ct, p + 8), n3 = be(ct, p + 12);
      var a = (n0 ^ w[0]) >>> 0, b = (n1 ^ w[1]) >>> 0, c = (n2 ^ w[2]) >>> 0, e = (n3 ^ w[3]) >>> 0;
      var k = 4;
      for (var r = 1; r < 10; r++) {
        var a1 = U0[a >>> 24] ^ U1[(e >>> 16) & 255] ^ U2[(c >>> 8) & 255] ^ U3[b & 255] ^ w[k++];
        var b1 = U0[b >>> 24] ^ U1[(a >>> 16) & 255] ^ U2[(e >>> 8) & 255] ^ U3[c & 255] ^ w[k++];
        var c1x = U0[c >>> 24] ^ U1[(b >>> 16) & 255] ^ U2[(a >>> 8) & 255] ^ U3[e & 255] ^ w[k++];
        var e1 = U0[e >>> 24] ^ U1[(c >>> 16) & 255] ^ U2[(b >>> 8) & 255] ^ U3[a & 255] ^ w[k++];
        a = a1 >>> 0; b = b1 >>> 0; c = c1x >>> 0; e = e1 >>> 0;
      }
      var o0 = ((I[a >>> 24] << 24) | (I[(e >>> 16) & 255] << 16) | (I[(c >>> 8) & 255] << 8) | I[b & 255]) ^ w[k++];
      var o1 = ((I[b >>> 24] << 24) | (I[(a >>> 16) & 255] << 16) | (I[(e >>> 8) & 255] << 8) | I[c & 255]) ^ w[k++];
      var o2 = ((I[c >>> 24] << 24) | (I[(b >>> 16) & 255] << 16) | (I[(a >>> 8) & 255] << 8) | I[e & 255]) ^ w[k++];
      var o3 = ((I[e >>> 24] << 24) | (I[(c >>> 16) & 255] << 16) | (I[(b >>> 8) & 255] << 8) | I[a & 255]) ^ w[k++];
      put(out, p, (o0 ^ c0) >>> 0); put(out, p + 4, (o1 ^ c1) >>> 0); put(out, p + 8, (o2 ^ c2) >>> 0); put(out, p + 12, (o3 ^ c3) >>> 0);
      c0 = n0; c1 = n1; c2 = n2; c3 = n3;
    }
    var pad = out[out.length - 1];
    if (pad < 1 || pad > 16) return null;
    for (var q = out.length - pad; q < out.length; q++) if (out[q] !== pad) return null;
    return out.subarray(0, out.length - pad);
  }
  return { encrypt: encrypt, decrypt: decrypt };
})();

var CM_B64 = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";
function cmB64Dec(s) {
  s = s.replace(/\s+/g, "");
  if (!s.length || s.length % 4 || !/^[A-Za-z0-9+\/]+={0,2}$/.test(s)) return null;
  var map = cmB64Dec.m;
  if (!map) { map = cmB64Dec.m = new Uint8Array(256); for (var i = 0; i < 64; i++) map[CM_B64.charCodeAt(i)] = i; }
  var pad = s.charAt(s.length - 1) === "=" ? (s.charAt(s.length - 2) === "=" ? 2 : 1) : 0;
  var n = s.length / 4 * 3 - pad, o = new Uint8Array(n), p = 0;
  for (var j = 0; j < s.length; j += 4) {
    var v = (map[s.charCodeAt(j)] << 18) | (map[s.charCodeAt(j + 1)] << 12) | (map[s.charCodeAt(j + 2)] << 6) | map[s.charCodeAt(j + 3)];
    if (p < n) o[p++] = v >>> 16;
    if (p < n) o[p++] = (v >>> 8) & 255;
    if (p < n) o[p++] = v & 255;
  }
  return o;
}
function cmB64Enc(b) {
  var parts = [], cur = [], n = b.length;
  for (var i = 0; i < n; i += 3) {
    var a = b[i], c = i + 1 < n ? b[i + 1] : 0, e = i + 2 < n ? b[i + 2] : 0;
    cur.push(CM_B64.charAt(a >>> 2), CM_B64.charAt(((a & 3) << 4) | (c >>> 4)), i + 1 < n ? CM_B64.charAt(((c & 15) << 2) | (e >>> 6)) : "=", i + 2 < n ? CM_B64.charAt(e & 63) : "=");
    if (cur.length >= 8192) { parts.push(cur.join("")); cur = []; }
  }
  parts.push(cur.join(""));
  return parts.join("");
}
function cmUtf8Dec(b) {
  var parts = [], cur = [], i = 0, n = b.length;
  while (i < n) {
    var c = b[i++], u;
    if (c < 0x80) u = c;
    else if (c < 0xe0) u = ((c & 31) << 6) | (b[i++] & 63);
    else if (c < 0xf0) u = ((c & 15) << 12) | ((b[i++] & 63) << 6) | (b[i++] & 63);
    else u = ((c & 7) << 18) | ((b[i++] & 63) << 12) | ((b[i++] & 63) << 6) | (b[i++] & 63);
    if (u > 0xffff) { u -= 0x10000; cur.push(0xd800 + (u >> 10), 0xdc00 + (u & 1023)); } else cur.push(u);
    if (cur.length >= 4096) { parts.push(String.fromCharCode.apply(null, cur)); cur = []; }
  }
  parts.push(String.fromCharCode.apply(null, cur));
  return parts.join("");
}
function cmUtf8Enc(s) {
  var n = s.length, o = new Uint8Array(n * 3), p = 0;
  for (var i = 0; i < n; i++) {
    var c = s.charCodeAt(i);
    if (c >= 0xd800 && c < 0xdc00 && i + 1 < n) { c = 0x10000 + ((c - 0xd800) << 10) + (s.charCodeAt(++i) - 0xdc00); }
    if (c < 0x80) o[p++] = c;
    else if (c < 0x800) { o[p++] = 0xc0 | (c >> 6); o[p++] = 0x80 | (c & 63); }
    else if (c < 0x10000) { o[p++] = 0xe0 | (c >> 12); o[p++] = 0x80 | ((c >> 6) & 63); o[p++] = 0x80 | (c & 63); }
    else { o[p++] = 0xf0 | (c >> 18); o[p++] = 0x80 | ((c >> 12) & 63); o[p++] = 0x80 | ((c >> 6) & 63); o[p++] = 0x80 | (c & 63); }
  }
  return o.subarray(0, p);
}
function cmMd5(str) {
  var b = cmUtf8Enc(str), n = b.length, words = ((n + 8) >>> 6) + 1, X = new Int32Array(words * 16), i;
  for (i = 0; i < n; i++) X[i >> 2] |= b[i] << ((i % 4) * 8);
  X[n >> 2] |= 0x80 << ((n % 4) * 8);
  X[words * 16 - 2] = n * 8;
  var K = cmMd5.K;
  if (!K) { K = cmMd5.K = new Int32Array(64); for (i = 0; i < 64; i++) K[i] = Math.floor(Math.abs(Math.sin(i + 1)) * 4294967296) | 0; }
  var R = [7, 12, 17, 22, 5, 9, 14, 20, 4, 11, 16, 23, 6, 10, 15, 21];
  var A = 0x67452301, B = 0xefcdab89 | 0, C = 0x98badcfe | 0, D = 0x10325476;
  for (var o = 0; o < X.length; o += 16) {
    var a = A, c1 = B, c = C, d = D;
    for (i = 0; i < 64; i++) {
      var f, g, q = i >> 4;
      if (q === 0) { f = (c1 & c) | (~c1 & d); g = i; }
      else if (q === 1) { f = (d & c1) | (~d & c); g = (5 * i + 1) % 16; }
      else if (q === 2) { f = c1 ^ c ^ d; g = (3 * i + 5) % 16; }
      else { f = c ^ (c1 | ~d); g = (7 * i) % 16; }
      var s = R[q * 4 + (i % 4)], t = (a + f + K[i] + X[o + g]) | 0, tmp = d;
      d = c; c = c1; c1 = (c1 + ((t << s) | (t >>> (32 - s)))) | 0; a = tmp;
    }
    A = (A + a) | 0; B = (B + c1) | 0; C = (C + c) | 0; D = (D + d) | 0;
  }
  var out = "", arr = [A, B, C, D];
  for (i = 0; i < 4; i++) for (var j = 0; j < 4; j++) { var v = (arr[i] >>> (j * 8)) & 255; out += (v < 16 ? "0" : "") + v.toString(16); }
  return out;
}

const CMCC_STORE = "cmcc_sign_qx_v1";
const CMCC_BASE = "https://wx.10086.cn";
const CMCC_ACTIVITY = "1021122301";
const CMCC_CHANNEL = "P00000132551";
const CMCC_HUB = "qwhdhub";
const CMCC_H5_UA = "Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148/wkwebview leadeon/12.5.9/CMCCIT";
const CMCC_APP_UA = "ChinaMobile/12.5.9 (iPhone; iOS 27.0.1; Scale/3.00)";
const CMCC_REQ_KEY = "tVkdaRWRY0ZkV1Vr";
const CMCC_REQ_IV = "VjFSQ1ZtVkQxRTlQ";
const CMCC_RESP_KEY = "RYV0hCV1lV25KYVJ";
const CMCC_TOK_KEY = "bAIgvwAuA4tbDr9d";
const CMCC_TOK_IV = "9791027341711819";
const CMCC_SALT = "Leadeon/SecurityOrganization";

function cmccError(err) {
    return (err && (err.message || err.error)) || String(err || "未知错误");
}

function cmccLog(text) {
    console.log("[中国移动签到] " + text);
}

function cmccNormalizePhone(p) {
    var s = String(p || "").replace(/\D/g, "");
    return /^1\d{10}$/.test(s) ? s : "";
}

function cmccPhoneFromHex(hex) {
    if (!hex) return "";
    var n = parseInt(String(hex), 16);
    if (!n || !isFinite(n)) return "";
    return cmccNormalizePhone(String(n));
}

function cmccMaskPhone(p) {
    var s = cmccNormalizePhone(p);
    if (s) return s.slice(0, 3) + "****" + s.slice(7);
    return String(p || "");
}

function cmccStatePhone(st) {
    if (!st) return "";
    if (st.base && st.base.userCheckId) {
        var ph = cmccPhoneFromHex(st.base.userCheckId);
        if (ph) return ph;
    }
    var direct = cmccNormalizePhone(st.phone);
    if (direct) return direct;
    if (st.tpl) {
        try {
            var tpl = JSON.parse(st.tpl);
            if (tpl && tpl.tel) {
                var tp = cmccNormalizePhone(tpl.tel);
                if (tp) return tp;
            }
        } catch (e) {}
    }
    return "";
}

function cmccNotifyRaw(subtitle, body) {
    try { $notify("中国移动签到", subtitle || "", body || ""); } catch (e) {}
}

function cmccCaptureNotify(key, detail, force) {
    var db = cmccLoadDb();
    var st = db.accounts[key];
    if (!st) return;
    var now = Date.now();
    if (!force && st.ckNotifyAt && now - Number(st.ckNotifyAt) < 120000) return;
    st.ckNotifyAt = now;
    db.accounts[key] = st;
    cmccSaveDb(db);
    var label = cmccAccountLabel(db, key);
    var countInfo = db.order.length > 1 ? "（共 " + db.order.length + " 个账号）" : "";
    cmccNotifyRaw(label + " · CK 已获取" + countInfo, detail || "之后会自动签到，也可先手动运行任务「CMCC-Sign-Task」");
}

function cmccSleep(ms) {
    return new Promise(function (resolve) { setTimeout(resolve, ms); });
}

function cmccPad(n) {
    return n < 10 ? "0" + n : String(n);
}

function cmccToday() {
    var d = new Date(Date.now() + 8 * 3600 * 1000);
    return String(d.getUTCFullYear()) + cmccPad(d.getUTCMonth() + 1) + cmccPad(d.getUTCDate());
}

function cmccBytes(s) {
    var out = new Uint8Array(s.length);
    for (var i = 0; i < s.length; i++) out[i] = s.charCodeAt(i) & 255;
    return out;
}

function cmccAesEncStr(text, keyStr, ivStr) {
    return cmB64Enc(CM_AES.encrypt(cmUtf8Enc(text), cmccBytes(keyStr), cmccBytes(ivStr)));
}

function cmccAesDecStr(body, keyStr, ivStr) {
    if (typeof body !== "string") return null;
    var ct = cmB64Dec(body);
    if (!ct || !ct.length) return null;
    var pt = CM_AES.decrypt(ct, cmccBytes(keyStr), cmccBytes(ivStr));
    if (!pt) return null;
    return cmUtf8Dec(pt);
}

function cmccUuid() {
    return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, function (c) {
        var r = Math.floor(Math.random() * 16);
        var v = c === "x" ? r : ((r & 3) | 8);
        return v.toString(16);
    });
}

function cmccHeader(headers, name) {
    if (!headers) return "";
    var target = String(name || "").toLowerCase();
    if (Array.isArray(headers)) {
        var vals = [];
        for (var i = 0; i < headers.length; i++) {
            var item = headers[i];
            if (item && String(item.field || "").toLowerCase() === target && item.value != null) {
                vals.push(String(item.value));
            }
        }
        if (!vals.length) return "";
        return target === "set-cookie" ? vals : vals.join(", ");
    }
    var keys = Object.keys(headers);
    for (var j = 0; j < keys.length; j++) {
        if (keys[j].toLowerCase() === target) {
            var v = headers[keys[j]];
            if (v == null) return "";
            if (Array.isArray(v)) return target === "set-cookie" ? v.map(String) : v.join(", ");
            return String(v);
        }
    }
    return "";
}

function cmccCookieList(raw) {
    if (!raw) return [];
    if (Array.isArray(raw)) return raw.map(function (x) { return String(x || ""); });
    return String(raw).split(/,(?=\s*[A-Za-z][A-Za-z0-9_\-]*=)/);
}

function cmccCookieMap(raw) {
    var list = cmccCookieList(raw), map = {};
    for (var i = 0; i < list.length; i++) {
        var seg = String(list[i] || "").trim().split(";")[0];
        var eq = seg.indexOf("=");
        if (eq < 1) continue;
        var k = seg.slice(0, eq).trim();
        var v = seg.slice(eq + 1).trim();
        if (k) map[k] = v;
    }
    return map;
}

function cmccAppTokenFromHeaders(headers) {
    var list = cmccCookieList(cmccHeader(headers, "set-cookie"));
    for (var i = 0; i < list.length; i++) {
        var sc = String(list[i] || "").trim();
        if (/(?:^|;\s*)JSESSIONID=/.test(sc)) return sc;
    }
    return "";
}

function cmccLoadDb() {
    var raw = null;
    try { raw = JSON.parse($prefs.valueForKey(CMCC_STORE) || "{}") || {}; } catch (e) { raw = {}; }
    if (raw && raw.version === 2 && raw.accounts && typeof raw.accounts === "object") {
        var order = Array.isArray(raw.order) ? raw.order.filter(function (k) { return !!raw.accounts[k]; }) : [];
        var allKeys = Object.keys(raw.accounts);
        for (var i = 0; i < allKeys.length; i++) {
            if (order.indexOf(allKeys[i]) < 0) order.push(allKeys[i]);
        }
        raw.order = order;
        if (!raw.active || !raw.accounts[raw.active]) raw.active = order.length ? order[order.length - 1] : "";
        return raw;
    }
    var db = { version: 2, order: [], active: "", accounts: {} };
    if (raw && (raw.tpl || raw.appToken || raw.jwt || raw.h5Cookie || raw.h5Token || raw.phone || raw.base)) {
        var key = cmccNormalizePhone(cmccStatePhone(raw)) || "default";
        db.accounts[key] = raw;
        db.order.push(key);
        db.active = key;
        cmccSaveDb(db);
    }
    return db;
}

function cmccSaveDb(db) {
    try { $prefs.setValueForKey(JSON.stringify(db), CMCC_STORE); } catch (e) {}
}

function cmccAccountLabel(db, key) {
    var idx = db && Array.isArray(db.order) ? db.order.indexOf(key) : -1;
    return "账号 " + (idx >= 0 ? idx + 1 : 1);
}

function cmccSaveAccount(key, st) {
    var db = cmccLoadDb();
    if (!key) key = cmccNormalizePhone(cmccStatePhone(st)) || db.active || "default";
    db.accounts[key] = st;
    if (db.order.indexOf(key) < 0) db.order.push(key);
    cmccSaveDb(db);
}

function cmccMergeInto(target, patch) {
    var st = Object.assign({}, target || {});
    var keys = Object.keys(patch || {});
    for (var i = 0; i < keys.length; i++) {
        var k = keys[i];
        if (k === "base" && patch.base && st.base) st.base = Object.assign({}, st.base, patch.base);
        else st[k] = patch[k];
    }
    return st;
}

function cmccUpdateAccount(patch, explicitPhone, explicitKey) {
    var db = cmccLoadDb();
    var phone = cmccNormalizePhone(explicitPhone) || cmccNormalizePhone(cmccStatePhone(patch));
    var key = "";
    var isNew = false;
    if (explicitKey && db.accounts[explicitKey]) {
        key = explicitKey;
    } else if (phone) {
        key = phone;
        if (db.accounts["default"] && !db.accounts[phone]) {
            db.accounts[phone] = db.accounts["default"];
            delete db.accounts["default"];
            var di = db.order.indexOf("default");
            if (di >= 0) db.order[di] = phone;
        }
        if (!db.accounts[phone]) isNew = true;
        db.active = phone;
    } else {
        key = (db.active && db.accounts[db.active])
            ? db.active
            : (db.order.length ? db.order[db.order.length - 1] : "default");
        if (!db.accounts[key]) isNew = true;
    }
    var hadTpl = !!(db.accounts[key] && db.accounts[key].tpl);
    var merged = cmccMergeInto(db.accounts[key], patch);
    if (phone && !merged.phone) merged.phone = phone;
    db.accounts[key] = merged;
    if (db.order.indexOf(key) < 0) db.order.push(key);
    if (!db.active) db.active = key;
    cmccSaveDb(db);
    return { db: db, key: key, state: merged, isNew: isNew, hadTpl: hadTpl };
}

function cmccPickParams(text, out) {
    if (!text) return;
    var s = String(text);
    var m = /\/qwhdmark\/(\d+)/.exec(s);
    if (m && m[1]) out.activityId = m[1];
    var c = /[?&]channelId=([A-Za-z0-9]+)/.exec(s);
    if (c && c[1]) out.channelId = c[1];
}

function cmccLearnParams(url, referer, explicitKey) {
    var patch = {};
    function add(s) {
        if (!s) return;
        var str = String(s);
        cmccPickParams(str, patch);
        try {
            var dec = decodeURIComponent(str);
            if (dec !== str) cmccPickParams(dec, patch);
            var m = /[?&]actUrl=([^&#]+)/.exec(dec);
            if (m) {
                var au = decodeURIComponent(m[1]);
                cmccPickParams(au, patch);
                try { cmccPickParams(decodeURIComponent(au), patch); } catch (e) {}
            }
        } catch (e) {}
    }
    add(url);
    add(referer);
    if (Object.keys(patch).length) cmccUpdateAccount(patch, "", explicitKey);
}

function cmccOnRequestHeader() {
    var url = ($request && $request.url) || "";
    var headers = ($request && $request.headers) || {};
    if (/\/qwhdhub\/api\/mark\//.test(url)) {
        var ck = cmccHeader(headers, "cookie");
        var m = /(?:^|;\s*)QWHD_SESSION_TOKEN=([^;]+)/.exec(ck);
        var key = "";
        if (m) {
            var patch = { h5Token: m[1], h5At: Date.now(), h5Cookie: ck };
            var ref = cmccHeader(headers, "referer");
            if (/\/qwhdmark\//.test(ref)) patch.referer = ref;
            var res = cmccUpdateAccount(patch);
            key = res.key;
            cmccCaptureNotify(key, "活动 CK 已获取", res.isNew);
        }
        cmccLearnParams(url, cmccHeader(headers, "referer"), key);
    }
}

function cmccOnRequestBody() {
    var url = ($request && $request.url) || "";
    var body = ($request && $request.body) || "";
    var headers = ($request && $request.headers) || {};
    if (/\/qwhdsso\/appTokenLogin/i.test(url)) {
        var obj = null;
        try { obj = JSON.parse(body); } catch (e) {}
        if (!obj) return;
        var patch = {};
        if (obj.token && /JSESSIONID=/.test(String(obj.token))) {
            patch.appToken = String(obj.token);
            patch.appTokenAt = Date.now();
        }
        if (obj.jwtToken) patch.jwt = String(obj.jwtToken);
        var base = {};
        ["provinceCode", "cityCode", "userCheckId", "carrierOperator", "appVersionCode"].forEach(function (k) {
            if (obj[k]) base[k] = String(obj[k]);
        });
        if (Object.keys(base).length) patch.base = base;
        var ua = cmccHeader(headers, "user-agent");
        if (ua) patch.h5Ua = ua;
        var phone = cmccPhoneFromHex(obj.userCheckId);
        if (phone) patch.phone = phone;
        var res = cmccUpdateAccount(patch, phone);
        cmccLearnParams(url, cmccHeader(headers, "referer"), res.key);
        if (patch.appToken || patch.base) cmccCaptureNotify(res.key, "App CK 已保存，之后可自动签到", res.isNew);
        return;
    }
    if (/\/biz-orange\/LN\/.+\/autoLogin/i.test(url)) {
        var plain = cmccAesDecStr(body, CMCC_REQ_KEY, CMCC_REQ_IV);
        if (!plain) return;
        var tpl = null;
        try { tpl = JSON.parse(plain); } catch (e) {}
        if (!tpl || !tpl.xk) return;
        var p = { tpl: plain, xk: String(tpl.xk), tplUrl: url, tplAt: Date.now() };
        var ua2 = cmccHeader(headers, "user-agent");
        if (ua2) p.tplUa = ua2;
        var tel = cmccNormalizePhone(tpl.tel);
        if (tel) p.phone = tel;
        var res2 = cmccUpdateAccount(p, tel);
        if (res2.isNew || !res2.hadTpl) cmccCaptureNotify(res2.key, "自动登录模板已保存，可自动刷新 CK", res2.isNew);
    }
}

function cmccOnResponse() {
    var headers = ($response && $response.headers) || {};
    var body = ($response && $response.body) || "";
    var map = cmccCookieMap(cmccHeader(headers, "set-cookie"));
    if (map.QWHD_SESSION_TOKEN) {
        var parts = [];
        if (map.qwhd_center_router) parts.push("qwhd_center_router=" + map.qwhd_center_router);
        if (map.yx) parts.push("yx=" + map.yx);
        parts.push("QWHD_SESSION_TOKEN=" + map.QWHD_SESSION_TOKEN);
        var patch = { h5Token: map.QWHD_SESSION_TOKEN, h5At: Date.now(), h5Cookie: parts.join("; ") };
        var reqUrl = (typeof $request !== "undefined" && $request && $request.url) || "";
        if (/\/qwhdmark\//.test(reqUrl)) patch.referer = reqUrl;
        var resH5 = cmccUpdateAccount(patch);
        cmccCaptureNotify(resH5.key, "活动 CK 已获取", resH5.isNew);
    }
    if (typeof body !== "string" || !body.length) return;
    var obj = null;
    try { obj = JSON.parse(body); } catch (e) {}
    if (obj) {
        if (obj.code === "SUCCESS" && obj.data && obj.data.jwt) {
            var resJwt = cmccUpdateAccount({ jwt: String(obj.data.jwt), jwtAt: Date.now() });
            cmccCaptureNotify(resJwt.key, "登录凭证已更新", resJwt.isNew);
            if (obj.data.url) {
                try { cmccLearnParams("", decodeURIComponent(obj.data.url), resJwt.key); } catch (e) { cmccLearnParams("", obj.data.url, resJwt.key); }
            }
        }
        return;
    }
    if (body.length > 200000 || !/^[A-Za-z0-9+/=\s]+$/.test(body)) return;
    var dec = cmccAesDecStr(body, CMCC_RESP_KEY, CMCC_REQ_IV);
    if (!dec) return;
    var d = null;
    try { d = JSON.parse(dec); } catch (e) {}
    if (d && String(d.retCode) === "000000") {
        var at = cmccAppTokenFromHeaders(headers);
        if (at) {
            var okPatch = { appToken: at, appTokenAt: Date.now() };
            var respPhone = d.rspBody ? cmccNormalizePhone(d.rspBody.userName) : "";
            if (respPhone) okPatch.phone = respPhone;
            var resApp = cmccUpdateAccount(okPatch, respPhone);
            cmccCaptureNotify(resApp.key, "App CK 已获取", resApp.isNew);
        }
    }
}

function cmccEnsureBase(st) {
    var tpl = null;
    try { tpl = JSON.parse(st.tpl || "{}"); } catch (e) { tpl = null; }
    var b = st.base || {};
    if (!b.provinceCode && tpl && tpl.prov) b.provinceCode = String(tpl.prov);
    if (!b.cityCode && tpl && tpl.city) b.cityCode = String(tpl.city);
    if (!b.userCheckId) {
        var ph = st.phone || (tpl && tpl.tel) || "";
        if (/^1\d{10}$/.test(String(ph))) b.userCheckId = parseInt(String(ph), 10).toString(16);
    }
    if (!b.appVersionCode && tpl && tpl.cv) b.appVersionCode = String(tpl.cv);
    if (!b.carrierOperator) b.carrierOperator = "002";
    if (!b.provinceCode) b.provinceCode = "571";
    if (!b.cityCode) b.cityCode = "0579";
    if (!b.appVersionCode) b.appVersionCode = "12.5.9";
    st.base = b;
    return b;
}

function cmccMintAllowed(st) {
    var tpl = null;
    try { tpl = JSON.parse(st.tpl || "{}"); } catch (e) { tpl = null; }
    if (!tpl || !st.xk) return false;
    if (st.base && st.base.userCheckId && tpl.tel) {
        var dec = String(parseInt(String(st.base.userCheckId), 16));
        if (dec !== String(tpl.tel)) return false;
    }
    return true;
}

async function cmccGetLoginPage(st) {
    var activityId = st.activityId || CMCC_ACTIVITY;
    var channelId = st.channelId || CMCC_CHANNEL;
    var actUrl = CMCC_BASE + "/" + CMCC_HUB + "/qwhdmark/" + activityId + "?channelId=" + channelId;
    var loginUrl = CMCC_BASE + "/qwhdsso/login?dlwmh=true&actUrl=" + encodeURIComponent(actUrl);
    var res = await $task.fetch({
        url: loginUrl,
        method: "GET",
        headers: {
            "Accept": "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
            "Accept-Language": "zh-CN,zh-Hans;q=0.9",
            "User-Agent": st.h5Ua || CMCC_H5_UA
        }
    });
    if (res.statusCode < 200 || res.statusCode >= 300) throw new Error("登录页 HTTP " + res.statusCode);
    var html = String(res.body || "");
    var m = /loginPath\s*=\s*['"]([^'"]+)['"]/.exec(html);
    if (!m) m = /(\/appTokenLogin\?sid=[A-Za-z0-9]+)/.exec(html);
    if (!m) throw new Error("登录页未返回 sid");
    var p = m[1];
    if (p.charAt(0) !== "/") p = "/" + p;
    if (p.indexOf("/qwhdsso/") !== 0) p = "/qwhdsso" + p;
    return { url: CMCC_BASE + p, actUrl: actUrl, loginUrl: loginUrl };
}

async function cmccPostLogin(st, lp, kind, value) {
    var base = cmccEnsureBase(st);
    var body = {
        jwtToken: kind === "jwt" ? value : null,
        token: kind === "jwt" ? "" : value,
        provinceCode: base.provinceCode,
        cityCode: base.cityCode,
        userCheckId: base.userCheckId,
        carrierOperator: base.carrierOperator || "002",
        appVersionCode: base.appVersionCode || "12.5.9",
        took: 60 + Math.floor(Math.random() * 300)
    };
    var res = await $task.fetch({
        url: lp.url,
        method: "POST",
        headers: {
            "Accept": "*/*",
            "Content-Type": "application/json;charset=UTF-8",
            "Origin": CMCC_BASE,
            "Referer": lp.loginUrl,
            "Accept-Language": "zh-CN,zh-Hans;q=0.9",
            "User-Agent": st.h5Ua || CMCC_H5_UA
        },
        body: JSON.stringify(body)
    });
    var json = null;
    try { json = JSON.parse(res.body || ""); } catch (e) {}
    if (!json) throw new Error("登录返回无法解析（HTTP " + res.statusCode + "）");
    return json;
}

async function cmccMint(key, st) {
    var now = Date.now();
    if (!cmccMintAllowed(st)) throw new Error("缺少可用的自动登录模板，请冷启动中国移动 App 一次");
    if (st.blockedUntil && Number(st.blockedUntil) > now) throw new Error("登录风控静默中，暂不自动刷新 CK");
    if (st.mintAt && now - Number(st.mintAt) < 10 * 60 * 1000) throw new Error("距上次自动刷新不足 10 分钟");
    var url = st.tplUrl || "https://client.app.coc.10086.cn/biz-orange/LN/uamrandcodelogin/autoLogin";
    var plain = String(st.tpl || "");
    var xk = String(st.xk || "");
    var ts = String(now);
    var nonce = String(10000000 + Math.floor(Math.random() * 90000000));
    var jsid = cmccUuid();
    var path = url.replace(/^https?:\/\/[^/]+/, "");
    var tok = cmB64Enc(CM_AES.encrypt(cmUtf8Enc(xk + "_" + path + "_" + ts + "_" + nonce), cmccBytes(CMCC_TOK_KEY), cmccBytes(CMCC_TOK_IV)));
    var xs = cmMd5(url + "_" + plain + "_" + CMCC_SALT);
    var sign = cmMd5(tok + "_" + ts + "_" + nonce + "_" + jsid);
    var payload = cmccAesEncStr(plain, CMCC_REQ_KEY, CMCC_REQ_IV);
    st.mintAt = now;
    cmccSaveAccount(key, st);
    var res = await $task.fetch({
        url: url,
        method: "POST",
        headers: {
            "Accept": "*/*",
            "xs": xs,
            "x-sign": sign,
            "x-nonce": nonce,
            "x-token": tok,
            "x-qen": "14",
            "x-time": ts,
            "Accept-Encoding": "deflate",
            "Accept-Language": "zh-Hans-CN;q=1",
            "Content-Type": "application/Json",
            "User-Agent": st.tplUa || CMCC_APP_UA,
            "Cookie": "JSESSIONID=" + jsid + "; UID=placeholder"
        },
        body: payload
    });
    var dec = cmccAesDecStr(res.body, CMCC_RESP_KEY, CMCC_REQ_IV);
    var obj = null;
    try { obj = JSON.parse(dec || ""); } catch (e) {}
    if (!obj) throw new Error("自动登录返回无法解密（HTTP " + res.statusCode + "）");
    var code = String(obj.retCode || "");
    if (code !== "000000") {
        var block = 0;
        if (code === "214100") block = 2 * 3600 * 1000;
        else if (code === "214103") block = 24 * 3600 * 1000;
        else if (code === "213245") block = 2 * 3600 * 1000;
        else if (code === "233031") block = 10 * 60 * 1000;
        else if (code === "420000") block = 2 * 3600 * 1000;
        if (block) {
            st.blockedUntil = Date.now() + block;
            st.blockedCode = code;
            cmccSaveAccount(key, st);
        }
        throw new Error("自动登录失败：" + code + " " + (obj.retDesc || ""));
    }
    var at = cmccAppTokenFromHeaders(res.headers);
    if (!at) throw new Error("自动登录未返回新的 App 会话");
    st.appToken = at;
    st.appTokenAt = Date.now();
    st.blockedUntil = 0;
    st.blockedCode = "";
    cmccSaveAccount(key, st);
    cmccLog("已自动刷新 App CK");
    return at;
}

async function cmccEstablish(key, st, force) {
    var now = Date.now();
    if (!force && st.h5Cookie && st.referer && now - Number(st.h5At || 0) < 20 * 60 * 1000) {
        return { cookie: st.h5Cookie, referer: st.referer };
    }
    var lp = await cmccGetLoginPage(st);
    var resp = null;
    if (st.jwt) {
        resp = await cmccPostLogin(st, lp, "jwt", st.jwt);
        if (resp.code !== "SUCCESS") resp = null;
    }
    if (!resp && st.appToken) {
        resp = await cmccPostLogin(st, lp, "token", st.appToken);
        if (resp.code !== "SUCCESS") resp = null;
    }
    if (!resp) {
        var fresh = await cmccMint(key, st);
        resp = await cmccPostLogin(st, lp, "token", fresh);
        if (resp.code !== "SUCCESS") throw new Error("App 登录失败：" + (resp.code || "") + " " + (resp.msg || ""));
    }
    var data = resp.data || {};
    if (!data.url) throw new Error("登录响应缺少活动页地址");
    if (data.jwt) {
        st.jwt = String(data.jwt);
        st.jwtAt = now;
    }
    var res = await $task.fetch({
        url: data.url,
        method: "GET",
        headers: {
            "Accept": "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
            "Accept-Language": "zh-CN,zh-Hans;q=0.9",
            "User-Agent": st.h5Ua || CMCC_H5_UA
        }
    });
    if (res.statusCode < 200 || res.statusCode >= 400) throw new Error("活动页 HTTP " + res.statusCode);
    var map = cmccCookieMap(cmccHeader(res.headers, "set-cookie"));
    if (!map.QWHD_SESSION_TOKEN) throw new Error("活动会话未下发 QWHD_SESSION_TOKEN");
    var parts = [];
    if (map.qwhd_center_router) parts.push("qwhd_center_router=" + map.qwhd_center_router);
    if (map.yx) parts.push("yx=" + map.yx);
    parts.push("QWHD_SESSION_TOKEN=" + map.QWHD_SESSION_TOKEN);
    st.h5Cookie = parts.join("; ");
    st.h5Token = map.QWHD_SESSION_TOKEN;
    st.h5At = now;
    st.referer = data.url;
    cmccSaveAccount(key, st);
    cmccLog("活动 CK 已刷新");
    cmccLearnParams("", data.url, key);
    return { cookie: st.h5Cookie, referer: data.url };
}

async function cmccMarkApi(st, session, path, body) {
    var res = await $task.fetch({
        url: CMCC_BASE + "/" + CMCC_HUB + "/api/mark/" + path,
        method: "POST",
        headers: {
            "Accept": "*/*",
            "Content-Type": "application/json;charset=UTF-8",
            "Origin": CMCC_BASE,
            "Referer": session.referer,
            "login-check": "1",
            "x-requested-with": "XMLHttpRequest",
            "Accept-Language": "zh-CN,zh-Hans;q=0.9",
            "User-Agent": st.h5Ua || CMCC_H5_UA,
            "Cookie": session.cookie
        },
        body: JSON.stringify(body || {})
    });
    if (res.statusCode < 200 || res.statusCode >= 300) throw new Error("接口 HTTP " + res.statusCode);
    var json = null;
    try { json = JSON.parse(res.body || ""); } catch (e) {}
    if (!json) throw new Error("接口返回无法解析");
    return json;
}

async function cmccRunOne(key, st, displayName) {
    cmccEnsureBase(st);
    var masked = cmccMaskPhone(cmccStatePhone(st)) || key;
    if (!st.jwt && !st.appToken && !st.tpl) {
        return {
            displayName: displayName,
            masked: masked,
            lines: ["尚未获取 CK", "请打开中国移动 App → 我的 → 签到有礼 进入签到页一次"],
            error: true
        };
    }
    var today = cmccToday();
    var session = await cmccEstablish(key, st, false);
    var status = await cmccMarkApi(st, session, "mark31/markstatus", {});
    if (!status || status.code !== "SUCCESS") {
        session = await cmccEstablish(key, st, true);
        status = await cmccMarkApi(st, session, "mark31/markstatus", {});
    }
    if (!status || status.code !== "SUCCESS") {
        throw new Error("查询签到状态失败：" + ((status && ((status.code || "") + " " + (status.msg || ""))) || "无返回"));
    }
    var data = status.data || {};
    var list = Array.isArray(data.markstatus) ? data.markstatus : [];
    var item = null;
    for (var i = 0; i < list.length; i++) {
        if (String(list[i].date) === today) { item = list[i]; break; }
    }
    var signed = !!item && (String(item.status) === "1" || String(item.status) === "2");
    var acc = data.userinfo && data.userinfo.accumulateTimes != null ? data.userinfo.accumulateTimes : "?";
    var lines = [];
    if (signed) {
        lines.push("今日已签到（累计 " + acc + " 天）");
    } else {
        var mark = await cmccMarkApi(st, session, "mark31/domark", { date: today });
        var mcode = mark && mark.code;
        var mmsg = (mark && mark.msg) || "";
        var mstatus = (mark && mark.status) || "";
        if (!(mcode === "SUCCESS" || mstatus === "HAVE_MARKED" || /已签/.test(mmsg))) {
            throw new Error("签到失败：" + (mcode || "") + " " + (mstatus || "") + " " + mmsg);
        }
        var again = await cmccMarkApi(st, session, "mark31/markstatus", {});
        if (again && again.code === "SUCCESS") {
            data = again.data || data;
            acc = data.userinfo && data.userinfo.accumulateTimes != null ? data.userinfo.accumulateTimes : acc;
        } else if (mark && mark.data && Array.isArray(mark.data.taskAwardChance)) {
            data.taskAwardChance = mark.data.taskAwardChance;
        }
        if (mstatus === "HAVE_MARKED") {
            lines.push("今日已签到（累计 " + acc + " 天）");
        } else {
            var prize = mark.data && mark.data.markPrize && mark.data.markPrize.name ? mark.data.markPrize.name : "";
            lines.push("签到成功（累计 " + acc + " 天）" + (prize ? "，获得：" + prize : ""));
        }
    }
    var chances = Array.isArray(data.taskAwardChance) ? data.taskAwardChance : [];
    if (!chances.length) lines.push("可领奖励：无");
    for (var j = 0; j < chances.length; j++) {
        var t = chances[j] || {};
        if (!t.id) continue;
        var r = await cmccMarkApi(st, session, "mark31/taskAward/" + encodeURIComponent(String(t.id)), {});
        var pn = r && r.data && r.data.prizeName ? r.data.prizeName : "";
        if (r && r.code === "SUCCESS" && pn) lines.push("领奖：" + pn);
        else lines.push("领奖 " + t.id + "：" + ((r && (r.msg || r.status || r.code)) || "失败"));
        await cmccSleep(1200);
    }
    st.lastRun = new Date().toISOString();
    st.lastDate = today;
    st.lastResult = lines.join("；");
    cmccSaveAccount(key, st);
    return { displayName: displayName, masked: masked, lines: lines, error: false };
}

async function cmccTask() {
    var db = cmccLoadDb();
    var keys = db.order.filter(function (k) {
        var a = db.accounts[k];
        return a && (a.jwt || a.appToken || a.tpl || a.h5Cookie);
    });
    if (!keys.length) {
        cmccNotifyRaw("尚未获取 CK", "请打开中国移动 App → 我的 → 签到有礼，进入签到页一次后自动获取");
        return;
    }
    var results = [];
    for (var i = 0; i < keys.length; i++) {
        var key = keys[i];
        var st = db.accounts[key];
        var displayName = "账号 " + (i + 1);
        var masked = cmccMaskPhone(cmccStatePhone(st)) || key;
        try {
            var res = await cmccRunOne(key, st, displayName);
            cmccLog(displayName + "（" + res.masked + "）：" + res.lines.join(" | "));
            results.push(res);
        } catch (err) {
            var msg = cmccError(err);
            cmccLog(displayName + "（" + masked + "）任务失败：" + msg);
            var isAuth = /CK|登录|会话|sid|风控|模板|App/.test(msg);
            results.push({
                displayName: displayName,
                masked: masked,
                lines: isAuth
                    ? ["CK 已失效，请重新获取", msg]
                    : ["签到失败：" + msg.slice(0, 120)],
                error: true
            });
        }
        if (i + 1 < keys.length) await cmccSleep(1500);
    }
    if (results.length === 1) {
        var only = results[0];
        var sub = only.displayName + " · " + (only.lines[0] || "执行完成");
        var body = only.lines.length > 1 ? only.lines.slice(1).join("\n") : "";
        cmccNotifyRaw(sub, body);
    } else {
        var summaryLines = results.map(function (r) {
            return r.displayName + "：" + r.lines.join("｜");
        });
        cmccNotifyRaw("执行完成（" + results.length + " 个账号）", summaryLines.join("\n"));
    }
}

function cmccReadSharedSettings() {
    try {
        var raw = $prefs.valueForKey("CMCC_PURE_SETTINGS");
        if (!raw) return null;
        var obj = JSON.parse(raw);
        return obj && typeof obj === "object" ? obj : null;
    } catch (e) {
        return null;
    }
}

function cmccSignEnabled() {
    var shared = cmccReadSharedSettings();
    if (shared && "EnableSign" in shared) {
        var v = shared.EnableSign;
        return v === true || v === 1 || v === "1" || v === "true";
    }
    return true;
}

function cmccCaptureEnabled() {
    var shared = cmccReadSharedSettings();
    if (shared && "SignCapture" in shared) {
        var sv = shared.SignCapture;
        return sv === true || sv === 1 || sv === "1" || sv === "true";
    }
    try {
        if (typeof $argument === "undefined" || $argument == null) return true;
        var val = "";
        if (typeof $argument === "object") {
            val = $argument.capture;
        } else {
            var raw = String($argument).trim();
            if (!raw) return true;
            var m = /(?:^|&)capture=([^&]*)/i.exec(raw);
            val = m ? decodeURIComponent(m[1]) : raw;
        }
        var s = String(val == null ? "" : val).trim().toLowerCase();
        if (s.indexOf("{{{") >= 0) return true;
        if (s === "false" || s === "0" || s === "off" || s === "no") return false;
        return true;
    } catch (e) {
        return true;
    }
}

function cmccRewrite() {
    if (!cmccCaptureEnabled()) return;
    if (typeof $response !== "undefined" && $response) {
        cmccOnResponse();
        return;
    }
    if (typeof $request !== "undefined" && $request) {
        var url = $request.url || "";
        if (/\/qwhdsso\/appTokenLogin/i.test(url) || /\/biz-orange\/LN\/.+\/autoLogin/i.test(url)) cmccOnRequestBody();
        else if (/\/qwhdhub\/api\/mark\//.test(url)) cmccOnRequestHeader();
    }
}

if (typeof $request === "undefined" && typeof $response === "undefined") {
    if (!cmccSignEnabled()) {
        cmccLog("已在「净化设置」中关闭每日签到，本次跳过");
        $done();
    } else {
        cmccTask().catch(function (err) {
            var msg = cmccError(err);
            cmccLog("任务失败：" + msg);
            cmccNotifyRaw("签到异常", msg.slice(0, 160));
        }).then(function () { $done(); }, function () { $done(); });
    }
} else {
    try { cmccRewrite(); } catch (e) { cmccLog("CK 捕获失败：" + cmccError(e)); }
    $done({});
}
