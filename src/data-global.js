// Legacy bridge: the pre-rebuild app reads a global. Removed once every view is ported.
import catalogue from './generated/catalogue.json';
globalThis.BACKSEAT_DATA = catalogue;
