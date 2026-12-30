// 中国移动签到 Loon 适配层（cloinhc，2026-12-27）
// Tag36 版 cmcc_sign.js 自带兼容层给 $httpClient 设 timeout:15，Loon 按毫秒算导致请求瞬间超时。
// 这里先定义正确的 $task/$prefs/$notify，再加载 Tag36 原脚本（多账号版，凭证存储与抓取一致）。
var $prefs = {
  valueForKey: function (k) { return $persistentStore.read(k); },
  setValueForKey: function (v, k) { return $persistentStore.write(v == null ? "" : String(v), k); },
  removeValueForKey: function (k) { return $persistentStore.write(undefined, k); }
};
var $notify = function (title, subtitle, body) {
  $notification.post(title || "", subtitle || "", body || "");
};
var $task = {
  fetch: function (opts) {
    return new Promise(function (resolve, reject) {
      var method = (opts.method || "GET").toLowerCase();
      var req = { url: opts.url, headers: opts.headers || {}, body: opts.body };
      $httpClient[method](req, function (err, resp, data) {
        if (err) return reject({ error: String(err) });
        resolve({ statusCode: resp.status, headers: resp.headers, body: data });
      });
    });
  }
};
$httpClient.get(
  "https://raw.githubusercontent.com/Tag36/Surge/refs/heads/main/cmcc_sign.js?v=1.1.0",
  function (err, resp, data) {
    if (err || !data) {
      $notification.post("中国移动签到", "原脚本加载失败", String(err || "空响应"));
      $done({});
      return;
    }
    try {
      eval(data);
    } catch (e) {
      $notification.post("中国移动签到", "脚本运行异常", String((e && e.message) || e));
      $done({});
    }
  }
);
