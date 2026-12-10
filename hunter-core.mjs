import {uniqueGroup,canPlanItem} from './custom-core.mjs?v=20261210-custom-visibility';
export const HUNTER_SLOTS=['Head','Neck','Shoulder','Back','Chest','Wrist','Hands','Waist','Legs','Feet','Finger1','Finger2','Trinket1','Trinket2','Weapon','Off Hand','Ranged'];
export const hunterSettings={target:'raid',hitTalent:0,trapTalent:0,external:0,customCap:8};
export const slotType=s=>s.replace(/[12]$/,'');
export const round=n=>Math.round(n*1000)/1000;
export const emptyHunter=()=>Object.fromEntries(HUNTER_SLOTS.map(s=>[s,0]));
export function hunterFits(h,slot){return h&&(h.slot===slotType(slot)||(slot==='Off Hand'&&h.slot==='Weapon'&&!h.twoHand&&!h.mainOnly));}
export function validateHunter(loadout,db,hd){const errors=[],ids=new Set(),groups=new Set();
 for(const slot of HUNTER_SLOTS){const id=loadout[slot];if(!id)continue;const i=db.items[id],h=hd.items[id];
  if(!i||!h){errors.push('装备不在当前资料中');continue;}if(!hunterFits(h,slot))errors.push(`${i.name} 不能放入此装备栏`);
  if(!canPlanItem(i))errors.push(`${i.name} 的阶段或来源待核实；手动模拟前请通过“添加装备”加入个人候选`);
  if(ids.has(id))errors.push(`${i.name} 重复选择；双戒／双饰品采用不同物品 ID`);ids.add(id);
  if(i.classes?.length&&!i.classes.includes('hunter'))errors.push(`${i.name} 有其他职业限制`);
  if(i.uniqueEquipped){if(groups.has(uniqueGroup(i.uniqueEquipped)))errors.push('唯一装备冲突：'+i.uniqueEquipped);groups.add(uniqueGroup(i.uniqueEquipped));}
 }
 if(hd.items[loadout.Weapon]?.twoHand&&loadout['Off Hand'])errors.push('双手武器不能搭配副手');return errors;
}
export function equipHunter(current,slot,id,db,hd){if(!HUNTER_SLOTS.includes(slot))return {next:current,errors:['未知部位']};const next={...current,[slot]:id};if(slot==='Weapon'&&hd.items[id]?.twoHand)next['Off Hand']=0;if(slot==='Off Hand'&&id&&hd.items[next.Weapon]?.twoHand)next.Weapon=0;const errors=validateHunter(next,db,hd);return {next:errors.length?current:next,errors};}
export function cleanHunter(raw,db,hd){let result=emptyHunter();for(const s of HUNTER_SLOTS){const id=Number(raw?.[s]);if(id&&!validateHunter({...result,[s]:id},db,hd).length)result[s]=id;}return result;}
export function hunterTotal(loadout,hd){const stats={},active=[],ids=new Set(Object.values(loadout).filter(Boolean));const add=pairs=>{for(const [key,value] of pairs)if(key!=='Weapon DPS')stats[key]=round((stats[key]||0)+value)};
 for(const slot of HUNTER_SLOTS)add(Object.entries(hd.items[loadout[slot]]?.stats||{}));
 for(const set of hd.sets){const count=set.items.filter(id=>ids.has(id)).length;for(const [n,text,bonus] of set.bonuses)if(count>=n){active.push({key:set.id+':'+n+':'+text,setId:set.id,name:set.name,count,threshold:n,description:text});add(bonus||[]);}}
 return {stats,active};
}
export function hunterHit(loadout,settings,hd){const {stats,active}=hunterTotal(loadout,hd),clamp=(n,max)=>Math.min(max,Math.max(0,Number(n)||0));const cap=settings.target==='player'?5:settings.target==='custom'?clamp(settings.customCap,30):8;
 const talent=clamp(settings.hitTalent,3),external=clamp(settings.external,30),gear=(stats.Hit||0)+(stats['Ranged Hit']||0),hit=round(gear+talent+external);
 return {stats,active,cap,gear:round(gear),talent,external,hit,gap:round(Math.max(0,cap-hit)),over:round(Math.max(0,hit-cap)),melee:round((stats.Hit||0)+(stats['Melee Hit']||0)+talent+external),whiteCap:settings.target==='player'?24:settings.target==='raid'?27:null};
}
export function hunterDefault(spec,mode,db,hd){let result=emptyHunter();for(const s of HUNTER_SLOTS){if(s==='Off Hand'&&hd.items[result.Weapon]?.twoHand)continue;const entries=db.rankings[spec][mode][slotType(s)]||[];result[s]=entries.find(e=>!db.items[e.id].future&&!db.items[e.id].sourcePending&&!validateHunter({...result,[s]:e.id},db,hd).length)?.id||0;}return result;}
export function hunterReplacements(loadout,settings,spec,mode,db,hd){const before=hunterHit(loadout,settings,hd),moves=[],results=[],seen=new Set();
 function check(changes){const next={...loadout,...changes};if(validateHunter(next,db,hd).length)return;const r=hunterHit(next,settings,hd);if(before.gap?r.gap>=before.gap:r.gap||r.over>=before.over)return;const k=JSON.stringify(changes);if(seen.has(k))return;seen.add(k);const lost=before.active.filter(b=>!r.active.some(a=>a.key===b.key)).map(b=>b.name+' '+b.threshold+'件');results.push({changes,next,result:r,lost});}
 const hitSetIds=new Set(hd.sets.filter(s=>s.bonuses.some(b=>(b[2]||[]).some(([k])=>k==='Hit'))).flatMap(s=>s.items));
 for(const s of HUNTER_SLOTS){if(s==='Off Hand'&&hd.items[loadout.Weapon]?.twoHand)continue;const ids=(db.rankings[spec][mode][slotType(s)]||[]).map(e=>e.id);for(const id of ids){if(id===loadout[s])continue;const h=hd.items[id];if(!hunterFits(h,s)||h.twoHand&&loadout['Off Hand'])continue;const diff=(h.stats.Hit||0)+(h.stats['Ranged Hit']||0)-(hd.items[loadout[s]]?.stats.Hit||0)-(hd.items[loadout[s]]?.stats['Ranged Hit']||0);if(!diff&&!hitSetIds.has(id)&&!hitSetIds.has(loadout[s]))continue;const move={[s]:id};moves.push(move);check(move);}}
 for(let a=0;a<moves.length;a++)for(let b=a+1;b<moves.length;b++)if(Object.keys(moves[a])[0]!==Object.keys(moves[b])[0])check({...moves[a],...moves[b]});
 return results.sort((a,b)=>a.result.gap-b.result.gap||Object.keys(a.changes).length-Object.keys(b.changes).length||a.lost.length-b.lost.length||a.result.over-b.result.over).slice(0,8);
}
