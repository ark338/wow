const names={cat:'猫德',bear:'熊德',balance:'平衡',resto:'恢复'};
export function specLabels(db,id){
 return Object.entries(db.rankings).flatMap(([spec,modes])=>{const found=Object.entries(modes).filter(([,slots])=>Object.values(slots).some(es=>es.some(e=>Number(e.id)===id))).map(([mode])=>mode.toUpperCase());return found.length?[`${names[spec]} · ${found.join(' / ')}`]:[];});
}
export function acquisitionEntries(db,meta,id,{includeBases=true}={}){
 const item=db.items[id];if(!item)return [];
 const source=item.source,override=meta.items[id]||{};
 const encounterKeys=override.encounters||[source.text.split(' · ')[0]].filter(k=>meta.encounters[k]);
 const encounterEntry=(key,relation='direct',base=null)=>{const encounter=meta.encounters[key];if(!encounter)return null;return {id,category:encounter.category||'dungeon',destination:encounter.destination,key,title:encounter.name||key,relation,base,encounter,urls:[encounter.url,source.route?.url,base?.url,source.url].filter(Boolean)};};
 if(source.kind.includes('任务')){
  const u=source.upgrade,q=override.quest;
  const title=u?`T0.5 第 ${u.stage} 阶段 · ${u.stageName}`:q?.name||source.text.split(' · ')[0];
  const entries=[{id,category:'quest',destination:q?.zone||'奥格瑞玛 · T0.5 升级链',key:q?.id||title,title,relation:'reward',quest:q,upgrade:u,urls:[q?.url,source.url].filter(Boolean)}];
  if(u&&includeBases){for(const key of meta.bases[u.prerequisite.id]||[]){const e=encounterEntry(key,'base',u.prerequisite);if(e)entries.push(e);}}
  const steps=[...(q?.dungeonSteps||[]),...(u?(meta.upgradeSteps||[]).filter(s=>s.stage<=u.stage):[])];
  const described=new Set(steps.map(s=>s.key));
  for(const key of q?.encounters||[]){if(described.has(key))continue;const e=encounterEntry(key,'quest');if(e)entries.push({...e,quest:q});}
  for(const step of steps){const e=encounterEntry(step.key,'quest');if(e)entries.push({...e,quest:q||{name:title},upgrade:u,questStep:step,urls:[step.url,...e.urls].filter(Boolean)});}
  return entries;
 }
 if(encounterKeys.length)return encounterKeys.map(key=>encounterEntry(key)).filter(Boolean);
 let destination=override.destination;
 if(!destination){
  if(source.kind.includes('专业'))destination='专业制造';
  else if(source.currency)destination='藏宝海湾 · 雷亚尔兑换';
  else if(source.kind.includes('世界'))destination='世界掉落／拍卖行';
  else if(source.kind.includes('活动')||source.text.includes('暗月马戏团'))destination='暗月马戏团';
  else destination=source.rank||source.kind.includes('荣誉')||source.text.includes('帕兰蒂尔')?'奥格瑞玛 · 荣誉装备':'声望与商人';
 }
 return [{id,category:'other',destination,key:source.text,title:source.text,relation:'other',urls:[source.url]}];
}
export function buildRoutes(db,meta,wishlist,{owned=new Set(),hideOwned=false,includeBases=true,query='',category='all',destination='all'}={}){
 const ids=[...new Set([...wishlist].map(Number))].filter(id=>db.items[id]);
 const eligible=ids.filter(id=>!hideOwned||!owned.has(id));
 const entries=eligible.flatMap(id=>acquisitionEntries(db,meta,id,{includeBases}));
 const term=query.trim().toLocaleLowerCase();
 const searched=entries.filter(e=>!term||[db.items[e.id].name,e.id,db.items[e.id].slot,db.items[e.id].source.text,e.title,e.destination,e.base?.name,e.base?.id,e.encounter?.location,e.encounter?.note,e.quest?.name,e.quest?.chain,e.questStep?.name,e.questStep?.text,...specLabels(db,e.id)].join(' ').toLocaleLowerCase().includes(term));
 const categories=Object.fromEntries(['all','dungeon','quest','other'].map(c=>[c,new Set(searched.filter(e=>c==='all'||e.category===c).map(e=>e.id)).size]));
 const inCategory=searched.filter(e=>category==='all'||e.category===category);
 const destinations=[...new Set(inCategory.map(e=>e.destination))].sort((a,b)=>a.localeCompare(b,'zh-CN')).map(name=>({name,count:new Set(inCategory.filter(e=>e.destination===name).map(e=>e.id)).size}));
 const visible=inCategory.filter(e=>destination==='all'||e.destination===destination);
 const groups=new Map();
 for(const entry of visible){const groupKey=entry.category+'|'+entry.destination;let group=groups.get(groupKey);if(!group){group={key:groupKey,category:entry.category,destination:entry.destination,encounters:new Map(),ids:new Set()};groups.set(groupKey,group);}group.ids.add(entry.id);let boss=group.encounters.get(entry.key);if(!boss){boss={...entry,entries:[]};group.encounters.set(entry.key,boss);}if(!boss.entries.some(e=>e.id===entry.id&&e.relation===entry.relation&&e.base?.id===entry.base?.id&&e.questStep?.name===entry.questStep?.name))boss.entries.push(entry);}
 const order={dungeon:0,quest:1,other:2};
 return {ids,eligible,entries,categories,destinations,visibleIds:[...new Set(visible.map(e=>e.id))],groups:[...groups.values()].sort((a,b)=>order[a.category]-order[b.category]||a.destination.localeCompare(b.destination,'zh-CN')).map(g=>({...g,ids:[...g.ids],encounters:[...g.encounters.values()].sort((a,b)=>(a.encounter?.order||0)-(b.encounter?.order||0))}))};
}
