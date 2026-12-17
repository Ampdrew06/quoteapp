import {priceVictorianPShapeFixedGlazing} from './victorianPShapeFixedGlazingPricing';
import {fixedGlassOptions} from '../fixedGlazingOptions';
import {calculateRoofVentPricing} from './roofVentPricing';
import {ventRafterThicknessMM} from '../geometry/ventRafterSpacing';
import {victorianPGlazingFraming} from '../geometry/victorianPShapeGlazing';

const length=(a,b)=>Math.hypot(b.xMM-a.xMM,b.yMM-a.yMM,(b.zMM??0)-(a.zMM??0));

function surfaceArea(points,pitch){
 const twicePlanArea=points.reduce((sum,p,index)=>{
  const next=points[(index+1)%points.length];
  return sum+p.xMM*next.yMM-next.xMM*p.yMM;
 },0);
 return Math.abs(twicePlanArea)/2e6/Math.cos(pitch*Math.PI/180);
}

function memberRow(member,ref,group){
 const {start,end}=member;
 return {ref,group,start,end,lengthMM:length(start,end),connection:member.connection};
}

export function buildVictorianPShapeReview({roof,openings,materials,fasciaFinish}){
 const framing=victorianPGlazingFraming(roof,openings).map((member,index)=>memberRow(member,`R${index+1}`,member.group));
 const hips=roof.hips.map((member,index)=>memberRow(member,`H${index+1}`,'Hip'));
 const structure=[...framing,memberRow(roof.ridge,'RG1','Ridge'),...hips,memberRow(roof.valley,'V1','Valley to internal corner')];
 const quantities={};
 const glazing=openings.map(opening=>{
  const facet=opening.bay.facet;
  const areaM2=surfaceArea(opening.corners,facet.pitchDeg);
  const fixed=opening.kind==='fixed';
  const glass=fixed?fixedGlassOptions.find(item=>item.key===opening.specCode):null;
  if(!fixed&&opening.specCode)quantities[opening.specCode]=(quantities[opening.specCode]??0)+1;
  const rate=glass?(materials[glass.key]??glass.cost):null;
  const glassCost=rate!=null&&rate!==''&&Number.isFinite(Number(rate))&&Number(rate)>=0?areaM2*Number(rate):null;
  return {bay:opening.bay.label,facetId:facet.id,facetLabel:facet.label,kind:opening.kind,label:opening.label,
   pitchDeg:facet.pitchDeg,widthMM:opening.widthMM,heightMM:opening.heightMM,
   areaM2,glassCost,eaveStationMM:facet.id==='victorian-valley-side'?opening.centre-facet.eave[1].yMM:opening.centre,
   corners:opening.corners};
 });
 const ventNoggins=openings.filter(opening=>opening.kind==='vent').map(opening=>({
  bay:opening.bay.label,
  quantity:2,
  lengthMM:opening.band[1]-opening.band[0]-ventRafterThicknessMM,
  faceplatesPerNoggin:2,
  faceHeightMM:220,
 }));
 const ventPitches=glazing.filter(unit=>unit.kind==='vent').map(unit=>unit.pitchDeg);
 const ventPricing=calculateRoofVentPricing(quantities,materials,Math.min(90,...ventPitches));
 const facets=roof.facets.map(facet=>{
  const [start,end]=facet.eave;
  const grossM2=facet.slopeAreaM2;
  const openingM2=glazing.filter(unit=>unit.facetId===facet.id).reduce((sum,unit)=>sum+unit.areaM2,0);
  return {id:facet.id,label:facet.label,pitchDeg:facet.pitchDeg,eavesMM:length(start,end),
   grossM2,openingM2,netM2:Math.max(0,grossM2-openingM2)};
 });
 const grossM2=facets.reduce((sum,row)=>sum+row.grossM2,0);
 const openingM2=facets.reduce((sum,row)=>sum+row.openingM2,0);
 return {
  framing,structure,glazing,ventNoggins,facets,grossM2,openingM2,netM2:Math.max(0,grossM2-openingM2),
  eavesMM:facets.reduce((sum,row)=>sum+row.eavesMM,0),
  rafterLengthMM:framing.reduce((sum,row)=>sum+row.lengthMM,0),
  dryValley:roof.valley.takeoff,ventPricing,
  fixedPricing:priceVictorianPShapeFixedGlazing({roof,openings,materials,fasciaFinish}),
 };
}
