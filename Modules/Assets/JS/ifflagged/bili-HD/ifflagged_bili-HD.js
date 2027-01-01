const url = $request.url;
if (!$response.body) $done({});

let obj = JSON.parse($response.body);

if (obj && obj.data) {
  // 仅保留 /x/v2/account/myinfo 接口的 VIP 字段修改
  if (url.includes("/x/v2/account/myinfo")) {
    if (obj.data.vip && obj.data.vip.status === 0) {
      obj.data.vip.type = 2;
      obj.data.vip.status = 1;
      obj.data.vip.due_date = 3818419199; // 2090-12-31 23:59:59（秒级时间戳）
      obj.data.vip.role = 3;
    }
  }
}

$done({ body: JSON.stringify(obj) });
