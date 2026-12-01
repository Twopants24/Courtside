export const characters = Object.freeze({
  allrounder: {name:'All-Rounder', move:7.5, throwScale:1, dodge:2.2, look:0},
  sprinter: {name:'Sprinter', move:9, throwScale:.90, dodge:2.5, look:1},
  powerhouse: {name:'Powerhouse', move:6.5, throwScale:1.22, dodge:2.7, look:2},
  acrobat: {name:'Acrobat', move:7.8, throwScale:.94, dodge:1.55, look:3}
});

export const characterId = value => typeof value==='string' && Object.hasOwn(characters,value) ? value : 'allrounder';

export function characterPicker(id) {
  const label=document.createElement('label');
  label.className='stage-picker character-picker';
  label.innerHTML=`CHARACTER<select id="${id}">${Object.entries(characters).map(([key, stats]) =>
    `<option value="${key}">${stats.name}</option>`).join('')}</select><small aria-live="polite"></small>`;
  const select=label.querySelector('select'), details=label.querySelector('small');
  const update=()=>{
    const stats=characters[characterId(select.value)];
    details.textContent=`Move ${stats.move} · Max throw ${(31*stats.throwScale).toFixed(1)} · Dodge ${stats.dodge}s cooldown`;
  };
  select.addEventListener('change',update);
  update();
  return {label,select,update};
}
