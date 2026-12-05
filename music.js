import {unlockGameAudio} from './game.js?v=78';

// Original loops. Notes are MIDI pitches and each melody slot is half a beat.
const tracks={
  menu:{name:'After Hours',bpm:78,roots:[48,45,41,43],lead:[76,0,0,74,72,0,0,0],wave:'keys',beat:'0000'},
  gym:{name:'Hardwood Hustle',bpm:112,roots:[40,40,43,45],lead:[64,67,0,69,0,67,64,62],wave:'funk',beat:'1011'},
  arena:{name:'Full Court Press',bpm:128,roots:[43,46,48,41],lead:[67,0,70,72,0,75,74,70,67,0,72,75,74,72,70,0],wave:'funk',beat:'1011'},
  foundry:{name:'Final Heat',bpm:158,roots:[38,38,34,36],lead:[74,74,77,74,81,0,80,77,74,77,81,84,82,81,77,72],wave:'brass',beat:'1111'},
  course:{name:'Obstacle Run',bpm:126,roots:[43,46,41,48],lead:[67,0,70,0,73,72,0,70],wave:'pluck',beat:'1101'},
  stairs:{name:'Step Up',bpm:132,roots:[41,44,46,48],lead:[65,68,70,72,0,70,75,72],wave:'synth',beat:'1101'},
  triangle:{name:'Triple Threat',bpm:116,roots:[47,50,45,42],lead:[71,74,78,0,76,74,0,69],wave:'keys',beat:'1001',beats:3},
  square:{name:'Four Corners',bpm:122,roots:[36,39,41,38],lead:[60,0,63,65,0,63,0,58],wave:'synth',beat:'1010'},
  range:{name:'Above the Clouds',bpm:118,roots:[50,45,47,43],lead:[74,81,0,78,85,0,83,81],wave:'pluck',beat:'1010'}
};
const sampleRate=22050,tau=2*Math.PI;
function compose(ctx,track){
  const relaxed=track===tracks.menu;
  const boss=track===tracks.foundry;
  const beat=60/track.bpm,meter=track.beats||4;
  const length=Math.round(8*meter*beat*sampleRate);
  const buffer=ctx.createBuffer(2,length,sampleRate);
  const left=buffer.getChannelData(0),right=buffer.getChannelData(1);
  let seed=809;
  const noise=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/2147483648-1};
  function mix(at,duration,volume,pan,voice){
    const start=Math.round(at*sampleRate);
    for(let i=0,n=Math.round(duration*sampleRate);i<n;i++){
      const t=i/sampleRate;
      const edge=Math.min(1,t/.008,(n-i)/(.018*sampleRate));
      const sample=voice(t)*volume*edge,k=(start+i)%length;
      left[k]+=sample*(1-pan);right[k]+=sample*(1+pan);
    }
  }
  function note(at,pitch,duration,volume,pan,voice){
    const hz=440*2**((pitch-69)/12);
    mix(at,duration,volume,pan,t=>{
      const p=tau*hz*t,s=Math.sin(p),decay=Math.exp(-t/duration*2.3);
      if(voice==='strings'){
        const swell=Math.min(1,t/.12)*Math.exp(-t/duration*1.1);
        return (s+.34*Math.sin(2*p)+.17*Math.sin(3*p)+.2*Math.sin(p*1.003))*swell;
      }
      if(voice==='brass')return Math.tanh(1.6*(s+.5*Math.sin(2*p)+.25*Math.sin(3*p)))*Math.min(1,t/.018)*decay;
      if(voice==='synth')return (s+.32*Math.sin(2*p)+.19*Math.sin(3*p))*decay;
      if(voice==='funk')return (s+.33*Math.sin(p*2)*Math.exp(-14*t))*decay;
      if(voice==='pluck')return (s+.26*Math.sin(p*3))*Math.exp(-8*t);
      return (s+.23*Math.sin(p*2+.3*Math.sin(3*p)))*decay;
    });
  }
  for(let bar=0;bar<8;bar++){
    const root=track.roots[bar%4],start=bar*meter*beat;
    const intervals=relaxed
      ? [[0,4,7,11],[0,3,7,10],[0,4,7,11],[0,4,7,9]][bar%4]
      : track===tracks.range?[0,4,7,11]:[0,3,7];
    for(const [i,interval] of intervals.entries()){
      note(start+(relaxed?i*beat*.18:0),root+12+interval,meter*beat*.94,
        relaxed?.047:.038,(i-1.5)*.17,relaxed?'keys':'strings');
    }
    if(!relaxed&&bar%2===0){
      note(start,root-12,beat*1.35,.15,0,'strings');
      mix(start,.66,.13,0,t=>(.28*noise()+Math.sin(tau*(50*t+1.1*(1-Math.exp(-18*t)))))*Math.exp(-9*t));
    }
    for(let step=0;step<meter*2;step++){
      const at=start+step*beat/2,beatIndex=step>>1;
      if(step%2===0){
        if(!relaxed||beatIndex===0||beatIndex===2)
          note(at,root+(beatIndex===meter-1?7:0),beat*(relaxed?1.4:.72),relaxed?.055:.125,0,'funk');
        if(track.beat[beatIndex]==='1')mix(at,.2,.2,0,t=>Math.sin(tau*(45*t+1.7*(1-Math.exp(-32*t))))*Math.exp(-22*t));
        if(!relaxed&&(beatIndex===1||beatIndex===3))mix(at,.19,.11,-.08,t=>(noise()+.32*Math.sin(tau*174*t))*Math.exp(-20*t));
      }
      if(!relaxed){
        mix(at,.062,step%2?.032:.017,.38,t=>noise()*Math.exp(-57*t));
        if(step%2)note(at,root+12+(beatIndex%2?7:0),beat*.31,.062,-.22,'strings');
      }
      if(boss){
        const low=root-12+(step%4===3?7:0);
        note(at+beat*.25,low,beat*.22,.14,0,'brass');
        if(beatIndex===3)mix(at+beat*.25,.066,.085,.18,t=>noise()*Math.exp(-43*t));
      }
      const melody=track.lead[((boss||track===tracks.arena?bar*meter*2:0)+step+(bar>=4?2:0))%track.lead.length];
      if(melody){
        const pitch=melody+(relaxed?0:bar%4===3?-2:0);
        note(at,pitch,beat*(relaxed?1.6:.84),relaxed?.055:.10,-.13,track.wave);
        if(boss&&step%2===0)note(at,pitch-12,beat*.61,.08,.19,'brass');
        note(at+beat*.75,pitch,beat*.8,.028,.38,track.wave);
      }
    }
  }
  return buffer;
}

let enabled=true;
try{enabled=localStorage.getItem('courtside-music')!=='off'}catch{}
let context,master,current,scene={stage:'gym',phase:'intro'};
const buffers=new Map();
const buttons=[...document.querySelectorAll('[data-music-toggle]')];
function updateButtons(){
  for(const button of buttons){
    button.textContent=enabled?'Music on':'Music off';
    button.setAttribute('aria-pressed',String(enabled));
  }
}
function playScene(){
  if(!context||context.state!=='running')return;
  const key=['playing','paused','cinematic'].includes(scene.phase)?scene.stage:'menu';
  const now=context.currentTime;
  master.gain.setTargetAtTime(!enabled||document.hidden?0:scene.phase==='paused'?.045:key==='menu'?.22:.29,now,.085);
  if(!enabled||document.hidden||current?.key===key)return;
  const track=tracks[key];
  if(!buffers.has(key))buffers.set(key,compose(context,track));
  const source=context.createBufferSource(),gain=context.createGain();
  source.buffer=buffers.get(key);
  source.loop=true;
  gain.gain.setValueAtTime(0,now);
  gain.gain.linearRampToValueAtTime(1,now+.48);
  source.connect(gain).connect(master);
  source.onended=()=>{source.disconnect();gain.disconnect()};
  source.start();
  if(current){
    current.gain.gain.cancelScheduledValues(now);
    current.gain.gain.setValueAtTime(Math.min(1,(now-current.startedAt)/.48),now);
    current.gain.gain.linearRampToValueAtTime(0,now+.48);
    current.source.stop(now+.5);
  }
  current={key,source,gain,startedAt:now};
  document.body.dataset.musicTrack=key;
}
function unlock(){
  try{context=unlockGameAudio()}catch{return}
  if(!context)return;
  if(!master){
    master=context.createGain();
    master.gain.value=0;
    master.connect(context.destination);
    context.addEventListener('statechange',playScene);
  }
  playScene();
}
for(const button of buttons)button.addEventListener('click',()=>{
  enabled=!enabled;
  try{localStorage.setItem('courtside-music',enabled?'on':'off')}catch{}
  updateButtons();
  if(enabled)unlock();else playScene();
});
const gesture=event=>{
  if(!event.isTrusted)return;
  if(context?.state!=='running')unlock();
};
document.addEventListener('pointerup',gesture,true);
document.addEventListener('touchend',gesture,true);
document.addEventListener('click',gesture,true);
document.addEventListener('keydown',gesture,true);
document.addEventListener('visibilitychange',playScene);
window.addEventListener('court-music',({detail})=>{
  scene=detail;
  playScene();
});
updateButtons();
