import assert from 'node:assert/strict';
import {once} from 'node:events';
import {existsSync, readFileSync, readdirSync} from 'node:fs';
import {createServer} from 'node:http';
import {extname, join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {chromium} from 'playwright';
import {poems} from '../poems.js';
import {speechTiming} from '../speech.js';
import {installVoiceProbe} from './voice.mjs';
import {matrix,settings,waitScene} from './scenes.mjs';

for (const poem of poems) {
    const {segments,seconds,times} = speechTiming(poem);
    assert.equal(segments.map(s=>s.text).join(''),poem.body,poem.title);
    assert.equal(segments.at(-1).end,seconds);
    assert.equal(times.length,poem.lines.length);
    assert(segments.every((s,i,a)=>s.start===(a[i-1]?.end||0) && s.start<s.end && s.text));
}
const remote = process.env.URL || process.argv[2];
const native = process.env.NATIVE==='1';
const allScenes = process.env.MATRIX==='1';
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
    for (const {id} of poems) {
        assert(files.has('art/'+id+'.avif'), 'Missing original artwork '+id);
        assert(['webp','avif'].some(ext => files.has('clear/'+id+'.'+ext)), 'Missing clear artwork '+id);
        assert(files.has('depth/'+id+'.bin'), 'Missing depth map '+id);
    }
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
        args:['--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--mute-audio']});
    const offline = url.startsWith('file:');
    const page = await browser.newPage({viewport:{width:1240,height:820},acceptDownloads:true,offline});
    await page.addInitScript(installVoiceProbe,native);
    const errors = [];
    const largeImages = new Set();
    page.setDefaultTimeout(remote?75000:45000);
    page.on('pageerror',e => { errors.push(e.message); console.error(e.message.slice(0,160)); });
    page.on('request',req => {
        if (!/^https?:/.test(req.url())) return;
        const path = new URL(req.url()).pathname;
        if (forbidden.test(path)) errors.push('Unexpected request '+path.slice(0,120));
        if (/\/(art|clear)\/\d+\./.test(path)) largeImages.add(path);
    });
    page.on('response',r => {
        if (r.status() >= 400 && !r.url().endsWith('/favicon.ico')) errors.push(r.status()+' '+r.url().slice(0,120));
    });
    const start = new URL(url);
    if (allScenes) start.hash='poem=1';
    const response = await page.goto(start.href,{waitUntil:'domcontentloaded'});
    assert(offline || response?.ok(), 'The site must be available');
    await page.waitForSelector('body[data-ready="true"]',{state:'attached'});
    assert.equal(await page.locator('#source,#original,#readerFilters,audio').count(),0);
    assert(await page.locator('#world').evaluate(canvas => {
        const gl = canvas.getContext('webgl2');
        return canvas.width > 0 && canvas.height > 0 && gl && !gl.isContextLost();
    }));
    if (allScenes) {
        await matrix(page);
    } else {
        assert(await page.locator('.label:visible').count() > 0);
        assert.equal(await page.getAttribute('body','data-tone'),'clear');
        assert.equal(await page.getAttribute('body','data-mode'),'depth');
        assert.equal(largeImages.size,0,'Opening should use thumbnails');
        await page.click('#openCards');
        assert.equal(await page.locator('#cardList button').count(),108);
        assert.equal(await page.locator('#cardList .lit').count(),0);
        await page.click('#cardBook .close');

        await page.click('#index');
        await page.click('#album');
        const thumbnails = page.locator('#entries img');
        assert.equal(await thumbnails.count(),108);
        const sources = await thumbnails.evaluateAll(async images => {
            await Promise.all(images.map(img => { img.loading='eager'; return img.decode(); }));
            return new Set(images.map(img => img.currentSrc)).size;
        });
        assert.equal(sources,108);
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
        await saveImage(1672,941);
        await page.click('#asPoster');
        await saveImage(1080,1620);
        await page.click('#enterPoem');
        await waitScene(page,63,'depth');
        await page.click('#fold');
        await page.waitForSelector('body[data-poem="63"] #reading');
        assert.equal(await page.textContent('#poemTitle'),'春夜喜雨');
        assert.equal(await page.textContent('#verse'),poems[62].body);
        assert(await page.isVisible('#voiceChoice'));
        if (native) {
            const choices = await page.locator('#voiceChoice option').allTextContents();
            console.log('Native voice choices:',choices.join(', '));
            if (await page.isEnabled('#voiceChoice')) {
                await page.click('#verse button:first-child');
                await page.waitForFunction(()=>voiceProbe.ended.length || voiceProbe.failed.some(e=>!['interrupted','canceled'].includes(e)),null,{timeout:18000});
                const probe = await page.evaluate(()=>window.voiceProbe);
                console.log('Native speech callbacks:',probe);
                assert(probe.ended.length && poems[62].body.startsWith(probe.ended[0]));
            } else {
                assert.equal(await page.getAttribute('body','data-narrator'),'silent');
                await page.waitForFunction(()=>Number(document.getElementById('seek').value)>0);
                console.log('No native Mandarin voice available, checked silent fallback');
            }
        } else {
            await page.selectOption('#voiceChoice','zh-B');
            await page.selectOption('#pace','1.3');
            await page.click('#verse button:last-child');
            await page.waitForSelector('#verse button:last-child.reciting');
            const last = await page.evaluate(()=>voiceProbe.requests.at(-1));
            assert(poems[62].lines.at(-1).startsWith(last.text));
            assert.equal(last.voice,'zh-B');
            assert(Math.abs(last.rate - .86*1.3) < .001);
            await page.evaluate(()=>voiceProbe.complete());
            await page.waitForFunction(()=>voiceProbe.started.at(-1)!==voiceProbe.ended.at(-1));
            await page.evaluate(()=>voiceProbe.complete());
            assert.equal(await page.textContent('#collected'),'0','A skipped passage should not earn a card');
        }
        await page.click('#fold');
        await settings(page,'classic','clear');
        await waitScene(page,63,'classic');
        assert.equal(await page.isVisible('#screening'),false);
        await settings(page,'flat','aged',true);
        await waitScene(page,63,'flat');
        // On narrow screens the share action lives inside the poem sheet.
        await page.click('#fold');
        await page.click('#showArt');
        await page.click('#asWallpaper');
        await saveImage(1024,1536);
        await page.click('#closeArt');
        await page.click('#fold');
        await page.click('#returnMap');
        await page.waitForSelector('#index');
        if (!native) {
            await page.click('#openCards');
            await page.click('#cardList button[data-id="1"]');
            await waitScene(page,1,'flat');
            await page.click('#fold');
            await page.selectOption('#voiceChoice','rotate');
            const phrases=['鹅，鹅，鹅，','曲项向天歌。','白毛浮绿水，','红掌拨清波。'];
            for (const text of phrases) {
                await page.waitForFunction(text=>voiceProbe.started.at(-1)===text,text);
                assert.equal(await page.textContent('#collected'),'0');
                await page.evaluate(()=>voiceProbe.complete());
            }
            await page.waitForFunction(()=>document.getElementById('collected').textContent==='1');
            const voice = await page.evaluate(()=>voiceProbe.requests.at(-1).voice);
            await page.click('#fold');
            await page.click('#nextShot');
            await waitScene(page,2,'flat');
            assert.notEqual(await page.evaluate(()=>voiceProbe.requests.at(-1).voice),voice);
            await page.click('#returnMap');
            await page.reload({waitUntil:'domcontentloaded'});
            await page.waitForSelector('body[data-ready="true"]');
            assert.equal(await page.getAttribute('body','data-tone'),'aged');
            assert.equal(await page.getAttribute('body','data-mode'),'flat');
            await page.click('#openCards');
            await page.click('#cardBook [data-show="lit"]');
            assert.equal(await page.locator('#cardList button').count(),1);
            assert.equal(await page.getAttribute('#cardList .lit','data-id'),'1');
            await page.click('#cardBook .close');
            await settings(page,'depth','clear');
            await page.click('#openCards');
            await page.click('#cardList button[data-id="46"]');
            await waitScene(page,46,'depth');
            await page.click('#returnMap');
        }
        console.log('OK: map, gallery, downloads, 3D, 2D, classic,',native?'platform speech probe':'mock speech and collection');
    }
    assert.deepEqual(errors,[]);
} finally {
    await browser?.close();
    server?.close();
}
