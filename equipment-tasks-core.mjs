export const TASK_KEYS={druid:'druid-equipment-tasks-v1',hunter:'hunter-equipment-tasks-v1'};
export const taskDefaults=()=>({scope:'all',kind:'all',query:'',hideOwned:false});
export function validTaskFilters(v){return !!v&&Object.getPrototypeOf(v)===Object.prototype&&Object.keys(v).every(k=>['scope','kind','query','hideOwned'].includes(k))&&['all','favorites','plans'].includes(v.scope)&&['all','tier','other'].includes(v.kind)&&typeof v.query==='string'&&v.query.length<=200&&typeof v.hideOwned==='boolean';}
export function savedTaskItemIds(storage,cls){
 const ids=new Set(),specs=cls==='hunter'?['bm','mm','sv']:['cat','bear','balance','resto'];
 for(const spec of specs)for(const mode of ['pve','pvp']){let p;try{p=JSON.parse(storage.getItem(`${cls}-character-v1-${spec}-${mode}`)||'null')}catch{continue;}
  for(const id of [...Object.values(p?.current||{}),...Object.values(p?.alternatives||{}).flat()])if(Number.isSafeInteger(id)&&id>0)ids.add(id);
 }return ids;
}
export function taskGroups(db,data,cls,{scope='all',kind='all',query='',hideOwned=false,favorites=new Set(),plans=new Set(),owned=new Set()}={}){
 const groups=new Map(),term=query.trim().toLocaleLowerCase();
 for(const i of Object.values(db.items)){
  if(!/任务/.test(i.source?.kind||'')||scope==='favorites'&&!favorites.has(i.id)||scope==='plans'&&!plans.has(i.id)||hideOwned&&owned.has(i.id))continue;
  if(kind==='tier'&&!i.source.upgrade||kind==='other'&&i.source.upgrade)continue;
  const entry=data.items[cls]?.[i.id]||{chains:[],warning:i.custom?'此补充装备的任务链将在展开时在线查询。':'该物品的任务奖励或前置资料尚未核实。'};
  const nodes=[...new Set(entry.chains.flatMap(g=>g.steps))].map(id=>data.quests[id]).filter(Boolean);
  const search=[i.name,i.id,i.source.text,entry.warning,...nodes.flatMap(q=>[q.id,q.name,q.zone,q.objective,q.extra,...(q.start||[]).map(n=>n.name),JSON.stringify(q.conditions)])].join(' ').toLocaleLowerCase();
  if(term&&!search.includes(term))continue;
  const key=entry.chains.length?'quests:'+entry.chains.map(g=>g.reward).sort((a,b)=>a-b).join(','):'item:'+i.id;
  let group=groups.get(key);if(!group){group={key,items:[],entry,nodes,title:entry.chains.map(g=>data.quests[g.reward]?.name||`任务 #${g.reward}`).join('／')||'任务来源待核实'};groups.set(key,group);}group.items.push(i);
 }
 return [...groups.values()].sort((a,b)=>a.title.localeCompare(b.title,'zh-CN'));
}
