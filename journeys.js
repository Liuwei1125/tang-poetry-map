// Stop numbers in these two tables refer to the biographical stops in routes.js.
// Keep the source map independent of biography. An extra scene is a literary
// detour, never evidence of a visit, travel date, or place of composition.
import {routes,locations} from './routes.js';

// A few works have a more specific link than the marker in the printed index.
// Also disambiguate returning to the same town and order multiple readings.
const at={
  杜甫:{9:[63,25,38,18,96],10:[51],13:[68]},
  白居易:{5:[87,26]},王维:{3:[85],4:[75,32,45]},
  王昌龄:{4:[24]},贺知章:{1:[16],3:[56]},岑参:{2:[77],4:[108]},
  韩愈:{1:[64],5:[78]},韩翃:{4:[59]},孟浩然:{1:[6],5:[55]}
};
// Where to place each of the additional paper-map locations in the reading tour.
// An ID locates a pin. Works at the same pin are read in sequence on one visit.
const after={
  李白:{3:[53,15],4:[99],7:[8,4,40,7],8:[94],9:[21]},
  杜甫:{3:[95],4:[91]},王维:{1:[2],2:[62],5:[49]},白居易:{1:[97,17],5:[33]},
  孟浩然:{2:[54],4:[93]},杜牧:{2:[58],4:[90,20]},刘禹锡:{1:[57],2:[22],5:[31]},
  王昌龄:{1:[50,35],2:[41]},李商隐:{3:[34],4:[107]},岑参:{1:[69]},
  骆宾王:{1:[1]},李绅:{2:[3]},李峤:{2:[5]},贾岛:{1:[9]},胡令能:{1:[11]},
  王之涣:{2:[12,52]},王翰:{1:[36]},高适:{1:[37]},卢纶:{1:[42]},林杰:{1:[44]},
  孟郊:{2:[48]},王建:{3:[60]},李贺:{1:[61,89]},李益:{2:[70]},王勃:{2:[92]},
  常建:{2:[98]},刘长卿:{4:[103]},温庭筠:{1:[105]},许浑:{3:[106]}
};
function connect(r){
   const stops=[],reserved=Object.values(at[r.name]||{}).flat(),unread=new Set(r.works);
   const attach=(s,ids=[])=>{
       const works=ids.map(id=>r.works.find(p=>p.id===id));
       works.push(...[...unread].filter(p=>!reserved.includes(p.id)&&s.place===p.place));
       for(const p of works)if(!unread.delete(p))throw Error('重复或错配的诗作 '+r.name+s.place);
       stops.push({...s,works});
   };
   r.stops.forEach((stop,i)=>{
       attach(stop,at[r.name]?.[i+1]);
       for(const id of after[r.name]?.[i+1]||[]){
           const {place}=r.works.find(p=>p.id===id);
           const [x,z]=locations[place];
           attach({place,x,z,literary:true,note:'诗图站 · 按诗意取景'});
       }
   });
   if(unread.size)throw Error('尚未入站 '+[...unread].map(p=>r.name+p.title));
   return {...r,stops,historyCount:r.stops.length};
}
export const journeys=routes.map(connect);
