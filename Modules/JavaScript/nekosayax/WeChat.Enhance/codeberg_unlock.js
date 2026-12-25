const args = {};
if (typeof $argument === "string" && $argument) {
  for (const part of $argument.split("&")) {
    const i = part.indexOf("=");
    if (i >= 0) args[part.slice(0, i)] = part.slice(i + 1);
  }
}
function fetchBody(url) {
  return new Promise((resolve, reject) => {
    $httpClient.get({ url: url, timeout: 15, "auto-cookie": false }, (error, response, data) => {
      if (error) return reject(new Error(String(error)));
      resolve(data || "");
    });
  });
}
async function main() {
  const useCache = args.use_cache === "1";
  const forceRedirect = args.force_redirect === "1";
  const showNotify = args.notify === "1";
  const wechatExportKey = args.wechat_export_key && args.wechat_export_key !== "none" ? args.wechat_export_key : "";

  const respBody = $response.body || "";
  const cacheURL = "https://web.archive.org/web/20991231999999/";
  const alipayScheme = "alipays://platformapi/startapp?appId=20000067&url=";

  const cgiDataReg = /var cgiData = ([\s\S]*?);\s*<\/script>/;
  const matched = cgiDataReg.exec(respBody);
  if (!matched) return { body: respBody };
  let cgiData;
  try {
    cgiData = JSON.parse(matched[1].replace(/\\/g, ""));
  } catch {
    return { body: respBody };
  }

  const notify = (subtitle, content, openUrl) => {
    if (!showNotify) return;
    const opts = {};
    if (openUrl) opts.url = openUrl;
    $notification.post("", subtitle, content, opts);
  };

  if (cgiData.type === "gray" || cgiData.type === "newgray" || cgiData.type === "empty") {
    let raw;
    if (Object.prototype.hasOwnProperty.call(cgiData, "url")) {
      raw = cgiData.url;
    } else {
      const descMatch = /http.*/.exec(cgiData.desc || "");
      raw = descMatch ? descMatch[0] : "";
    }
    if (!raw) return { body: respBody };
    let trueURL = decodeEntities(raw);
    trueURL = trueURL.indexOf("http") === 0 ? trueURL : "http://" + trueURL;
    if (/qr\.alipay/.test(trueURL)) {
      notify("Tap to open in Alipay", trueURL, alipayScheme + encodeURIComponent(trueURL));
      return { body: respBody };
    }
    if (trueURL.includes("https://spotify.link")) {
      let decodedURL = trueURL;
      try {
        decodedURL = decodeURIComponent(trueURL);
      } catch {}
      const full = decodedURL.match(/\$full_url=([^&]+)/);
      if (full) trueURL = full[1];
    }
    notify("Tap to open in browser", trueURL, trueURL);
    if (forceRedirect) {
      return { status: 302, headers: { Location: trueURL }, body: respBody };
    }
    return { body: respBody };
  }

  if (cgiData.type === "block") {
    if (!cgiData.btns || !cgiData.btns[0] || !cgiData.btns[0].url) return { body: respBody };
    let url = cgiData.btns[0].url.replace("newreadtemplate", "redirecthelpcgi");
    if (!/exportkey=.+/.test(url)) {
      if (wechatExportKey) {
        url += wechatExportKey;
      } else {
        return { body: respBody };
      }
    }
    let obj;
    try {
      obj = JSON.parse(await fetchBody(url) || "null");
    } catch {
      return { body: respBody };
    }
    if (obj && Object.prototype.hasOwnProperty.call(obj, "btns") && obj.btns[0] && obj.btns[0].url) {
      const urlMatch = /url=(.*)/.exec(obj.btns[0].url);
      if (!urlMatch) return { body: respBody };
      let trueURL = decodeURIComponent(urlMatch[1]).replace(/&block_?type(.*)/, "");
      trueURL = trueURL.includes(".") ? trueURL : base64Decode(trueURL);
      trueURL = trueURL.indexOf("http") === 0 ? trueURL : "http://" + trueURL;
      if (!trueURL.includes("web.archive.org/web")) {
        notify("Tap to open in browser", trueURL, trueURL);
        if (useCache) {
          return { status: 302, headers: { Location: cacheURL + trueURL }, body: respBody };
        }
      }
    }
    return { body: respBody };
  }

  return { body: respBody };
}

function decodeEntities(str) {
  const named = {
    amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " ",
    copy: "©", reg: "®", trade: "™", hellip: "…", mdash: "—", ndash: "–",
    lsquo: "‘", rsquo: "’", ldquo: "“", rdquo: "”", laquo: "«", raquo: "»",
    times: "×", divide: "÷", plusmn: "±", deg: "°", micro: "µ", para: "¶",
    sect: "§", curren: "¤", yen: "¥", pound: "£", cent: "¢", euro: "€",
  };
  return str.replace(/&(#(?:x|X)[0-9a-fA-F]+|#\d+|[a-zA-Z]+);/g, (whole, ent) => {
    if (ent[0] === "#") {
      const code = ent[1] === "x" || ent[1] === "X"
        ? parseInt(ent.slice(2), 16)
        : parseInt(ent.slice(1), 10);
      return Number.isNaN(code) || code > 0x10FFFF ? whole : String.fromCodePoint(code);
    }
    return Object.prototype.hasOwnProperty.call(named, ent) ? named[ent] : whole;
  });
}

function base64Decode(input) {
  const alphabet = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";
  const clean = input.replace(/[^A-Za-z0-9+/=]/g, "");
  const padded = clean + "=".repeat((4 - (clean.length % 4)) % 4);
  const bytes = [];
  for (let i = 0; i < padded.length; i += 4) {
    const chunk = padded.slice(i, i + 4);
    const vals = [...chunk].map((ch) => (ch === "=" ? 0 : alphabet.indexOf(ch)));
    const n = (vals[0] << 18) | (vals[1] << 12) | (vals[2] << 6) | vals[3];
    bytes.push((n >> 16) & 0xff);
    if (chunk[2] !== "=") bytes.push((n >> 8) & 0xff);
    if (chunk[3] !== "=") bytes.push(n & 0xff);
  }
  let out = "";
  for (let i = 0; i < bytes.length;) {
    const b = bytes[i];
    if (b < 0x80) {
      out += String.fromCharCode(b);
      i += 1;
    } else if ((b & 0xe0) === 0xc0) {
      out += String.fromCharCode(((b & 0x1f) << 6) | (bytes[i + 1] & 0x3f));
      i += 2;
    } else if ((b & 0xf0) === 0xe0) {
      out += String.fromCharCode(
        ((b & 0x0f) << 12) | ((bytes[i + 1] & 0x3f) << 6) | (bytes[i + 2] & 0x3f),
      );
      i += 3;
    } else {
      const cp = ((b & 0x07) << 18)
        | ((bytes[i + 1] & 0x3f) << 12)
        | ((bytes[i + 2] & 0x3f) << 6)
        | (bytes[i + 3] & 0x3f);
      if (cp > 0x10FFFF) {
        out += String.fromCharCode(b, bytes[i + 1], bytes[i + 2], bytes[i + 3]);
      } else {
        out += String.fromCodePoint(cp);
      }
      i += 4;
    }
  }
  return out;
}

main().then((r) => {
  $done(r);
}).catch((e) => {
  console.log(String(e && e.stack || e));
  $done({});
});
