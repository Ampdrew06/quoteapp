import { distributeVentRafters, minimumVentRafterGapMM as gapMM } from './ventRafterSpacing';
import { resolveLeanToRafterLayout } from './leanToRafterLayout';

export const fixedGlazingWidthMM = 600;
const bayMM = 660;
export const maxFixedGlazingUnits = 49;

export function placeLeanToFixedGlazing(layout, inputs, materials) {
  const settings = inputs.leanToFixedGlazing;
  if (!settings?.quantity || layout.error || (inputs.roofStyle ?? inputs.roof_style ?? 'leanTo') !== 'leanTo') return layout;
  const { quantity, centresMM, rafters } = settings;
  const width = Number(inputs.internalWidthMM ?? inputs.widthMM);
  const fail = message => ({ ...layout, fixedGlazingError: message });
  if (!Number.isInteger(quantity) || quantity < 1 || quantity > maxFixedGlazingUnits || !(width > 0)) {
    return fail('Enter a valid roof width and fixed glazing quantity.');
  }

  const ventBays = layout.openings.map(vent => ({ left: vent.leftRafterMM, right: vent.rightRafterMM }));
  const spans = [...ventBays, { left: width }].map((bay, index) => ({
    left: ventBays[index - 1]?.right ?? 0,
    right: bay.left,
    count: 0,
  }));
  const space = (span, count) => (span.right - span.left - count * bayMM) / (count + 1);
  let centres = centresMM;
  if (!centres) {
    for (let index = 0; index < quantity; index++) {
      const span = spans.reduce((best, current) => !best || space(current, current.count + 1) > space(best, best.count + 1) ? current : best, null);
      if (space(span, span.count + 1) < gapMM) return fail('There is not enough room for another fixed glazed unit.');
      span.count++;
    }
    centres = spans.flatMap(span => Array.from({length:span.count}, (_, index) =>
      span.left + bayMM / 2 + index * bayMM + (index + 1) * space(span, span.count)));
  }
  if (!Array.isArray(centres) || centres.length !== quantity || centres.some(centre => !Number.isFinite(centre))) {
    return fail('Check the fixed glazing centres.');
  }
  const fixedGlazingBays = centres.map(centreMM => ({
    centreMM, left: centreMM - bayMM / 2, right: centreMM + bayMM / 2,
  })).sort((a, b) => a.left - b.left);
  const bays = [...fixedGlazingBays, ...ventBays].sort((a, b) => a.left - b.left);
  if (bays.some((bay,index) => bay.left - (bays[index-1]?.right ?? 0) < gapMM) || width - bays.at(-1).right < gapMM) {
    return fail('Leave room for the rafters between the glazing, vents and roof edges.');
  }
  const spacingMM = Number(materials.rafter_spacing_mm ?? 665);
  const lockedCentresMM = bays.flatMap(bay => [bay.left, bay.right]);
  const automaticPositions = spacingMM >= gapMM
    ? distributeVentRafters({boundaries:[0,...lockedCentresMM,width],bays,spacingMM})
    : null;
  if (!automaticPositions) return fail('Check the rafter spacing and glazing layout.');
  const positions = rafters ?? automaticPositions;
  const resolved = resolveLeanToRafterLayout({widthMM:width,positions});
  if (!resolved.valid || lockedCentresMM.some(centre => !resolved.centresMM.some(value => Math.abs(value-centre)<0.001)) ||
      resolved.centresMM.some(centre => bays.some(bay => centre>bay.left+0.001 && centre<bay.right-0.001))) {
    return fail('Keep the glazing and vent supports in place and their bays clear.');
  }
  return {...layout, positions, automaticPositions, lockedCentresMM, fixedGlazingBays};
}
