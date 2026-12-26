import * as data from './game/src/game/data.js'; import {createSim} from './game/src/game/sim.js';
const level=data.STAGES.hawker.levels[0]; const sim=createSim({level,stage:data.STAGES.hawker,data,seed:7,recipes:data.RECIPES});
for(let k=0;k<40000&&sim.state.phase!=='ended';k++)sim.update(1/20);
console.log(sim.state.phase,sim.state.time,JSON.stringify(sim.state.customers?.map?.(c=>[c.type,c.patience,c.temper])));
