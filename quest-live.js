import {fetchSource} from './custom-core.mjs?v=20261210-custom-visibility';
import {questIds} from './acquisition-core.mjs';
let indexPromise;
async function questIndex(){
 return indexPromise||(indexPromise=(async()=>{
  const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),25000);
  try{const r=await fetch('https://wuxianwow.com/data/quests.json',{credentials:'omit',signal:controller.signal});if(!r.ok)throw Error('在线任务索引加载失败');const text=await r.text();if(text.length>10000000)throw Error('任务索引超过大小限制');return new Map(JSON.parse(text).quests.map(q=>[q.id,q]));}finally{clearTimeout(timer);}
 })().catch(e=>{indexPromise=null;throw e}));
}
export async function loadCustomQuestChain(item,cls,data){
 const ids=questIds(item);
 if(!ids.length)return {chains:[],warning:'数据源没有返回此物品的奖励任务 ID，无法可靠生成任务链。'};
 const existing=Object.values(data.items[cls]).flatMap(e=>e.chains);
 if(ids.every(id=>existing.some(g=>g.reward===id)))return {chains:ids.map(id=>existing.find(g=>g.reward===id))};
 const index=await questIndex(),chains=[];let incomplete=false;
 const allowed=q=>(q?.side||q?.tmp?.side)!=='联盟';
 for(const reward of ids){
  if(!allowed(index.get(reward)))continue;
  const seen=new Set(),steps=[],edges={},missing=[];
  async function visit(id,path=[]){
   if(path.includes(id))throw Error('在线资料的任务前置出现循环，请打开来源核对');
   if(seen.has(id))return;if(seen.size>=150)throw Error('任务链过长，请打开来源核对');seen.add(id);
   const q=index.get(id);if(!q){missing.push(id);incomplete=true;return;}
   const page=await fetchSource(`/data/page/quest/${id}.json`),t=page.facts?.questTmp?.[id]||{};
   let pre=t.pre||{any:q.prev||q.tmp?.prev||[]};
   pre=Object.fromEntries(Object.entries(pre).filter(([k,a])=>['any','all'].includes(k)&&Array.isArray(a)).map(([k,a])=>[k,a.filter(n=>Number.isSafeInteger(n)&&n>0&&allowed(index.get(n)))]));
   edges[id]=pre;
   for(const a of Object.values(pre))for(const n of a)await visit(n,[...path,id]);
   data.quests[id]={id,name:q.name||`任务 #${id}`,minLevel:q.min_level||q.tmp?.min_level,zone:(q.zone||q.tmp?.zone||{}).name||'',objective:(q.cache_texts?.[0]||'').replace(/\$B/g,'\n'),start:t.start||[],end:t.end||[],conditions:t,url:`https://wuxianwow.com/quest/${id}`};
   steps.push(id);
  }
  await visit(reward);chains.push({reward,steps,edges,missing});
 }
 return {chains,warning:'自定义物品：根据国服在线任务记录追溯前置，尚未经过本站人工交叉核验；隐藏前置和声望条件可能不完整。'+(incomplete?' 有前置记录缺失。':'')};
}
