import {calculateJackHipSetback,calculateSparHookEnd} from '../geometry/hipPerimeterIntersection';
import {calculateHipManufactureGeometryV2} from '../geometry/hipManufactureGeometryV2';
import {EDWARDIAN_BOSS_LOWER_GAP_MM,EDWARDIAN_TERMINAL_TRUSS_ASSEMBLY_MM} from '../Calculations/edwardianMemberAudit';

// Compare timber endpoints without changing the roof outline, take-off or cut list.
export function buildDoubleEdwardianMemberReview(geometry, members) {
 const half=Math.min(geometry.widthMM,geometry.projectionMM)/2;
 return members.map(member=>{
  const {id,kind,lengthMM,rearSupport}=member;
  const pitch=member.pitchDeg??geometry.pitchDeg,cos=Math.cos(pitch*Math.PI/180);
  const hipWidthMM=member.hipWidthRunMM??half,hipProjectionRunMM=member.hipProjectionRunMM??half;
  const hip=calculateHipManufactureGeometryV2({hipWidthMM,effectivePitchRunMM:hipProjectionRunMM,frontPitchDeg:geometry.pitchDeg});
  const hipCos=Math.cos((member.pitchDeg??hip.hipPitchDeg)*Math.PI/180);
  const jack=calculateJackHipSetback({hipWidthRunMM:member.facet==='left'||member.facet==='right'?hipProjectionRunMM:hipWidthMM,hipProjectionRunMM:member.facet==='left'||member.facet==='right'?hipWidthMM:hipProjectionRunMM});
  const boss=calculateSparHookEnd({pitchDeg:pitch});
  const valleyHip=kind==='Hip'&&rearSupport;
  const lowerEnd=valleyHip?'Valley plate long point':rearSupport?'Valley plate face':'Open eaves';
  let adjustmentMM=0;
  let basis='Truss apex';
  if(kind==='Jack rafter'){
   adjustmentMM=jack.hipCentrelineSetbackMM/cos;
   basis='Square end at hip bracket';
  }else if(kind==='Hip'||kind==='Boss rafter'){
   if(!geometry.layout.ridge)return {id,kind,lowerEnd,lengthMM,basis:'Apex connection pending'};
   if(kind==='Hip'){
    adjustmentMM=hip.bossAllowancePlanMM/hipCos-hip.sparHookExternalEdgeAdjustmentMM;
    basis='Regular Edwardian hip connection';
   }else{
    const bossSetback=EDWARDIAN_BOSS_LOWER_GAP_MM+EDWARDIAN_TERMINAL_TRUSS_ASSEMBLY_MM/2-33;
    adjustmentMM=bossSetback/cos-boss.externalEdgeAdjustmentMM;
    basis='Regular Edwardian boss connection';
   }
  }
  // Project half the timber width along the hip to the valley plate face.
  const longPointMM=valleyHip?22.5*hipWidthMM/hipProjectionRunMM/hipCos:0;
  const candidate=lengthMM-adjustmentMM+longPointMM;
  return {id,kind,lowerEnd,lengthMM,reviewLengthMM:candidate>0?candidate:undefined,basis:candidate>0?basis:'Check connection clearance'};
 });
}
