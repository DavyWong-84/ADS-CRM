import * as d from './game/src/game/data.js';
const S=d.STAGES; for(const id of d.STAGE_ORDER){const s=S[id]; console.log(id, s.name, Object.keys(s).join(','));}
