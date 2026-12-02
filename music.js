// Original loops. Notes are MIDI pitches and each melody slot is half a beat.
const tracks={
  menu:{name:'Tip-Off',bpm:98,roots:[45,41,48,43],lead:[69,0,72,76,0,74,72,0],wave:'keys',beat:'1010'},
  gym:{name:'Hardwood Hustle',bpm:112,roots:[40,40,43,45],lead:[64,67,0,69,0,67,64,62],wave:'funk',beat:'1011'},
  arena:{name:'Under the Lights',bpm:138,roots:[42,38,45,40],lead:[78,0,81,78,85,0,83,81],wave:'synth',beat:'1111'},
  course:{name:'Obstacle Run',bpm:126,roots:[43,46,41,48],lead:[67,0,70,0,73,72,0,70],wave:'pluck',beat:'1101'},
  triangle:{name:'Triple Threat',bpm:116,roots:[47,50,45,42],lead:[71,74,78,0,76,74,0,69],wave:'keys',beat:'1001',beats:3},
  square:{name:'Four Corners',bpm:122,roots:[36,39,41,38],lead:[60,0,63,65,0,63,0,58],wave:'synth',beat:'1010'},
  range:{name:'Above the Clouds',bpm:92,roots:[50,45,47,43],lead:[74,81,0,78,85,0,83,81],wave:'pluck',beat:'1000'}
};
const sampleRate=22050,tau=2*Math.PI;
function compose(ctx,track){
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
      if(voice==='synth')return (s+.32*Math.sin(2*p)+.19*Math.sin(3*p))*decay;
      if(voice==='funk')return (s+.33*Math.sin(p*2)*Math.exp(-14*t))*decay;
      if(voice==='pluck')return (s+.26*Math.sin(p*3))*Math.exp(-8*t);
      return (s+.23*Math.sin(p*2+.3*Math.sin(3*p)))*decay;
    });
  }
  for(let bar=0;bar<8;bar++){
    const root=track.roots[bar%4],start=bar*meter*beat;
    const intervals=track===tracks.range||track===tracks.gym?[0,4,7]:[0,3,7];
    for(const interval of intervals)note(start,root+12+interval,meter*beat*.97,.037,(interval-3)*.06,'keys');
    for(let step=0;step<meter*2;step++){
      const at=start+step*beat/2,beatIndex=step>>1;
      if(step%2===0){
        note(at,root+(beatIndex===meter-1?7:0),beat*.76,.115,0,'funk');
        if(track.beat[beatIndex]==='1')mix(at,.2,.2,0,t=>Math.sin(tau*(45*t+1.7*(1-Math.exp(-32*t))))*Math.exp(-22*t));
        if(beatIndex===1||beatIndex===3)mix(at,.14,.08,-.08,t=>(noise()+.24*Math.sin(tau*174*t))*Math.exp(-25*t));
      }
      mix(at,.062,step%2?.027:.016,.38,t=>noise()*Math.exp(-57*t));
      const melody=track.lead[(step+(bar>=4?2:0))%track.lead.length];
      if(melody){
        const pitch=melody+(bar%4===3?-2:0);
        note(at,pitch,beat*.84,.10,-.13,track.wave);
        note(at+beat*.75,pitch,beat*.8,.028,.38,track.wave);
      }
    }
  }
  return buffer;
}

let enabled=true;
try{enabled=localStorage.getItem('courtside-music')!=='off'}catch{}
let context,master,current,request=0,scene={stage:'gym',phase:'intro'};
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
  const key=scene.phase==='playing'||scene.phase==='paused'?scene.stage:'menu';
  const now=context.currentTime;
  master.gain.setTargetAtTime(!enabled||document.hidden?0:scene.phase==='paused'?.045:.24,now,.085);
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
  if(!enabled)return;
  const Audio=window.AudioContext||window.webkitAudioContext;
  if(!Audio)return;
  context??=new Audio();
  if(!master){
    master=context.createGain();
    master.gain.value=0;
    master.connect(context.destination);
    context.addEventListener('statechange',playScene);
  }
  const next=++request;
  context.resume().then(()=>{if(next===request)playScene()}).catch(()=>{});
}
for(const button of buttons)button.addEventListener('click',()=>{
  enabled=!enabled;
  try{localStorage.setItem('courtside-music',enabled?'on':'off')}catch{}
  updateButtons();
  if(enabled)unlock();else playScene();
});
const gesture=event=>{
  if(!event.isTrusted||event.target.closest?.('[data-music-toggle]'))return;
  if(context?.state!=='running')unlock();
};
document.addEventListener('click',gesture,true);
document.addEventListener('keydown',gesture,true);
document.addEventListener('visibilitychange',playScene);
window.addEventListener('court-music',({detail})=>{
  scene=detail;
  playScene();
});
updateButtons();
