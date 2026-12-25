(function () {
  'use strict';
  function toBool(v, dflt) {
    if (v === undefined || v === null) return dflt;
    if (typeof v === 'boolean') return v;
    if (typeof v === 'number') return v !== 0;
    var s = String(v).toLowerCase();
    if (s === 'true' || s === '1' || s === 'yes' || s === 'on') return true;
    if (s === 'false' || s === '0' || s === 'no' || s === 'off') return false;
    return dflt;
  }
  var enabled = true;
  if (typeof $argument !== 'undefined' && $argument !== null) {
    if (Array.isArray($argument)) enabled = toBool($argument[0], true);
    else if (typeof $argument === 'object') enabled = toBool($argument.home_hide_feed, true);
    else enabled = toBool($argument, true);
  }
  if (!enabled) { $done({}); return; }
  console.log("DP_FEED start enabled=" + enabled);

  var BODY_B64 =
  'e7nflApdNgDjuSiEyu0/JpedI7bb9PBxbf1hlhnTAazDpq1knFijwl2VDGDlyRNKqysGu98uXeRTGvj+ac76qyWtINDTS8aq' +
  '4h5lNPrzSs9Q0/fISeJjkDgHdBX9uJ58kWWhBazXiG4VLYV92BxKvZw0zk04J7gNSgq8xtYHI67mwRC8RsdwYSe8yVvfNTYw' +
  'YZi1Epr3n/Tc36UhaIRqwZmkcEAN0zgXKl+o3YtUlGNk2QR9/0Pu8seJBgjQYwyIwLLzwT+EKOCnSaDBhoVb2wmMjFJVvUO0' +
  'jB5xbmn2grGpSmkrDATkiAZ6ILi88mnWgtOA1nnYhD8NM1UaBeSD2rcH04IC3gP9SyZGzcXz4P6KSDldWR9yRMeNcTYKejwa' +
  'G+gToRcU3Wnw9qACnibbVZqN/SFA9B/+GHnPQFgQf8GKtShOADZP0U2CLm6x3X3FPAUR/MxvRfNF0Lo9vP33GyXLZB3gUY3Z' +
  'iN9aCvd6D+19FktHDkO+4e7f2bypBtmzjYLPSQI+0xzpiegjBk4GGez4ZOZekth1osF17ghDRe/kQDDoi1TxJeSaFThwlLjN' +
  'CzpO3XFwosbBp//hVNEHbkegkTmPsU15cIrXJFG0DVmr6hZLCHwbjFWNvYshuN2wpnpqi1U0V8hHWBXz6xlZYyllQY94W0Cr' +
  'VtLBiH0gEJDyVGfUFCPe7jLj/NgX4CNIl+TgLzjjl/4wV6yRY87KRvE60RA9wFpHmO7Nmsc+k3nG1uwMgsEmP8e0P+xBpCSL' +
  'YVCi/9e6OnEmFvfGKAMX+G/Kt55QxhP5kJJ398Gl/+OMCxjosV+sHe1zAjQ+0WHUaR7wipH004LimA+YSvd7iZkmRrdC/syp' +
  '/A5xnSAL5iJUDMNt7UQKtFiGjP/0Y9nNk9PKeeIV5jPIKxqvaaK35KcNLZY1RJK21nfpuc3ndYs9MR1rvigaJgiqAehWZOXf' +
  'ZyBOgp6Dwn1bVmVlTBsKjBMEcADri+vJN7L4bpwt5rKrDLrkMZ7dXUdyEp9N8aREJ6kBxyHvk1pv/D8CoSJdrBV8PaTjpn+D' +
  'm/HTOGXuLThZ6IFboMWXRXYoUmKp2fgJX/ka6a5TJepjChb1xStcQlowN+7Va3LOGjnWlzNpZsTNFqWli41shJrJHnFguSQa' +
  'T5pGErfCICb9FjPZaZRBywdS+xxp7XBjlu3CcdXYOIg/csulGNX+xnoIb4zbg9c4bn0Ra8V0QCncXNnJaGwBJy/cAPwBOXjZ' +
  'LSKeoZIrQ2iFvjVMZ8xJLTLEYbhne4mdYoCEx8oInhRlxli9rAbYZ1Zf9ADztD/9MyqX20k8C5eawGb/kMb//AixhBP1n3mU' +
  'BlEF0B9hVS4GHV6tykoMHxqXRtu9O3lJvVRcaIGwPr0NSVNgH1HF45mt30NLRA28sYYuYfT/o+BHdBOGnDz4lRAYyri/R0eo' +
  'K8uDkGmxmOx4l71gOdph/b1JWcQ/NmHasH2AWYEyOZ/k7rugeXrTjei++4QXcxJ6Ja6TUjc9Q93/4Y62jur3otGh/EbzfYt8' +
  'NwNV3vqXcp7YbdErHwaRpUxO4VKyITDmtTvTsknuJ1o2/bxtwzKRU15Tr5fzS7Au4e/ldMchxZ/P+LdbMoyWvFLSEY2pgqw4' +
  'KAiP83seZ0upSmD3EjSO4YTK0k/FC1/nOH9LFtNjMu7dNBX5dn6P3on8ocFNiwlSK+l685Rtgmup3/4UKrcf0x4dJPiZkbX5' +
  'Yfaojd+o4LOZYvLn3eVX707tJ8bza6PpWfPxVZpWXTE=';

  function b64decode(s) {
    var chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
    var out = [], buf = 0, bits = 0;
    for (var i = 0; i < s.length; i++) {
      var c = s.charAt(i);
      if (c === '=') break;
      var v = chars.indexOf(c);
      if (v < 0) continue;
      buf = (buf << 6) | v; bits += 6;
      if (bits >= 8) { bits -= 8; out.push((buf >> bits) & 0xff); }
    }
    return new Uint8Array(out);
  }

  var headers = {};
  var src = ($response && $response.headers) || {};
  Object.keys(src).forEach(function (k) {
    var lk = k.toLowerCase();
    if (lk === 'zstd-v' || lk === 'content-length' || lk === 'content-encoding') return;
    headers[k] = src[k];
  });
  
  Object.keys(headers).forEach(function (k) {
    var lk = k.toLowerCase();
    if (lk === 'pragma-compress' || lk === 'pragma-enc' || lk === 'pragma-ser') delete headers[k];
  });
  headers['pragma-compress'] = 'gzip';
  headers['pragma-enc'] = 'aes';
  headers['pragma-ser'] = 'dpobject';

  console.log("DP_FEED done body=" + b64decode(BODY_B64).length);
  $done({ status: 200, headers: headers, body: b64decode(BODY_B64) });
})();
