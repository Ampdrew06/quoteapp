import { fixedGlassOptions, fixedGlazingRates, fixedGlazingFittings as fittings, fixedGlazingMarginKey } from '../fixedGlazingOptions';
import { computeFixedGlazingPricing, readFixedGlazingPrice } from './manualFixedGlazing';
import { addRoofVentPricing } from './roofVentPricing';

const legacyGlass = {
  Neutral: 'glazing_fixed_ambi_neutral_12',
  Clear: 'glazing_fixed_ambi_clear_10',
  'Bronze tint': 'glazing_fixed_ambi_bronze_12',
  'Blue tint': 'glazing_fixed_ambi_blue_12',
};
const roundMoney = value => Math.round((value + Number.EPSILON) * 100) / 100;
const rate = value => value == null || String(value).trim() === '' ? NaN : Number(value);
const validRate = value => Number.isFinite(value) && value >= 0;

export function calculateLeanToFixedGlazing(design, geometry, materials, manual, fasciaFinish) {
  if (design.error) return { error: design.error };
  if (!design.opening || readFixedGlazingPrice(manual)) return {};
  const { widthMM, outerMM, finish } = design.opening;
  const count = design.openings?.length ?? 1;
 const external = geometry.manufacturedExternalSlopeLengthMM;
  const internal = geometry.internalRafterLengthMM;
  const area = count * widthMM * outerMM / 1e6;
  const glass = fixedGlassOptions.find(item => item.key === legacyGlass[finish] || item.label === finish);
  if (!glass) return { error: 'Select a priced glass specification in Design / Options.' };

  return priceFixedGlazingMaterials({ materials, fasciaFinish, glass, area, count,
    sideRun: 2 * count * (external + 110), plasterRun: 2 * count * (internal + widthMM),
    capCuts: Array(2 * count).fill(outerMM), lathCuts: Array(2 * count).fill(outerMM) });
}

export function priceFixedGlazingMaterials({ materials, fasciaFinish, glass, area, count,
  sideRun, plasterRun, capCuts, lathCuts, glassAreas = [{glass, area}], extraRows = [] }) {
  const stockForCuts = (cuts, stock) => {
    if (!Number.isFinite(stock) || stock <= 0 || cuts.some(cut => cut > stock)) return null;
    const remaining = [];
    for (const cut of [...cuts].sort((a, b) => b - a)) {
      const bar = remaining.findIndex(length => length >= cut);
      if (bar === -1) remaining.push(stock - cut);
      else remaining[bar] -= cut;
    }
    return remaining.length;
  };
  const capQty = stockForCuts(capCuts, fittings.cap.stockLengthMM);
  const gasketQty = stockForCuts(capCuts, fittings.pressurePlate.stockLengthMM);
  const lathStockMM = Number(materials.lath25x50?.stock_len_m ?? 4.8) * 1000;
  const lathQty = stockForCuts(lathCuts, lathStockMM);
  if ([capQty, gasketQty, lathQty].includes(null)) {
    return { error: 'A glazing side exceeds available capping, angle bead, gasket or lath stock. Use a manual quotation for this bay.' };
  }

  const beadKey = String(fasciaFinish ?? 'white').toLowerCase() === 'white'
    ? 'plaster_bead_white_price' : 'plaster_bead_foiled_price';
  const rows = [];
  const add = (item, quantity, override = materials[item.key] ?? item.cost) => {
    const unitCost = rate(override);
    rows.push({ key: item.key, label: item.label, quantity, unitCost, cost: roundMoney(quantity * unitCost) });
  };
  for (const {glass:specification,area:quantity} of glassAreas) add({ ...specification, label: `${specification.label} glass (m²)` }, quantity);
  add(fixedGlazingRates.find(item => item.key === 'glazing_fixed_blackout_strip'), 2 * count);
  add(fixedGlazingRates.find(item => item.key === 'glazing_fixed_pane_step'), count);
  add(fixedGlazingRates.find(item => item.key === 'glazing_fixed_energy_surcharge'), area);
  add(fittings.foamTape, Math.ceil(sideRun / fittings.foamTape.stockLengthMM));
  add(fittings.flashing, Math.ceil(sideRun / fittings.flashing.stockLengthMM));
  add(fittings.plate, count);
  add({ key: beadKey, label: 'Plaster bead (3 m lengths)' }, Math.ceil(plasterRun / 3000));
  add({ key: 'lath25x50_bar_price', label: '25 × 50 mm side laths (stock lengths)' },
    lathQty, materials.lath25x50_bar_price ?? Number(materials.lath25x50?.price_per_m) * lathStockMM / 1000);
  add(fittings.pressurePlate, gasketQty);
  add(fittings.cap, capQty);
  add(fittings.angleBead, capQty * fittings.angleBead.orderQuantity / fittings.cap.orderQuantity);
  add(fittings.fabrication, capQty / fittings.fabrication.batchQuantity);
  add(fittings.coating, capQty / fittings.coating.batchQuantity);

  for (const { key, label, quantity, unitCost } of extraRows) add({ key, label }, quantity, unitCost);

  const missing = rows.filter(row => !validRate(row.unitCost));
  const margin = rate(materials[fixedGlazingMarginKey]);
  const errors = [];
  if (missing.length) errors.push(`Enter a Materials rate for ${missing.map(row => row.label).join(', ')}.`);
  if (!validRate(margin) || margin >= 100) errors.push('Set the fixed glazing gross margin in Materials → Glazing Options.');
  if (errors.length) return { rows, error: errors.join(' ') };
  const cost = roundMoney(rows.reduce((total, row) => total + row.cost, 0));
  return { rows, cost, margin, net: roundMoney(cost / (1 - margin / 100)) };
}

export function priceLeanToRoof(materialsCost, materials, extras, manual, vents, glazing) {
  const roof = computeFixedGlazingPricing(materialsCost, materials, extras, manual);
  return addRoofVentPricing(addRoofVentPricing(roof, vents), glazing);
}
