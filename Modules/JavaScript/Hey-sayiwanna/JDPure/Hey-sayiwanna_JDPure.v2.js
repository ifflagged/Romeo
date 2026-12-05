// JDPure.v2.js — 京东 16.2+ 全量关闭私有HTTPDNS与端到端加密开关 + 首页/底栏/Taro Native我的页/秒送极致精简脚本 (Hey-sayiwanna)
(() => {
  if (typeof $response === "undefined" || !$response || typeof $response.body !== "string" || $response.body.length < 10) {
    return $done({});
  }
  const rawBody = $response.body;
  const firstChar = rawBody.trimStart().charAt(0);
  if (firstChar !== "{" && firstChar !== "[") return $done({});

  const url = ($request && $request.url) || "";
  const fidMatch = url.match(/[?&]functionId=([^&#]+)/);
  const fid = fidMatch ? decodeURIComponent(fidMatch[1]) : "";

  // 快速放行无关小接口（避免对加购、结算、查库存等普通接口做多余 JSON.parse）
  if (fid && !/^(?:basicConfig|start|navigation\w*|getNavigation\w*|welcomeHome|homePage\w*|personinfoBusiness|myOrderInfo|deliverLayer|orderTrackBusiness|getTabHomeInfo|queryFloorDataForColor|hours_home|wmHome|uniformRecommend\w*)$/.test(fid)) {
    return $done({});
  }
  if (!fid && url.includes("api.m.jd.com") && !rawBody.includes('"JDHttpToolKit"') && !rawBody.includes('"floorList"') && !rawBody.includes('"floors"') && !rawBody.includes('"tabList"') && !rawBody.includes('"images"') && !rawBody.includes('"nodes"')) {
    return $done({});
  }

  // 1. 参数解析
  const args = {
    clean_bottom: 1,
    keep_msg_tab: 1,
    clean_top_tabs: 1,
    clean_sub_cats: 1,
    hide_kingkong: 1,
    clean_mine: 1,
    hide_wallet_game: 1,
    clean_waimai: 1
  };
  const ARG_MAP = {
    "底栏去逛与秒送": "clean_bottom", clean_bottom: "clean_bottom",
    "底栏保留消息": "keep_msg_tab", keep_msg_tab: "keep_msg_tab",
    "精简首页顶栏": "clean_top_tabs", clean_top_tabs: "clean_top_tabs",
    "精简首页分类栏": "clean_sub_cats", clean_sub_cats: "clean_sub_cats",
    "隐藏首页金刚区": "hide_kingkong", hide_kingkong: "hide_kingkong",
    "精简我的页": "clean_mine", clean_mine: "clean_mine",
    "隐藏我的钱包与游戏栏": "hide_wallet_game", hide_wallet_game: "hide_wallet_game",
    "精简秒送外卖页": "clean_waimai", clean_waimai: "clean_waimai"
  };
  if (typeof $argument === "string" && $argument.length > 0) {
    for (const pair of $argument.split("&")) {
      const eq = pair.indexOf("=");
      if (eq <= 0) continue;
      let k = pair.slice(0, eq).trim();
      let v = pair.slice(eq + 1).trim();
      try { k = decodeURIComponent(k); } catch (_) {}
      try { v = decodeURIComponent(v); } catch (_) {}
      const mapped = ARG_MAP[k];
      if (mapped && v !== "" && !v.startsWith("{{{")) {
        const n = Number(v);
        args[mapped] = Number.isNaN(n) ? v : n;
      }
    }
  }

  try {
    const obj = JSON.parse(rawBody);
    if (!obj || typeof obj !== "object") return $done({});
    let modified = false;

    // 2. 全局底层配置 basicConfig（兼容 16.2+ 根路径 POST https://api.m.jd.com/ 无 query 参数形态）
    if (fid === "basicConfig" || (obj.data && (obj.data.JDHttpToolKit || obj.data.JDTabBar))) {
      const d = obj.data;
      if (d && typeof d === "object") {
        if (d.JDHttpToolKit) {
          if (d.JDHttpToolKit.httpdns) {
            d.JDHttpToolKit.httpdns.httpdns = "0";
            d.JDHttpToolKit.httpdns.dnsvip = "";
          }
          if (d.JDHttpToolKit.dnsvipV6) d.JDHttpToolKit.dnsvipV6.dnsvip_v6 = "";
          modified = true;
        }
        // 全量关闭响应体与请求体端到端加密（PhcEngine / encryptTransmission）及 React 独立 DNS，确保核心网关保持明文 JSON 可净化
        if (d.JDFoundationConfig) {
          if (d.JDFoundationConfig.NetworkConfig) {
            d.JDFoundationConfig.NetworkConfig.encryptTransmission = "0";
            d.JDFoundationConfig.NetworkConfig.encryptFailedThreshold = 1;
          }
          if (d.JDFoundationConfig.PhcEngineConfig) {
            d.JDFoundationConfig.PhcEngineConfig.phcEngineConfig = "0";
          }
          modified = true;
        }
        if (d.JDReact && d.JDReact.JDReactDNS) {
          d.JDReact.JDReactDNS.switch = "0";
          modified = true;
        }
        if (d.JDCart && d.JDCart.requestEncryption) {
          d.JDCart.requestEncryption.isRequestBodyEncrypt = "0";
          modified = true;
        }
        if (d.JDSearch && d.JDSearch.couponEncryptBodySwitcher) {
          d.JDSearch.couponEncryptBodySwitcher.shouldOpenEncrypt = "0";
          modified = true;
        }
        if (d.JDMyJd && d.JDMyJd.recommendPreloadSwitchV15110) {
          d.JDMyJd.recommendPreloadSwitchV15110.value = "0";
          modified = true;
        }
        // 强制底栏向服务端拉取最新配置，避免死锁在旧缓存底栏
        if (args.clean_bottom && d.JDTabBar) {
          if (d.JDTabBar.ConfigCenter) d.JDTabBar.ConfigCenter.needRequest = "1";
          if (d.JDTabBar.TabbarConfig) d.JDTabBar.TabbarConfig.enableBackup = "0";
          modified = true;
        }
        // 关闭消息页底部「打开系统通知，物流优惠等消息不错过」悬浮条与长连接探针
        if (d.JDMessage) {
          if (d.JDMessage.socketmonitor) {
            d.JDMessage.socketmonitor.isSocketEstablishedAhead = 0;
            d.JDMessage.socketmonitor.isSocketReport = 0;
          }
          if (d.JDMessage.pushguide) {
            d.JDMessage.pushguide.popUpTimes = "0";
            d.JDMessage.pushguide.requestTimes = "0";
            d.JDMessage.pushguide.pushDialogStyle4 = "0";
          }
          modified = true;
        }
        // 关闭特价顶栏气泡与启动 XView 营销层
        if (d.JDXView) {
          if (d.JDXView.TejiaTabTip && d.JDXView.TejiaTabTip.config) {
            d.JDXView.TejiaTabTip.config.disable = true;
          }
          if (d.JDXView.xviewLaunchReqOptA2) {
            d.JDXView.xviewLaunchReqOptA2.close = 1;
          }
          modified = true;
        }
      }
      return $done(modified ? { body: JSON.stringify(obj) } : {});
    }

    // 3. 开屏广告 (start)
    if (fid === "start" || Array.isArray(obj.images)) {
      if (Array.isArray(obj.images) && obj.images.length > 0) {
        obj.images = [];
        modified = true;
      }
      if ("showTimesDaily" in obj) {
        obj.showTimesDaily = 0;
        modified = true;
      }
      return $done(modified ? { body: JSON.stringify(obj) } : {});
    }

    // 4. 底部导航栏精简 (navigation / navigationAll / bottomTabs)
    function filterBottomTabArray(arr) {
      if (!Array.isArray(arr) || arr.length < 3) return arr;
      const dropRe = /^(?:finder|discover|guang|newProduct|hourlyGo|miaosong|jddj|nearby|live|video|逛|发现|新品|秒送|附近|直播)$/i;
      const msgRe = /^(?:message|msg|dongdong|消息)$/i;
      const kept = arr
        .filter((item) => {
          if (!item || typeof item !== "object") return false;
          const tags = [item.functionId, item.tabId, item.code, item.type, item.lableName, item.labelName, item.name, item.title]
            .filter(Boolean)
            .map((s) => String(s).trim());
          if (args.clean_bottom && tags.some((t) => dropRe.test(t))) return false;
          if (!args.keep_msg_tab && tags.some((t) => msgRe.test(t))) return false;
          return true;
        })
        .map((item) => {
          const copy = Object.assign({}, item);
          for (const bk of ["iconLabel", "bubble", "bubbleInfo", "lottie", "lottieUrl", "marketingLottie", "redDot", "tagText", "cornerTitle"]) {
            delete copy[bk];
          }
          return copy;
        });
      return kept.length >= 2 ? kept : arr;
    }

    if (/^(?:navigation\w*|getNavigation\w*)$/.test(fid) || (obj.data && Array.isArray(obj.data.nodes) && !obj.floors)) {
      if (Array.isArray(obj.nodes)) { obj.nodes = filterBottomTabArray(obj.nodes); modified = true; }
      if (obj.data && Array.isArray(obj.data.nodes)) { obj.data.nodes = filterBottomTabArray(obj.data.nodes); modified = true; }
      if (obj.data && Array.isArray(obj.data.navigationList)) { obj.data.navigationList = filterBottomTabArray(obj.data.navigationList); modified = true; }
      return $done(modified ? { body: JSON.stringify(obj) } : {});
    }

    // 5. 首页精简 (welcomeHome / homePageV9)
    if (fid === "welcomeHome" || /^homePage/i.test(fid) || Array.isArray(obj.floorList)) {
      // (a) 底部导航若随 welcomeHome 下发则一并净化
      for (const bKey of ["bottomTabs", "navigationBar", "tabBarList", "navigationList"]) {
        if (Array.isArray(obj[bKey])) {
          obj[bKey] = filterBottomTabArray(obj[bKey]);
          modified = true;
        }
      }

      // (b) 顶部「秒送·首页·特价·国补·直播·试用」多余频道去除，仅留「首页」
      if (args.clean_top_tabs) {
        const keepHomeTop = (tab) => {
          if (!tab || typeof tab !== "object") return false;
          const labels = [tab.name, tab.title, tab.lableName, tab.labelName, tab.tabName, tab.code, tab.id, tab.type]
            .filter((x) => x !== undefined && x !== null)
            .map((x) => String(x).trim());
          return labels.some((s) => /^(?:首页|home|main|index|0)$/i.test(s)) || tab.isDefault === 1 || tab.selected === true;
        };
        for (const tKey of ["topTab", "topTabs", "topTabList", "headTab", "headTabList", "multiTab", "headerTabs"]) {
          if (Array.isArray(obj[tKey])) {
            const filtered = obj[tKey].filter(keepHomeTop);
            obj[tKey] = filtered.length > 0 ? filtered : [];
            modified = true;
          } else if (obj[tKey] && typeof obj[tKey] === "object") {
            for (const subK of ["list", "tabs", "tabList", "data", "nodes"]) {
              if (Array.isArray(obj[tKey][subK])) {
                const filtered = obj[tKey][subK].filter(keepHomeTop);
                obj[tKey][subK] = filtered.length > 0 ? filtered : [];
                modified = true;
              }
            }
          }
        }
      }

      // (c) 搜索框热词与二楼/浮层清理
      if (Array.isArray(obj.webViewFloorList) && obj.webViewFloorList.length > 0) {
        obj.webViewFloorList = [];
        modified = true;
      }
      for (const fk of ["floatLayer", "topBgImgBig", "pullDownFloor", "skinConfig", "searchIcon"]) {
        if (fk in obj) { delete obj[fk]; modified = true; }
      }

      // (d) 首页楼层列表 floorList 过滤
      if (Array.isArray(obj.floorList)) {
        const dropFloorTypes = new Set([
          "bottomXview",      // 底部悬浮通栏推广
          "float",            // 右下角悬浮球/红包挂件
          "photoCeiling",     // 顶部大促通栏广告（如盛大招股横幅）
          "ruleFloat",        // 侧边资质规则浮条
          "searchIcon",       // 搜索栏右侧消费券动图
          "topRotate",        // 左上角翻转营销Logo
          "tabBarAtmosphere", // 底栏上方大促氛围条
          "xview",
          "popWindow"
        ]);
        if (args.hide_kingkong) {
          dropFloorTypes.add("appcenter"); // 两排10个营销金刚区图标
          dropFloorTypes.add("kingkong");
        }
        if (args.clean_sub_cats) {
          dropFloorTypes.add("categoryTab"); // 搜索框下方「电脑办公·手机·食品饮料...频道」横滑条
          dropFloorTypes.add("category");
          dropFloorTypes.add("subTab");
          dropFloorTypes.add("navTab");
        }
        if (args.clean_top_tabs) {
          dropFloorTypes.add("topTab");
          dropFloorTypes.add("headTab");
          dropFloorTypes.add("multiTab");
        }

        const beforeLen = obj.floorList.length;
        obj.floorList = obj.floorList.filter((fl) => {
          if (!fl || typeof fl !== "object") return false;
          const fType = String(fl.type || "").trim();
          const fMid = String(fl.mId || fl.refId || fl.floorId || "").trim();
          if (dropFloorTypes.has(fType) || dropFloorTypes.has(fMid)) return false;
          if (args.clean_sub_cats && /category|classifyTab|channelTab/i.test(fType + "_" + fMid)) return false;
          if (args.clean_top_tabs && /topTab|headTab|headerTab/i.test(fType + "_" + fMid)) return false;
          // 剔除大促通栏横幅 hybrid 楼层（保留秒杀/百亿补贴商品卡或常规双列流）
          if (fl.isAd === 1 || fl.adFlag === 1) return false;
          return true;
        });
        if (obj.floorList.length !== beforeLen) modified = true;
      }
      return $done(modified ? { body: JSON.stringify(obj) } : {});
    }

    // 6. 「我的」页面深度净化（兼容旧版 floors/others.floors 与 16.2+ Taro Native jdmine_page v26/TN 架构）
    function cleanMineFloors(floors) {
      if (!Array.isArray(floors)) return floors;
      const dropIds = new Set([
        "bigSaleFloor", "conciseBigSaleFloor", "conciseBigSaleTNFloor", "conciseBigSaleFloorTNLarge",
        "newBigSaleFloor", "newBigSaleFloorTN", "behaviorFloor_v26",
        "buyOften", "newAttentionCard", "newStyleAttentionCard", "wmAttentionTN", "elder_attention",
        "newsFloor", "noticeFloor", "plusFloor", "recommendfloor", "iconToolFloor",
        "joyFloor", "gameFloor", "loanFloor", "financeFloor"
      ]);
      if (args.hide_wallet_game) {
        // 16.2+ 我的页底部三栏合并卡片：钱包(白条/金条借款) + 京东服务(888京豆) + 互动游戏(50京豆/刮卡/赚红包)
        dropIds.add("actionTNFloor");
      }

      const out = [];
      for (const floor of floors) {
        if (!floor || typeof floor !== "object") continue;
        const id = String(floor.mId || floor.refId || "").trim();
        const refId = String(floor.refId || floor.mId || "").trim();
        if (dropIds.has(id) || dropIds.has(refId)) {
          modified = true;
          continue;
        }

        if (floor.data && typeof floor.data === "object") {
          const fd = floor.data;
          // 清理弹窗、悬浮层与通栏提示
          for (const pk of [
            "commonPopup", "commonPopup_dynamic", "floatLayer",
            "equityTips", "equityWindows", "equityFloatLayer",
            "page_tips", "page_windows", "vpage_windows", "freqCardInfoList",
            "lottieFatigue", "lottieFatigueInfo",
            "sidebarXview", "dialogXview", "tipsXview",
            "newPlusBlackCard", "plusBlackCard", "studentCard",
            "titleBarIconBubble", "titleBarIconBubbleHeadGp",
            "serviceStripInfo"
          ]) {
            if (pk in fd) { delete fd[pk]; modified = true; }
          }
          if (Array.isArray(fd.commonTips) && fd.commonTips.length > 0) { fd.commonTips = []; modified = true; }
          if (Array.isArray(fd.commonWindows) && fd.commonWindows.length > 0) { fd.commonWindows = []; modified = true; }
          if (fd.commentRemindInfo && Array.isArray(fd.commentRemindInfo.infos) && fd.commentRemindInfo.infos.length > 0) {
            fd.commentRemindInfo.infos = [];
            modified = true;
          }
          // 16.2+ 资产卡 (equityFloor_v26 / simpleAssetsFloorTN / newWalletIdFloor)：保留优惠券·京豆·红包·购物卡余额，剥离底部「新到0.1元红包 去使用」横条与「大额券/最高20万」动效角标
          if (fd.tnData && typeof fd.tnData === "object") {
            for (const tk of ["cardList", "cardListStatic", "giftInfo", "lottieList", "lottieFatigue", "redDotList", "bannerList", "tipsInfo"]) {
              if (tk in fd.tnData) { delete fd.tnData[tk]; modified = true; }
            }
            if (args.hide_wallet_game && "walletList" in fd.tnData) {
              delete fd.tnData.walletList;
              modified = true;
            }
          }
        }
        out.push(floor);
      }
      return out;
    }

    if (fid === "personinfoBusiness" || (args.clean_mine && (Array.isArray(obj.floors) || (obj.others && Array.isArray(obj.others.floors))))) {
      if (args.clean_mine && fid !== "myOrderInfo" && fid !== "deliverLayer" && fid !== "orderTrackBusiness" && fid !== "wmHome") {
        if (Array.isArray(obj.floors)) obj.floors = cleanMineFloors(obj.floors);
        if (obj.others && Array.isArray(obj.others.floors)) obj.others.floors = cleanMineFloors(obj.others.floors);
        for (const topK of ["titleBarIconBubble", "titleBarIconBubbleHeadGp", "equityTips", "equityWindows", "equityFloatLayer"]) {
          if (topK in obj) { delete obj[topK]; modified = true; }
        }
        return $done(modified ? { body: JSON.stringify(obj) } : {});
      }
    }

    // 7. 订单页、物流页、新品页与通天塔弹窗楼层净化
    if (fid === "myOrderInfo" && Array.isArray(obj.floors)) {
      obj.floors = obj.floors.filter((f) => f && !["bannerFloor", "bpDynamicFloor", "plusFloor", "recommendfloor"].includes(f.mId));
      modified = true;
    } else if (fid === "deliverLayer" || fid === "orderTrackBusiness") {
      if ("bannerInfo" in obj) { delete obj.bannerInfo; modified = true; }
      if (Array.isArray(obj.floors)) {
        obj.floors = obj.floors.filter((f) => f && !["banner", "jdDeliveryBanner", "recommendfloor"].includes(f.mId));
        modified = true;
      }
    } else if (fid === "getTabHomeInfo" && obj.result) {
      delete obj.result.iconInfo;
      delete obj.result.roofTop;
      modified = true;
    } else if (fid === "queryFloorDataForColor") {
      if (obj.CHANNEL_FLOOR_RES && obj.CHANNEL_FLOOR_RES.itemDataMap) {
        obj.CHANNEL_FLOOR_RES.itemDataMap = {};
        modified = true;
      }
    }

    // 8. 京东秒送 / 外卖与点评页净化 (hours_home / wmHome / tabList)
    if (args.clean_waimai) {
      if (fid === "hours_home" && obj.result) {
        if (obj.result.config && obj.result.config.searchFloor && Array.isArray(obj.result.config.searchFloor.data)) {
          for (const s of obj.result.config.searchFloor.data) {
            if (s) delete s.searchWords;
          }
          modified = true;
        }
        if (Array.isArray(obj.result.data)) {
          obj.result.data = obj.result.data.filter(
            (x) => !(x && x.tnConfigVO && x.tnConfigVO.businessCode === "nearby_HourlyGo_Operation_Tags")
          );
          modified = true;
        }
      } else if (fid === "wmHome" && Array.isArray(obj.floors)) {
        obj.floors = obj.floors
          .filter((f) => f && f.mId !== "newWalletIdFloor" && f.mId !== "recommendfloor")
          .map((f) => {
            if (f.data && f.data.tnData) {
              delete f.data.tnData.newsInfo;
              delete f.data.tnData.cardList;
              delete f.data.tnData.cardListStatic;
              delete f.data.tnData.walletList;
            }
            return f;
          });
        modified = true;
      } else if (obj.data && (obj.data.tabList || obj.data.searchDTO || obj.data.wishlistDTO)) {
        if (obj.data.searchDTO) { delete obj.data.searchDTO.searchWords; modified = true; }
        if (obj.data.wishlistDTO) { delete obj.data.wishlistDTO.bubbleTip; modified = true; }
        if (Array.isArray(obj.data.tabList)) {
          obj.data.tabList = obj.data.tabList
            .filter((t) => t && (t.code === "recommendation" || t.code === "find_food"))
            .map((t) => {
              if (t.code === "recommendation" && Array.isArray(t.dpHomeFeedTabResultDTOList)) {
                t.dpHomeFeedTabResultDTOList = t.dpHomeFeedTabResultDTOList.slice(0, 2);
              }
              t.dpHomeBannerResultDTOList = [];
              return t;
            });
          modified = true;
        }
      }
    }

    return $done(modified ? { body: JSON.stringify(obj) } : {});
  } catch (_) {
    return $done({});
  }
})();
