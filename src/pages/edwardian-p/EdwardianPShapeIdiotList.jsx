import React from 'react';
import SummaryIdiotList from '../../components/SummaryIdiotList';
import { buildEdwardianPShapeInternal } from '../../lib/Calculations/edwardianPShapeInternal';
import { buildPShapePerimeter } from '../../lib/Calculations/edwardianPShapePerimeter';
import { buildEdwardianPShapeQuoteMaterials } from '../../lib/Calculations/edwardianPShapeQuoteMaterials';
import { TILE_PRODUCTS } from '../../lib/Calculations/tileProductConfig';
import { pShapeSummarySections } from './EdwardianPShapeSummary';

const item = (label, qty, units, displayQty) => ({ key: label, item: label, qty, units, displayQty });
const fitted = /^(Ringbeam|Wallplate|18 mm valley OSB|Valley boss spar hook|Factory fascia venting|Joist hangers|Jack rafter hooks|Jack rafter brackets|Boss \/ rafter terminals|Spar hooks|D4 glue|1½-inch|Spar-hook factory|32 mm factory|50 mm PIR)/i;
const fmt = value => Number(value.toFixed(3));

export function buildPShapeDespatchList(roof, inputs, materials) {
  const perimeter = buildPShapePerimeter({ ...inputs, roof, materials, colour: inputs.fasciaColour, profile: inputs.gutterProfile });
  const internal = buildEdwardianPShapeInternal({ roof, inputs, materials });
  const automatic = buildEdwardianPShapeQuoteMaterials({ roof, inputs, materials });
  const product = TILE_PRODUCTS[inputs.tileProductId].label;
  const summary = pShapeSummarySections({ automatic, perimeter, internal, roof, product, materials, inputs });
  const stockM = Number(materials.lath_stock_length_m ?? materials.lath25x50?.stock_len_m ?? 4.8);
  const sections = Object.fromEntries(Object.entries(summary).map(([section, rows]) => [section, rows.flatMap(row => {
    if (fitted.test(row.label) || row.qty === 0) return [];
    if (!Number.isFinite(row.qty)) {
      return [item(row.label, 0, '', 'Confirm qty')];
    }
    const order = row.orderQty;
    const display = /laths/i.test(row.label) && Number.isFinite(order)
      ? `${order} × ${stockM} m lengths`
      : /^100 mm PIR/.test(row.label) && Number.isFinite(order) ? `${order} sheets`
      : row.label.startsWith('Tile starter') && Number.isFinite(order) ? `${order} lengths`
      : typeof order === 'string' && order ? order
      : `${fmt(row.qty)} ${row.unit}`;
    return [item(row.label === 'Dry Valley kits' ? 'Metrotile Dry Valley kits' : row.label, row.qty, row.unit, display)];
  })]));
  const paired = roof.framing.trussStationsMM.length;
  const looseMembers = roof.framing.members.length - paired * 2;
  const { osb } = roof.materialsTakeoff;
  sections.assemblies = [
    item('Ring-beams', perimeter.valid ? perimeter.runs.length : 0, 'Ea'),
    item('Horizontal wallplate', 1, 'Ea'),
    item('Sloping wallbars', roof.hips.length - 1, 'Ea'),
    item('Full paired trusses', paired, 'Ea'),
    item('Other rafters and jacks · see member diagrams', looseMembers, 'Ea'),
    item('Standard hips', roof.hips.length, 'Ea'),
    item('Valley hip · factory confirmation required', 1, 'Ea'),
  ].filter(row => row.qty > 0);
  sections.timber.push(item('Valley OSB strips', osb.stripCount, 'strips',
    `${osb.stripCount} × ${osb.stripWidthMM} × ${Math.round(osb.lengthPerStripMM)} mm`));
  if (internal.valid) sections.misc.push({
    ...item('Plasterboard · customer buying guide', internal.plasterboardSheets, 'sheets',
      `${internal.plasterboardSheets} sheets · NOT SUPPLIED`),
    informational: true,
  });
  return { sections, review: !perimeter.valid || !internal.valid || !automatic.covering.valid };
}

export default function EdwardianPShapeIdiotList({ roof, inputs, materials, customer, book = false }) {
  const checklist = buildPShapeDespatchList(roof, inputs, materials);
  return <>
    <p>Check finished assemblies and loose goods before despatch. Confirm the valley hip and any outstanding quantities against the Manufacture Book.</p>
    {checklist.review && <p role="status">Some material groups could not be calculated for this design. Check the Summary before despatch.</p>}
    <SummaryIdiotList compact showTitle={!book} checklist={checklist} inputs={{
      widthMM: roof.widthMM, projMM: roof.projectionMM, pitchDeg: roof.edwardianPitchDeg.toFixed(1),
      tileSystem: inputs.tileProductId, tileColour: inputs.tileColour, plasticsColor: inputs.fasciaColour,
      gutterColor: inputs.gutterColour, gutterProfile: inputs.gutterProfile, customerName: customer?.name ?? (inputs.selectedCustomerId === 'retail' ? 'Retail' : undefined),
      quoteRef: inputs.customerReference,
    }}/>
  </>;
}
