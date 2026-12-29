// Strongest paired hoof contacts and submerged oar sweeps, seconds in each loop.
// The horse trots in diagonal pairs. One half-turn advances to the other pair.
const contacts={
    horse:{length:6.67,hits:[.28,.72,1.20,1.70,2.22,2.74,3.22,3.72,4.23,4.74,5.20,5.68,6.20]},
    boat:{length:6.054,hits:[.34,1.88,3.28,4.88]}
};
export function gestureTime(mode,elapsed){
    const {length,hits}=contacts[mode];
    const lap=Math.floor(elapsed/length),t=elapsed-lap*length;
    let i=0;
    while(i<hits.length&&hits[i]<=t)i++;
    const a=i?hits[i-1]:hits.at(-1)-length;
    const b=i<hits.length?hits[i]:hits[0]+length;
    const phase=Math.PI*(lap*hits.length+i+(t-a)/(b-a));
    // skiff seed 1, sampan's yaw is sin(2.55*t + seed), hoof swing is sin(8.833*t).
    return mode==='boat'?(phase-1)/2.55:phase/8.833;
}
