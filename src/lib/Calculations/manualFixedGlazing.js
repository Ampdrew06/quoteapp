import {computePricing} from '../pricing';

export const fixedGlazingPriceKey = 'glazing_fixed_unit_sell_ex_vat';

export function readFixedGlazingPrice(value) {
 const price = Number(value);
 return value != null && String(value).trim() !== '' && Number.isFinite(price) && price > 0
  ? Number(price.toFixed(2)) : 0;
}

// Keep the existing saved selection key readable, including on older drafts.
export function computeFixedGlazingPricing(materialsCost, materials, extras, value) {
 const cost = readFixedGlazingPrice(value);
 const pricing = computePricing(Number(materialsCost) + cost, materials, {
  ...extras,
  ...(extras.britmetMaterialsCost == null ? {} : {britmetMaterialsCost: Number(extras.britmetMaterialsCost) + cost}),
 });
 return cost ? {...pricing, manualFixedGlazingCost:cost} : pricing;
}
