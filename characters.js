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

export const maxUpgradeLevel=3;
export function normalizeUpgradeLevels(levels){
  return Object.fromEntries(['move','throwScale','dodge','maxHealth'].map(id=>{
    const level=levels?.[id];
    return [id,Number.isInteger(level)?Math.max(0,Math.min(maxUpgradeLevel,level)):0];
  }));
}
export function upgradedStats(character,levels){
  const base=characters[characterId(character,true)];
  const upgrade=normalizeUpgradeLevels(levels);
  return {...base,
    move:base.move*(1+.05*upgrade.move),
    throwScale:base.throwScale*(1+.05*upgrade.throwScale),
    dodge:base.dodge*(1-.06*upgrade.dodge),
    maxHealth:(base.maxHealth??defaultHealth)+10*upgrade.maxHealth,
  };
}

export function characterPicker(id,getLevels=()=>null) {
  const label=document.createElement('label');
  label.className='stage-picker character-picker';
  label.innerHTML=`CHARACTER<select id="${id}">${Object.entries(characters).map(([key, stats]) =>
    `<option value="${key}" ${key==='legend'?'disabled':''}>${stats.name}${key==='legend'?' · Finish Career to unlock':''}</option>`).join('')}</select><small aria-live="polite"></small>`;
  const select=label.querySelector('select'), details=label.querySelector('small');
  const update=()=>{
    const stats=upgradedStats(characterId(select.value,!select.selectedOptions[0]?.disabled),getLevels());
    const aura=select.value==='support'?' · Aura: +15% move, +10% throw speed for nearby teammates, +'+supportAura.healPerSecond+' HP/s in Health Mode':'';
    details.textContent=`Move ${Number(stats.move.toFixed(2))} · Max throw ${(31*stats.throwScale).toFixed(1)} · Dodge ${Number(stats.dodge.toFixed(2))}s cooldown · ${stats.maxHealth??defaultHealth} HP in Health Mode${aura}`;
  };
  select.addEventListener('change',update);
  update();
  return {label,select,update};
}
