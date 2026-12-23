var createError = require('http-errors'),
puppeteer = require('puppeteer'),
express = require('express'),
{parseAllowedHosts, checkUrl, limitNavigation} = require('../lib/page-url'),
router = express.Router(),
allowedHosts = parseAllowedHosts(process.env.ALLOWED_HOSTS);

router.get('/', function(req, res, next) {
        (async() => {
            let url = req.query.url,
            format = req.query.format || null,
            width = req.query.width || '8.5in',
            height = req.query.height || '11in',
            landscape = req.query.landscape === 'true',
            top = req.query.top || '0in',
            right = req.query.right || '0in',
            bottom = req.query.bottom || '0in',
            left = req.query.left || '0in',
            printBackground = req.query.printBackground === 'true',
            displayHeaderFooter = req.query.displayHeaderFooter === 'true',
            headerTemplate = req.query.headerTemplate || null,
            footerTemplate = req.query.footerTemplate || null,
            scale = req.query.scale || 1.0,
            media = req.query.emulateMediaType || 'print',
            pageRanges = req.query.pageRanges || '',
            ignoreHTTPSErrors = req.query.ignoreHTTPSErrors === 'true',
            filename = req.query.filename || null,
            waitUntil = req.query.waitUntil,
            waitForSelector = req.query.waitForSelector || null;

        /*Ensure floating point value*/
        scale = parseFloat(scale);

        let browser = null;

        try {
            url = checkUrl(url, allowedHosts);

            browser = await puppeteer.launch({acceptInsecureCerts: ignoreHTTPSErrors});

            let page = await browser.newPage();

            await limitNavigation(page, allowedHosts);

            await page.goto(url, {waitUntil: waitUntil});

            if(waitForSelector !== null) {
                await page.waitForSelector(waitForSelector);
            }

            await page.emulateMediaType(media);

            let options = {
                printBackground: printBackground,
                displayHeaderFooter: displayHeaderFooter,
                landscape: landscape,
                margin: {top: top, right: right, bottom: bottom, left: left},
                scale: scale,
                pageRanges: pageRanges
            };

            if(format === null || format === 'custom') {
                options.width = width;
                options.height = height;
            } else {
                options.format = format;
            }

            if(headerTemplate !== null) {
                options.headerTemplate = headerTemplate;
            }

            if(footerTemplate !== null) {
                options.footerTemplate = footerTemplate;
            }

            let buffer = await page.pdf(options);

            res.setHeader('content-type', 'application/pdf');

            if(filename !== null) {
                res.setHeader('content-disposition', 'attachment; filename="' + filename + '"');
            }

            /*Puppeteer returns a Uint8Array, which Express would send as JSON*/
            res.send(Buffer.from(buffer));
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
