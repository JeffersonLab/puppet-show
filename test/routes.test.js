const test = require('node:test');
const assert = require('node:assert');
const http = require('node:http');

/*Stands in for Chrome, so these tests need no browser*/
let launched, closed, gotoError, launchOptions;

const launch = async options => {
    launched++;
    launchOptions = options;
    return {
        newPage: async () => ({
            setViewport: async () => {},
            goto: async () => {
                if (gotoError) {
                    throw gotoError;
                }
            },
            emulateMediaType: async () => {},
            pdf: async () => new Uint8Array(Buffer.from('content')),
            screenshot: async () => new Uint8Array(Buffer.from('content'))
        }),
        close: async () => {
            closed++;
        }
    };
};

/*The routes get this in place of the real module*/
const puppeteerPath = require.resolve('puppeteer');
require.cache[puppeteerPath] = {id: puppeteerPath, filename: puppeteerPath, loaded: true, exports: {launch}};

const app = require('../app');
let server;

test.before(() => new Promise(resolve => {
    server = http.createServer(app).listen(0, '127.0.0.1', resolve);
}));
test.after(() => server.close());
test.beforeEach(() => {
    launched = closed = 0;
    gotoError = null;
});

const get = (route, url, options = '') => fetch(`http://127.0.0.1:${server.address().port}/puppet-show/${route}?url=${encodeURIComponent(url)}${options}`);

for (const route of ['pdf', 'screenshot']) {
    test(`${route} renders a page and closes the browser`, async () => {
        const response = await get(route, 'http://example.com/');
        assert.strictEqual(response.status, 200);
        assert.strictEqual(await response.text(), 'content');
        assert.deepStrictEqual([launched, closed], [1, 1]);
        assert.strictEqual(launchOptions.acceptInsecureCerts, false);
    });

    test(`${route} accepts invalid certificates only when asked to`, async () => {
        const response = await get(route, 'https://example.com/', '&ignoreHTTPSErrors=true');
        assert.strictEqual(response.status, 200);
        await response.text();
        assert.strictEqual(launchOptions.acceptInsecureCerts, true);
    });

    test(`${route} refuses a URL that is not http or https without starting a browser`, async () => {
        const response = await get(route, 'file:///tmp/x');
        assert.strictEqual(response.status, 400);
        assert.strictEqual(launched, 0);
    });

    test(`${route} closes the browser when the page fails to load`, async () => {
        gotoError = new Error('net::ERR_NAME_NOT_RESOLVED');
        const response = await get(route, 'http://example.com/');
        assert.strictEqual(response.status, 425);
        await response.text();
        assert.deepStrictEqual([launched, closed], [1, 1]);
    });
}
