import {setupAccess} from './access-ui.js';
setupAccess({onUnlock:()=>import('./app.js?v=20261208-transfer1')});
