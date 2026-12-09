import {setupAccess} from './access-ui.js';
setupAccess({onUnlock:()=>document.body.dataset.class==='hunter'?import('./hunter-app.js?v=20261209-auction-links'):import('./app.js?v=20261209-auction-links')});
