/*
 * 小蚕霸王餐 开屏收起时机 v13（Surge / Egern / Loon / Quantumult X 通用）
 *
 * App 一收到「没有广告」就立刻收起开屏。用户信息这时往往还没返回，首页先按未登录画一遍，看着像掉登录。
 * 这里把「没有广告」的回答压到用户信息返回之后再给。最多压 HOLD_MAX_MS，超时照常放行，不会卡在开屏。
 * 两个时间点由 XiaocanPure.v13.js 写入。未登录、不在冷启动里（或其他 App 的广告请求）一律立即回答。
 * 同一时间只压一个请求，其余立即回答，免得占满脚本位、把用户信息堵在后面。
 */
const HOLD_MAX_MS = 1200;   // 最多压多久
const AFTER_UINFO_MS = 120; // 用户信息返回后，留给首页重画的时间
const LAUNCH_MS = 8000;     // 冷启动开始后多久内才需要压
const POLL_MS = 30;

const url = ($request && $request.url) || "";
const NO_AD = /pangolin/i.test(url)
  ? '{"request_id":"00000000-0000-0000-0000-000000000000","status_code":20001,"reason":233,"desc":"no ad"}'
  : '{"code":20001,"status_code":20001,"ret":102006,"reason":162,"msg":"no ad","desc":"no ad","data":null}';

function read(key) {
  try {
    if (typeof $persistentStore !== "undefined" && $persistentStore) return Number($persistentStore.read(key)) || 0;
    if (typeof $prefs !== "undefined" && $prefs) return Number($prefs.valueForKey(key)) || 0;
  } catch (_) {}
  return 0;
}

function answer() {
  const headers = { "Content-Type": "application/json" };
  if (typeof $task !== "undefined") $done({ status: "HTTP/1.1 200 OK", headers, body: NO_AD });
  else $done({ response: { status: 200, headers, body: NO_AD } });
}

function needHold() {
  if (!/\/(?:strategy|mediation\/exchange)\//i.test(url) || typeof setTimeout !== "function") return false;
  if (!launch || start < launch || start - launch > LAUNCH_MS) return false;
  const held = read("xc13_hold");
  if (held >= launch && start - held < HOLD_MAX_MS) return false;
  try {
    if (typeof $persistentStore !== "undefined" && $persistentStore) $persistentStore.write(String(start), "xc13_hold");
    else if (typeof $prefs !== "undefined" && $prefs) $prefs.setValueForKey(String(start), "xc13_hold");
  } catch (_) {}
  return true;
}

const start = Date.now();
const launch = read("xc13_launch");

function check() {
  const now = Date.now();
  const uinfo = read("xc13_uinfo");
  const ready = uinfo >= launch && now - uinfo >= AFTER_UINFO_MS;
  if (ready || now < start || now - start >= HOLD_MAX_MS) return answer();
  setTimeout(check, POLL_MS);
}

if (needHold()) check();
else answer();
