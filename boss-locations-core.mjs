import {acquisitionEntries} from './routes-core.mjs';
const excluded = new Set(['trash','objective','turnin','chest']);
export function bossDropEntries(db, routes, item) {
 if (!item?.source || item.source.kind.includes('任务')) return [];
 const items = db.items[item.id] ? db.items : {...db.items,[item.id]:item};
 return acquisitionEntries({...db,items},routes,item.id,{includeBases:false})
  .filter(e=>e.relation==='direct' && e.category==='dungeon' && !excluded.has(e.encounter.type))
  .filter((e,n,a)=>a.findIndex(other=>other.key===e.key)===n);
}
export function locateBoss(atlas, entry) {
 const boss=atlas.encounters[entry.key];
 if (!boss) return null;
 const instance=atlas.instances[boss.instance];
 if (!instance) return null;
 return {boss,instance,entry};
}
export function preferredLayer(boss, instance) {
 return boss.position?.points.find(p=>instance.maps.some(m=>m.index===p.layer))?.layer ?? instance.maps[0]?.index ?? null;
}
