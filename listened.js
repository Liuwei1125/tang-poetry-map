import {poems} from './poems.js';

// One key per poem so two open maps can earn different cards concurrently.
const prefix='tang4954.card.v1.';
const cards=new Map();
const changed=()=>window.dispatchEvent(new CustomEvent('poem-cards-changed'));
export const hasCard=id=>cards.has(Number(id));
export const cardIds=()=>[...cards.keys()].sort((a,b)=>cards.get(b)-cards.get(a));
export const canSave=()=>persistent;

let storage,persistent=false;
function load(name){
    try{
        const area=window[name];
        for(const {id} of poems){
            const time=Number(area.getItem(prefix+id));
            if(Number.isSafeInteger(time)&&time>0)cards.set(id,time);
        }
        const probe=prefix+'test';
        area.setItem(probe,'1');
        area.removeItem(probe);
        return area;
    }catch{return null}
}
storage=load('localStorage');
persistent=!!storage;
if(!storage)storage=load('sessionStorage');
window.addEventListener('storage',e=>{
    if(!storage||e.storageArea!==storage)return;
    if(e.key===null)cards.clear();
    else{
        if(!e.key.startsWith(prefix))return;
        const id=Number(e.key.slice(prefix.length)),time=Number(e.newValue);
        if(!poems[id-1])return;
        if(Number.isSafeInteger(time)&&time>0)cards.set(id,time);
        else cards.delete(id);
    }
    changed();
});
export function earn(id){
    if(cards.has(id))return;
    const time=Math.max(Date.now(),...Array.from(cards.values(),t=>t+1));
    try{
        const saved=Number(storage?.getItem(prefix+id));
        if(Number.isSafeInteger(saved)&&saved>0){
            cards.set(id,saved);changed();return;
        }
        storage?.setItem(prefix+id,String(time));
    }catch{
        storage=persistent?load('sessionStorage'):null;
        persistent=false;
        try{storage?.setItem(prefix+id,String(time))}catch{storage=null}
    }
    cards.set(id,time);
    changed();
    window.dispatchEvent(new CustomEvent('poem-earned',{detail:{id}}));
}
