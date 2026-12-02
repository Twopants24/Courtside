export const defaultHealth = 100;

export const characters = Object.freeze({
  allrounder: {name:'All-Rounder', move:7.5, throwScale:1, dodge:2.2, look:0},
  sprinter: {name:'Sprinter', move:9, throwScale:.90, dodge:2.5, look:1},
  powerhouse: {name:'Powerhouse', move:6.5, throwScale:1.22, dodge:2.7, maxHealth:130, look:2},
  acrobat: {name:'Acrobat', move:7.8, throwScale:.94, dodge:1.55, maxHealth:65, look:3},
  support: {name:'Support', move:6.2, throwScale:.80, dodge:3.1, look:4},
  legend: {name:'Courtside Legend', move:11, throwScale:1.5, dodge:1, maxHealth:160, look:0}
});

export const supportAura = Object.freeze({start:1.8,max:5,growth:.32,move:1.15,throwScale:1.1,healPerSecond:6});

export const characterId = (value,allowLegend=false) => typeof value==='string' && Object.hasOwn(characters,value) && (allowLegend||value!=='legend') ? value : 'allrounder';

export function characterPicker(id) {
  const label=document.createElement('label');
  label.className='stage-picker character-picker';
  const solo=id==='soloCharacter';
  label.innerHTML=`CHARACTER<select id="${id}">${Object.entries(characters).filter(([key])=>solo||key!=='legend').map(([key, stats]) =>
    `<option value="${key}" ${key==='legend'?'disabled':''}>${stats.name}${key==='legend'?' · Finish Career to unlock':''}</option>`).join('')}</select><small aria-live="polite"></small>`;
  const select=label.querySelector('select'), details=label.querySelector('small');
  const update=()=>{
    const stats=characters[characterId(select.value,solo&&!select.selectedOptions[0]?.disabled)];
    const aura=select.value==='support'?' · Aura: +15% move, +10% throw speed for nearby teammates, +'+supportAura.healPerSecond+' HP/s in Health Mode':'';
    details.textContent=`Move ${stats.move} · Max throw ${(31*stats.throwScale).toFixed(1)} · Dodge ${stats.dodge}s cooldown · ${stats.maxHealth??defaultHealth} HP in Health Mode${aura}`;
  };
  select.addEventListener('change',update);
  update();
  return {label,select,update};
}
