var createError = require('http-errors');

/*Hosts a page may be loaded from: comma separated names, where one that starts with a dot also covers its subdomains.
 Empty means any host.*/
function parseAllowedHosts(value) {
    return (value || '').split(',').map(host => host.trim().toLowerCase()).filter(host => host !== '');
}

function isAllowedHost(hostname, allowedHosts) {
    return allowedHosts.length === 0 || allowedHosts.some(host => host.startsWith('.')
            ? hostname === host.substring(1) || hostname.endsWith(host)
            : hostname === host);
}

/*Returns the URL to load, or throws a 400 error that says why it can't be*/
function checkUrl(value, allowedHosts) {
    let url;

    if (typeof value !== 'string' || value.trim() === '') {
        throw createError(400, 'Parameter "url" is required');
    }

    try {
        url = new URL(value);
    } catch (error) {
        throw createError(400, 'Parameter "url" is not a valid absolute URL');
    }

    if (url.protocol !== 'http:' && url.protocol !== 'https:') {
        throw createError(400, 'Parameter "url" must start with http:// or https://');
    }

    if (!isAllowedHost(url.hostname, allowedHosts)) {
        throw createError(400, 'Parameter "url" has a host that is not in ALLOWED_HOSTS');
    }

    return url.href;
}

/*Keeps the page itself, but not what it embeds, on allowed hosts when it redirects or navigates*/
async function limitNavigation(page, allowedHosts) {
    if (allowedHosts.length === 0) {
        return;
    }

    await page.setRequestInterception(true);

    page.on('request', function (request) {
        let allowed = true;

        if (request.isNavigationRequest() && request.frame() === page.mainFrame()) {
            try {
                checkUrl(request.url(), allowedHosts);
            } catch (error) {
                allowed = false;
            }
        }

        (allowed ? request.continue() : request.abort('blockedbyclient')).catch(function () {
            /*The page closed first*/
        });
    });
}

module.exports = {parseAllowedHosts, checkUrl, limitNavigation};
