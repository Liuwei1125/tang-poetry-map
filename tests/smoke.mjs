import assert from 'node:assert/strict';
import {once} from 'node:events';
import {existsSync, readFileSync, readdirSync} from 'node:fs';
import {createServer} from 'node:http';
import {extname, join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {chromium} from 'playwright';
import {poems} from '../poems.js';

const remote = process.argv[2];
const root = fileURLToPath(new URL(existsSync(new URL('../docs/index.html', import.meta.url))
    ? '../docs/' : '../dist/', import.meta.url));
const contentTypes = {
    '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css',
    '.json': 'application/json', '.avif': 'image/avif', '.webp': 'image/webp',
    '.woff2': 'font/woff2', '.png': 'image/png', '.mp3': 'audio/mpeg',
    '.svg': 'image/svg+xml', '.ico': 'image/x-icon', '.jpg': 'image/jpeg'
};
// Use a subdirectory so site-root URLs cannot pass locally and fail on Pages.
const prefix = '/tang-poetry-map/';
const forbidden = /(?:^|\/)(?:voice|audio|recordings?|originals?)(?:\/|$)|reference\.webp|\.heic$/i;
const effects = /^sound\/fx\/(ape|bee|bell|cicada|crickets|crow|cuckoo|cup|dog|door|drip|drum|fire|flap|forest|goose|hoof|night|oar|rain|river|rooster|rustle|step|thunder|waves|wind)\.mp3$/;
function serverForBuild() {
    const files = new Set(readdirSync(root, {recursive:true, withFileTypes:true})
        .filter(f => f.isFile()).map(f => join(f.parentPath, f.name).slice(root.length).replaceAll('\\','/')));
    assert(files.has('index.html'), 'Run the build first');
    for (const path of files) {
        assert(!forbidden.test(path), path);
        if (/\.(?:mp3|m4a|wav|ogg|aac|flac|opus)$/i.test(path)) assert(effects.test(path), path);
    }
    for (const {id} of poems) assert(files.has('art/'+id+'.avif'), 'Missing artwork '+id);
    return createServer((req,res) => {
        const url = new URL(req.url, 'http://localhost');
        const path = decodeURIComponent(url.pathname.slice(prefix.length)) || 'index.html';
        if (!url.pathname.startsWith(prefix) || !files.has(path)) {
            res.writeHead(404); res.end(); return;
        }
        res.setHeader('Content-Type', contentTypes[extname(path)] || 'application/octet-stream');
        res.end(readFileSync(join(root,path)));
    });
}

const server = remote ? null : serverForBuild();
let browser;
try {
    if (server) {
        server.listen(0,'127.0.0.1');
        await once(server,'listening');
    }
    const url = remote || 'http://127.0.0.1:'+server.address().port+prefix;
    browser = await chromium.launch({channel:'chrome',headless:true,
        args:['--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
    const page = await browser.newPage({viewport:{width:1240,height:820},acceptDownloads:true});
    const errors = [];
    page.setDefaultTimeout(45000);
    page.on('pageerror',e => errors.push(e.message));
    page.on('request',req => {
        if (forbidden.test(new URL(req.url()).pathname)) errors.push('Unexpected request '+req.url().slice(0,120));
    });
    page.on('response',r => {
        if (r.status() >= 400 && !r.url().endsWith('/favicon.ico')) errors.push(r.status()+' '+r.url().slice(0,120));
    });
    const response = await page.goto(url,{waitUntil:'domcontentloaded'});
    assert(response?.ok(), 'The site must be available');
    await page.waitForSelector('body[data-ready="true"]');
    assert.equal(await page.locator('#source,#original,#readerFilters,audio').count(),0);
    assert(await page.locator('#world').evaluate(canvas => {
        const gl = canvas.getContext('webgl2');
        return canvas.width > 0 && canvas.height > 0 && gl && !gl.isContextLost();
    }));
    assert(await page.locator('.label:visible').count() > 0);

    await page.click('#index');
    await page.click('#album');
    const thumbnails = page.locator('#entries img');
    assert.equal(await thumbnails.count(),108);
    const sources = await thumbnails.evaluateAll(async images => {
        await Promise.all(images.map(img => { img.loading='eager'; return img.decode(); }));
        return images.map(img => img.currentSrc);
    });
    assert.equal(new Set(sources).size,108);
    await page.setViewportSize({width:375,height:820});
    assert(await page.locator('#library').evaluate(el => el.scrollWidth <= el.clientWidth+1));
    await page.fill('#query','63');
    await page.click('#entries [data-id="63"]');

    async function saveImage(width,height) {
        await page.waitForFunction(([w,h]) => {
            const el=document.querySelector('#artPreview');
            return el.naturalWidth===w && el.naturalHeight===h && !document.querySelector('#saveArt').hidden;
        },[width,height]);
        const [download] = await Promise.all([page.waitForEvent('download'),page.click('#saveArt')]);
        assert.match(download.suggestedFilename(),/春夜喜雨.*\.png$/);
        assert.equal(await download.failure(),null);
        const data=readFileSync(await download.path());
        assert.equal(data.subarray(0,8).toString('hex'),'89504e470d0a1a0a');
        assert.deepEqual([data.readUInt32BE(16),data.readUInt32BE(20)],[width,height]);
        await download.delete();
    }
    await saveImage(1024,1536);
    await page.click('#asPoster');
    await saveImage(1080,1620);
    await page.click('#enterPoem');
    await page.waitForSelector('body[data-poem="63"] #reading');
    assert.equal(await page.textContent('#poemTitle'),'春夜喜雨');
    assert.equal(await page.textContent('#verse'),poems[62].body);
    assert(await page.isVisible('#voiceChoice'));
    await page.click('#verse button:last-child');
    await page.waitForSelector('#verse button:last-child.reciting');
    await page.click('#returnMap');
    await page.waitForSelector('#index');
    assert.deepEqual(errors,[]);
    console.log('OK: 3D map, 108 paintings, mobile gallery, two PNG downloads and poem playback controls');
} finally {
    await browser?.close();
    server?.close();
}
