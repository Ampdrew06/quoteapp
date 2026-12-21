import React from 'react';
import ManufacturingWallplatePly from '../../components/ManufacturingWallplatePly';
import { WorkshopShape } from '../../components/ManufacturingGableTrussPage';
import { VictorianHippedWallplateAssembly } from '../../components/VictorianHippedWallplatePreview';
import { buildVictorianHippedWallplateSchedule } from '../../lib/Manufacturing/victorianHippedWallplateSchedule';

export function buildPShapeWallplateCutSchedule(roof, soffitMM, materials) {
  const tailLeft = roof.tailSide === 'left';
  const hippedTail = roof.tailHipRunMM > 0;
  return buildVictorianHippedWallplateSchedule({
    materials,
    requestedLeftSidePitchDeg: hippedTail&&tailLeft?roof.tailHipPitchDeg:roof.edwardianPitchDeg,
    requestedRightSidePitchDeg: hippedTail&&!tailLeft?roof.tailHipPitchDeg:roof.edwardianPitchDeg,
    geometry: {
      valid: roof.valid,
      widthMM: roof.widthMM + (roof.tailOverhangMM ?? 0),
      projectionMM: roof.tailProjectionMM,
      pitchDeg: roof.tailPitchDeg,
      soffitMM,
      frameMM: Number(materials.side_frame_thickness_mm ?? 70),
      leftEndType: !tailLeft || hippedTail ? 'hip' : 'wall',
      rightEndType: tailLeft || hippedTail ? 'hip' : 'wall',
      facets: [],
    },
  });
}

const mm = value => `${value.toFixed(1)} mm`;
const angle = value => `${value.toFixed(1)}°`;

export default function EdwardianPShapeWallplate({ roof, soffitMM, materials, styleName = "Edwardian P-Shape" }) {
  const schedule = buildPShapeWallplateCutSchedule(roof, soffitMM, materials);
  if (!schedule.valid) {
    return <p role="status">Wallplate cut dimensions are unavailable for this set-out. {schedule.errors.join(' ')}</p>;
  }

  const { assembly, horizontal, wallbars } = schedule;
  const plyGeometry = {
    wallplateAssembly: assembly,
    horizontalWallplateExternalLengthMM: horizontal.topEdgeMM,
    horizontalWallplateInternalLengthMM: horizontal.bottomEdgeMM,
  };
  const needsFaceplateStockLayout = horizontal.bottomEdgeMM > 2400 ||
    horizontal.topEdgeMM / 2 + 300 * Math.max(...wallbars.map(({ pitchDeg }) =>
      Math.cos(pitchDeg * Math.PI / 180))) > 2400;
  const leftBoss = assembly.left?.bossCentrePositionMM ?? 0;
  const rightBoss = assembly.right?.bossCentrePositionMM ?? 0;
  return <>
    {roof.tailOverhangMM>0&&<p>Horizontal wallplate includes {mm(roof.tailOverhangMM)} beyond the {roof.tailSide}-hand tail frame.</p>}
    <p>Cut dimensions use the regular hipped lean-to wallplate rules and the resolved main side pitch. The ply profiles below use the same wallplate assembly.</p>
    <VictorianHippedWallplateAssembly label={`${styleName} rear wallplate and boss assembly`}
      schedule={{ ...schedule, planBossDistanceMM: assembly.internalWidthMM - leftBoss - rightBoss }}/>
    <div className="p-book-ring-grid">
      {wallbars.map(wallbar => {
        const tail = wallbar.side === roof.tailSide;
        const title = `${wallbar.ref} · ${tail ? 'Tail wallbar' : 'Main wallbar'} (${wallbar.side})`;
        return <figure key={wallbar.side}>
          <figcaption>{title}</figcaption>
          <p>Top {mm(wallbar.topEdgeMM)} · Bottom {mm(wallbar.bottomEdgeMM)}</p>
          <p>Foot {mm(wallbar.horizontalFootCutMM)} horizontal × {mm(wallbar.verticalFootCutMM)} vertical</p>
          <WorkshopShape points={wallbar.points} title={title} showAngles={false}
            cutPitch={wallbar.topCutOffSquareDeg} footPitch={wallbar.pitchDeg} compact/>
        </figure>;
      })}
      <figure>
        <figcaption>{horizontal.ref} · Horizontal wallplate</figcaption>
        <p>EWPL {mm(horizontal.topEdgeMM)} · IWPL {mm(horizontal.bottomEdgeMM)} · Depth {mm(horizontal.depthMM)}</p>
        <p>End cuts off square · Left {angle(horizontal.leftCutOffSquareDeg)} · Right {angle(horizontal.rightCutOffSquareDeg)} (0° = square)</p>
        <WorkshopShape points={horizontal.points} title="Horizontal wallplate cutting profile" showAngles={false} compact/>
      </figure>
    </div>
    <h3>Boss joint set-out</h3>
    <p>Measure horizontally inward from the internal frame at each end. A is the top of the joint, B is the boss centre and C is the bottom of the joint.</p>
    <table>
      <thead><tr><th>Side</th><th>A</th><th>B</th><th>C</th><th>Wallbar pitch</th><th>Mitre off square</th></tr></thead>
      <tbody>{wallbars.map(wallbar => {
        const joint = assembly[wallbar.side];
        return <tr key={wallbar.side}>
          <td>{wallbar.side}</td><td>{mm(joint.topPositionMM)}</td><td>{mm(joint.bossCentrePositionMM)}</td>
          <td>{mm(joint.bottomPositionMM)}</td><td>{angle(wallbar.pitchDeg)}</td><td>{angle(wallbar.topCutOffSquareDeg)}</td>
        </tr>;
      })}</tbody>
    </table>
    <h3>Wallplate plywood and packers</h3>
    {needsFaceplateStockLayout && <p>The faceplate drawings show profile dimensions. Plan the additional joints needed for 2400 mm sheets before cutting.</p>}
    <ManufacturingWallplatePly geometry={plyGeometry}/>
  </>;
}
