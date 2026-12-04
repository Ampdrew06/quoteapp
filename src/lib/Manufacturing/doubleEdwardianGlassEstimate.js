import { developedDoubleEdwardianFacets } from '../geometry/doubleEdwardianSurfaces';
import { doubleEdwardianBayNumbers } from './doubleEdwardianBayNumbers';

const widthMM = 600;
const supportCentresMM = 665;
const tolerance = 0.001;

function clipAtX(points, boundary, sign) {
  return points.flatMap((start, index) => {
    const end = points[(index + 1) % points.length];
    const a = sign * (start.xMM - boundary);
    const b = sign * (end.xMM - boundary);
    const result = a >= 0 ? [start] : [];
    if ((a < 0 && b > 0) || (a > 0 && b < 0)) {
      result.push({ xMM: boundary, yMM: start.yMM + (end.yMM - start.yMM) * a / (a - b) });
    }
    return result;
  });
}

const clipStrip = (points, left, right) => clipAtX(clipAtX(points, left, 1), right, -1);
const edges = points => points.map((a, i) => [a, points[(i + 1) % points.length]]);
const length = (a, b) => Math.hypot(a.xMM - b.xMM, a.yMM - b.yMM);

function sideLength(points, xMM) {
  const values = points.filter(p => Math.abs(p.xMM - xMM) < tolerance).map(p => p.yMM);
  return values.length ? Math.max(...values) - Math.min(...values) : 0;
}

export function estimateFixedGlassStrip(outline, centreMM, glassWidthMM = widthMM) {
  const left = centreMM - glassWidthMM / 2, right = centreMM + glassWidthMM / 2;
  const points = clipStrip(outline, left, right);
  const eaves = Math.min(...outline.map(p => p.yMM));
  const base = points.filter(p => Math.abs(p.yMM - eaves) < tolerance).map(p => p.xMM);
  const leftCapMM = sideLength(points, left), rightCapMM = sideLength(points, right);
  if (base.length < 2 || Math.max(...base) - Math.min(...base) < glassWidthMM - tolerance ||
      leftCapMM <= tolerance || rightCapMM <= tolerance) return null;

  const areaM2 = Math.abs(edges(points).reduce((sum, [a, b]) => sum + a.xMM * b.yMM - b.xMM * a.yMM, 0)) / 2e6;
  const hipLengthsMM = edges(points).filter(([a, b]) =>
    Math.abs(a.xMM - b.xMM) > tolerance && Math.abs(a.yMM - b.yMM) > tolerance
  ).map(([a, b]) => length(a, b));
  return { points, areaM2, leftCapMM, rightCapMM, hipLengthsMM, shape: hipLengthsMM.length ? 'Shaped' : 'Rectangular' };
}

export function estimateGlassSupportFaces(frameOutline, leftSupportMM, rightSupportMM, estimate) {
  const supportOutline = estimate ? clipStrip(frameOutline, leftSupportMM, rightSupportMM) : [];
  const centreMM = (leftSupportMM + rightSupportMM) / 2;
  const supportLengthMM = estimate ?
    sideLength(supportOutline, leftSupportMM) +
    sideLength(supportOutline, rightSupportMM) +
    (estimateFixedGlassStrip(frameOutline, centreMM)?.hipLengthsMM ?? []).reduce((sum, value) => sum + value, 0) : 0;
  return { supportLengthMM, plyAreaM2: supportLengthMM * 90 / 1e6, pirAreaM2: supportLengthMM * 130 / 1e6 };
}

export function doubleEdwardianGlassBays(geometry, tileSurface, frameSurface) {
  const numbers = doubleEdwardianBayNumbers(geometry.layout.groups);
  const facets = developedDoubleEdwardianFacets(geometry, tileSurface);
  const frameFacets = developedDoubleEdwardianFacets(geometry, frameSurface);
  return geometry.layout.groups.flatMap(group => {
    const outline = facets.find(facet => facet.id === group.id).outline;
    const frameOutline = frameFacets.find(facet => facet.id === group.id).outline;
    const boundaries = [0, ...group.centresMM, group.length];
    return boundaries.slice(1).map((end, i) => {
      const centreMM = (boundaries[i] + end) / 2;
      const leftSupportMM = centreMM - supportCentresMM / 2;
      const rightSupportMM = centreMM + supportCentresMM / 2;
      const bayNumber = numbers[group.id][i];
      const edge = leftSupportMM <= tolerance || rightSupportMM >= group.length - tolerance;
      const clashesWithVent = geometry.layout.ventOpenings?.some(vent =>
        vent.facetId === group.id && vent.supportCentresMM.length >= 2 &&
        leftSupportMM < Math.max(...vent.supportCentresMM) - tolerance &&
        rightSupportMM > Math.min(...vent.supportCentresMM) + tolerance);
      const estimate = edge || clashesWithVent ? null : estimateFixedGlassStrip(outline, centreMM);
      return {
        ...estimateGlassSupportFaces(frameOutline, leftSupportMM, rightSupportMM, estimate),
        bayNumber, facet: group.name, estimate, leftSupportMM, rightSupportMM,
        reason: clashesWithVent ? 'Conflicts with the vent supports.' : edge ? 'Proposed support centres reach the facet boundary.' : 'The 600 mm glass does not fit the tile outline at the eaves.',
      };
    });
  }).sort((a,b) => a.bayNumber - b.bayNumber);
}
