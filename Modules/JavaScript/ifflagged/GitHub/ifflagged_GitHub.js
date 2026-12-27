const isQuanX = typeof $task !== 'undefined'
const StatusText = isQuanX ? 'HTTP/1.1 302 Redirect' : 302
const PROXY_HOST = 'v4.gh-proxy.org'

const GITHUB_RAW_RE = /^https?:\/\/(?:raw\.githubusercontent\.com\/|github\.com\/[^/]+\/[^/]+\/raw\/)/

function rewrite(url) {
    if (!GITHUB_RAW_RE.test(url)) return null
    return `https://${PROXY_HOST}/${url}`
}

const proxyUrl = rewrite($request.url)
if (proxyUrl) {
    const response = { status: StatusText, headers: { Location: proxyUrl } }
    $done(isQuanX ? response : { response })
} else {
    $done({})
}
