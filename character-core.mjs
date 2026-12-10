import {SLOTS,slotType,applyChanges,validate} from './hit-core.mjs?v=20261210-custom-visibility';
import {canPlanItem} from './custom-core.mjs?v=20261210-custom-visibility';

export const emptyLoadout=()=>Object.fromEntries(SLOTS.map(s=>[s,0]));
// Stored/imported values are never allowed to introduce new items or slots.
export function cleanLoadout(raw,db,hd){
 const next=emptyLoadout();
 for(const slot of SLOTS){
  const id=Number(raw?.[slot])||0;
  if(id&&!validate({...next,[slot]:id},db,hd).length)next[slot]=id;
 }
 return next;
}
export function equipItem(current,slot,id,db,hd){
 if(!SLOTS.includes(slot))return {errors:['未知装备栏'],next:current,removed:[]};
 id=Number(id)||0;
 let next=applyChanges(current,{[slot]:id},hd);
 // Choosing an off-hand explicitly replaces a two-handed weapon.
 if(slot==='Off Hand'&&id&&hd.items[next.Weapon]?.twoHand)next.Weapon=0;
 const errors=validate(next,db,hd);
 return {next:errors.length?current:next,errors,removed:errors.length?[]:SLOTS.filter(s=>s!==slot&&current[s]&&!next[s])};
}
export function itemChoices(slot,spec,mode,db,hd){
 const recommended=db.rankings[spec][mode][slotType(slot)]||[];
 const ranks=new Map(recommended.map(e=>[e.id,e.rank]));
 return Object.keys(hd.items).map(Number).filter(id=>hd.items[id].slot===slotType(slot)&&canPlanItem(db.items[id]))
  .sort((a,b)=>(ranks.get(a)||999)-(ranks.get(b)||999)||(db.items[b].itemLevel||0)-(db.items[a].itemLevel||0)||a-b);
}
