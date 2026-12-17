import {getEdwardianPShapeRingbeamClearLengthM} from './edwardianPShapeRingbeam';
import {developEdwardianPShapeFacets} from './edwardianPShapeTiling';
import {buildRoofPlaneLathRows} from './roofPlaneLathRows';
import {chooseSuperQuiltMix} from './insulationIntegrationAudit';
import {pirBoardAllowance} from './pirInsulationRules';
import {resolvePir100SheetRate} from './pir100SheetSupply';

const rate=value=>value==null||value===''||!Number.isFinite(Number(value))||Number(value)<0?null:Number(value);
const area=points=>Math.abs(points.reduce((sum,p,index)=>{
 const q=points[(index+1)%points.length];
 return sum+p.xMM*q.yMM-q.xMM*p.yMM;
},0))/2e6;
const sumArea=facets=>facets.reduce((sum,facet)=>sum+area(facet.outline),0);
const length=({start:a,end:b})=>Math.hypot(a.xMM-b.xMM,a.yMM-b.yMM,a.zMM-b.zMM);
const board=(areaM2,material,waste,price)=>{
 const order=pirBoardAllowance({areaM2,sheetWidthM:material.sheet_w_m,sheetLengthM:material.sheet_h_m,wastePercent:waste});
 return {areaM2,sheets:order?.sheets??null,cost:order&&price!==null?order.sheets*price:null};
};

export function buildEdwardianPShapeInternal({roof,inputs,materials:m}){
 const frame=Number(m.side_frame_thickness_mm??70);
 const internal=developEdwardianPShapeFacets({roof,inputs,tailRun:0});
 const frameLine=developEdwardianPShapeFacets({roof,inputs,tailRun:frame});
 if(!internal.valid||!frameLine.valid)return {valid:false,errors:['Check the internal facets and frame thickness.']};
 const laths=buildRoofPlaneLathRows({facets:internal.facets,maximumSpacingMM:400});
 if(!laths.valid)return laths;
 const ceilingM2=sumArea(internal.facets);
 const frameAreaM2=sumArea(frameLine.facets);

 const memberLengthM=(roof.materialsTakeoff.rafters.centrelineLengthMM+
  [...roof.hips,roof.valley].reduce((total,member)=>total+length(member),0))/1000;
 const netSlabM2=Math.max(0,frameAreaM2-memberLengthM*0.047);
 const cradleM2=memberLengthM*2*0.14;
 const ringPirM2=getEdwardianPShapeRingbeamClearLengthM(roof,inputs.tailHip)*2*0.185;
 const pir50=board(cradleM2+ringPirM2,m.pir50||{},m.pir50?.waste_pct??5,rate(m.pir50?.price_per_sheet));
 const pir100=board(netSlabM2,m.pir100||{},m.slab100_wastage_pct??m.slab100?.wastage_pct??m.pir100?.waste_pct??5,rate(resolvePir100SheetRate(m).sheetPrice));

 const rollWidth=Number(m.superquilt_roll_width_mm??1200);
 const overlap=Number(m.superquilt_overlap_mm??50);
 const waste=Number(m.superquilt_wastage_pct??6);
 if(![rollWidth,overlap,waste].every(Number.isFinite)||rollWidth<=0||overlap<0||overlap>=rollWidth||waste<0)
  return {valid:false,errors:['Check SuperQuilt roll width, overlap and waste in Materials.']};
 const option=size=>(m.superquilt_options||[]).find(row=>Number(row.coverage_m2)===size);
 const price12=rate(m.superquilt_12m_price_each??option(12)?.price_per_roll);
 const price15=rate(m.superquilt_15m_price_each??option(15)?.price_per_roll);
 const nominalM2=ceilingM2/(1-overlap/rollWidth)*(1+waste/100);
 const mix=chooseSuperQuiltMix({requiredNominalM2:nominalM2,price12:price12??0,price15:price15??0});
 const quilt={...mix,nominalM2,cost:(mix.rolls12&&price12===null)||(mix.rolls15&&price15===null)?null:mix.cost};
 const lathRate=rate(m.lath25x50?.price_per_m);
 return {valid:true,ceilingM2,frameAreaM2,cradleM2,ringPirM2,pir50,pir100,quilt,
  laths:{...laths,cost:lathRate===null?null:laths.totalM*lathRate},
  plasterboardSheets:Math.ceil(ceilingM2/2.88-1e-9)};
}
