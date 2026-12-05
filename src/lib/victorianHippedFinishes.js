import {tileColoursFor} from './tileColours';

export function resolveVictorianHippedFinishes(inputs = {}) {
 const tileProductId = inputs.tileProductId || 'britmetShingle';
 return {
  tileProductId,
  tileColour: inputs.tileColour || tileColoursFor(tileProductId)[0],
  fasciaColour: inputs.fasciaColour || 'White',
 };
}
