import {uniqueGroup,canPlanItem} from './custom-core.mjs?v=20261210-custom-visibility';
// All hit quantities are percentage points, never rating or probabilities.
export const SLOTS = ['Head','Neck','Shoulder','Back','Chest','Wrist','Hands','Waist','Legs','Feet','Finger1','Finger2','Trinket1','Trinket2','Weapon','Off Hand','Relic'];
export const slotType = slot => slot.replace(/[12]$/, '');
export const round = n => Math.round((n + Number.EPSILON) * 1000) / 1000;
export const bounded = (n, max=30) => Number.isFinite(Number(n)) ? Math.min(max, Math.max(0, Number(n))) : 0;
export function capFor(purpose, target) {
  if(purpose === 'healing') return 0;
  return (purpose === 'melee' ? {player:5,level60:5,level61:5.2,level62:5.4,raid:8} : {player:4,level60:4,level61:5,level62:6,raid:17})[target] ?? 0;
}
export function validate(loadout, db, hd) {
  const errors=[], seen=new Set(), groups=new Set();
  for(const slot of SLOTS) {
    const id=loadout[slot]; if(!id) continue;
    const i=db.items[id], h=hd.items[id];
    if(!i||!h) {errors.push(`${slot} 的装备不在当前资料中`);continue;}
    if(!canPlanItem(i)) errors.push(`${i.name} 的阶段或获取来源待核实；如需手动模拟，请先通过“添加装备”加入个人候选`);
    if(h.slot!==slotType(slot)) errors.push(`${i.name} 不能放入这个部位`);
    // Conservative: same-ID pairs are not proposed, including items with no unique flag.
    if(seen.has(id)) errors.push(`${i.name} 被重复选择；本工具采用不同物品 ID 的双戒／双饰品方案`);
    seen.add(id);
    if(i.uniqueEquipped) {
      if(groups.has(uniqueGroup(i.uniqueEquipped))) errors.push(`唯一装备冲突：${i.uniqueEquipped}`);
      groups.add(uniqueGroup(i.uniqueEquipped));
    }
  }
  if(hd.items[loadout.Weapon]?.twoHand && loadout['Off Hand']) errors.push('双手武器与副手不能同时装备');
  return errors;
}
export function total(loadout, hd) {
  const stats={}, active=[];
  const add = pairs => { for(const [raw,n,scope] of pairs) {
    const key=raw==='Critical Strike'&&scope ? (scope==='spells'?'Spell Critical Strike':['physical','melee'].includes(scope)?'Physical Critical Strike':raw) : raw;
    stats[key]=round((stats[key]||0)+n);
  } };
  for(const slot of SLOTS) add(Object.entries(hd.items[loadout[slot]]?.stats || {}));
  const equipped = new Set(Object.values(loadout).filter(Boolean));
  for(const set of hd.sets) {
    const count=set.items.filter(id=>equipped.has(id)).length;
    for(const [threshold,description,bonus] of set.bonuses) if(count>=threshold) {
      active.push({key:`${set.id}:${threshold}:${description}`, setId:set.id, name:set.name, count, threshold, description});
      add(bonus || []);
    }
  }
  return {stats, active};
}
export function evaluate(loadout, settings, db, hd) {
  const result=total(loadout,hd), errors=validate(loadout,db,hd);
  const warnings=[],choiceGroups=new Map();
  for(const id of Object.values(loadout).filter(Boolean)){
    const item=db.items[id];if(!item)continue;
    if(item.localAdded&&(item.future||item.sourcePending))warnings.push(`${item.name} 为手动添加的模拟装备，阶段或获取来源仍待核实。`);
    if(item.incompleteStats)warnings.push(`${item.name} 为随机后缀模板，未计入实际后缀属性。`);
    if(item.questChoiceGroup){const group=choiceGroups.get(item.questChoiceGroup)||[];group.push(item.name);choiceGroups.set(item.questChoiceGroup,group);}
  }
  for(const group of choiceGroups.values())if(group.length>1)warnings.push(`${group.join('、')} 属于同一任务的任选奖励；请确认已拥有或另取渠道，不能默认都能获得。`);
  const healing=settings.purpose==='healing';
  const cap=healing?0:settings.target==='custom'?bounded(settings.customCap):capFor(settings.purpose,settings.target);
  const talent=healing?0:bounded(settings.talent,2)*2;
  const external=healing?0:bounded(settings.external);
  const gear=(result.stats.Hit||0)+(settings.purpose==='spell'?(result.stats['Spell Hit']||0):settings.purpose==='melee'?(result.stats['Melee Hit']||0):0);
  const hit=round(gear+talent+external);
  const effective=healing?0:hit;
  return {...result,errors,warnings,cap,talent,external,gear,hit,effective,need:round(Math.max(0,cap-talent-external)),gap:round(Math.max(0,cap-effective)),over:round(Math.max(0,effective-cap)),valid:!errors.length,healing};
}
export function delta(before, after) {
  return Object.fromEntries([...new Set([...Object.keys(before),...Object.keys(after)])].map(k=>[k,round((after[k]||0)-(before[k]||0))]).filter(([,n])=>n));
}
export function applyChanges(loadout, changes, hd) {
  const next={...loadout,...changes};
  if(changes.Weapon && hd.items[changes.Weapon]?.twoHand) next['Off Hand']=0;
  return next;
}
export function makeDefault(spec,mode,db,hd) {
  const result=Object.fromEntries(SLOTS.map(s=>[s,0]));
  for(const s of SLOTS) {
    if(s==='Off Hand'&&hd.items[result.Weapon]?.twoHand) continue;
    const choices=db.rankings[spec][mode][slotType(s)]||[];
    result[s]=choices.find(e=>!db.items[e.id].future&&!db.items[e.id].sourcePending&&!db.items[e.id].incompleteStats&&!validate({...result,[s]:e.id},db,hd).length)?.id||0;
  }
  return result;
}
export function candidates(slot,spec,db,hd) {
  const type=slotType(slot);
  const own=new Set(['pve','pvp'].flatMap(mode=>(db.rankings[spec][mode][type]||[]).map(e=>e.id)));
  const setItems=new Set(hd.sets.flatMap(s=>s.items));
  return [...own,...Object.entries(hd.items).filter(([id,h])=>!db.items[id].future && !db.items[id].sourcePending && h.slot===type && (h.stats.Hit>0||setItems.has(+id)) && !own.has(+id)).map(([id])=>+id)];
}
export function recommend(loadout,settings,spec,db,hd,limit=6) {
  const base=evaluate(loadout,settings,db,hd);
  if(!base.valid||base.healing) return [];
  const moves=[], results=[], seen=new Set();
  const hitSetItems=new Set(hd.sets.filter(s=>s.bonuses.some(b=>(b[2]||[]).some(([stat])=>stat==='Hit'))).flatMap(s=>s.items));
  const addResult=(changes,next,ev) => {
    const keys=Object.keys(changes), count=keys.length;
    if(!ev.valid) return;
    if(base.gap>0 ? ev.gap>=base.gap : ev.gap>0||ev.over>=base.over) return;
    const key=SLOTS.map(s=>next[s]||0).join(','); if(seen.has(key)) return;seen.add(key);
    const setLoss=base.active.filter(b=>!ev.active.some(a=>a.key===b.key)).length;
    results.push({changes,next,ev,count,setLoss,delta:delta(base.stats,ev.stats)});
  };
  for(const slot of SLOTS) {
    if(settings.locks?.includes(slot))continue;
    if(slot==='Off Hand'&&hd.items[loadout.Weapon]?.twoHand)continue;
    for(const id of candidates(slot,spec,db,hd)) {
      if(db.items[id].incompleteStats)continue;
      if(id===loadout[slot])continue;
      // Keep weapon/off-hand bundle changes explicit; a locked off-hand cannot be removed.
      if(slot==='Weapon'&&loadout['Off Hand']&&hd.items[id]?.twoHand)continue;
      const dh=(hd.items[id].stats.Hit||0)-(hd.items[loadout[slot]]?.stats.Hit||0);
      if(!dh&&!hitSetItems.has(id)&&!hitSetItems.has(loadout[slot]))continue;
      const move={slot,id,dh};moves.push(move);
      const next={...loadout,[slot]:id};addResult({[slot]:id},next,evaluate(next,settings,db,hd));
    }
  }
  for(let a=0;a<moves.length;a++)for(let b=a+1;b<moves.length;b++) {
    const x=moves[a],y=moves[b];if(x.slot===y.slot)continue;
    const changes={[x.slot]:x.id,[y.slot]:y.id},next={...loadout,...changes};
    addResult(changes,next,evaluate(next,settings,db,hd));
  }
  return results.sort((a,b)=>a.ev.gap-b.ev.gap||a.count-b.count||a.setLoss-b.setLoss||a.ev.over-b.ev.over).slice(0,limit);
}
