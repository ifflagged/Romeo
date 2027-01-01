// 航旅纵横：http-request 阶段拦两类请求
// 1) rpid 1060060 = 动态页榜单（热门/风景/盘旋/延误/准点榜）
// 2) rpid 1060069 = 航班详情页补充模块（旅行综合险卡片、航班点评区、
//    接送机/酒店服务卡）。核心航班信息在 rpid 1060029，不受影响。
// 命中任一 rpid 直接返回空响应，请求不发往服务器；其他请求原样放行。
try {
  var h = ($request && $request.headers) || {};
  var rpid = h['rpid'] || h['Rpid'] || h['RPID'] || '';
  rpid = String(rpid);
  if (rpid === '1060060' || rpid === '1060069') {
    $done({response: {status: 200, headers: {'Content-Type': 'application/octet-stream'}, body: ''}});
  } else {
    $done({});
  }
} catch (e) {
  $done({});
}
