(function main() {
  try {
    var body = $response.body;
    if (typeof body !== 'string' || body.indexOf('expParam') === -1) { $done({}); return; }
    var from = 'my_favor_history\\":{\\"val\\":\\"s_a\\"}';
    var to = 'my_favor_history\\":{\\"val\\":\\"nothing\\"}';
    if (body.indexOf(from) !== -1) { $done({ body: body.replace(from, to) }); } else { $done({}); }
  } catch (e) { $done({}); }
})();
