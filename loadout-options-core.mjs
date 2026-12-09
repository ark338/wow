export const CHOICE_LABELS=['已穿戴','第二选择','第三选择'];
export const PLANNING_KEYS={druid:'druid-acquisition-plan-v1',hunter:'hunter-acquisition-plan-v1'};
export const PLANNING_SCOPES={druid:['cat','bear','balance','resto'],hunter:['bm','mm','sv']};
export function validPlanningSelection(value,cls){
 const ids=(PLANNING_SCOPES[cls]||[]).flatMap(s=>['pve','pvp'].map(m=>s+'-'+m));
 return !!value&&Object.getPrototypeOf(value)===Object.prototype&&Object.keys(value).every(k=>['scopes','choices'].includes(k))&&
  (value.scopes===null||(Array.isArray(value.scopes)&&value.scopes.length<=ids.length&&new Set(value.scopes).size===value.scopes.length&&value.scopes.every(id=>ids.includes(id))))&&
  Array.isArray(value.choices)&&value.choices.length<=3&&new Set(value.choices).size===value.choices.length&&value.choices.every(n=>[0,1,2].includes(n));
}
// Read only the selected class's saved character records; never replace missing plans with recommendations.
export function readPlanningScopes(storage,{cls,names,spec,mode,activePlan,normalize}){
 return Object.entries(names).flatMap(([s,name])=>['pve','pvp'].map(m=>{
  const isCurrent=s===spec&&m===mode;let raw=activePlan;
  if(!isCurrent){try{raw=JSON.parse(storage.getItem(`${cls}-character-v1-${s}-${m}`)||'null')}catch{raw=null;}}
  return {id:s+'-'+m,spec:s,specName:name,mode:m,label:name+' '+m.toUpperCase(),isCurrent,plan:normalize(raw||{})};
 }));
}
export function mergePlannedItems(scopes,slots,{scopeIds=scopes.map(s=>s.id),choices=[0,1,2]}={}){
 const included=new Set(scopeIds),result=new Map();
 for(const scope of scopes){if(!included.has(scope.id))continue;
  for(const [id,roles] of plannedItems(scope.plan,slots,{choices})){
   if(!result.has(id))result.set(id,[]);
   result.get(id).push(...roles.map(r=>({...r,scopeId:scope.id,scopeLabel:scope.label})));
  }
 }
 return result;
}
export function cleanAlternatives(raw,current,slots,allowed){
 const out={};for(const slot of slots){const seen=new Set([current?.[slot]||0]);out[slot]=[0,1].map(n=>{const id=raw?.[slot]?.[n];if(!Number.isSafeInteger(id)||id<=0||seen.has(id)||!allowed(slot,id))return 0;seen.add(id);return id;});}return out;
}
export function setAlternative(raw,current,slot,index,id,slots,allowed){
 if(!slots.includes(slot)||![0,1].includes(index))throw Error('未知备选栏位');
 if(id&&(!Number.isSafeInteger(id)||!allowed(slot,id)))throw Error('这件装备不适合此栏位');
 if(id&&current[slot]===id)throw Error('这件已是当前装备，请选择另一件作为备选');
 const next=cleanAlternatives(raw,current,slots,allowed);next[slot]=next[slot].map(x=>x===id?0:x);next[slot][index]=id;
 return next;
}
// Switching to a saved alternative puts the previous worn item back in that choice.
// Alternatives in other slots do not impose simultaneous-equipment restrictions.
export function alternativesAfterEquip(raw,current,next,slots,allowed){
 const result=cleanAlternatives(raw,current,slots,allowed);
 for(const slot of slots){if(current[slot]===next[slot]||!next[slot])continue;const n=result[slot].indexOf(next[slot]);if(n>=0)result[slot][n]=current[slot]||0;}
 return cleanAlternatives(result,next,slots,allowed);
}
export function plannedItems(plan,slots,{choices=[0,1,2]}={}){
 const included=new Set(choices),found=new Map();for(const slot of slots){const ids=[plan.current[slot],...(plan.alternatives?.[slot]||[])];for(let n=0;n<3;n++){const id=ids[n];if(!id||!included.has(n))continue;if(!found.has(id))found.set(id,[]);found.get(id).push({slot,choice:n});}}return found;
}
