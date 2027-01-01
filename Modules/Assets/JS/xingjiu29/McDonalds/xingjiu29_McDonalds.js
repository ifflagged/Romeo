var body = $response.body || "";
var text = typeof body === "string" ? body : "";

var j;
try {
  j = JSON.parse(text);
} catch (e) {
  $done({});
  throw new Error("parse");
}

var removed = 0;
try {
  if (j.data && Array.isArray(j.data.list)) {
    removed = j.data.list.length;
    j.data.list = [];
  }
} catch (e) {}

console.log("MCD_SPLASH cleared=" + removed);

$done({ body: JSON.stringify(j) });
