var DP_KEY = [0x44,0x37,0x43,0x36,0x46,0x37,0x31,0x41,0x31,0x32,0x31,0x35,0x33,0x45,0x45,0x35];
var DP_IV  = [0x35,0x35,0x43,0x39,0x33,0x30,0x44,0x38,0x32,0x37,0x42,0x44,0x41,0x42,0x46,0x44];

function gfMul(a, b) { var p = 0; for (var i = 0; i < 8; i++) { if (b & 1) p ^= a; var hi = a & 0x80; a = (a << 1) & 0xff; if (hi) a ^= 0x1b; b >>= 1; } return p; }
var SBOX = [], INV_SBOX = [], MUL2 = [], MUL3 = [], MUL9 = [], MUL11 = [], MUL13 = [], MUL14 = [];
(function buildTables() {
  var inv = [0];
  for (var i = 1; i < 256; i++) { for (var j = 1; j < 256; j++) if (gfMul(i, j) === 1) { inv[i] = j; break; } }
  function affine(x) { return (x ^ ((x << 1) | (x >> 7)) ^ ((x << 2) | (x >> 6)) ^ ((x << 3) | (x >> 5)) ^ ((x << 4) | (x >> 4)) ^ 0x63) & 0xff; }
  for (var k = 0; k < 256; k++) {
    var s = affine(inv[k]); SBOX[k] = s; INV_SBOX[s] = k;
    MUL2[k] = gfMul(k, 2); MUL3[k] = gfMul(k, 3); MUL9[k] = gfMul(k, 9);
    MUL11[k] = gfMul(k, 11); MUL13[k] = gfMul(k, 13); MUL14[k] = gfMul(k, 14);
  }
})();
var RCON = [1, 2, 4, 8, 16, 32, 64, 128, 27, 54];
function aesExpandKey(key) {
  var w = key.slice(0, 16);
  for (var i = 4; i < 44; i++) {
    var t = [w[(i - 1) * 4], w[(i - 1) * 4 + 1], w[(i - 1) * 4 + 2], w[(i - 1) * 4 + 3]];
    if (i % 4 === 0) t = [SBOX[t[1]] ^ RCON[i / 4 - 1], SBOX[t[2]], SBOX[t[3]], SBOX[t[0]]];
    for (var j = 0; j < 4; j++) w.push(w[(i - 4) * 4 + j] ^ t[j]);
  }
  return w;
}
function aesBlock(block, w, decrypt) {
  var s = block.slice(0, 16), r, c;
  function addKey(round) { for (var i = 0; i < 16; i++) s[i] ^= w[round * 16 + i]; }
  function sub(inv) { for (var i = 0; i < 16; i++) s[i] = inv ? INV_SBOX[s[i]] : SBOX[s[i]]; }
  function shift(inv) {
    var o = s.slice(0, 16);
    for (var row = 0; row < 4; row++) for (var col = 0; col < 4; col++) {
      var src = inv ? (col - row + 4) % 4 : (col + row) % 4;
      s[col * 4 + row] = o[src * 4 + row];
    }
  }
  function mix() {
    for (c = 0; c < 4; c++) { var a0 = s[c*4], a1 = s[c*4+1], a2 = s[c*4+2], a3 = s[c*4+3];
      s[c*4]   = MUL2[a0] ^ MUL3[a1] ^ a2 ^ a3;
      s[c*4+1] = a0 ^ MUL2[a1] ^ MUL3[a2] ^ a3;
      s[c*4+2] = a0 ^ a1 ^ MUL2[a2] ^ MUL3[a3];
      s[c*4+3] = MUL3[a0] ^ a1 ^ a2 ^ MUL2[a3]; }
  }
  function invMix() {
    for (c = 0; c < 4; c++) { var a0 = s[c*4], a1 = s[c*4+1], a2 = s[c*4+2], a3 = s[c*4+3];
      s[c*4]   = MUL14[a0] ^ MUL11[a1] ^ MUL13[a2] ^ MUL9[a3];
      s[c*4+1] = MUL9[a0] ^ MUL14[a1] ^ MUL11[a2] ^ MUL13[a3];
      s[c*4+2] = MUL13[a0] ^ MUL9[a1] ^ MUL14[a2] ^ MUL11[a3];
      s[c*4+3] = MUL11[a0] ^ MUL13[a1] ^ MUL9[a2] ^ MUL14[a3]; }
  }
  if (!decrypt) {
    addKey(0);
    for (r = 1; r < 10; r++) { sub(false); shift(false); mix(); addKey(r); }
    sub(false); shift(false); addKey(10);
  } else {
    addKey(10);
    for (r = 9; r >= 1; r--) { sub(true); shift(true); addKey(r); invMix(); }
    sub(true); shift(true); addKey(0);
  }
  return s;
}
function aesCbc(data, key, iv, decrypt) {
  var w = aesExpandKey(key), out = [], prev = iv.slice(0, 16), i, j;
  for (i = 0; i < data.length; i += 16) {
    var blk = []; for (j = 0; j < 16; j++) blk[j] = data[i + j];
    if (!decrypt) { for (j = 0; j < 16; j++) blk[j] ^= prev[j]; var enc = aesBlock(blk, w, false); for (j = 0; j < 16; j++) out.push(enc[j]); prev = enc; }
    else { var dec = aesBlock(blk, w, true); for (j = 0; j < 16; j++) out.push(dec[j] ^ prev[j]); prev = blk; }
  }
  return out;
}

function inflate(data) {
  var pos = 0, bitbuf = 0, bitcnt = 0, out = [];
  function bits(n) { while (bitcnt < n) { bitbuf |= data[pos++] << bitcnt; bitcnt += 8; } var v = bitbuf & ((1 << n) - 1); bitbuf >>= n; bitcnt -= n; return v; }
  function huff(lengths) {
    var max = 0, i; for (i = 0; i < lengths.length; i++) if (lengths[i] > max) max = lengths[i];
    var bl = new Array(max + 1).fill(0); for (i = 0; i < lengths.length; i++) if (lengths[i]) bl[lengths[i]]++;
    var code = 0, next = new Array(max + 1).fill(0);
    for (i = 1; i <= max; i++) { code = (code + bl[i - 1]) << 1; next[i] = code; }
    var map = {};
    for (i = 0; i < lengths.length; i++) if (lengths[i]) { var c = next[lengths[i]]++; map[lengths[i] + ':' + c] = i; }
    return { map: map, max: max };
  }
  function decode(h) {
    var code = 0;
    for (var len = 1; len <= h.max; len++) { code = (code << 1) | bits(1); var k = len + ':' + code; if (k in h.map) return h.map[k]; }
    throw new Error('inflate: bad code');
  }
  var LB = [3,4,5,6,7,8,9,10,11,13,15,17,19,23,27,31,35,43,51,59,67,83,99,115,131,163,195,227,258];
  var LE = [0,0,0,0,0,0,0,0,1,1,1,1,2,2,2,2,3,3,3,3,4,4,4,4,5,5,5,5,0];
  var DB = [1,2,3,4,5,7,9,13,17,25,33,49,65,97,129,193,257,385,513,769,1025,1537,2049,3073,4097,6145,8193,12289,16385,24577];
  var DE = [0,0,0,0,1,1,2,2,3,3,4,4,5,5,6,6,7,7,8,8,9,9,10,10,11,11,12,12,13,13];
  var last = 0;
  while (!last) {
    last = bits(1); var type = bits(2);
    if (type === 0) {
      bitbuf = 0; bitcnt = 0;
      var len = data[pos] | (data[pos + 1] << 8); pos += 4;
      for (var i = 0; i < len; i++) out.push(data[pos++]);
    } else {
      var lh, dh;
      if (type === 2) {
        var hlit = bits(5) + 257, hdist = bits(5) + 1, hclen = bits(4) + 4;
        var order = [16,17,18,0,8,7,9,6,10,5,11,4,12,3,13,2,14,1,15];
        var cl = new Array(19).fill(0);
        for (var j = 0; j < hclen; j++) cl[order[j]] = bits(3);
        var ch = huff(cl), lens = [];
        while (lens.length < hlit + hdist) {
          var sym = decode(ch);
          if (sym < 16) lens.push(sym);
          else if (sym === 16) { var rep = 3 + bits(2), pv = lens[lens.length - 1]; while (rep--) lens.push(pv); }
          else if (sym === 17) { var r2 = 3 + bits(3); while (r2--) lens.push(0); }
          else { var r3 = 11 + bits(7); while (r3--) lens.push(0); }
        }
        lh = huff(lens.slice(0, hlit)); dh = huff(lens.slice(hlit));
      } else {
        var fl = [], fd = [], q;
        for (q = 0; q < 288; q++) fl.push(q < 144 ? 8 : q < 256 ? 9 : q < 280 ? 7 : 8);
        for (q = 0; q < 32; q++) fd.push(5);
        lh = huff(fl); dh = huff(fd);
      }
      while (true) {
        var s2 = decode(lh);
        if (s2 === 256) break;
        if (s2 < 256) out.push(s2);
        else {
          var li = s2 - 257, length = LB[li] + bits(LE[li]);
          var ds = decode(dh), dist = DB[ds] + bits(DE[ds]);
          for (var m = 0; m < length; m++) out.push(out[out.length - dist]);
        }
      }
    }
  }
  return out;
}
function gunzip(data) {
  if (data[0] !== 0x1f || data[1] !== 0x8b || data[2] !== 8) throw new Error('not gzip');
  var flg = data[3], pos = 10;
  if (flg & 4) { var xlen = data[pos] | (data[pos + 1] << 8); pos += 2 + xlen; }
  if (flg & 8) { while (data[pos++]) {} }
  if (flg & 16) { while (data[pos++]) {} }
  if (flg & 2) pos += 2;
  return inflate(data.slice(pos));
}
var CRC_TABLE = (function () { var t = []; for (var n = 0; n < 256; n++) { var c = n; for (var k = 0; k < 8; k++) c = (c & 1) ? (0xedb88320 ^ (c >>> 1)) : (c >>> 1); t[n] = c >>> 0; } return t; })();
function crc32(data) { var c = 0xffffffff; for (var i = 0; i < data.length; i++) c = CRC_TABLE[(c ^ data[i]) & 0xff] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; }
function gzipStored(data) {
  var out = [0x1f, 0x8b, 8, 0, 0, 0, 0, 0, 0, 3], pos = 0;
  if (data.length === 0) out.push(1, 0, 0, 0xff, 0xff);
  while (pos < data.length) {
    var chunk = Math.min(65535, data.length - pos);
    out.push(pos + chunk >= data.length ? 1 : 0, chunk & 0xff, (chunk >> 8) & 0xff, (~chunk) & 0xff, ((~chunk) >> 8) & 0xff);
    for (var i = 0; i < chunk; i++) out.push(data[pos + i]);
    pos += chunk;
  }
  var crc = crc32(data), sz = data.length >>> 0;
  out.push(crc & 0xff, (crc >>> 8) & 0xff, (crc >>> 16) & 0xff, (crc >>> 24) & 0xff, sz & 0xff, (sz >>> 8) & 0xff, (sz >>> 16) & 0xff, (sz >>> 24) & 0xff);
  return out;
}

function parseValue(buf, st) {
  var start = st.p, type = buf[st.p++], node = { type: type, start: start };
  function u16() { var v = (buf[st.p] << 8) | buf[st.p + 1]; st.p += 2; return v; }
  function u32() { var v = ((buf[st.p] << 24) | (buf[st.p + 1] << 16) | (buf[st.p + 2] << 8) | buf[st.p + 3]) >>> 0; st.p += 4; return v; }
  if (type === 0x41) { node.count = u16(); node.children = []; for (var i = 0; i < node.count; i++) node.children.push(parseValue(buf, st)); }
  else if (type === 0x42) { var len = u32(); node.dataStart = st.p; node.dataLen = len; st.p += len; }
  else if (type === 0x44) { st.p += 8; }
  else if (type === 0x49) { st.p += 4; }
  else if (type === 0x4a) { st.p += 8; }
  else if (type === 0x46 || type === 0x54 || type === 0x4e) { }
  else if (type === 0x4f || type === 0x51) {
    node.schema = (type === 0x4f) ? u16() : u32(); node.fields = [];
    while (buf[st.p] !== 0x5a) {
      if (buf[st.p] !== 0x4d) throw new Error('dpobject: field marker expected');
      st.p++; var hash = u16(); var val = parseValue(buf, st);
      node.fields.push({ hash: hash, value: val });
    }
    st.p++;
  } else throw new Error('dpobject: unknown type 0x' + type.toString(16));
  node.end = st.p; node.raw = buf.slice(node.start, node.end);
  return node;
}
function utf8Decode(bytes) {
  var s = '', i = 0;
  while (i < bytes.length) {
    var b = bytes[i];
    if (b < 0x80) { s += String.fromCharCode(b); i++; }
    else if (b < 0xe0) { s += String.fromCharCode(((b & 0x1f) << 6) | (bytes[i + 1] & 0x3f)); i += 2; }
    else if (b < 0xf0) { s += String.fromCharCode(((b & 0x0f) << 12) | ((bytes[i + 1] & 0x3f) << 6) | (bytes[i + 2] & 0x3f)); i += 3; }
    else {
      var cp = ((b & 0x07) << 18) | ((bytes[i + 1] & 0x3f) << 12) | ((bytes[i + 2] & 0x3f) << 6) | (bytes[i + 3] & 0x3f);
      cp -= 0x10000;
      s += String.fromCharCode(0xd800 + (cp >> 10), 0xdc00 + (cp & 0x3ff));
      i += 4;
    }
  }
  return s;
}
function utf8Encode(str) {
  var out = [];
  for (var i = 0; i < str.length; i++) {
    var c = str.charCodeAt(i);
    if (c < 0x80) out.push(c);
    else if (c < 0x800) { out.push(0xc0 | (c >> 6), 0x80 | (c & 0x3f)); }
    else if (c >= 0xd800 && c <= 0xdbff && i + 1 < str.length) {
      var cp = 0x10000 + ((c - 0xd800) << 10) + (str.charCodeAt(++i) - 0xdc00);
      out.push(0xf0 | (cp >> 18), 0x80 | ((cp >> 12) & 0x3f), 0x80 | ((cp >> 6) & 0x3f), 0x80 | (cp & 0x3f));
    } else { out.push(0xe0 | (c >> 12), 0x80 | ((c >> 6) & 0x3f), 0x80 | (c & 0x3f)); }
  }
  return out;
}
function serialize(node) {
  if (node.type === 0x42 && node.repl) {
    var d = node.repl;
    return [0x42, (d.length >>> 24) & 0xff, (d.length >>> 16) & 0xff, (d.length >>> 8) & 0xff, d.length & 0xff].concat(d);
  }
  if (node.type === 0x41) {
    var out = [0x41, (node.children.length >> 8) & 0xff, node.children.length & 0xff];
    node.children.forEach(function (ch) { out = out.concat(serialize(ch)); });
    return out;
  }
  if (node.type === 0x4f || node.type === 0x51) {
    var o = [node.type];
    if (node.type === 0x4f) o.push((node.schema >> 8) & 0xff, node.schema & 0xff);
    else o.push((node.schema >>> 24) & 0xff, (node.schema >>> 16) & 0xff, (node.schema >>> 8) & 0xff, node.schema & 0xff);
    node.fields.forEach(function (f) { o.push(0x4d, (f.hash >> 8) & 0xff, f.hash & 0xff); o = o.concat(serialize(f.value)); });
    o.push(0x5a);
    return o;
  }
  return node.raw;
}
function strOf(node, buf) {
  if (!node || node.type !== 0x42) return null;
  var s = '';
  for (var j = 0; j < node.dataLen; j++) s += String.fromCharCode(buf[node.dataStart + j]);
  return s;
}
function isSeckillEntry(objNode, buf) {
  if (!objNode.fields) return false;
  for (var i = 0; i < objNode.fields.length; i++) {
    var s = strOf(objNode.fields[i].value, buf);
    if (s && s.indexOf('pexus-seckill-benefits') !== -1) return true;
  }
  return false;
}
function isOpIconSection(objNode, buf) {
  if (!objNode.fields) return false;
  for (var i = 0; i < objNode.fields.length; i++) {
    var s = strOf(objNode.fields[i].value, buf);
    if (s === 'HomeOperationIconSectionNew') return true;
  }
  return false;
}

function bizTypeOf(objNode, buf) {
  if (!objNode.fields) return null;
  for (var i = 0; i < objNode.fields.length; i++) {
    if (objNode.fields[i].hash === 0x44c3) return strOf(objNode.fields[i].value, buf);
  }
  return null;
}
function argBool(v, def) {
  if (v === undefined || v === null || v === '') return def === undefined ? false : def;
  if (typeof v === 'boolean') return v;
  if (typeof v === 'number') return v !== 0;
  if (typeof v === 'object') {
    if ('value' in v) return argBool(v.value, def);
    if ('enabled' in v) return argBool(v.enabled, def);
    return def === undefined ? false : def;
  }
  var t = String(v).toLowerCase();
  if (t === 'true' || t === '1' || t === 'yes' || t === 'on') return true;
  if (t === 'false' || t === '0' || t === 'no' || t === 'off') return false;
  return def === undefined ? false : def;
}
function argAt(v, name, def) {
  if (v && typeof v === 'object' && !Array.isArray(v)) {
    if (name in v) return v[name];
    var keys = Object.keys(v);
    if (keys.length === 1) return v[keys[0]];
  }
  return v === undefined ? def : v;
}

var MY_HIDE_WALLET_ROW = true;
(function parseMyArgs() {
  var a = (typeof $argument === 'undefined') ? null : $argument;
  if (typeof a === 'string') {
    try { a = JSON.parse(a); } catch (e) {}
  }
  if (!a) return;
  if (Array.isArray(a)) {
    if (a.length === 1 && a[0] && typeof a[0] === 'object' && !Array.isArray(a[0])) {
      var one = a[0];
      if ('my_hide_wallet_row' in one) MY_HIDE_WALLET_ROW = argBool(one.my_hide_wallet_row, true);
      return;
    }
    MY_HIDE_WALLET_ROW = argBool(argAt(a[0], 'my_hide_wallet_row'), true);
    return;
  }
  if (typeof a === 'object') {
    if ('my_hide_wallet_row' in a) MY_HIDE_WALLET_ROW = argBool(a.my_hide_wallet_row, true);
  }
})();

var HIDE_TAB = {};
(function parseTabArgs() {
  var names = ['hide_tab_city', 'hide_tab_hottopic', 'hide_tab_nearby', 'hide_tab_follow'];
  var biz = { hide_tab_city: 'home', hide_tab_hottopic: 'hottopic', hide_tab_nearby: 'nearby_2', hide_tab_follow: 'newfollow' };
  if (typeof $argument === 'undefined' || $argument === null) return;
  for (var i = 0; i < names.length; i++) {
    var v = Array.isArray($argument) ? $argument[i] : $argument[names[i]];
    if (argBool(v)) HIDE_TAB[biz[names[i]]] = 1;
  }
})();
function filterSceneTabs(root, dp) {
  var any = false;
  for (var k in HIDE_TAB) { any = true; break; }
  if (!any) return 0;
  for (var i = 0; i < root.fields.length; i++) {
    var f = root.fields[i];
    if (f.hash !== 0x39b6 || f.value.type !== 0x41) continue;
    var orig = f.value.children;
    var kept = orig.filter(function (el) { return !HIDE_TAB[bizTypeOf(el, dp)]; });
    if (kept.length === orig.length) return 0;
    if (kept.length === 0 && orig.length > 0) {
      
      var fallback = orig[0];
      for (var j = 0; j < orig.length; j++) {
        if (bizTypeOf(orig[j], dp) === 'home') { fallback = orig[j]; break; }
      }
      kept = [fallback];
    }
    f.value.children = kept;
    return orig.length - kept.length;
  }
  return 0;
}

var PROMOTE_DROP = { mianfeishi: 1, assess: 1, mrfl: 1, activitycenter: 1 };
var NOTE_CENTER_TITLE = '笔记达人中心';
var MY_KEEP_ALWAYS = { '订单': 1, '收藏': 1, '待评价': 1, '最近浏览': 1 };
var MY_KEEP_TAGS = { 'me.order': 1, 'me.favour': 1, 'me.toreview': 1, 'me.history': 1 };
var MY_WALLET_ROW_TITLES = { '卡券': 1, '钱包': 1, '免费试': 1, '大众评审': 1 };
var MY_WALLET_ROW_TAGS = { 'me.card': 1, 'me.wallet': 1, 'me.mianfeishi': 1, 'me.assess': 1 };
function isKeepTool(el) {
  var t = String(el.title || '');
  var id = String(el.tagId || '');
  return !!(MY_KEEP_ALWAYS[t] || MY_KEEP_TAGS[id]);
}
function isWalletTool(el) {
  var t = String(el.title || '');
  var id = String(el.tagId || '');
  return !!(MY_WALLET_ROW_TITLES[t] || MY_WALLET_ROW_TAGS[id]);
}
function filterMyToolList(arr) {
  if (!Array.isArray(arr) || !arr.length) return 0;
  var before = arr.length;
  var kept = arr.filter(function (el) {
    if (!el || typeof el !== 'object') return false;
    if (isKeepTool(el)) return true;
    if (!MY_HIDE_WALLET_ROW && isWalletTool(el)) return true;
    return false;
  });
  if (kept.length !== before) {
    arr.length = 0;
    for (var i = 0; i < kept.length; i++) arr.push(kept[i]);
    return before - kept.length;
  }
  return 0;
}
function filterWalletRow(arr) {
  if (!MY_HIDE_WALLET_ROW || !Array.isArray(arr) || !arr.length) return 0;
  var before = arr.length;
  var kept = arr.filter(function (el) {
    if (!el || typeof el !== 'object') return false;
    return !isWalletTool(el);
  });
  if (kept.length !== before) {
    arr.length = 0;
    for (var i = 0; i < kept.length; i++) arr.push(kept[i]);
    return before - kept.length;
  }
  return 0;
}
function editJsonPayload(root, dp, mode) {
  
  for (var i = 0; i < root.fields.length; i++) {
    var f = root.fields[i];
    if (f.hash !== 0xef84 || f.value.type !== 0x42) continue;
    var bytes = dp.slice(f.value.dataStart, f.value.dataStart + f.value.dataLen);
    var obj = JSON.parse(utf8Decode(bytes));
    var changed = false;
    if (mode === 'promote') {
      if (obj.promotes && obj.promotes.length) {
        var keptP = obj.promotes.filter(function (p) { return !PROMOTE_DROP[p.promoteId]; });
        if (keptP.length !== obj.promotes.length) { obj.promotes = keptP; changed = true; }
      }
    } else if (mode === 'mytab') {
      
      if (obj.list && obj.list.length) {
        var keptL = obj.list.filter(function (el) { return el.title !== NOTE_CENTER_TITLE; });
        if (keptL.length !== obj.list.length) { obj.list = keptL; changed = true; }
      }
      
      if (filterWalletRow(obj.list)) changed = true;
      if (filterWalletRow(obj.simpleList)) changed = true;
      if (obj.noteList && obj.noteList.length) { obj.noteList = []; changed = true; }
      if (obj.hitCheckInRefactorExp) { obj.hitCheckInRefactorExp = false; changed = true; }
    } else if (mode === 'mytabnew') {
      
      if (filterMyToolList(obj.list)) changed = true;
      if (filterMyToolList(obj.simpleList)) changed = true;
      if (obj.noteList && obj.noteList.length) { obj.noteList = []; changed = true; }
      if (obj.hitCheckInRefactorExp) { obj.hitCheckInRefactorExp = false; changed = true; }
    } else if (mode === 'life') {
      
      if (obj.unveilingExtra) { obj.unveilingExtra = null; changed = true; }
      if (obj.levelModule) { obj.levelModule = null; changed = true; }
      if (obj.benefitItems && obj.benefitItems.length) { obj.benefitItems = []; changed = true; }
      if (obj.taskItems && obj.taskItems.length) { obj.taskItems = []; changed = true; }
      if (obj.cardState !== 0) { obj.cardState = 0; changed = true; }
    } else if (mode === 'user') {
      
      if ('checkInCount' in obj) { delete obj.checkInCount; changed = true; }
      if ('score' in obj) { delete obj.score; changed = true; }
      if (obj.userGrade !== null) { obj.userGrade = null; changed = true; }
      if (obj.userLevel !== null) { obj.userLevel = null; changed = true; }
    }
    if (changed) { f.value.repl = utf8Encode(JSON.stringify(obj)); return 1; }
    return 0;
  }
  return 0;
}

(function main() {
  try {
    var body = $response.body;
    if (!body || body.length === 0 || body.length % 16 !== 0) { $done({}); return; }
    var cipher = []; for (var i = 0; i < body.length; i++) cipher.push(body[i]);
    var plain = aesCbc(cipher, DP_KEY, DP_IV, true);
    var dp = gunzip(plain);
    var st = { p: 0 };
    var root = parseValue(dp, st);
    var removed = 0;
    var url = ($request && $request.url) || '';
    if (url.indexOf('getmytabelements') !== -1) {
      try { console.log('DP_ARG ' + JSON.stringify($argument)); } catch (e) {}
      console.log('DP_MY wallet=' + MY_HIDE_WALLET_ROW + ' checkin=always');
    }
    if (root.fields && url.indexOf('mytablifeartistcard') !== -1) {
      removed = editJsonPayload(root, dp, 'life');
    } else if (root.fields && url.indexOf('mytabfeedpromote') !== -1) {
      removed = editJsonPayload(root, dp, 'promote');
    } else if (root.fields && url.indexOf('getmytabelementsv2') !== -1) {
      removed = editJsonPayload(root, dp, 'mytab');
    } else if (root.fields && url.indexOf('getmytabelements') !== -1) {
      removed = editJsonPayload(root, dp, 'mytabnew');
    } else if (root.fields && url.indexOf('/mapi/user.bin') !== -1) {
      removed = editJsonPayload(root, dp, 'user');
    } else if (root.fields && url.indexOf('operationcomponents') !== -1) {
      for (var oi = 0; oi < root.fields.length; oi++) {
        var of = root.fields[oi];
        if (of.hash !== 0x430 || of.value.type !== 0x41) continue;
        var ob = of.value.children;
        var obefore = ob.length;
        of.value.children = ob.filter(function (el) {
          if (!el || !el.fields) return false;
          for (var fi = 0; fi < el.fields.length; fi++) {
            var ff = el.fields[fi];
            if (ff.hash === 0xe34a && ff.value.type === 0x42) {
              if (strOf(ff.value, dp) === 'HomePageSideBarSection') return false;
            }
          }
          return true;
        });
        removed = obefore - of.value.children.length;
      }
    } else if (root.fields && url.indexOf('indexmodules') !== -1) {
      for (var ai = 0; ai < root.fields.length; ai++) {
        var af = root.fields[ai];
        if (af.hash === 0x95f4 && af.value.type === 0x41) {
          var before = af.value.children.length;
          af.value.children = af.value.children.filter(function (el) { return !isOpIconSection(el, dp); });
          removed = before - af.value.children.length;
        }
      }
    } else if (root.fields) {
      var kept = [];
      for (var fi = 0; fi < root.fields.length; fi++) {
        var fld = root.fields[fi];
        if (fld.hash === 0x5708 && (fld.value.type === 0x4f || fld.value.type === 0x51) && isSeckillEntry(fld.value, dp)) { removed++; continue; }
        kept.push(fld);
      }
      if (removed) root.fields = kept;
      if (url.indexOf('homeframe') !== -1) removed += filterSceneTabs(root, dp);
    }
    if (!removed) { $done({}); return; }
    var newDp = serialize(root);
    var gz = gzipStored(newDp);
    while (gz.length % 16 !== 0) gz.push(0);
    var enc = aesCbc(gz, DP_KEY, DP_IV, false);
    $done({ body: new Uint8Array(enc) });
  } catch (e) {
    $done({});
  }
})();
