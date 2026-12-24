const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const http = require('node:http');
const os = require('node:os');
const path = require('node:path');

const root = path.join(__dirname, '..');

/*Returns the status and body the app in the directory gives for the script its pages load*/
async function getJquery(directory) {
    const server = http.createServer(require(path.join(directory, 'app')));
    await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));

    try {
        const response = await fetch(`http://127.0.0.1:${server.address().port}/puppet-show/jquery/jquery.js`);
        return {status: response.status, body: await response.text()};
    } finally {
        server.close();
    }
}

test('jquery is served from a source checkout', async () => {
    const {status, body} = await getJquery(root);
    assert.strictEqual(status, 200);
    assert.match(body, /jQuery/);
});

test('jquery is served when the app is installed from npm', async t => {
    /*npm installs the dependencies beside the package, not inside it*/
    const modules = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'puppet-show-')), 'node_modules');
    t.after(() => fs.rmSync(path.dirname(modules), {recursive: true}));

    fs.cpSync(root, path.join(modules, 'puppet-show'), {
        recursive: true,
        filter: source => !['node_modules', '.git'].includes(path.basename(source))
    });

    for (const name of fs.readdirSync(path.join(root, 'node_modules'))) {
        fs.symlinkSync(path.join(root, 'node_modules', name), path.join(modules, name));
    }

    const {status, body} = await getJquery(path.join(modules, 'puppet-show'));
    assert.strictEqual(status, 200);
    assert.match(body, /jQuery/);
});
