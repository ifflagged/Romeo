// 美团酒店/机票/火车票：响应阶段只处理搜索框小包（7-10KB）
// 只留 searcher-base/capsule-word，删 configs/group-deal-order/
// emergency-notice/searcher-marketing/window-area/searcher-tool/
// grab-ticket-banner/search-cityName 等营销模块。
// 推荐大包已在请求阶段本地秒空，不会走到这里。
try {
  var d = JSON.parse($response.body || "{}");
  if (Array.isArray(d.moduleDataList)) {
    d.moduleDataList = d.moduleDataList.filter(function (m) {
      return m && (m.moduleId==="searcher-base"||m.moduleId==="capsule-word");
    });
    $done({body: JSON.stringify(d)});
  } else {
    $done({});
  }
} catch (e) {
  $done({});
}
