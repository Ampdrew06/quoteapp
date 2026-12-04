import {doubleEdwardianBayNumbers} from './doubleEdwardianBayNumbers';
import {buildDoubleEdwardianMemberReview} from './doubleEdwardianMemberReview';
import {buildRingBeamManufactureCuts} from './ringBeamManufactureSchedule';
import {calculateSparHookEnd} from '../geometry/hipPerimeterIntersection';

function openEavesProfile(member,geometry,eaves,truss) {
 const hip=member.kind==='Hip';
 const pitch=member.pitchDeg*Math.PI/180;
 const pitchDeg=pitch*180/Math.PI;
 const raw=eaves[member.facet]?.geometry?.raw??eaves.referenceGeometry.raw;
 // Use the same extension as the current Double Hipped length model.
 const hfc=member.horizontalExtensionMM;
 const vfc=hip?truss.memberDepthMM/Math.cos(pitch)-hfc*Math.tan(pitch):raw.manufacturedPlumbCutHeightMM;
 const hook=member.kind==='Boss rafter'||hip
  ?calculateSparHookEnd({pitchDeg,depthMM:truss.memberDepthMM}):null;
 const topAngle=hook?.topCutOffSquareDeg??(member.kind==='Jack rafter'?0:pitchDeg);
 const correction=hook?.externalEdgeAdjustmentMM??(topAngle===0?-truss.memberDepthMM*Math.tan(pitch):0);
 const length=member.reviewLengthMM,c=Math.cos(pitch),s=Math.sin(pitch);
 const lowerSlope=(length-correction)-hfc/c;
 if(!(vfc>0&&lowerSlope>0))return null;
 return {
  pitchDeg,topAngle,hfc,vfc,
  points:[
   {xMM:0,yMM:0},
   {xMM:-lowerSlope*c,yMM:lowerSlope*s},
   {xMM:hfc-length*c,yMM:vfc+length*s},
   {xMM:hfc,yMM:vfc},
   {xMM:hfc,yMM:0},
  ],
 };
}

export function buildDoubleEdwardianBookDrawings({geometry:g,eaves,ring,truss,memberLengths}){
 const reviews=buildDoubleEdwardianMemberReview(g,memberLengths).map((row,index)=>({...memberLengths[index],...row}));
 const paired=new Set(g.layout.trusses.flatMap(t=>t.legs));
 const members=reviews.filter(member=>!paired.has(member.id)).map(member=>({
  ...member,profile:!member.rearSupport&&Number.isFinite(member.reviewLengthMM)
   ?openEavesProfile(member,g,eaves,truss):null,
 }));
 const byId=new Map(reviews.map(member=>[member.id,member]));
 const trusses=g.layout.trusses.map(row=>({...row,members:row.legs.map(id=>byId.get(id))}));
 const bayNumbers=doubleEdwardianBayNumbers(g.layout.groups);
 const ringBeams=ring.members.map((member,index)=>{
  const beam=member.ringBeam,manufactureRef=g.layout.ringbeams[index].id;
  return {manufactureRef,upstandBayOrder:bayNumbers[member.side],cuts:buildRingBeamManufactureCuts(beam),bays:beam.bayWidthsMM.map(widthMM=>({widthMM}))};
 });
 return {members,trusses,ringBeams,truss,geometry:g};
}
