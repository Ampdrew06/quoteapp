import React from 'react';
import ManufacturingRoofMemberDrawing from '../../components/ManufacturingRoofMemberDrawing';
import { buildEdwardianMemberAudit } from '../../lib/Calculations/edwardianMemberAudit';
import { buildEdwardianGeometry } from '../../lib/geometry/edwardianGeometry';
import { buildPShapeTailHipProfile } from '../../lib/Manufacturing/pShapeTailHipProfile';

export function buildPShapeEdwardianWorkshopGeometry(roof, inputs, materials) {
  const geometry=buildEdwardianGeometry({
    inputs: {
      widthMM: roof.edwardianWidthMM,
      projMM: roof.projectionMM,
      pitchDeg: roof.edwardianPitchDeg,
      frameThicknessMM: materials.side_frame_thickness_mm ?? 70,
      soffitMM: roof.eaves?.main.soffit??inputs.soffitDepthMM,
    },
    materials,
    shortRidgeAdjustment: false,
  });
  if(!geometry.valid||!roof.eaves)return geometry;
  const {base,hfc,vfc}=roof.eaves.main;
  const withEaves=profile=>({...profile,raw:{...profile.raw,
    manufacturedBaseWidthMM:base,manufacturedHorizontalFootCutMM:hfc,manufacturedPlumbCutHeightMM:vfc}});
  return {...geometry,externalFrontMM:base,externalLeftMM:base,externalRightMM:base,eaves:{
    ...geometry.eaves,referenceGeometry:withEaves(geometry.eaves.referenceGeometry),
    left:{...geometry.eaves.left,geometry:withEaves(geometry.eaves.left.geometry)},
  }};
}

export function buildPShapeHipCuts(roof, inputs, materials) {
  const geometry = buildPShapeEdwardianWorkshopGeometry(roof, inputs, materials);
  const hips = buildEdwardianMemberAudit({ geometry }).members.filter(member => member.type === 'hip');
  const cuts = [{ refs: ['H1', 'H2'], label: 'Edwardian hips', profile: hips[0]?.profile }];
  if (roof.tailHipRunMM > 0) {
    const profile = buildPShapeTailHipProfile({
      tailWidthMM: roof.tailWidthMM,
      tailProjectionMM: roof.tailProjectionMM,
      tailPitchDeg: roof.tailPitchDeg,
      sidePitchDeg: roof.tailHipPitchDeg??roof.edwardianPitchDeg,
      tailSide: roof.tailSide,
      soffitDepthMM: roof.eaves?.tail.soffit ?? inputs.soffitDepthMM,
      materials,
    });
    cuts.push({ refs: ['H3'], label: 'Tail hip', profile });
  }
  return cuts;
}

export default function EdwardianPShapeHipCuts({ roof, inputs, materials }) {
  const cuts = buildPShapeHipCuts(roof, inputs, materials);
  const valley = roof.valley.hip;
  return <>
    <div className="p-book-ring-grid">
      {cuts.map(({ refs, label, profile }) => <div key={refs[0]}>
        <h3>{label}</h3>
        {profile?.valid ? <ManufacturingRoofMemberDrawing lengthDecimals={1} group={{
          type: 'hip',
          manufactureRefs: refs,
          quantity: refs.length,
          profile,
        }}/> : <p>{refs.join(' / ')} cut dimensions are unavailable for this set-out.</p>}
      </div>)}
    </div>
    {roof.independentTailHip&&<p>Custom tail side pitch. Confirm the tail hip and valley cuts separately against the workshop set-out.</p>}
    <h3>V1 · Valley hip</h3>
    <p>Pending factory confirmation. Confirm the valley hip cut and rafter connections against the workshop set-out.</p>
    {valley.valid ? <div className="p-book-ring-grid"><ManufacturingRoofMemberDrawing
      lengthDecimals={1} showHipToeNote={false}
      group={{ type: 'hip', manufactureRefs: ['V1'], quantity: 1, profile: valley }}/>
    </div> : <p>Valley hip cut dimensions are unavailable for this set-out.</p>}
  </>;
}
