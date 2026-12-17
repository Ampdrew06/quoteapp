import React from 'react';
import { WorkshopShape } from '../../components/ManufacturingGableTrussPage';
import { buildEdwardianMemberAudit } from '../../lib/Calculations/edwardianMemberAudit';
import { calculateJackHipSetback } from '../../lib/geometry/hipPerimeterIntersection';
import { calculateJackRafterManufactureGeometry } from '../../lib/geometry/jackRafterManufactureGeometry';
import { calculateLeanToGeometry } from '../../lib/geometry/leanToGeometry';
import { buildPShapeEdwardianWorkshopGeometry } from './EdwardianPShapeHipCuts';
import { pShapeMemberPitchDeg } from './EdwardianPShapeManufactureCAD';

const mm = value => `${value.toFixed(1)} mm`;
const planRun = ({ start, end }) => Math.hypot(end.xMM - start.xMM, end.yMM - start.yMM);
const isValleyCut = member => member.connection === 'valley-screwed';

function cutProfile(member, geometry, templates, tail, depthMM) {
  const { connection, group } = member;
  if (isValleyCut(member)) return null;
  if (group === 'Lean-to tail' && connection === 'wallplate' && tail.raw) {
    const raw = tail.raw;
    return {
      facetPitchDeg: pShapeMemberPitchDeg(member),
      internalSlopeLengthMM: tail.rafterInternalLength,
      externalSlopeLengthMM: raw.manufacturedExternalSlopeLengthMM ?? tail.rafterExternalLength,
      horizontalFootCutMM: raw.manufacturedHorizontalFootCutMM,
      verticalFootCutMM: raw.manufacturedPlumbCutHeightMM,
    };
  }
  if (!geometry.valid) return null;
  if (connection === 'ridge') return templates.find(item => item.type === 'truss-member')?.profile;
  if (connection === 'front-boss') {
    const boss = templates.find(item => item.type === 'boss-rafter')?.profile;
    return boss?.valid ? boss : null;
  }
  if (connection !== 'front-hip') return null;
  const facet = group === 'Edwardian front' ? 'front' : 'side';
  const raw = facet === 'front' ? geometry.eaves.referenceGeometry.raw : geometry.eaves.left.geometry.raw;
  const { hipCentrelineSetbackMM } = calculateJackHipSetback({
    hipWidthRunMM: geometry.widthMM / 2,
    hipProjectionRunMM: geometry.ridgeSetbackMM,
    facet,
  });
  const profile = calculateJackRafterManufactureGeometry({
    facetPitchDeg: pShapeMemberPitchDeg(member),
    hipCentrelinePlanRunMM: planRun(member),
    hipCentrelineSetbackMM,
    horizontalFootCutMM: raw.manufacturedHorizontalFootCutMM,
    verticalFootCutMM: raw.manufacturedPlumbCutHeightMM,
    timberDepthMM: depthMM,
  });
  return profile.valid ? profile : null;
}

function profilePoints(profile) {
  const rad = profile.facetPitchDeg * Math.PI / 180;
  const { horizontalFootCutMM: foot, verticalFootCutMM: height, internalSlopeLengthMM: bottom, externalSlopeLengthMM: top } = profile;
  return [
    { xMM: foot, yMM: 0 },
    { xMM: foot - bottom * Math.cos(rad), yMM: bottom * Math.sin(rad) },
    { xMM: -top * Math.cos(rad), yMM: height + top * Math.sin(rad) },
    { xMM: 0, yMM: height },
    { xMM: 0, yMM: 0 },
  ];
}

function connectionName(connection) {
  return {
    'valley-screwed': 'Valley face', 'front-boss': 'Front boss', 'front-hip': 'Front hip',
    'tail-hip': 'Tail hip', 'truss-apex': 'Truss apex', ridge: 'Ridge', wallplate: 'Wallplate',
  }[connection] ?? 'Eaves';
}

function EstimatedRafter({ member }) {
  const rises = member.end.zMM >= member.start.zMM;
  const y1 = rises ? 108 : 40;
  const y2 = rises ? 40 : 108;
  return <>
    <svg viewBox="0 0 430 145" role="img" aria-label={`${member.id} estimated side elevation`}>
      <path d={`M56,${y1} L374,${y2}`} stroke="#52647a" strokeWidth="12" opacity=".25"/>
      <path d={`M56,${y1} L374,${y2}`} stroke="#334155" strokeDasharray="6 4" strokeWidth="2"/>
      <circle cx="56" cy={y1} r="4" fill="#334155"/><circle cx="374" cy={y2} r="4" fill="#334155"/>
      <text x="56" y={y1+23} textAnchor="middle" fontSize="13">{connectionName(member.startConnection)}</text>
      <text x="374" y={y2+23} textAnchor="middle" fontSize="13">{connectionName(member.connection)}</text>
      <text x="215" y="48" textAnchor="middle" fontSize="15" fontWeight="bold">{mm(member.centrelineLengthMM)} centreline</text>
    </svg>
    <p>Estimated · factory confirmation required · {pShapeMemberPitchDeg(member).toFixed(1)}° pitch Confirm the end cuts and allowances before cutting.</p>
  </>;
}

function TrussDiagram({ outer, inner, widthMM, depthMM }) {
  const valley = isValleyCut(inner);
  const ratio = valley ? Math.min(1, planRun(inner) / (widthMM / 2)) : 1;
  const rightX = 215 + 153 * ratio;
  const rightY = 35 + 76 * ratio;
  const refs = `${outer.id} / ${inner.id}`;
  return <figure>
    <figcaption>{refs} · {valley ? 'Valley-interrupted truss' : 'Full truss'}</figcaption>
    <svg viewBox="0 0 430 150" role="img" aria-label={`${refs} truss elevation`}>
      <path d="M62,111 L215,35" fill="none" stroke="#334155" strokeWidth="5"/>
      <path d={`M215,35 L${rightX},${rightY}`} fill="none" stroke="#334155" strokeWidth="5" strokeDasharray={valley ? '6 4' : undefined}/>
      <text x="120" y="64" textAnchor="middle" fontSize="13">{outer.id}</text>
      <text x={(215+rightX)/2} y={(35+rightY)/2-10} textAnchor="middle" fontSize="13">{inner.id}</text>
      {valley ? <text x={rightX+12} y={rightY+5} fontSize="13">Valley</text> : <>
        <path d="M62,124 H368 M62,119 V129 M368,119 V129" fill="none" stroke="#64748b"/>
        <text x="215" y="144" textAnchor="middle" fontSize="13">{mm(widthMM)} internal span</text>
      </>}
    </svg>
    <p>Station {mm(outer.trussStationMM)} from the house wall · {pShapeMemberPitchDeg(outer).toFixed(1)}° pitch</p>
    <p>{valley ? 'Estimated assembly · factory confirmation required.' : `Edwardian leg profiles · ${mm(depthMM)} nominal depth. Confirm the assembly at set-out.`}</p>
  </figure>;
}

export default function EdwardianPShapeRafterDiagrams({ roof, inputs, materials }) {
  const geometry = buildPShapeEdwardianWorkshopGeometry(roof, inputs, materials);
  const templates = buildEdwardianMemberAudit({ geometry }).members;
  const tail = calculateLeanToGeometry({
    widthMM: roof.tailWidthMM,
    projectionMM: roof.tailProjectionMM,
    pitchDeg: roof.tailPitchDeg,
    soffitDepthMM: roof.eaves?.tail.soffit ?? inputs.soffitDepthMM,
    materials,
  });
  const depthMM = Number(materials.rafter_depth_mm ?? 220);
  const { members } = roof.framing;
  const innerByStation = new Map(members.filter(member => member.group === 'Edwardian valley slope' &&
    member.trussStationMM != null).map(member => [member.trussStationMM, member]));
  const pairs = members.filter(member => member.group === 'Edwardian outer slope' &&
    innerByStation.has(member.trussStationMM)).map(outer => [outer, innerByStation.get(outer.trussStationMM)]);
  return <>
    {pairs.length > 0 && <>
      <h3>Truss elevations</h3>
      <div className="p-book-ring-grid">{pairs.map(([outer, inner]) =>
        <TrussDiagram key={outer.id} outer={outer} inner={inner} widthMM={roof.edwardianWidthMM} depthMM={depthMM}/>)}</div>
    </>}
    <h3>Rafter and jack profiles</h3>
    <div className="p-book-ring-grid">{members.map(member => {
      const profile = cutProfile(member, geometry, templates, tail, depthMM);
      const points = profile && profilePoints(profile);
      const hasCut = points?.every(point => Number.isFinite(point.xMM) && Number.isFinite(point.yMM));
      return <figure key={member.id}>
        <figcaption>{member.id} · {member.group}</figcaption>
        {hasCut ? <>
          <WorkshopShape points={points} title={`${member.id} calculated cut profile`} showAngles={false}
            cutPitch={profile.topCutOffSquareDeg ?? profile.facetPitchDeg} footPitch={profile.facetPitchDeg} compact/>
          <p>{member.group === 'Lean-to tail' ? 'Standard Lean-To cut profile' : 'Standard Edwardian cut profile'} · dimensions in mm</p>
        </> : <EstimatedRafter member={member}/>}
      </figure>;
    })}</div>
  </>;
}
