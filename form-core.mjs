// 60-level Tauren model. Sources and known boundaries are shown in form-panel.js.
import {round} from './hit-core.mjs?v=20261210-custom-visibility';
export const FORM_NAMES={humanoid:'人形',direBear:'巨熊',cat:'猎豹',moonkin:'枭兽'};
export const FORM_DEFAULTS={form:'direBear',heart:0,hide:0,hideRule:'unconfirmed',baseMode:'reference',nakedHealth:null,nakedArmor:null,nakedStamina:null,nakedAgility:null,extraStamina:0,extraAgility:0,extraHealth:0,scaledArmor:0,flatArmor:0,extraDefense:0};
export function formDefaults(spec='bear'){return {...FORM_DEFAULTS,form:({bear:'direBear',cat:'cat',balance:'moonkin',resto:'humanoid'})[spec]||'humanoid'}}
export function cleanFormSettings(raw={},spec='bear'){
 const next=formDefaults(spec);
 for(const k of ['form','hideRule','baseMode'])if((k==='form'?Object.keys(FORM_NAMES):k==='hideRule'?['unconfirmed','current','previous']:['reference','measured']).includes(raw[k]))next[k]=raw[k];
 for(const k of ['heart','hide','extraStamina','extraAgility','extraHealth','scaledArmor','flatArmor','extraDefense','nakedHealth','nakedArmor','nakedStamina','nakedAgility']){
  if(raw[k]===null||raw[k]===undefined||raw[k]==='')continue;
  const n=Number(raw[k]);if(!Number.isFinite(n))continue;
  next[k]=Math.min(k==='heart'?5:k==='hide'?3:100000,Math.max(0,Math.floor(n)));
 }
 return next;
}
export const staminaHealth=s=>Math.min(s,20)+15*Math.max(0,s-20);
export function formStats(gear,settings){
 const p=cleanFormSettings(settings),measured=p.baseMode==='measured';
 const errors=[];
 if(measured)for(const k of ['nakedHealth','nakedArmor','nakedStamina','nakedAgility'])if(p[k]===null||(k==='nakedHealth'&&p[k]===0))errors.push(k);
 if(errors.length)return {valid:false,missing:errors,settings:p};
 const baseStamina=measured?p.nakedStamina:72,baseAgility=measured?p.nakedAgility:55;
 const rawStamina=baseStamina+(gear.Stamina||0)+p.extraStamina;
 const bear=p.form==='direBear',shaped=p.form!=='humanoid';
 const staminaMultiplier=bear?1+0.04*p.heart:1;
 // Game-stat dependencies use the floored primary attribute, not its hidden fraction.
 const stamina=Math.floor(round(rawStamina*staminaMultiplier));
 const agility=Math.floor(baseAgility+(gear.Agility||0)+p.extraAgility);
 const formHealth=bear?1240:0,healthBonus=(gear.Health||0)+p.extraHealth;
 const baseHealth=measured?p.nakedHealth:1.05*(1483+staminaHealth(baseStamina));
 const health=round(baseHealth+1.05*(staminaHealth(stamina)-staminaHealth(baseStamina)+formHealth+healthBonus));
 const gearArmor=(gear.Armor||0)+p.scaledArmor;
 const defense=300+(gear.Defense||0)+p.extraDefense;
 const excessDefense=Math.max(0,defense-300),r=shaped?p.hide:0;
 const hideLevel=60*r;
 const hideOld=hideLevel+[0,0.67,1.33,2][r]*excessDefense;
 const hideNew=hideLevel+r*excessDefense;
 const armorMultiplier=['direBear','moonkin'].includes(p.form)?4.6:1;
 const nonGearBase=measured?p.nakedArmor-2*baseAgility:0;
 const agilityArmor=agility*2,flatArmor=p.flatArmor+nonGearBase;
 const armorFor=h=>round((gearArmor+h)*armorMultiplier+agilityArmor+flatArmor);
 const oldArmor=armorFor(hideOld),newArmor=armorFor(hideNew);
 const low=p.hideRule==='current'?newArmor:p.hideRule==='previous'?oldArmor:Math.min(oldArmor,newArmor);
 const high=p.hideRule==='current'?newArmor:p.hideRule==='previous'?oldArmor:Math.max(oldArmor,newArmor);
 const warnings=[];
 if(nonGearBase<0)warnings.push('裸装护甲低于 2 × 裸装敏捷，请核对是否有减益或填错了形态。');
 return {valid:true,settings:p,health,baseHealth,stamina,agility,rawStamina,staminaMultiplier,formHealth,healthBonus,baseStamina,baseAgility,gearArmor,armorMultiplier,agilityArmor,flatArmor,defense,hideOld:round(hideOld),hideNew:round(hideNew),armorLow:low,armorHigh:high,uncertainArmor:low!==high,warnings};
}
