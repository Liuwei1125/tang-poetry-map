import early from './verse1.js';
import middle from './verse2.js';
import late from './verse3.js';

export const poems=[...early,...middle,...late].map(([id,grade,title,author,body,place,note])=>{
    const spans=body.match(/[^。？！]+[。？！]?/g);
    // Keep short questions and answers together, without changing any punctuation.
    const lines=[];
    for(const s of spans){
        if(lines.length&&lines.at(-1).length+s.length<=16&&lines.at(-1).length<10)lines[lines.length-1]+=s;
        else lines.push(s);
    }
    return {id,grade,title,author,place,body,note,lines,seconds:Math.max(12,lines.length*4.7)};
});
export const leads={changan:[64,'长安'],luoyang:[76,'洛阳'],chengdu:[18,'成都'],baidi:[23,'白帝城'],wuhan:[84,'黄鹤楼'],lushan:[13,'庐山'],yangzhou:[101,'扬州'],suzhou:[46,'姑苏'],hangzhou:[87,'杭州'],jinling:[81,'金陵'],yueyang:[22,'岳阳楼'],liangzhou:[36,'凉州'],yongji:[12,'鹳雀楼'],taishan:[80,'泰山'],guilin:[82,'桂林'],dunhuang:[62,'阳关']};
export const localities={
金华:[1590,1094],华山:[916,725],商丘:[1261,705],宣城:[1512,957],渝州:[706,1100],襄阳:[1068,909],桃花潭:[1463,998],幽州:[1264,281],开封:[1177,682],永州:[1066,1358],新洲:[1260,976],绍兴:[1646,1006],阴山草原:[1010,195],岳麓山:[1116,1214],天门山:[1419,946],洞庭湖:[1108,1117],洪江:[953,1299],池州:[1438,993],滁州:[1453,843],钱塘江:[1617,1021],终南山:[827,754],玉阳山:[1030,630],阴山:[780,177],敬亭山:[1498,945],镇江:[1555,883],绥德:[921,469],建州:[1517,1253],湖州:[1597,954],越州:[1641,1000],青海湖:[327,469],玉门关:[10,196],建德江:[1560,1051],汾阳:[986,502],光州:[1282,881],潞州:[1099,585],渭城:[754,661],北固山:[1567,872],峨眉山:[452,1107],长沙:[1156,1201],凤翔:[750,707],西受降城:[702,227],梓州:[621,970],朗州:[1058,1138],安西都护府:[-236,123],东皋:[923,613],萧关:[706,599],荆门山:[1070,1042],雁门关:[1052,350],赤壁:[1208,1097],鄜州:[867,583],蜀州:[508,1045],岳阳:[1190,1102],石壕村:[1003,664],破山寺:[1618,854],邓州:[1063,848],秦州:[645,664],蓝关:[877,733],商山:[929,769],咸阳:[761,643],中原:[1117,646],轮台:[-208,205]
};
