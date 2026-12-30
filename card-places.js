import {Vector3} from 'three';
import {poems,leads,localities} from './poems.js';

const landmarks=new Map(Object.entries(leads).map(([key,[,place]])=>[place,key]));

export function cardPlaces(atlas){
    return poems.map(({id,place})=>{
        // Match the map label anchors, including the height of each built landmark.
        const site=atlas.sites[landmarks.get(place)];
        const [x,z]=site?[site.x,site.z]:localities[place];
        const y=site?site.y+site.size.y+3:atlas.ground(x,z)+7;
        return {id,place,point:new Vector3(x,y,z)};
    });
}
