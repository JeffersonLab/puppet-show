const test = require('node:test');
const assert = require('node:assert');
const {parseAllowedHosts, checkUrl} = require('../lib/page-url');

const isBadRequest = error => error.status === 400;

test('accepts http and https URLs from any host by default', () => {
    assert.strictEqual(checkUrl('http://example.com/a?b=c', []), 'http://example.com/a?b=c');
    assert.strictEqual(checkUrl('HTTPS://Example.com', []), 'https://example.com/');
});

test('refuses other schemes, and values that are not a URL', () => {
    for (const url of ['file:///tmp/x', 'FILE:///tmp/x', ' file:///tmp/x', 'view-source:http://example.com', 'chrome://version',
        'data:text/html,x', 'javascript:1', 'about:blank', 'example.com', '/a', '', ' ', undefined, ['http://example.com'], {a: 'b'}]) {
        assert.throws(() => checkUrl(url, []), isBadRequest, String(url));
    }
});

test('limits hosts to the allowed ones', () => {
    const hosts = parseAllowedHosts(' www.example.com, .Example.org ,,');
    assert.deepStrictEqual(hosts, ['www.example.com', '.example.org']);

    for (const url of ['http://www.example.com:8080/', 'https://WWW.EXAMPLE.COM/', 'http://example.org/', 'http://a.b.example.org/']) {
        assert.ok(checkUrl(url, hosts), url);
    }

    for (const url of ['http://example.com/', 'http://a.www.example.com/', 'http://badexample.org/', 'http://example.org.example.net/',
        'http://www.example.com@example.net/', 'http://localhost/', 'http://127.0.0.1/']) {
        assert.throws(() => checkUrl(url, hosts), isBadRequest, url);
    }
});

test('allows any host when the setting is empty', () => {
    assert.deepStrictEqual(parseAllowedHosts(undefined), []);
    assert.deepStrictEqual(parseAllowedHosts(''), []);
});
