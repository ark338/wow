export const CHOICE_LABELS=['已穿戴','第二选择','第三选择'];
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
