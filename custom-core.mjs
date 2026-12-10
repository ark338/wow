// The portable record stores a bounded snapshot, not remote HTML or executable markup.
export const CUSTOM_KEYS={druid:'atlas-custom-v1-druid',hunter:'atlas-custom-v1-hunter'};
export const uniqueGroup=value=>String(value||'').replace(/^装备唯一[:：]?\s*/,'').replace(/\s+/g,'');
export const SOURCE='https://wuxianwow.com';
export const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export const itemIcon=i=>i.custom?`${SOURCE}/data/icons/${i.iconId}.webp`:'assets/'+i.icon.split('/').pop();
// A deliberate local addition permits manual simulation, without certifying acquisition.
export const canPlanItem=i=>!!i&&(!(i.future||i.sourcePending)||i.localAdded===true);
const slots={1:'Head',2:'Neck',3:'Shoulder',5:'Chest',6:'Waist',7:'Legs',8:'Feet',9:'Wrist',10:'Hands',11:'Finger',12:'Trinket',13:'Weapon',15:'Ranged',16:'Back',17:'Weapon',20:'Chest',21:'Weapon',22:'Off Hand',23:'Off Hand',26:'Ranged',28:'Relic'};
const labels={Head:'头部',Neck:'颈部',Shoulder:'肩部',Chest:'胸部',Waist:'腰部',Legs:'腿部',Feet:'脚',Wrist:'手腕',Hands:'手',Finger:'戒指',Trinket:'饰品',Weapon:'主手',Ranged:'远程',Back:'背部','Off Hand':'副手',Relic:'神像'};
const rawKeys=['id','name','icon','q','ilvl','req','inv','slot','cls','sub','bind','armor','armor_type','weapon_type','stats','dmg','classes','uniq','use','ut','more_use','desc','set','sell','req_spec','event','rep'];
const str=(v,n=4000)=>typeof v==='string'&&v.length<=n;
const obj=v=>v&&typeof v==='object'&&!Array.isArray(v)&&Object.getPrototypeOf(v)===Object.prototype;
const fields=(v,keys)=>obj(v)&&Object.keys(v).every(k=>keys.includes(k));
const integer=v=>Number.isSafeInteger(v)&&v>=0&&v<=10000000;
const scalar=v=>typeof v==='number'&&Number.isFinite(v)&&Math.abs(v)<=10000000;
const pairs=v=>Array.isArray(v)&&v.length<=80&&v.every(x=>Array.isArray(x)&&x.length===2&&integer(x[0])&&scalar(x[1]));
export function compatible(raw,cls){
 if(!slots[raw.inv]||![2,4].includes(raw.cls)||raw.req>60||raw.event)return false;
 if(raw.classes?.length&&!raw.classes.includes(cls==='hunter'?3:11))return false;
 if(raw.cls===2)return [13,15,17,21,22,26].includes(raw.inv)&&(cls==='hunter'?[0,1,2,3,6,7,8,10,13,15,18]:[4,5,6,10,13,15]).includes(raw.sub);
 if(raw.sub> (cls==='hunter'?3:2)&&raw.inv!==28)return false;
 return cls==='hunter'?raw.inv!==28:![15,26].includes(raw.inv);
}
export function validCustomEntries(entries,cls){
 if(!Array.isArray(entries)||entries.length>200)return false;
 const ids=new Set();
 return entries.every(e=>{
  if(!fields(e,['id','addedAt','build','raw','set','acquisition'])||!integer(e.id)||!e.id||ids.has(e.id)||!str(e.addedAt,40)||!Number.isFinite(Date.parse(e.addedAt))||!str(e.build,100))return false;ids.add(e.id);
  const r=e.raw;if(!fields(r,rawKeys)||r.id!==e.id||!str(r.name,200)||!integer(r.icon)||!integer(r.q)||r.q>7||!compatible(r,cls))return false;
  for(const [k,v] of Object.entries(r)){
   if(['stats','classes','dmg','more_use','rep','req_spec'].includes(k))continue;
   if(['name','slot','armor_type','weapon_type','uniq','use','desc','event'].includes(k)){if(!str(v))return false;}else if(!scalar(v))return false;
  }
  if(r.stats&&!pairs(r.stats))return false;
  if(r.classes&&(!Array.isArray(r.classes)||r.classes.length>15||!r.classes.every(integer)))return false;
  if(r.dmg&&(!fields(r.dmg,['min','max','speed','dps'])||Object.values(r.dmg).some(x=>!scalar(x)||x<0)))return false;
  if(r.more_use&&(!Array.isArray(r.more_use)||r.more_use.length>20||!r.more_use.every(x=>Array.isArray(x)&&x.length===2&&[0,1,2].includes(x[0])&&str(x[1]))))return false;
  if(r.rep&&JSON.stringify(r.rep).length>500)return false;
  if(r.req_spec&&JSON.stringify(r.req_spec).length>500)return false;
  if(e.set&&(!fields(e.set,['id','name','pieces','bonuses'])||!integer(e.set.id)||!str(e.set.name,200)||!Array.isArray(e.set.pieces)||e.set.pieces.length>100||!e.set.pieces.every(integer)||!Array.isArray(e.set.bonuses)||e.set.bonuses.length>20||!e.set.bonuses.every(b=>Array.isArray(b)&&b.length===2&&integer(b[0])&&str(b[1]))))return false;
  return fields(e.acquisition,['quests','drops','recipes','vendors'])&&Object.values(e.acquisition).every(a=>Array.isArray(a)&&a.length<=100&&a.every(x=>fields(x,['id','name','zone','side','rank'])&&integer(x.id)&&str(x.name,300)&&Object.entries(x).every(([k,v])=>['id','rank'].includes(k)?integer(v):str(v,300))));
 });
}
export function snapshotItem(page,id,cls,now=new Date()){
 const raw=page.tables?.items?.[id];if(!page.found||!raw)throw Error('数据源没有找到这个物品 ID。');
 if(!compatible(raw,cls))throw Error('这件物品不适用于当前职业的 60 级装备栏（或属于测试活动物品）。');
 const f=page.facts||{},s=f.itemSrc?.[id]||{},set=page.tables?.itemsets?.[raw.set];
 const e={id,addedAt:now.toISOString(),build:String(page.build||'未知'),raw:Object.fromEntries(rawKeys.filter(k=>raw[k]!==undefined).map(k=>[k,raw[k]])),set:set?{id:set.id,name:set.name,pieces:set.pieces,bonuses:set.bonuses.map(b=>[b.n,b.text])}:null,acquisition:{
  quests:(s.q||[]).map(([qid])=>({id:qid,name:f.srcQuests?.[qid]?.[0]||f.questNames?.[qid]||`任务 #${qid}`,side:f.srcQuests?.[qid]?.[2]||''})).filter(q=>q.side!=='联盟'),
  drops:(s.d||[]).slice(0,100).map(d=>({id:d[0]||0,name:d[1]||'区域掉落（首领未提供）',zone:d[2]||'分区待核实'})),
  recipes:(page.tables?.recipes||[]).filter(r=>r.products?.some(([i])=>i===id)).slice(0,100).map(r=>({id:r.id,name:r.name,rank:r.rank||0})),vendors:[]}};
 if(!validCustomEntries([e],cls))throw Error('数据源的物品结构暂不支持，尚未保存；请通过来源链接核对。');return e;
}
const statKeys={0:'Mana',1:'Health',3:'Agility',4:'Strength',5:'Intellect',6:'Spirit',7:'Stamina',12:'Defense Rating',13:'Dodge Rating',14:'Parry Rating',15:'Block Rating',16:'Melee Hit',17:'Ranged Hit',18:'Spell Hit',19:'Physical Critical Strike',20:'Ranged Critical Strike',21:'Spell Critical Strike',28:'Melee Haste',29:'Ranged Haste',30:'Spell Haste',31:'Hit',32:'Critical Strike',35:'Resilience Rating',36:'Haste',37:'Expertise Rating',38:'Attack Power',39:'Ranged Attack Power',41:'Healing',42:'Spell Power',43:'Mana per 5 sec',44:'Armor Penetration Rating',45:'Spell Power',46:'Health per 5 sec',47:'Spell Penetration',48:'Block Value',50:'Bonus Armor',51:'Fire Resistance',52:'Frost Resistance',53:'Holy Resistance',54:'Shadow Resistance',55:'Nature Resistance',56:'Arcane Resistance'};
// 60-level Forever ratings. Keep unverified conversions as raw ratings.
const conversion={16:10,17:10,18:10,31:10,19:14,20:14,21:14,32:14,28:10,29:10,30:10,36:10};
export function permanentStats(raw){
 const out={};for(const [id,value] of raw.stats||[]){const key=statKeys[id];if(key)out[key]=(out[key]||0)+value/(conversion[id]||1);}
 out.Armor=(raw.armor||0)+(out['Bonus Armor']||0);
 const effects=[...(raw.ut===1&&raw.use?[raw.use]:[]),...(raw.more_use||[]).filter(x=>x[0]===1).map(x=>x[1])];
 for(const text of effects){if(/几率|持续|触发|宠物|野兽|目标为/.test(text)&&!/^使你(的近战和远程攻击造成|造成|击中)/.test(text))continue;
  let m;if((m=text.match(/攻击强度提高(\d+)点/))&&!/远程/.test(text))out['Attack Power']=(out['Attack Power']||0)+Number(m[1]);
  if((m=text.match(/使你击中目标的几率提高([\d.]+)%/)))out.Hit=(out.Hit||0)+Number(m[1]);
  if((m=text.match(/使你(?:的近战和远程攻击)?造成(?:致命一击|爆击)的几率提高([\d.]+)%/)))out['Physical Critical Strike']=(out['Physical Critical Strike']||0)+Number(m[1]);
 }
 return out;
}
export function normalizeCustom(e,names={}){
 const r=e.raw,a=e.acquisition,stats=permanentStats(r),slot=slots[r.inv];
 const effects={equip:[],use:[],onHit:[]};if(r.use)effects[['use','equip','onHit'][r.ut||0]||'use'].push(r.use);for(const [k,t] of r.more_use||[])effects[['use','equip','onHit'][k]].push(t);
 const sourceParts=[...a.quests.map(q=>`任务「${q.name}」#${q.id}${q.side?' · '+q.side:''}`),...a.drops.map(d=>`${d.name} · ${d.zone}`),...a.recipes.map(r=>`专业制作「${r.name}」· 技能 ${r.rank}`)];
 const source={questIds:a.quests.map(q=>q.id),kind:a.quests.length?'任务奖励':a.drops.length?'副本掉落':a.recipes.length?'专业制造':'来源待核实',text:sourceParts.join('；')||'数据源未提供具体获取渠道；请打开物品页核对。',url:`${SOURCE}/item/${e.id}`};
 const item={id:e.id,name:r.name,quality:['poor','common','uncommon','rare','epic','legendary','artifact','heirloom'][r.q],icon:`${r.icon}.webp`,iconId:r.icon,itemLevel:r.ilvl||0,requiredLevel:r.req||0,binding:({1:'拾取后绑定',2:'装备后绑定',3:'使用后绑定',4:'任务物品'})[r.bind]||'',slot:r.slot||labels[slot],type:r.armor_type||r.weapon_type||'',armor:r.armor||0,stats:(r.stats||[]).map(([id,n])=>`+${n} ${names[id]||'属性 #'+id}`),...effects,damage:r.dmg,description:r.desc||'',unique:r.uniq==='唯一'||r.uniq==='装备唯一',uniqueEquipped:r.uniq?.includes('：')?uniqueGroup(r.uniq):'',classes:r.classes?.map(n=>({3:'hunter',11:'druid'})[n]||String(n))||[],sellPrice:r.sell||0,source,notes:[`自定义收录 · ${e.build} · ${e.addedAt.slice(0,10)} 查询。`,`属性为无限图鉴国服客户端导出；可能包含公式推算。未核实获取阶段，不自动评为 BIS。`,...(a.drops.length?['掉落由数据源的第三方临时数据补缺；没有提供的分区、稀有与路线状态不作推断。']:[]),...(r.req_spec?[`额外要求：${JSON.stringify(r.req_spec)}`]:[])],itemUrl:source.url,dataSource:source.url,basis:'custom-cn-snapshot',custom:true,plannerData:{slot,twoHand:r.inv===17,mainOnly:r.inv===21,stats}};
 if(slot==='Weapon'&&r.dmg)item.plannerData.stats['Weapon DPS']=r.dmg.dps;
 return item;
}
export function readCustom(storage,cls){try{const value=JSON.parse(storage.getItem(CUSTOM_KEYS[cls])||'[]');return validCustomEntries(value,cls)?value:[]}catch{return []}}
export function saveCustom(storage,cls,entries){if(!validCustomEntries(entries,cls))throw Error('自定义装备格式不正确。');storage.setItem(CUSTOM_KEYS[cls],JSON.stringify(entries));}
export function constantBonus(text){
 const names={'敏捷':'Agility','力量':'Strength','耐力':'Stamina','智力':'Intellect','精神':'Spirit','攻击强度':'Attack Power','远程攻击强度':'Ranged Attack Power'};
 let m=text.match(/^\+(\d+) (敏捷|力量|耐力|智力|精神|攻击强度|远程攻击强度)[。.]?$/);if(m)return [[names[m[2]],Number(m[1])]];
 m=text.match(/^使你(?:击中目标的几率|的命中几率)提高([\d.]+)%[。.]?$/);if(m)return [['Hit',Number(m[1])]];
 m=text.match(/^每5秒回复(\d+)点法力值/);if(m)return [['Mana per 5 sec',Number(m[1])]];
 m=text.match(/^\+(\d+) 所有魔法抗性/);if(m)return ['Fire','Frost','Nature','Shadow','Arcane'].map(x=>[x+' Resistance',Number(m[1])]);
 return [];
}
export function applyCustom(db,hd,entries,names){
 for(const e of entries){if(db.items[e.id]&&!db.items[e.id].custom){db.items[e.id].localAdded=true;continue;}const item=normalizeCustom(e,names);item.localAdded=true;db.items[e.id]=item;if(hd)hd.items[e.id]=item.plannerData;
  if(e.set){let set=db.sets.find(s=>s.id===e.set.id||s.name===e.set.name);if(set){set.items=[...new Set([...set.items,e.id])];}else{set={id:e.set.id,name:e.set.name,items:[...new Set([...e.set.pieces,e.id])],bonuses:e.set.bonuses.map(b=>[...b,constantBonus(b[1])]),source:`${SOURCE}/set/${e.set.id}`};db.sets.push(set);}if(hd){const n=hd.sets.findIndex(s=>s.id===set.id);if(n<0)hd.sets.push(set);else hd.sets[n]=set;}}
 }
}
export async function fetchSource(path,fetcher=fetch){
 const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),20000);
 try{const r=await fetcher(SOURCE+path,{credentials:'omit',signal:controller.signal,headers:{Accept:'application/json'}});if(!r.ok)throw Error(`资料站返回 HTTP ${r.status}`);const text=await r.text();if(text.length>1500000)throw Error('返回数据过大。');return JSON.parse(text);}catch(e){throw Error(e.name==='AbortError'?'查询超时，请稍后重试。':`查询失败：${e.message}。本地记录未改动。`)}finally{clearTimeout(timer)}
}
export function installCustomRoutes(meta,entries){
 for(const e of entries){const a=e.acquisition,record=meta.items[e.id]||(meta.items[e.id]={});
  if(a.quests.length&&!record.quest){const q=a.quests[0];record.quest={id:q.id,name:a.quests.map(x=>x.name).join(' / '),zone:q.zone||'任务奖励 · 区域待核实',chain:'自定义收录：任务奖励；前置与副本步骤请按任务页核对。',url:`${SOURCE}/quest/${q.id}`};}
  if(a.drops.length&&!record.encounters){record.encounters=a.drops.map((d,n)=>{const key=`custom:${e.id}:${n}`;meta.encounters[key]={name:d.name,destination:d.zone||'分区待核实',category:'dungeon',route:'unknown',type:'unknown',order:99,location:d.zone||'分区待核实',note:'资料站第三方临时掉落记录；常规线路、稀有与召唤条件未核实。',url:`${SOURCE}/item/${e.id}`};return key});}
 }
}
