import fs from 'node:fs';
import {build} from 'esbuild';
import {poems} from './poems.js';
import {soundscape} from './soundscapes.js';

const offline=process.argv.includes('--offline');
const read=path=>fs.readFileSync(path,'utf8');
const base64=path=>fs.readFileSync('docs/'+path).toString('base64');
const asset=(path,type)=>{
    if(!fs.existsSync('docs/'+path))throw new Error('找不到资源 '+path);
    return offline?'data:'+type+';base64,'+base64(path):'./'+path;
};
const pictures=(dir,ext)=>Object.fromEntries(poems.map(({id})=>[
    id,asset(dir+'/'+id+'.'+ext,'image/'+ext)
]));
const effects={};
for(const name of fs.readdirSync('docs/sound/fx')){
    if(!/^[a-z]+\.mp3$/.test(name))continue;
    const path='sound/fx/'+name;
    effects[name.slice(0,-4)]=offline?base64(path):'./'+path;
}
if(Object.keys(effects).length!==27||poems.length!==108)throw Error('素材数量不符');
for(const p of poems){
    if(!soundscape(p.id).cues.every(([line])=>line>=0&&line<p.lines.length))throw Error(p.title+'音效定位无效');
}
const result=await build({
    entryPoints:['main.js'],write:false,bundle:true,minify:true,format:'iife',
    target:'es2020',legalComments:'inline',
    loader:{'.webp':'dataurl','.png':'dataurl'},
    plugins:offline?[]:[{
        name:'external-terrain',
        setup(api){
            api.onLoad({filter:/\.(png|webp)$/},({path})=>{
                const local=path.replaceAll('\\','/').split('/docs/').pop();
                return {contents:'export default '+JSON.stringify(asset(local)),loader:'js'};
            });
        }
    }]
});
const licenses=['OFL.txt','Three-LICENSE.txt'].map(name=>read('docs/media/'+name)).join('\n');
const js='const paintings='+JSON.stringify(pictures('art','avif'))+
    ',artThumbs='+JSON.stringify(pictures('art-thumbs','webp'))+
    ',effects='+JSON.stringify(effects)+';'+result.outputFiles[0].text;
const html=read('template.html')
    .replace('/*styles*/',()=>read('style.css').replace('FONT_URL',asset('media/ink.woff2','font/woff2')))
    .replace('/*bundle*/',()=>js.replaceAll('</script','<\\/script'))
    .replace('<!--licenses-->',()=> '<!--\n'+licenses+'\n-->');
const dest=offline?'tang-poetry-map.html':'docs/index.html';
fs.writeFileSync(dest,html);
console.log(dest,Buffer.byteLength(html),'bytes');
