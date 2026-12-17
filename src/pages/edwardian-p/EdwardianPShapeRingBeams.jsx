import React from 'react';
import ManufacturingRingBeamDrawing from '../../components/ManufacturingRingBeamDrawing';
import { buildRingBeam, RING_BEAM_MEMBER_SLOT_WIDTH_MM } from '../../lib/Manufacturing/ringBeamBuilder';
import { buildRingBeamManufactureCuts } from '../../lib/Manufacturing/ringBeamManufactureSchedule';
import { applyRectangularRingBeamJoints } from '../../lib/Manufacturing/rectangularRingBeamJoints';

const slotWidth = RING_BEAM_MEMBER_SLOT_WIDTH_MM;

function memberLayout(roof, run, start, end) {
  const horizontal = start.yMM === end.yMM;
  const along = horizontal ? 'xMM' : 'yMM';
  const across = horizontal ? 'yMM' : 'xMM';
  const direction = Math.sign(end[along] - start[along]);
  const centres = new Set();
  const points = [...roof.framing.members, ...roof.hips, roof.valley].flatMap(line => [line.start, line.end]);
  for (const point of points) {
    if (Math.abs(point.zMM) > 0.001 || Math.abs(point[across] - start[across]) > 0.001) continue;
    const station = direction * (point[along] - start[along]);
    if (station < -0.001 || station > run.inside + 0.001) continue;
    centres.add(Math.round(station * 1000) / 1000);
  }
  const slots = [];
  for (const centre of [...centres].sort((a, b) => a - b)) {
    const left = Math.min(Math.max(centre - slotWidth / 2, 0), Math.max(0, run.inside - slotWidth));
    const right = Math.min(left + slotWidth, run.inside);
    const previous = slots[slots.length - 1];
    if (previous && left <= previous.right) previous.right = Math.max(previous.right, right);
    else slots.push({ left, right });
  }
  const segments = [];
  const bayWidthsMM = [];
  let cursor = 0;
  for (const { left, right } of slots) {
    if (left > cursor) {
      if (segments.length) {
        bayWidthsMM.push(left - cursor);
        segments.push({ type: 'upstand-bay', widthMM: left - cursor, bayNumber: bayWidthsMM.length });
      } else {
        segments.push({ type: 'end-allowance', widthMM: left - cursor, bayLabel: 'End' });
      }
    }
    segments.push({ type: 'member-slot', widthMM: right - left });
    cursor = right;
  }
  if (cursor < run.inside) segments.push({ type: 'end-allowance', widthMM: run.inside - cursor, bayLabel: 'End' });
  return { segments, bayWidthsMM };
}

export function buildPShapeRingBeamDrawings(roof, runs, materials) {
  const [wall, frontOuter, frontInner, valleyToe, tailOuter, tailWall] = roof.outline;
  const endpoints = { outer: [wall, frontOuter], front: [frontOuter, frontInner],
    return: [valleyToe, frontInner], tail: [valleyToe, tailOuter], end: [tailOuter, tailWall] };
  const entries = runs.map((run, index) => {
    const layout = memberLayout(roof, run, ...endpoints[run.id]);
    const radians = run.pitch * Math.PI / 180;
    const depth = Number(materials.rafter_depth_mm ?? 220);
    const ringBeam = buildRingBeam({
      id: run.id, label: run.label, internalLengthMM: run.manufacturedInside ?? run.inside, externalLengthMM: run.outside,
      baseWidthMM: run.base, pitchDeg: run.pitch, soffitDepthMM: run.soffit,
      plumbCutHeightMM: (run.id==='tail'?roof.eaves?.tail.vfc:roof.eaves?.main.vfc)??depth / Math.cos(radians) - run.base * Math.tan(radians),
      bayWidthsMM: layout.bayWidthsMM,
    });
    return { run, ringBeam, layout, manufactureRefs: [`RB${index + 1}`] };
  });
  const [outer, front, innerReturn, tail, end] = entries;
  const [outerFacet, frontFacet] = applyRectangularRingBeamJoints({
    facets: [
      { id: 'facet-left-side', ringBeam: outer.ringBeam },
      { id: 'facet-front', ringBeam: front.ringBeam },
      { id: 'facet-right-side', ringBeam: innerReturn.ringBeam },
    ],
    widthMM: front.run.inside, projectionMM: outer.run.inside, externalWidthMM: front.run.outside,
    externalProjectionMM: outer.run.outside, leftAllowanceMM: outer.run.base, rightAllowanceMM: innerReturn.run.base,
  });
  outer.ringBeam = outerFacet.ringBeam;
  front.ringBeam = frontFacet.ringBeam;
  if (end) {
    const [endFacet] = applyRectangularRingBeamJoints({
      facets: [{ id: 'facet-right-side', ringBeam: end.ringBeam }],
      widthMM: tail.run.inside, projectionMM: end.run.inside, externalProjectionMM: end.run.outside,
      rightAllowanceMM: end.run.base,
    });
    end.ringBeam = endFacet.ringBeam;
  }
  // The internal return does not use the convex joint assigned by the shared helper.
  const provisionalOffsets = { return: roof.eaves?tail.run.base:-tail.run.base, tail: innerReturn.run.base };
  return entries.map(({ run, ringBeam, layout, manufactureRefs }) => {
    const baseOnly = run.id in provisionalOffsets;
    const innerEdge = run.manufacturedInside ?? run.inside;
    const endExtension = innerEdge - run.inside;
    if (baseOnly) {
      const x = provisionalOffsets[run.id];
      ringBeam.layerProfiles.ply9Base = {
        widthMM: run.base, internalEdgeLengthMM: innerEdge, externalEdgeLengthMM: run.outside,
        outline: [{ xMM: 0, yMM: 0 }, { xMM: innerEdge, yMM: 0 },
          { xMM: x + run.outside, yMM: run.base }, { xMM: x, yMM: run.base }],
        provisionalEnds: true,
      };
    }
    const cuts = buildRingBeamManufactureCuts(ringBeam);
    cuts.baseLayout = endExtension>0
      ? [...layout.segments,{type:'end-allowance',widthMM:endExtension,bayLabel:'Overhang'}]
      : layout.segments;
    cuts.baseLayoutLengthMM = innerEdge;
    return { manufactureRefs, quantity: 1, ringBeam, cuts, baseOnly, endExtension };
  });
}

const directions = {
  outer: 'House wall to Edwardian front corner',
  front: 'Outer corner to Edwardian return-side corner',
  return: 'Valley foot to Edwardian front corner',
  tail: 'Valley foot to outer tail corner',
  end: 'Outer tail corner to house wall',
};

export default function EdwardianPShapeRingBeams({ roof, runs, materials }) {
  return <>
    <p>Read each beam in the direction of the set-out below. Bay widths come from the active roof members. Check the valley return and adjoining lean-to joints before cutting.</p>
    {buildPShapeRingBeamDrawings(roof, runs, materials).map(group =>
      <div key={group.ringBeam.id} style={{ marginBottom: 12 }}>
        <p>{directions[group.ringBeam.id]}</p>
        {group.endExtension>0&&<p>{group.endExtension} mm beyond the tail frame · {group.cuts.internalLengthMM} mm manufactured inner edge</p>}
        <ManufacturingRingBeamDrawing group={group} beamLabel={group.ringBeam.label} baseOnly={group.baseOnly}/>
      </div>)}
  </>;
}
