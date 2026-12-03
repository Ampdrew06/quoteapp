import {resolveLeanToRafterLayout} from './leanToRafterLayout';

export const fixedGlazingDefaults={wallplateMM:50,eavesMM:55,stepMM:50,finish:'Neutral'};
export const fixedGlazingWidthMM=600;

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
 if(!settings?.bay)return {bays};
 const bay=bays.find(item=>item.id===settings.bay);
 if(!bay)return {bays,error:'Select a glazing bay clear of vents on the current rafter layout.'};
 const sizing=leanToFixedPaneLengths(geometry?.manufacturedExternalSlopeLengthMM,settings);
 if(!sizing)return {bays,error:'Enter valid end allowances and a pane step smaller than the outside pane length.'};
 if(!settings.finish)return {bays,error:'Select a glass specification.'};
 const widthMM=fixedGlazingWidthMM;
 const opening={...sizing,widthMM,finish:settings.finish,xMM:(bay.left+bay.right-widthMM)/2,
  planYMM:0,planHeightMM:projection,bayNumber:bay.index};
 const note=`Fixed glazed unit in bay ${bay.index}: ${widthMM} mm wide, ${settings.finish}, 24 mm stepped double glazing. Estimated pane lengths: outside ${sizing.outerMM} mm, inside ${sizing.innerMM} mm.`;
 return {bays,opening,note};
}
