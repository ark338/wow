export const normalizeView=v=>v==='tasks'||v==='tier'?'tasks':v==='routes'?'routes':'character';
export function workspaceHash(spec,mode,view){return `#${spec}/${mode}/${view==='tasks'?'tasks':view==='routes'?'character/favorites':'character'}`;}
export function readWorkspaceHash(hash){let parts=[];try{parts=decodeURIComponent(hash.replace(/^#/,'' )).split('/')}catch{}return {spec:parts[0],mode:parts[1],view:parts[2]==='character'&&parts[3]==='favorites'?'routes':normalizeView(parts[2])};}
