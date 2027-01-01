(function () {
  const isRequestPhase = typeof $response === "undefined" || !$response;
  if (isRequestPhase) {
    $done({});
    return;
  }
  if (!$response.body) {
    $done({});
    return;
  }

  let root;
  try {
    root = JSON.parse($response.body);
  } catch (e) {
    $done({});
    return;
  }
  if (!root || typeof root !== "object") {
    $done({});
    return;
  }

  const url = ($request && $request.url) ? $request.url : "";
  const data = root.data;
  let changed = false;

  if (url.indexOf("searchTextConf/queryList") >= 0) {
    if (Array.isArray(data) && data.length > 0) {
      root.data = [];
      changed = true;
    }
  }

  if (url.indexOf("hotwordsStore/queryList") >= 0) {
    if (Array.isArray(data) && data.length > 0) {
      root.data = [];
      changed = true;
    }
  }

  if (url.indexOf("searchRankGroup/getOneGroup") >= 0) {
    if (data && Array.isArray(data.moduleList) && data.moduleList.length > 0) {
      data.moduleList = [];
      changed = true;
    }
  }

  if (url.indexOf("getUserGoodsConfiguration") >= 0) {
    if (data && Array.isArray(data.goodsInfo) && data.goodsInfo.length > 0) {
      data.goodsInfo = [];
      changed = true;
    }
  }

  if (url.indexOf("batchGetDiscoverModuleData") >= 0) {
    // 发现页整页模块不要清空，否则发现页会变空白；
    // 只处理明确的广告模块，保留会员说/晒图等内容。
    if (data && Array.isArray(data.pageModuleVOList)) {
      const next = [];
      for (let i = 0; i < data.pageModuleVOList.length; i++) {
        const m = data.pageModuleVOList[i] || {};
        if (m.moduleSign === "imageAdsModule") continue;
        next.push(m);
      }
      if (next.length !== data.pageModuleVOList.length) {
        data.pageModuleVOList = next;
        changed = true;
      }
    }
  }

  if (url.indexOf("sams-user/window/get") >= 0) {
    if (data && typeof data === "object" && Object.keys(data).length > 0) {
      root.data = null;
      changed = true;
    }
  }

  if (url.indexOf("AdgroupData/queryNonmemberAd") >= 0) {
    if (data && typeof data === "object" && Object.keys(data).length > 0) {
      root.data = null;
      changed = true;
    }
  }

  if (url.indexOf("member_guide/pop_up") >= 0 ||
      url.indexOf("membership/one_card_popup") >= 0 ||
      url.indexOf("sams-user/membership/one_card_popup") >= 0 ||
      url.indexOf("get_save_money_pop") >= 0) {
    if (data && typeof data === "object" && Object.keys(data).length > 0) {
      root.data = null;
      changed = true;
    }
  }

  if (url.indexOf("getPageModuleData") >= 0 || url.indexOf("homePageRecommendByLocation") >= 0) {
    if (data && Array.isArray(data.pageModuleVOList)) {
      const BLACK = {
        imageAdsModule: 1,
        rankTopModule: 1
      };
      const next = [];
      for (let i = 0; i < data.pageModuleVOList.length; i++) {
        const m = data.pageModuleVOList[i] || {};
        if (BLACK[m.moduleSign]) continue;
        next.push(m);
      }
      if (next.length !== data.pageModuleVOList.length) {
        data.pageModuleVOList = next;
        changed = true;
      }
      for (let i = 0; i < next.length; i++) {
        const m = next[i] || {};
        const cats = m.renderContent && Array.isArray(m.renderContent.categories) ? m.renderContent.categories : null;
        if (!cats) continue;
        for (let j = 0; j < cats.length; j++) {
          const cc = cats[j] && cats[j].categoryContent;
          if (cc && Array.isArray(cc.originalItemList) && cc.originalItemList.length > 0) {
            cc.originalItemList = [];
            changed = true;
          }
        }
      }
    }
  }

  $done(changed ? { body: JSON.stringify(root) } : {});
})();
