import { buildDoubleEdwardianGeometry } from '../geometry/doubleEdwardianGeometry';
import { developedDoubleEdwardianFacets } from '../geometry/doubleEdwardianSurfaces';
import { doubleEdwardianBayNumbers } from './doubleEdwardianBayNumbers';
import { estimateFixedGlassStrip } from './doubleEdwardianGlassEstimate';

const spacing = 665;
const minimumGap = 49;
const same = (a, b) => Math.abs(a - b) < 0.01;

export function nextDoubleEdwardianGlassCentre(unit, facet, direction) {
  const centre = (unit.leftSupportMM + unit.rightSupportMM) / 2;
  const half = spacing / 2;
  const step = 50;
  let next = centre + direction * step;
  const middle = facet.length / 2;
  if (centre !== middle && (centre - middle) * (next - middle) <= 0) next = middle;

  // Seat against a locked support before jumping onto its other side.
  const locks = [...facet.lockedCentresMM].sort((a,b)=>direction*(a-b));
  const lock = locks.find(position => direction > 0
    ? position >= unit.rightSupportMM - 0.01 && position < next + half + minimumGap
    : position <= unit.leftSupportMM + 0.01 && position > next - half - minimumGap);
  if (lock != null) {
    const nearSide = lock - direction * half;
    if (same(centre, nearSide)) next = lock + direction * half;
    else if (Math.abs(nearSide - centre) <= step) next = nearSide;
    else next = nearSide - direction * minimumGap;
  }

  const min = half + minimumGap;
  const max = facet.length - min;
  if (lock == null) next = Math.max(min, Math.min(max, next));
  return next >= min && next <= max && direction * (next - centre) > 0.01 ? next : undefined;
}

function reSpaceGlazingFacet(group, protectedCentres, openings) {
  const anchors = [...new Set(protectedCentres)].sort((a, b) => a - b);
  const centres = [...anchors];
  const fromCorner = (run, position) => {
    // Work towards the corner from the nearest fixed support. Split the
    // remaining span if standard spacing would leave a very short corner jack.
    let remainder = run;
    while (remainder - spacing > 72) {
      remainder -= spacing;
      centres.push(position(remainder));
    }
    if (remainder > spacing + 0.01) centres.push(position(remainder / 2));
  };
  fromCorner(anchors[0], position => position);
  for (let index = 1; index < anchors.length; index++) {
    const start = anchors[index - 1], end = anchors[index];
    if (openings.some(([left, right]) => start >= left - 0.01 && end <= right + 0.01)) continue;
    const bays = Math.ceil((end - start - 0.01) / spacing);
    for (let bay = 1; bay < bays; bay++) centres.push(start + (end - start) * bay / bays);
  }
  fromCorner(group.length - anchors.at(-1), position => group.length - position);
  return centres.sort((a, b) => a - b);
}

export function previewDoubleEdwardianGlass({ inputs, geometry, tileSurface, bayNumber, existingUnits = [], centreMM }) {
  const fail = error => ({ error });
  const numbers = doubleEdwardianBayNumbers(geometry.layout.groups);
  const group = geometry.layout.groups.find(facet => numbers[facet.id].includes(bayNumber));
  if (!group) return fail('Select a numbered bay.');
  const index = numbers[group.id].indexOf(bayNumber);
  const boundaries = [0, ...group.centresMM, group.length];
  const originalCentre = (boundaries[index] + boundaries[index + 1]) / 2;
  const bossCentres = group.members
    .filter(member => member.kind === 'Boss rafter' && (centreMM == null || group.id === 'front' || group.id === 'rear'))
    .map(member => member.positionMM);
  const protectedCentres = [...group.lockedCentresMM, ...bossCentres, ...group.ventSupportCentresMM, ...existingUnits.filter(unit => unit.facetId === group.id).flatMap(unit => [unit.leftSupportMM, unit.rightSupportMM])];
  const candidateCentres = [originalCentre, ...protectedCentres.flatMap(centre => [centre - spacing / 2, centre + spacing / 2])];
  const ordered = centreMM == null
    ? [...new Set(candidateCentres)].sort((a,b) => Math.abs(a-originalCentre)-Math.abs(b-originalCentre))
    : [centreMM];
  const ventSignature = roof => JSON.stringify(roof.layout.ventOpenings.map(vent => [vent.id, vent.facetId, vent.supportCentresMM]));
  const currentVents = ventSignature(geometry);
  const tile = tileSurface.facets.find(facet => facet.id === group.id);
  const developed = developedDoubleEdwardianFacets(geometry, tileSurface).find(facet => facet.id === group.id);
  const opposite = geometry.ridgeParallelToFront && ['front','rear'].includes(group.id)
    ? geometry.layout.groups.find(facet => facet.id === (group.id === 'front' ? 'rear' : 'front')) : null;
  const trussCentres = geometry.layout.trusses.map(truss => truss.positionMM ??
    group.members.find(member => truss.legs.includes(member.id))?.positionMM).filter(Number.isFinite);

  for (const centre of ordered) {
    if (centreMM == null && (centre <= boundaries[index] || centre >= boundaries[index+1])) continue;
    const left = centre - spacing / 2, right = centre + spacing / 2;
    if (left < minimumGap || group.length - right < minimumGap) continue;
    const overlapsVent = geometry.layout.ventOpenings.some(vent =>
      vent.facetId === group.id && left < Math.max(...vent.supportCentresMM) - 0.01 &&
      right > Math.min(...vent.supportCentresMM) + 0.01);
    const overlapsGlass = existingUnits.some(unit => unit.facetId === group.id &&
      left < unit.rightSupportMM - 0.01 && right > unit.leftSupportMM + 0.01);
    if (overlapsVent || overlapsGlass) continue;
    const inConflict = position => position > left-minimumGap && position < right+minimumGap &&
      !same(position,left) && !same(position,right);
    if (protectedCentres.some(inConflict)) continue;
    const estimate = estimateFixedGlassStrip(developed.outline, centre);
    if (!estimate) continue;
    const openings = [
      [left, right],
      ...existingUnits.filter(unit => unit.facetId === group.id).map(unit => [unit.leftSupportMM, unit.rightSupportMM]),
      ...geometry.layout.ventOpenings.filter(vent => vent.facetId === group.id)
        .map(vent => [Math.min(...vent.supportCentresMM), Math.max(...vent.supportCentresMM)]),
    ];
    const centres = centreMM == null
      ? [...group.centresMM.filter(position => !inConflict(position) && !same(position,left) && !same(position,right)), left, right].sort((a, b) => a - b)
      : reSpaceGlazingFacet(group, [...protectedCentres.filter(position => !same(position,left) && !same(position,right)), left, right], openings);
    const removed = group.centresMM.filter(position=>!centres.some(next=>same(position,next)));
    const added = centres.filter(position=>!group.centresMM.some(previous=>same(position,previous)));
    const overrides = {...inputs.memberPositionsMM,[group.id]:centres};
    const changes = [{facet:group.name,removed,added}];

    if (opposite && (removed.some(position=>trussCentres.some(t=>same(position,t))) ||
        (left >= geometry.ridge[0].x && right <= geometry.ridge[1].x))) {
      const pairedAdded = added.filter(position=>position >= geometry.ridge[0].x && position <= geometry.ridge[1].x);
      const pairedRemoved = opposite.centresMM.filter(position=>removed.some(t=>same(position,t)));
      if (pairedRemoved.some(position=>[...opposite.lockedCentresMM,...opposite.ventSupportCentresMM,...opposite.members.filter(member => member.kind === 'Boss rafter').map(member => member.positionMM)].some(t=>same(position,t)))) continue;
      const pairedCentres=opposite.centresMM.filter(position=>!pairedRemoved.includes(position));
      const newOpposite=pairedAdded.filter(position=>!pairedCentres.some(t=>same(t,position)));
      overrides[opposite.id]=[...pairedCentres,...newOpposite].sort((a,b)=>a-b);
      if (overrides[opposite.id].some((p,i,values)=>i>0&&p-values[i-1]<minimumGap)) continue;
      if (pairedRemoved.length||newOpposite.length)changes.push({facet:opposite.name,removed:pairedRemoved,added:newOpposite});
    }

    const preview = buildDoubleEdwardianGeometry({...inputs, memberPositionsMM:overrides});
    if (!preview.valid || ventSignature(preview)!==currentVents) continue;
    if (existingUnits.some(unit => {
      const centres = preview.layout.groups.find(facet => facet.id === unit.facetId).centresMM;
      const index = centres.findIndex(position => same(position, unit.leftSupportMM));
      return index < 0 || !same(centres[index + 1], unit.rightSupportMM);
    })) continue;
    const applied = preview.layout.groups.find(facet=>facet.id===group.id).centresMM;
    if (protectedCentres.some(position => !applied.some(next => same(position, next)))) continue;
    const bayIndex = applied.findIndex(position=>same(position,left));
    if (bayIndex<0 || !same(applied[bayIndex+1],right)) continue;
    const run = p => group.id==='left'?p.x:group.id==='right'?geometry.widthMM-p.x:group.id==='rear'?p.y:geometry.projectionMM-p.y;
    const minRun = Math.min(...tile.points.map(run));
    const outline = estimate.points.map(point=>{
      const depth = minRun + point.yMM * tile.cos;
      const datum = group.point(point.xMM);
      if(group.id==='left') return {...datum,x:depth};
      if(group.id==='right') return {...datum,x:geometry.widthMM-depth};
      if(group.id==='rear') return {...datum,y:depth};
      return {...datum,y:geometry.projectionMM-depth};
    });
    return { geometry:preview, overrides, changes, outline, estimate, leftSupportMM: left, rightSupportMM: right, facetId: group.id, bayNumber:doubleEdwardianBayNumbers(preview.layout.groups)[group.id][bayIndex+1] };
  }
  return fail('The glass supports cannot fit this bay without moving protected rafters or disturbing a vent or fixed unit.');
}
