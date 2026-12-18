// 更新时间：2026-12-06
// 黑料网去广告 + 广告特征诊断回传
// 诊断：从 HTML 源码正则提取广告元素特征，$httpClient 回传到本地分析服务

// 治本：广告系统配置接口清空（Surge 脚本机制，替代 Loon data-type=base64 URL Rewrite）
var reqUrl = $request.url || '';
if (reqUrl.indexOf('/api/ssp/config') >= 0) { $done({ body: '{"code":200,"data":{"ad_slots":[]}}' }); return; }
if (reqUrl.indexOf('/html/pgx-feed.json') >= 0 || reqUrl.indexOf('/html/popup-feed.json') >= 0) { $done({ body: '[]' }); return; }

var body = $response.body;
if (!/<\/head>/.test(body)) { $done({ body: body }); return; }

// ========== 诊断：从 HTML 源码提取广告特征 ==========
try {
  var imgs = (body.match(/<img[^>]*\ssrc="([^"]{3,200})"/g) || [])
    .map(function (t) { return (t.match(/src="([^"]+)"/) || [])[1] || ''; });
  var bigImgs = imgs.filter(function (s) {
    return !/heiliao\.com|18hlw\.com/i.test(s) || /ad|adv|banner|pgx|popup|ssp/i.test(s);
  }).slice(0, 30);

  // 含广告关键词的锚点 href
  var adLinks = (body.match(/href="(https?:\/\/[^"]{3,160})"/g) || [])
    .filter(function (t) {
      return /9521|3223|8319|9212|0158|gwul|\.vip|\.bet\/|\.cc\/|vojggi|w2x3m|s1a9gkg|xjtgrnir/i.test(t);
    }).slice(0, 20);

  // 含广告文字的元素容器 class/id
  var adTextContainers = (body.match(/<(\w+)([^>]*class="[^"]{2,80}"[^>]*)>(.{0,120}?)<\/\1>/g) || [])
    .filter(function (t) {
      return /约炮|春药|娱乐城|PG电子|开元|同城速配|迷翻|最新网址|速配|立即抢|放量/i.test(t);
    }).slice(0, 20);

  // 图片所在的容器 class（定位删除点）
  var imgContainers = (body.match(/<(\w+)([^>]{0,120})><img[^>]{3,200}src="[^"]+"[^>]*>/g) || []).slice(0, 25);

  var diag = {
    ts: new Date().toISOString().slice(11, 19),
    url: reqUrl.slice(0, 80),
    imgTotal: imgs.length,
    bigImgs: bigImgs,
    adLinks: adLinks,
    adContainers: imgContainers,
    adText: adTextContainers
  };

  $httpClient.post('http://192.168.2.3:8765/diag', {
    headers: { 'Content-Type': 'text/plain' },
    body: JSON.stringify(diag)
  }, function (err, r, b) {
    // 异步回传，不阻塞
  });
} catch (e) {}

// ========== DOM 删除（保留已验证有效的逻辑）==========
if (body.indexOf('hl-kill-ads') < 0) {
  var css = `<style id="hl-kill-ads-css">
.addbox,.add-box,.add_box,.add-to-home,.addhome,.addhome-bar,.addhome-banner,
.add-to-desktop-overlay,.download-banner,.download-bar,.app-download,.pwa-banner,
.pwa-install,.install-app,.install-bar,#addbox,.bottom-banner,.bottom-bar,.fixed-bottom,
.van-popup--center,.van-overlay,.popup-wrapper,.popup-panel
{display:none !important;visibility:hidden !important;opacity:0 !important;height:0 !important;}
</style>`;

  var js = `<script id="hl-kill-ads">
(function(){
  var AD_RE=/约炮|直约|情趣|春药|乖乖水|娱乐城|棋牌|开元|PG电子|直营|博彩|彩票|性药|催情|同城速配|迷翻|最新网址|立即抢|速配/i;
  var AD_LINK_RE=/(9521|3223|8319|9212|0158|95\\.gg|\\.bet\\/|\\.cc\\/|\\.gg\\/|gwul\\d+\\.vip|y2e1z9x3|28913743|edxpg29|hlwi\\d+\\.com|ngazdwbw\\.cc|decgawrn\\.cc|bqaiygzk\\.cc|bestebft\\.cc|gliqgvog\\.cc|glmvotmp\\.cc|cghhqca\\.cc|kvlwnotoh\\.cc|dxr36\\.com|zydjznect\\.cc|PG电子|开元棋牌|九五娱乐|娱乐城|棋牌|博彩)/i;
  // 广告图：黑料网把广告图放在 /upload_01/xiao/ 路径下（区别于正文缩略图 /upload/upload/）
  var AD_IMG_RE=/pic\\.vojggi\\.cn\\/upload_01\\/xiao\\//i;
  function kill(){
    var d=document;
    d.querySelectorAll('.addbox,.add-box,.add_box,.add-to-home,.addhome,.addhome-bar,.addhome-banner,.download-banner,.pwa-banner,.pwa-install,.install-app,#addbox,.bottom-banner,.fixed-bottom,.van-popup--center').forEach(function(e){e.remove()});
    d.querySelectorAll('.van-popup,.van-overlay').forEach(function(e){
      var t=(e.innerText||'').slice(0,200);
      if(AD_RE.test(t)||/add-to-desktop/.test(e.className))e.remove();
    });
    d.querySelectorAll('a[href]').forEach(function(a){
      if(!AD_LINK_RE.test(a.href))return;
      var p=a;for(var i=0;i<3;i++){if(p&&p.parentElement&&p.parentElement!==d.body&&p.parentElement.tagName!=='HTML'){var c=(p.parentElement.innerHTML||'').slice(0,300);if(AD_RE.test(c)||/ad|banner|box|float|fixed/i.test(p.parentElement.className||'')){p=p.parentElement}else break}break}
      p.remove();
    });
    d.querySelectorAll('img[src]').forEach(function(im){
      var s=im.getAttribute('src')||'';
      if(!AD_IMG_RE.test(s))return;
      var p=im;for(var i=0;i<2;i++){if(p&&p.parentElement&&p.parentElement.tagName!=='BODY'&&p.parentElement.tagName!=='HTML')p=p.parentElement}
      p.remove();
    });
  }
  kill();setInterval(kill,300);
})();
</script>`;

  body = body.replace(/<\/head>/, css + js + '</head>');
}
$done({ body: body });