import {buildPShapeTailHipProfile} from '../Manufacturing/pShapeTailHipProfile';
import {automaticSupportCentres} from './automaticSupportSpacing';
import {buildEdwardianPShapeGeometry} from './edwardianPShapeGeometry';
import {buildVictorianPlanGeometry} from './victorianGeometry';
import {getTileProduct} from '../Calculations/tileProductConfig';

const point=(xMM,yMM,zMM=0)=>({xMM,yMM,zMM});
const radians=degrees=>degrees*Math.PI/180;
const area=outline=>Math.abs(outline.reduce((sum,a,index)=>{
 const b=outline[(index+1)%outline.length];
 return sum+a.xMM*b.yMM-b.xMM*a.yMM;
},0))/2;

function facet(id,label,outline,pitchDeg){
 const planAreaMM2=area(outline);
 return {id,label,outline,pitchDeg,planAreaMM2,slopeAreaM2:planAreaMM2/Math.cos(radians(pitchDeg))/1e6};
}

export function buildVictorianPShapeGeometry({frontFacetCount=3,...inputs}={}){
 const fail=message=>({valid:false,errors:[message]});
 const count=Number(frontFacetCount);
 if(inputs.tailSide!=null&&!['left','right'].includes(inputs.tailSide))return fail('Choose the side for the lean-to tail.');
 if(count!==3&&count!==5)return fail('Choose a three- or five-facet Victorian front.');

 // Resolve the common wallplate, boss height, valley and tail before fitting the front.
 // Build in right-tail coordinates and reflect the entire plan once at the end.
 const frame=Number(inputs.materials?.side_frame_thickness_mm??70);
 const soffit=inputs.soffitMode==='custom'?Number(inputs.soffitMM):
  inputs.soffitMode==='none'?0:150;
 const fallbackBase=frame+(inputs.soffitMode==='none'?Number(inputs.materials?.fascia_lip_mm??25):soffit);
 const base=buildEdwardianPShapeGeometry({
  returnBaseWidthMM:fallbackBase,tailBaseWidthMM:fallbackBase,tailEavesExtensionMM:fallbackBase,
  ...inputs,tailSide:'right',
 });
 if(!base.valid)return base;
 const {edwardianWidthMM:width,widthMM:totalWidth,projectionMM:projection,riseMM:rise}=base;
 const tailProjection=base.tailProjectionMM;
 const {start:boss,end:ridge}=base.ridge;
 const main=buildVictorianPlanGeometry({inputs:{
  widthMM:width,projMM:projection,pitchDeg:base.edwardianPitchDeg,cornerAnglesDeg:inputs.victorianCornerAngles??undefined,
  victorianFacetGeometry:inputs.victorianFacetGeometry??undefined,
 },materials:inputs.materials},count);
 if(!main.valid)return main;
 const front=main.internalOutline.slice(1,-1).map(p=>point(p.xMM,p.yMM));
 const first=front[0],last=front.at(-1);
 if(tailProjection>last.yMM+1e-7)
  return fail('The lean-to return reaches the Victorian chamfer. Shorten the tail projection to keep the valley on the straight side facet.');
 const corner=base.valley.end;
 const frontPlanes=main.facets.slice(1,-1);
 const tile=getTileProduct(inputs.tileProductId??'britmetShingle');
 if(frontPlanes.some(f=>f.pitchDeg<tile.minimumPitchDeg-1e-7||f.pitchDeg>=tile.maximumPitchDeg))
  return fail('A Victorian front facet falls outside the selected tile pitch range. Adjust the pitch or roof dimensions.');
 const frontFacets=frontPlanes.map((plane,index)=>facet(`victorian-front-${index+1}`,
  count===3?['Front left','Front centre','Front right'][index]:`Front facet ${index+1}`,
  [front[index],front[index+1],ridge],plane.pitchDeg));
 const facets=[
  facet('victorian-outer-side','Victorian outer side',[point(0,0),first,ridge,boss],base.edwardianPitchDeg),
  ...frontFacets,
  facet('victorian-valley-side','Victorian valley side',[boss,ridge,last,corner],base.edwardianPitchDeg),
  ...base.facets.filter(f=>f.id.startsWith('tail-')).map(f=>({...f,label:f.id==='tail-end'?'Tail end hip':'Lean-to front'})),
 ];

 const firstTailDistanceMM=200;
 const firstTailStation=width+firstTailDistanceMM;
 const tailHead=base.hips[2]?.start;
 const tailHipRun=tailHead?totalWidth-tailHead.xMM:0;
 const endClearance=48;
 if(firstTailStation>=totalWidth-endClearance)
  return fail(`The lean-to tail is too narrow for the ${firstTailDistanceMM} mm rafter datum and outer-edge clearance.`);
 const members=base.framing.members.filter(m=>
  m.group==='Tail end hip'||(m.trussStationMM!=null&&m.trussStationMM<=base.framing.terminalMM+1e-7)
 ).map(m=>({...m,group:m.group.replace('Edwardian','Victorian')}));
 const add=(id,group,start,end,connection)=>{
  const centrelineLengthMM=Math.hypot(end.xMM-start.xMM,end.yMM-start.yMM,end.zMM-start.zMM);
  if(centrelineLengthMM>0.01)members.push({id,group,start,end,connection,centrelineLengthMM});
 };
 // Work back from the fixed rafter centre towards the high end of V1.
 const valleySetOut=automaticSupportCentres({endMM:firstTailStation-boss.xMM}).slice(1,-1);
 valleySetOut.forEach((distance,index)=>{
  const x=firstTailStation-distance;
  const footY=tailProjection*(x-boss.xMM)/(width-boss.xMM);
  add(`tail-valley-${index+1}`,'Lean-to tail',point(x,0,rise),
   point(x,footY,rise*(1-footY/tailProjection)),'valley-screwed');
 });
 const tailSetOut=automaticSupportCentres({startMM:firstTailStation,endMM:totalWidth}).slice(0,-1);
 tailSetOut.forEach((x,index)=>{
  const y=tailHead?Math.max(0,x-tailHead.xMM)*tailProjection/tailHipRun:0;
  add(`tail-eaves-${index+1}`,'Lean-to tail',point(x,y,rise*(1-y/tailProjection)),point(x,tailProjection),
   y>0?'tail-hip':'wallplate');
 });
 // A boss seat that overlaps the internal mitre uses the recorded shop
 // detail. The station stays pinned to the existing boss datum.
 const bossAtMitre=Math.abs(base.framing.terminalMM-tailProjection)<=24;
 for(const member of [...main.intermediateBars,...main.jackRafters]){
  const index=main.facets.findIndex(f=>f.id===member.facetId);
  const plane=main.facets[index];
  const side=index===0||index===main.facets.length-1;
  const dx=plane.end.xMM-plane.start.xMM,dy=plane.end.yMM-plane.start.yMM;
  const height=p=>rise*(dy*(p.xMM-plane.start.xMM)-dx*(p.yMM-plane.start.yMM))/plane.internalLengthMM/plane.planRunMM;
  const start={...member.start,zMM:height(member.start)};
  let end={...member.end,zMM:0};
  let connection=main.intermediateBars.includes(member)?'front-boss':'front-hip';
  if(side&&index>0&&end.yMM<tailProjection){
   const fraction=end.yMM/tailProjection;
   end=point(width/2*(1+fraction),end.yMM,rise*(1-fraction));
   if(end.xMM<=start.xMM+0.01)continue;
   connection='valley-screwed';
  }
  const group=index===0?'Victorian outer slope':side?'Victorian valley slope':facets[index].label;
  add(`V-${member.id}`,group,start,end,connection);
 }
 const mirror=p=>inputs.tailSide==='left'?{...p,xMM:totalWidth-p.xMM}:p;
 const mapLine=line=>({...line,start:mirror(line.start),end:mirror(line.end)});
 const outline=[point(0,0),...front,corner,point(totalWidth,tailProjection),point(totalWidth,0)];
 const hips=[...front.map(end=>({start:ridge,end})),...base.hips.slice(2)];
 const highestPitch=Math.max(...facets.map(f=>f.pitchDeg));
 const finishedHeightMM=Number(inputs.materials?.ring_beam_height_mm??40)+rise+
  (Number(inputs.materials?.rafter_depth_mm??220)+28)/Math.cos(radians(highestPitch));
 if(inputs.maxFinishedHeightMM!==''&&inputs.maxFinishedHeightMM!=null&&finishedHeightMM>Number(inputs.maxFinishedHeightMM)-5+1e-7)
  return fail('The Victorian front exceeds the maximum finished-height setting at this pitch.');
 return {
  valid:true,errors:[],frontFacetCount:count,cornerAnglesDeg:main.cornerAnglesDeg,facetGeometrySpec:main.facetGeometrySpec,
  facetFit:main.customFacetGeometry,
  surveyedFacets:main.facets.map(({internalLengthMM,pitchDeg})=>({internalLengthMM,pitchDeg})),widthMM:totalWidth,projectionMM:projection,mainWidthMM:width,
  tailWidthMM:base.tailWidthMM,tailProjectionMM:tailProjection,mainPitchDeg:base.edwardianPitchDeg,
  tailPitchDeg:base.tailPitchDeg,tailHipPitchDeg:base.tailHipPitchDeg,tailHipRunMM:base.tailHipRunMM,independentTailHip:base.independentTailHip,bossTrussMM:base.framing.terminalMM,riseMM:rise,finishedHeightMM,outline:outline.map(mirror),
  ridge:mapLine(base.ridge),hips:hips.map(mapLine),
  valley:{...mapLine(base.valley),externalFoot:mirror(base.valley.externalFoot)},
  eavesBaseMM:{main:base.eaves?.main.base??inputs.returnBaseWidthMM??fallbackBase,
   tail:base.eaves?.tail.base??inputs.tailBaseWidthMM??fallbackBase,
   tailEnd:base.eaves?.tailEnd?.base??base.eaves?.main.base??inputs.returnBaseWidthMM??fallbackBase},
  alignedEaves:base.eaves,
  tailHipProfile:inputs.tailHip?buildPShapeTailHipProfile({
   tailWidthMM:base.tailWidthMM,tailProjectionMM:tailProjection,tailPitchDeg:base.tailPitchDeg,
   sidePitchDeg:base.tailHipPitchDeg,tailSide:inputs.tailSide??'right',
   soffitDepthMM:base.eaves?.tail.soffit??soffit,materials:inputs.materials,
  }):undefined,
  footRunMM:{main:base.eaves?.main.hfc,tail:base.eaves?.tail.hfc,tailEnd:base.eaves?.tailEnd?.hfc??base.eaves?.main.hfc},
  openTailAllowanceMM:base.openTailAllowanceMM,tailOverhangMM:base.tailOverhangMM,
  tailEnd:inputs.tailHip?'hip':inputs.tailAgainstWall?'wall':'open',
  facets:facets.map(f=>({
   ...f,outline:f.outline.map(mirror),
   eave:(f.id==='victorian-outer-side'?f.outline.slice(0,2):
    f.id==='victorian-valley-side'?f.outline.slice(2,4):
    f.id.startsWith('tail-')?f.outline.slice(1,3):f.outline.slice(0,2)).map(mirror),
   group:f.id==='victorian-outer-side'?'Victorian outer slope':f.id==='victorian-valley-side'?'Victorian valley slope':
    f.id==='tail-front'?'Lean-to tail':f.id==='tail-end'?'Tail end hip':f.label,
  })),
  factoryValley:{
   firstTailRef:'tail-eaves-1',firstTailDistanceMM,
   firstTailFoot:mirror(point(firstTailStation,tailProjection)),bossAtMitre,
  },
  framing:members.map(mapLine),
 };
}
