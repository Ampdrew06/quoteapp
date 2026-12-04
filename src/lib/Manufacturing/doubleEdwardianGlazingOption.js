import { doubleEdwardianBayNumbers } from './doubleEdwardianBayNumbers';
import { developedDoubleEdwardianFacets } from '../geometry/doubleEdwardianSurfaces';
import { fixedGlassOptions } from '../fixedGlazingOptions';
import { estimateFixedGlassStrip, estimateGlassSupportFaces } from './doubleEdwardianGlassEstimate';
import { previewDoubleEdwardianGlass } from './doubleEdwardianGlassPreview';

export const doubleEdwardianGlassLayoutKey = geometry => JSON.stringify([
  geometry.widthMM, geometry.projectionMM, geometry.facetPitches, geometry.ridge,
  geometry.layout.groups.map(group => [group.id, group.centresMM]),
]);

export function doubleEdwardianGlazingSelections(value) {
  return Array.isArray(value) ? value : value ? [value] : [];
}

export function resolveDoubleEdwardianGlazing({ inputs, geometry, tileSurface, frameSurface, ceiling }) {
  const selections = doubleEdwardianGlazingSelections(inputs.doubleEdwardianFixedGlazing);
  if (!selections.length) return null;
  const layoutKey = doubleEdwardianGlassLayoutKey(geometry);
  if (selections.some(selection => selection.layoutKey !== layoutKey)) {
    return { error: 'The roof layout has changed. Remove or reselect the fixed glazing bays before quoting.' };
  }
  const originalNumbers = doubleEdwardianBayNumbers(geometry.layout.groups);
  let resolved = geometry;
  let positions = inputs.memberPositionsMM;
  const units = [];
  const seen = new Set();
  for (const selection of selections) {
    const sourceBay = Number(selection.bayNumber);
    const fail = error => ({ error: `B${sourceBay}: ${error}` });
    if (seen.has(sourceBay)) return fail('A fixed unit is already selected in this bay.');
    seen.add(sourceBay);
    const glass = fixedGlassOptions.find(option => option.key === selection.glassKey);
    if (!glass) return fail('Select a glass specification before quoting.');
    const source = geometry.layout.groups.find(facet => originalNumbers[facet.id].includes(sourceBay));
    if (!source) return fail('Select a numbered bay.');
    const original = [0, ...source.centresMM, source.length];
    const index = originalNumbers[source.id].indexOf(sourceBay);
    const centreMM = selection.centreMM;
    if (centreMM != null && !Number.isFinite(centreMM)) return fail('The fixed glazing position is invalid.');
    const target = centreMM ?? (original[index] + original[index + 1]) / 2;
    const facet = resolved.layout.groups.find(f => f.id === source.id);
    const currentIndex = [...facet.centresMM, facet.length].findIndex(end => end > target);
    const bayNumber = doubleEdwardianBayNumbers(resolved.layout.groups)[facet.id][currentIndex];
    const preview = previewDoubleEdwardianGlass({ inputs:{...inputs, memberPositionsMM:positions},
      geometry:resolved, tileSurface, bayNumber, centreMM, existingUnits:units });
    if (preview.error) return fail(preview.error);
    const { facetId, leftSupportMM, rightSupportMM, estimate } = preview;
    const centre = (leftSupportMM + rightSupportMM) / 2;
    const outline = surface => developedDoubleEdwardianFacets(geometry, surface).find(f => f.id === facetId).outline;
    const frameOutline = outline(frameSurface);
    const frame = estimateFixedGlassStrip(frameOutline, centre);
    const internal = estimateFixedGlassStrip(outline(ceiling), centre);
    if (!frame || !internal) return fail('The selected glazing bay does not fit the frame and ceiling surfaces.');
    const {geometry:nextGeometry, overrides, ...unit} = preview;
    units.push({ ...unit, sourceBay, glass, frame, internal,
      support: estimateGlassSupportFaces(frameOutline, leftSupportMM, rightSupportMM, estimate) });
    resolved = nextGeometry;
    positions = overrides;
  }
  const numbers = doubleEdwardianBayNumbers(resolved.layout.groups);
  for (const unit of units) {
    const facet = resolved.layout.groups.find(f => f.id === unit.facetId);
    const index = facet.centresMM.findIndex(position => Math.abs(position - unit.leftSupportMM) < 0.01);
    unit.bayNumber = numbers[unit.facetId][index + 1];
  }
  return {geometry:resolved, units};
}
