import {CUSTOM_KEYS,validCustomEntries} from './custom-core.mjs?v=20261210-custom-visibility';
import {PLANNING_KEYS,validPlanningSelection} from './loadout-options-core.mjs';
import {TASK_KEYS,validTaskFilters} from './equipment-tasks-core.mjs?v=20261209-workspace';
import {HUNTER_SLOTS} from './hunter-core.mjs?v=20261210-custom-visibility';
import {SLOTS} from './hit-core.mjs?v=20261210-custom-visibility';
import {FORM_DEFAULTS} from './form-core.mjs?v=20261210-custom-visibility';
import {tierGuide} from './tier-guide-data.js';

const specs=['cat','bear','balance','resto'], modes=['pve','pvp'];
export const DATA_KEYS=['druid-wishlist-v1','druid-owned-v1','druid-tier-progress-v1','druid-routes-v1',
 ...specs.flatMap(s=>modes.flatMap(m=>[`druid-character-v1-${s}-${m}`,`druid-hit-v2-${s}-${m}`])),
 'hunter-wishlist-v1','hunter-owned-v1','hunter-routes-v1','hunter-tier-progress-v1',...['bm','mm','sv'].flatMap(s=>modes.map(m=>`hunter-character-v1-${s}-${m}`)),...Object.values(CUSTOM_KEYS),...Object.values(PLANNING_KEYS),...Object.values(TASK_KEYS)];
export const UNDO_KEY='druid-transfer-undo-v1';
const MAX_LENGTH=3000000, tag='DRUID1', tierIds=tierGuide.stages.flatMap(s=>s.steps.map(step=>step.id));
const fail=message=>{throw new Error(message)};
const object=x=>x!==null&&typeof x==='object'&&!Array.isArray(x)&&Object.getPrototypeOf(x)===Object.prototype;
const fields=(x,keys)=>object(x)&&Object.keys(x).every(k=>keys.includes(k));
const num=(x,max=100000)=>Number.isFinite(x)&&x>=0&&x<=max;
const itemId=x=>Number.isSafeInteger(x)&&x>=0&&x<=10000000;
const loadout=x=>fields(x,SLOTS)&&Object.values(x).every(itemId);
const alternatives=(x,slots)=>x===undefined||(fields(x,slots)&&Object.values(x).every(a=>Array.isArray(a)&&a.length===2&&a.every(itemId)));
const ids=x=>Array.isArray(x)&&x.length<=5000&&x.every(n=>itemId(n)&&n>0);
const enumOrMissing=(x,key,values)=>x[key]===undefined||values.includes(x[key]);
function validValue(key,value){
 if(Object.values(TASK_KEYS).includes(key))return validTaskFilters(value);
 if(Object.values(PLANNING_KEYS).includes(key))return validPlanningSelection(value,key.startsWith('hunter-')?'hunter':'druid');
 if(Object.values(CUSTOM_KEYS).includes(key))return validCustomEntries(value,key.endsWith('hunter')?'hunter':'druid');
 if(['hunter-wishlist-v1','hunter-owned-v1'].includes(key))return ids(value);
 if(key==='hunter-tier-progress-v1')return Array.isArray(value)&&value.length<=200&&value.every(id=>tierIds.includes(id));
 if(key==='hunter-routes-v1')return fields(value,['category','hideOwned','includeBases','spec','mode'])&&enumOrMissing(value,'category',['all','dungeon','quest','other'])&&enumOrMissing(value,'spec',['all','bm','mm','sv'])&&enumOrMissing(value,'mode',['all',...modes])&&['hideOwned','includeBases'].every(k=>value[k]===undefined||typeof value[k]==='boolean');
 if(key.startsWith('hunter-character-')){const ld=x=>fields(x,HUNTER_SLOTS)&&Object.values(x).every(itemId);if(!fields(value,['current','baseline','label','settings','alternatives'])||!alternatives(value.alternatives,HUNTER_SLOTS)||!ld(value.current)||(value.baseline!=null&&!ld(value.baseline))||(value.label!==undefined&&(typeof value.label!=='string'||value.label.length>160)))return false;const v=value.settings;return fields(v,['target','hitTalent','trapTalent','external','customCap'])&&['raid','player','custom'].includes(v.target)&&[0,1,2,3].includes(v.hitTalent)&&[0,1,2].includes(v.trapTalent)&&num(v.external,30)&&num(v.customCap,30);}

 if(['druid-wishlist-v1','druid-owned-v1'].includes(key))return ids(value);
 if(key==='druid-tier-progress-v1')return Array.isArray(value)&&value.length<=200&&value.every(id=>tierIds.includes(id));
 if(key==='druid-routes-v1')return fields(value,['category','hideOwned','includeBases','spec','mode'])&&
  enumOrMissing(value,'category',['all','dungeon','quest','other'])&&enumOrMissing(value,'spec',['all',...specs])&&enumOrMissing(value,'mode',['all',...modes])&&
  ['hideOwned','includeBases'].every(k=>value[k]===undefined||typeof value[k]==='boolean');
 if(key.startsWith('druid-character-')){
  if(!fields(value,['current','baseline','label','form','alternatives'])||!alternatives(value.alternatives,SLOTS)||!loadout(value.current)||(value.baseline!=null&&!loadout(value.baseline))||
   (value.label!==undefined&&(typeof value.label!=='string'||value.label.length>160)))return false;
  const f=value.form;if(f===undefined)return true;
  return fields(f,Object.keys(FORM_DEFAULTS))&&enumOrMissing(f,'form',['humanoid','direBear','cat','moonkin'])&&
   enumOrMissing(f,'hideRule',['unconfirmed','current','previous'])&&enumOrMissing(f,'baseMode',['reference','measured'])&&
   Object.entries(f).every(([k,v])=>['form','hideRule','baseMode'].includes(k)||
    (k.startsWith('naked')&&v===null)||num(v,k==='heart'?5:k==='hide'?3:100000));
 }
 if(key.startsWith('druid-hit-')){
  if(!fields(value,['base','draft','settings'])||!loadout(value.base)||!loadout(value.draft))return false;
  const s=value.settings;return fields(s,['purpose','target','talent','external','customCap','locks'])&&
   ['melee','spell','healing'].includes(s.purpose)&&['player','level60','level61','level62','raid','custom'].includes(s.target)&&
   [0,1,2].includes(s.talent)&&num(s.external,30)&&num(s.customCap,30)&&Array.isArray(s.locks)&&s.locks.length<=SLOTS.length&&s.locks.every(k=>SLOTS.includes(k));
 }
 return false;
}
export function validateRecords(records){
 if(!fields(records,DATA_KEYS))fail('字符串含有不支持的数据项目，未导入。');
 for(const [key,value] of Object.entries(records))if(!validValue(key,value))fail(`记录格式不正确：${key}。未改动本地数据。`);
 return records;
}
export function readRecords(storage){
 const records={};
 for(const key of DATA_KEYS){const raw=storage.getItem(key);if(raw!==null){try{records[key]=JSON.parse(raw)}catch{fail(`本地记录无法读取：${key}`)}}}
 return validateRecords(records);
}
const checksum=async text=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(text)))).map(n=>n.toString(16).padStart(2,'0')).join('').slice(0,24);
const toBase64=text=>{const bytes=new TextEncoder().encode(text);let binary='';for(const b of bytes)binary+=String.fromCharCode(b);return btoa(binary).replaceAll('+','-').replaceAll('/','_').replace(/=+$/,'')};
const fromBase64=text=>new TextDecoder('utf-8',{fatal:true}).decode(Uint8Array.from(atob(text.replaceAll('-','+').replaceAll('_','/')),c=>c.charCodeAt(0)));
export async function encodeTransfer(records,{origin='',now=new Date()}={}){
 validateRecords(records);
 const payload=toBase64(JSON.stringify({app:'druid-atlas',version:1,createdAt:now.toISOString(),origin,records}));
 const result=`${tag}.${payload}.${await checksum(payload)}`;
 if(result.length>MAX_LENGTH)fail('记录太大，无法生成迁移字符串。');
 return result;
}
export async function decodeTransfer(input){
 if(typeof input!=='string'||input.length>MAX_LENGTH)fail('字符串过长或格式不正确。');
 const compact=input.replace(/\s/g,''),parts=compact.split('.');
 if(parts.length!==3||parts[0]!==tag||!/^[A-Za-z0-9_-]+$/.test(parts[1])||!/^[a-f0-9]{24}$/.test(parts[2]))fail('请粘贴完整的 DRUID1 导出字符串。');
 if(await checksum(parts[1])!==parts[2])fail('字符串校验失败，可能复制不完整或被修改；未导入。');
 let data;try{data=JSON.parse(fromBase64(parts[1]))}catch{fail('字符串内容无法读取。')}
 if(!fields(data,['app','version','createdAt','origin','records'])||data.app!=='druid-atlas'||data.version!==1||
  typeof data.createdAt!=='string'||!Number.isFinite(Date.parse(data.createdAt))||typeof data.origin!=='string'||data.origin.length>500)fail('不支持的导出版本或格式。');
 validateRecords(data.records);return data;
}
export function recordSummary(records){
 return {customItems:Object.values(CUSTOM_KEYS).reduce((n,k)=>n+(records[k]||[]).length,0),favorites:(records['druid-wishlist-v1']||[]).length+(records['hunter-wishlist-v1']||[]).length,owned:(records['druid-owned-v1']||[]).length+(records['hunter-owned-v1']||[]).length,
  progress:(records['druid-tier-progress-v1']||[]).length+(records['hunter-tier-progress-v1']||[]).length,characters:Object.keys(records).filter(k=>k.includes('-character-')).length,
  hitPlans:Object.keys(records).filter(k=>k.startsWith('druid-hit-')).length};
}
export function mergeRecords(local,incoming,mode='merge'){
 validateRecords(local);validateRecords(incoming);
 if(!['merge','replace'].includes(mode))fail('请选择有效的导入方式。');
 const next=mode==='replace'?structuredClone(incoming):{...structuredClone(local),...structuredClone(incoming)};
 if(mode==='merge')for(const key of ['druid-wishlist-v1','druid-owned-v1','druid-tier-progress-v1','hunter-wishlist-v1','hunter-owned-v1','hunter-tier-progress-v1'])if(incoming[key])next[key]=[...new Set([...(local[key]||[]),...incoming[key]])];
 if(mode==='merge')for(const key of Object.keys(incoming).filter(k=>k.includes('-character-')))if(incoming[key].alternatives===undefined&&local[key]?.alternatives!==undefined)next[key].alternatives=structuredClone(local[key].alternatives);
 if(mode==='merge')for(const key of Object.values(CUSTOM_KEYS))if(incoming[key]){const map=new Map((local[key]||[]).map(e=>[e.id,e]));for(const e of incoming[key])map.set(e.id,e);next[key]=[...map.values()];}
 validateRecords(next);return next;
}
const rawSnapshot=storage=>Object.fromEntries(DATA_KEYS.map(k=>[k,storage.getItem(k)]));
function writeRaw(storage,raw){for(const key of DATA_KEYS){if(raw[key]===null)storage.removeItem(key);else storage.setItem(key,raw[key])}}
function transaction(storage,nextRaw){
 const previous=rawSnapshot(storage),previousUndo=storage.getItem(UNDO_KEY);
 // Store recovery before changing any selection; quota failure here changes nothing else.
 try{storage.setItem(UNDO_KEY,JSON.stringify({version:1,raw:previous}))}catch{fail('浏览器空间不足或禁止保存，未导入。')}
 try{writeRaw(storage,nextRaw)}catch{
  try{for(const key of DATA_KEYS)storage.removeItem(key);writeRaw(storage,previous);storage.removeItem(UNDO_KEY);if(previousUndo!==null)storage.setItem(UNDO_KEY,previousUndo)}catch{fail('浏览器拒绝恢复写入；请先保留本页并检查浏览器存储设置。')}
  fail('保存失败，已恢复导入前的记录。');
 }
}
export function applyTransfer(storage,incoming,mode='merge'){
 const next=mergeRecords(readRecords(storage),incoming,mode);
 transaction(storage,Object.fromEntries(DATA_KEYS.map(k=>[k,k in next?JSON.stringify(next[k]):null])));return recordSummary(next);
}
export function hasImportUndo(storage){try{return !!readUndo(storage)}catch{return false}}
function readUndo(storage){
 const raw=storage.getItem(UNDO_KEY);if(!raw)return null;
 const backup=JSON.parse(raw);
 if(!fields(backup,['version','raw'])||backup.version!==1||!fields(backup.raw,DATA_KEYS)||
  Object.values(backup.raw).some(v=>v!==null&&typeof v!=='string'))fail('导入备份格式不正确。');
 return {...rawSnapshot(storage),...backup.raw};
}
export function undoImport(storage){const raw=readUndo(storage);if(!raw)fail('没有可撤销的导入。');transaction(storage,raw);storage.removeItem(UNDO_KEY)}
