import assert from 'node:assert/strict';
import {poems} from '../poems.js';

export async function waitScene(page,id,mode) {
    const expected = mode==='depth' && [13,30,46].includes(id) ? 'studio' : mode;
    await page.waitForFunction(id => Number(document.body.dataset.poem)===id && document.body.dataset.readyScene,id);
    const result = await page.evaluate(() => {
        const $ = id => document.getElementById(id);
        const classic = document.body.dataset.readyScene==='classic';
        const canvas = classic ? $('world') : $('pool').querySelector('canvas');
        const gl = canvas?.getContext('webgl2');
        return {
            scene:document.body.dataset.readyScene,
            title:$(classic?'poemTitle':'captionTitle').textContent,
            drawn:!!(canvas?.width && canvas.height && gl && !gl.isContextLost()),
            voices:document.querySelectorAll('#voiceChoice').length,
            recordings:document.querySelectorAll('audio,#narration,#voiceEdition,[data-reader]').length
        };
    });
    assert.deepEqual(result,{scene:expected,title:poems[id-1].title,drawn:true,voices:1,recordings:0},'Poem '+id+' in '+mode);
}

export async function settings(page,mode,tone,toggle=false){
    await page.click('#settings');
    await page.click('#look [data-mode="'+mode+'"]');
    await page.click('#look [data-tone="'+tone+'"]');
    if (toggle) await page.click('#moveSwitch');
    await page.click('#applyLook');
    assert.equal(await page.getAttribute('body','data-mode'),mode);
    assert.equal(await page.getAttribute('body','data-tone'),tone);
}

export async function matrix(page){
    for (const mode of ['depth','flat']) {
        if (mode==='flat') {
            await page.setViewportSize({width:393,height:852});
            await settings(page,'flat','clear');
        }
        for (const {id} of poems) {
            await waitScene(page,id,mode);
            const caption = await page.evaluate(async id => {
                const seek=document.getElementById('seek');
                seek.value=id%2 ? 490 : 728;
                seek.dispatchEvent(new Event('input'));
                await new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done)));
                const sentence=document.getElementById('sentence');
                const rect=sentence.getBoundingClientRect();
                return {text:sentence.textContent,inView:rect.width>0 && rect.height>0 &&
                    rect.left>=-1 && rect.right<=innerWidth+1 && rect.top>=-1 && rect.bottom<=innerHeight+1};
            },id);
            assert(caption.text && caption.inView,JSON.stringify({mode,id,caption}));
            if (id===108 && mode==='flat') break;
            await page.evaluate(()=>document.getElementById('nextShot').click());
        }
        console.log('OK:',mode,poems.length,'poems');
        if(mode==='depth')await waitScene(page,1,mode);
    }
}
