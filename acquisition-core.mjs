export const MARKET='pvp-horde';
export function auctionUrl(id){
 if(!Number.isSafeInteger(Number(id))||Number(id)<1)throw Error('无效物品 ID');
 return `https://wuxianwow.com/ah/trend?item=${Number(id)}&h=${MARKET}`;
}
// IDs only: never interpolate item names or external text into executable Lua.
export function questCommand(ids){
 if(!Array.isArray(ids)||!ids.length||ids.some(n=>!Number.isSafeInteger(n)||n<1))throw Error('无效任务 ID');
 return `/run local l=C_QuestLog;for _,q in ipairs({${[...new Set(ids)].join(',')}}) do print(q,l.IsQuestFlaggedCompleted(q) and "已交付" or l.IsOnQuest(q) and "已接未交" or "未接未交") end`;
}
export function questCommands(ids,maxBytes=255){
 const out=[];let part=[];const bytes=s=>new TextEncoder().encode(s).length;
 for(const id of [...new Set(ids)]){
  if(bytes(questCommand([...part,id]))>maxBytes){if(!part.length)throw Error('命令过长');out.push(questCommand(part));part=[];}
  part.push(id);
 }
 if(part.length)out.push(questCommand(part));return out;
}
export function isCrafted(i){return /制造|制作/.test(i.source?.kind||'');}
export function canAuction(i){
 if(!i||!Number.isSafeInteger(Number(i.id))||Number(i.id)<1||i.binding==='拾取后绑定')return false;
 return isCrafted(i)||['装备后绑定','使用后绑定','不绑定'].includes(i.binding);
}
export function questIds(i){
 const cached=i.source?.questIds;
 if(cached?.length)return cached.filter(Number.isSafeInteger);
 const m=(i.source?.url||'').match(/(?:quests?\/|quest=|quest-)(\d+)/);
 return m?[Number(m[1])]:[];
}
