var createError = require('http-errors'),
puppeteer = require('puppeteer'),
express = require('express'),
{parseAllowedHosts, checkUrl, limitNavigation} = require('../lib/page-url'),
router = express.Router(),
allowedHosts = parseAllowedHosts(process.env.ALLOWED_HOSTS);

router.get('/', function(req, res, next) {
        (async() => {
            let url = req.query.url,
            type = req.query.type || 'png',
            quality = req.query.quality || null,
            fullPage = req.query.fullPage === 'true',
            viewportWidth = req.query.viewportWidth || 800,
            viewportHeight = req.query.viewportHeight || 600,
            deviceScaleFactor = req.query.deviceScaleFactor || 1,
            clipX = req.query.clipX || null,
            clipY = req.query.clipY || null,
            clipWidth = req.query.clipWidth || null,
            clipHeight = req.query.clipHeight || null,
            omitBackground = req.query.omitBackground === 'true',
            encoding = req.query.encoding || 'binary',
            media = req.query.emulateMediaType || 'print',
            ignoreHTTPSErrors = req.query.ignoreHTTPSErrors === 'true',
            filename = req.query.filename || null,
            waitUntil = req.query.waitUntil,
            waitForSelector = req.query.waitForSelector || null;

        let browser = null;

        try {
            url = checkUrl(url, allowedHosts);

            /*Ensure numbers*/
            viewportWidth = parseInt(viewportWidth);
            viewportHeight = parseInt(viewportHeight);
            deviceScaleFactor = parseFloat(deviceScaleFactor);
            
            browser = await puppeteer.launch({acceptInsecureCerts: ignoreHTTPSErrors});

            let page = await browser.newPage();

            await limitNavigation(page, allowedHosts);
            await page.setViewport({width: viewportWidth, height: viewportHeight, deviceScaleFactor: deviceScaleFactor});

            await page.goto(url, {waitUntil: waitUntil});

            if(waitForSelector !== null) {
                await page.waitForSelector(waitForSelector);
            }

            await page.emulateMediaType(media);

            let options = {
                type: type,
                fullPage: fullPage,
                omitBackground: omitBackground,
                encoding: encoding
            };
            
            if(quality !== null) {
                options.quality = parseInt(quality);
            }
            
            if(clipX !== null && clipY !== null && clipWidth !== null && clipHeight !== null) {
                options.clip = {x: parseFloat(clipX), y: parseFloat(clipY), width: parseFloat(clipWidth), height: parseFloat(clipHeight)};
            }

            let buffer = await page.screenshot(options);

            let mimeType = 'image/png';

            if('jpeg' === type) {
                mimeType = 'image/jpeg';
            }

            if('base64' === encoding) {
                mimeType = 'application/base64';
            }

            res.setHeader('content-type', mimeType);

            if(filename !== null) {
                res.setHeader('content-disposition', 'attachment; filename="' + filename + '"');
            }

            /*Base64 is already a string.  Otherwise, Puppeteer may return a Uint8Array, which Express would send as JSON*/
            res.send(typeof buffer === 'string' ? buffer : Buffer.from(buffer));
        } catch(error) {
            next(createError.isHttpError(error) ? error : createError(425, error));
        } finally {
            if(browser !== null) {
                await browser.close().catch(error => console.error('Unable to close browser', error));
            }
        }
    })();
});

module.exports = router;
