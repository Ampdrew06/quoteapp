import { fixedGlassOptions } from '../fixedGlazingOptions';
import {resolveLeanToRafterLayout} from './leanToRafterLayout';

import { fixedGlazingWidthMM } from './leanToFixedGlazingLayout';

export const fixedGlazingDefaults={wallplateMM:50,eavesMM:55,stepMM:50,finish:'Ambi-Neutral 1.2',cappingColour:'Grey'};
export { fixedGlazingWidthMM };

const legacySpecifications = {
  Neutral: 'glazing_fixed_ambi_neutral_12',
  Clear: 'glazing_fixed_ambi_clear_10',
  'Bronze tint': 'glazing_fixed_ambi_bronze_12',
  'Blue tint': 'glazing_fixed_ambi_blue_12',
};

export function fixedGlazingDescription({ bayNumber, widthMM, finish, outerMM, innerMM }) {
  return `Fixed glazed unit in bay ${bayNumber}: ${widthMM} mm wide, ${finish}, 24 mm stepped double glazing. Estimated pane lengths: outside ${outerMM} mm, inside ${innerMM} mm.`;
}

export function fixedGlazingCustomerNote({ bayNumber, widthMM, finish, cappingColour }) {
  return `Fixed unit in bay ${bayNumber}: ${widthMM} mm wide, 24 mm stepped double glazing, ${finish}, ${cappingColour} cappings.`;
}

export function leanToFixedPaneLengths(slopeMM,{wallplateMM,eavesMM,stepMM}){
 const values=[slopeMM,wallplateMM,eavesMM,stepMM];
 if(values.some(value=>value==null||String(value).trim()===''||!Number.isFinite(Number(value))||Number(value)<0)||Number(slopeMM)<=0)return null;
 const outerMM=Math.round(Number(slopeMM)+Number(wallplateMM)+Number(eavesMM));
 const innerMM=Math.round(outerMM-Number(stepMM));
 return innerMM>0&&innerMM<outerMM?{outerMM,innerMM}:null;
}

export function buildLeanToFixedGlazing({inputs,materials,geometry,vents}){
 const settings=inputs.leanToFixedGlazing;
 const projection=Number(inputs.internalProjectionMM??inputs.projMM);
 const layout=resolveLeanToRafterLayout({
  widthMM:inputs.internalWidthMM??inputs.widthMM,
  positions:vents?.positions??inputs.leanToRafterPositionsMM,
  firstCentreMM:materials.rafter_first_center_mm??690,
  spacingMM:materials.rafter_spacing_mm??665,
 });
 const bays=layout.valid&&!vents?.error&&projection>0?layout.centresMM.slice(1).flatMap((right,index)=>{
  const left=layout.centresMM[index];
  // 600 mm glass, 47 mm rafter and approximately 6 mm clearance each side.
  if(right-left<659||vents?.openings?.some(vent=>vent.leftRafterMM<right-0.01&&vent.rightRafterMM>left+0.01))return [];
  return [{id:`${left}:${right}`,left,right,index:index+1}];
 }):[];
 if(vents?.fixedGlazingError)return {bays,error:vents.fixedGlazingError};
 if(!settings?.bay&&!settings?.quantity)return {bays,openings:[]};
 const selected=settings.quantity
  ? (vents?.fixedGlazingBays??[]).map(({left,right})=>bays.find(bay=>Math.abs(bay.left-left)<0.001&&Math.abs(bay.right-right)<0.001))
  : [bays.find(item=>item.id===settings.bay)];
 if(!selected.length||selected.some(bay=>!bay))return {bays,error:'Select a glazing bay clear of vents on the current rafter layout.'};
 const sizing=leanToFixedPaneLengths(geometry?.manufacturedExternalSlopeLengthMM,settings);
 if(!sizing)return {bays,error:'Enter valid end allowances and a pane step smaller than the outside pane length.'};
 if(!settings.finish)return {bays,error:'Select a glass specification.'};
 const widthMM=fixedGlazingWidthMM;
 const finish=fixedGlassOptions.find(item=>item.key===legacySpecifications[settings.finish])?.label??settings.finish;
 const cappingColour=settings.cappingColour?.trim()||fixedGlazingDefaults.cappingColour;
 const openings=selected.map(bay=>({...sizing,widthMM,finish,cappingColour,xMM:(bay.left+bay.right-widthMM)/2,
  centreMM:(bay.left+bay.right)/2,planYMM:0,planHeightMM:projection,bayNumber:bay.index}));
 return {bays,openings,opening:openings[0],note:openings.map(fixedGlazingDescription).join(' ')};
}
