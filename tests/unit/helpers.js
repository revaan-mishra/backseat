import { buildCatalogue } from '../../scripts/build-content.mjs';
import { createPlaceIndex } from '../../src/lib/places.js';
import { createPlanner } from '../../src/lib/planner.js';
import { createStateModel } from '../../src/lib/state.js';
import { createStoreResolver } from '../../src/lib/stores.js';

export const D = buildCatalogue();
const allRoutes = [...D.routes, ...D.references];
export const byId = Object.fromEntries([...allRoutes, ...D.pois, ...D.fits, ...D.scenes, ...D.places.map(([id]) => ({ id }))].map(x => [x.id, x]));
export const places = createPlaceIndex(D);
export const state = { saved: [], done: [], hidden: [], liked: [], seen: [] };
export const planner = createPlanner({ D, byId, ...places, state: () => state });
export const model = createStateModel({ D, byId, cleanSession: planner.cleanSession });
export const stores = createStoreResolver(places);
export const resetState = () => { for (const k of Object.keys(state)) state[k] = []; };
