import {resolveGableFixedGlazing} from './gableFixedGlazing';
import {distributeVentRafters,minimumVentRafterGapMM} from './ventRafterSpacing';
import {roofVentOptions} from '../glazingOptions';
import {automaticSupportCentres} from './automaticSupportSpacing';
import {resolveGableSoffitInputs} from './gableSoffitInputs';
import {resolveLeanToRafterLayout} from './leanToRafterLayout';
import {buildCentralBossTrussAudit} from './centralBossTrussAudit';
const radians=deg=>deg*Math.PI/180;
const gableTrussWidthMM=45;

function previewRoofVents(selections, layout, widthMM, projectionMM, cosine) {
 const openings = [], unplaced = [];
 if (!selections || !layout.valid) return {openings,unplaced,lockedCentresMM:[]};
 const halfTrussWidth = gableTrussWidthMM/2;
 const bays = layout.centresMM.slice(1).map((front,index) => {
  const rear = layout.centresMM[index];
  const start = rear + halfTrussWidth, end = front - halfTrussWidth;
  return {index,rear,front,centre:(start+end)/2,width:end-start};
 }).filter(bay => bay.front-halfTrussWidth <= projectionMM);
 const centred = [...bays].sort((a,b) => Math.abs(a.centre-projectionMM/2)-Math.abs(b.centre-projectionMM/2));
 for (const side of ['left','right']) {
  const requests = [];
  const occupied = new Set();
  for (const option of [...roofVentOptions].sort((a,b)=>b.widthMM-a.widthMM)) {
   const count = Number(selections[side]?.[option.code]);
   if (!Number.isSafeInteger(count) || count <= 0) continue;
   const limit = Math.min(count,bays.length);
   for (let index=0;index<limit;index++) requests.push({...option,side,id:`${side}-${option.code}-${index}`});
   if (limit<count) unplaced.push({side,count:count-limit});
  }
  const fits = (vent,bay) => bay.width >= vent.widthMM && vent.heightMM*cosine <= widthMM/2;
  for (const vent of requests) {
   if (vent.bay) continue;
   const chosen = centred.find(bay=>!occupied.has(bay.index)&&fits(vent,bay));
   if (chosen) {vent.bay=chosen;occupied.add(chosen.index);}
   else unplaced.push({side,count:1});
  }
  for (const vent of requests) {
   if (!vent.bay) continue;
   const {bay,...product}=vent;
   const planWidthMM=vent.heightMM*cosine;
   openings.push({...product,bay,xMM:widthMM*(side==='left'?0.25:0.75)-planWidthMM/2,
    yMM:bay.centre-vent.widthMM/2,planWidthMM,planDepthMM:vent.widthMM});
  }
 }
 const unavailable=['left','right'].map(side=>({side,count:unplaced.filter(item=>item.side===side).reduce((sum,item)=>sum+item.count,0)})).filter(item=>item.count>0);
 return {openings,unplaced:unavailable,lockedCentresMM:[...new Set(openings.flatMap(({bay})=>[bay.rear,bay.front]))]};
}

const ventBayKey=bay=>`${bay.rear}:${bay.front}`;
const stepMM=50;

function resolveGableVentTrusses(preview, base, projectionMM, positions, manual) {
 const byBay=new Map();
 for(const vent of preview.openings){
  const wanted=positions?.[vent.id];
  const key=ventBayKey(vent.bay);
  const width=vent.widthMM+gableTrussWidthMM+10;
  const group=byBay.get(key);
  if(group)group.width=Math.max(group.width,width);
  else byBay.set(key,{key,centre:wanted? (wanted.rear+wanted.front)/2:vent.bay.centre,width});
 }
 const groups=[...byBay.values()];
 const makeBays=(moving,delta=0)=>groups.map(group=>{
  const centre=group.centre+(group.key===moving?delta:0);
  return {key:group.key,left:centre-group.width/2,right:centre+group.width/2,centre};
 }).sort((a,b)=>a.left-b.left);
 const valid=bays=>bays.every((bay,index)=>
  bay.left-(bays[index-1]?.right??base.rearCentreMM)>=minimumVentRafterGapMM &&
  bay.right<=projectionMM+gableTrussWidthMM/2 &&
  base.frontCentreMM-bay.right>=minimumVentRafterGapMM);
 const preferred=makeBays();
 const fallback=()=>{
  for(const vent of preview.openings)byBay.get(ventBayKey(vent.bay)).centre=vent.bay.centre;
  return makeBays();
 };
 const bays=valid(preferred)?preferred:fallback();
 if(!bays.length)return {layout:base,preview};
 if(!valid(bays))return {layout:base,preview:{openings:[],lockedCentresMM:[],
  unplaced:['left','right'].map(side=>({side,count:[...preview.openings,...preview.unplaced]
   .filter(item=>item.side===side).reduce((sum,item)=>sum+(item.count??1),0)})).filter(item=>item.count)}};
 const anchors=[base.rearCentreMM,...bays.flatMap(bay=>[bay.left,bay.right]),base.frontCentreMM];
 const matchesManual=manual&&bays.every(bay=>base.centresMM.some((centre,index)=>
  Math.abs(centre-bay.left)<0.01&&Math.abs(base.centresMM[index+1]-bay.right)<0.01));
 const interior=matchesManual?base.centresMM.slice(1,-1):distributeVentRafters({boundaries:anchors,bays,spacingMM:base.targetSpacingMM});
 if(!interior)return {layout:base,preview};
 const centresMM=[base.rearCentreMM,...interior,base.frontCentreMM];
 const openings=preview.openings.map(vent=>{
  const key=ventBayKey(vent.bay),bay=bays.find(item=>item.key===key);
  const shifted=delta=>valid(makeBays(key,delta))?{rear:bay.left+delta,front:bay.right+delta}:undefined;
  return {...vent,bay:{rear:bay.left,front:bay.right},yMM:bay.centre-vent.widthMM/2,
   previousBay:shifted(-stepMM),nextBay:shifted(stepMM)};
 });
 return {
  layout:{...base,manual:!!matchesManual,centresMM,trussCount:centresMM.length,
   secondCentreRetained:Math.abs(centresMM[1]-base.centresMM[1])<0.01,
   gapsMM:centresMM.slice(1).map((centre,index)=>centre-centresMM[index])},
  preview:{...preview,openings,lockedCentresMM:bays.flatMap(bay=>[bay.left,bay.right])},
 };
}

export function buildGableTrussLayout({externalProjectionMM,rearPackerMM=9,joistWidthMM=gableTrussWidthMM,rearCentreMM=rearPackerMM+joistWidthMM/2,targetSpacingMM=665,secondCentreMM=rearCentreMM+targetSpacingMM,minSpacingMM=400,maxSpacingMM=665,trussPositionsMM=null}={}) {
 const end=Number(externalProjectionMM)-joistWidthMM/2,start=Number(rearCentreMM);
 if(trussPositionsMM!=null){
  const edited=resolveLeanToRafterLayout({widthMM:Number(externalProjectionMM),positions:trussPositionsMM,boundaryStartMM:start,boundaryEndMM:end});
  const errors=edited.errors.map(message=>message.replace(/Rafter|rafter/g,'Truss'));
  if(!Number.isFinite(start)||!Number.isFinite(end)||end-start<=48)errors.push('Fixed wall and front trusses must leave more than 48mm between centres.');
  return {valid:errors.length===0,errors,centresMM:edited.centresMM,gapsMM:edited.gapsMM,trussCount:edited.count,rearCentreMM:start,frontCentreMM:end,manual:true,secondCentreRetained:false,minSpacingMM,maxSpacingMM,targetSpacingMM};
 }
 if(![end,start,secondCentreMM,targetSpacingMM,minSpacingMM,maxSpacingMM].every(Number.isFinite)||minSpacingMM<=0||maxSpacingMM<minSpacingMM||end<=start)return {valid:false,errors:['Invalid truss layout dimensions.'],centresMM:[],gapsMM:[]};
 const centresMM=automaticSupportCentres({startMM:start,endMM:end,firstCentreMM:secondCentreMM,spacingMM:targetSpacingMM});
 const anchored=Math.abs((centresMM[1]??0)-secondCentreMM)<1e-7;
 const gapsMM=centresMM.slice(1).map((value,i)=>value-centresMM[i]);
 return {valid:true,errors:[],centresMM,gapsMM,trussCount:centresMM.length,rearCentreMM:start,frontCentreMM:end,secondCentreRetained:!!anchored,minSpacingMM,maxSpacingMM,targetSpacingMM};
}
export function buildGableGeometry({inputs={},materials={}}={}) {
 if(inputs.sideSoffitMode==='specified'&&(inputs.specifiedSideSoffitMM==null||String(inputs.specifiedSideSoffitMM).trim()===''||!Number.isFinite(Number(inputs.specifiedSideSoffitMM))||Number(inputs.specifiedSideSoffitMM)<=0))return {valid:false,errors:['Enter a positive required side soffit size.']};
 inputs=resolveGableSoffitInputs(inputs);
 const widthMM=Number(inputs.widthMM),projectionMM=Number(inputs.projMM),frameMM=Number(inputs.frameThicknessMM??70);
 const leftSoffitMM=Number(inputs.leftSoffitMM??150),rightSoffitMM=Number(inputs.rightSoffitMM??leftSoffitMM),frontOverhangMM=Number(inputs.frontOverhangMM??150);
 const depth=Number(materials.rafter_depth_mm??220),ringHeight=Number(materials.ring_beam_height_mm??40);
 let pitchDeg=Number(inputs.pitchDeg??25);
 const errors=[];
 if(![widthMM,projectionMM,frameMM,leftSoffitMM,rightSoffitMM,frontOverhangMM,depth,ringHeight,pitchDeg].every(Number.isFinite)||widthMM<=0||projectionMM<=0||frameMM<=0||Math.min(leftSoffitMM,rightSoffitMM,frontOverhangMM)<0||pitchDeg<=0||pitchDeg>=90)errors.push('Enter positive roof dimensions and a pitch between 0 and 90 degrees; soffits and overhang may be zero.');
 if(errors.length)return {valid:false,errors};
 const finishDepth=25+3;
 const heightAt=angle=>ringHeight+widthMM/2*Math.tan(radians(angle))+(depth+finishDepth)/Math.cos(radians(angle));
 if(inputs.maxFinishedHeightMM!=null && inputs.maxFinishedHeightMM!=='') {
  const maximum=Number(inputs.maxFinishedHeightMM),target=maximum-5;
  if(!Number.isFinite(maximum)||target<=heightAt(0))return {valid:false,errors:['Maximum finished height is too low for this roof section.']};
  let lo=0,hi=89;
  for(let i=0;i<70;i++){const mid=(lo+hi)/2;if(heightAt(mid)<=target)lo=mid;else hi=mid;}
  pitchDeg=lo;
 }
 const angle=radians(pitchDeg),cos=Math.cos(angle),tan=Math.tan(angle),half=widthMM/2;
 const lip=inputs.sideSoffitMode==='none'?Math.max(25,Number(materials.fascia_lip_mm??25)):0;
 const externalWidthMM=widthMM+2*frameMM+leftSoffitMM+rightSoffitMM+2*lip,externalProjectionMM=projectionMM+frameMM+frontOverhangMM;
 const frontSoffitClearanceMM=5,manufacturingProjectionMM=externalProjectionMM+frontSoffitClearanceMM;
 const baseLayout=buildGableTrussLayout({externalProjectionMM:manufacturingProjectionMM,trussPositionsMM:inputs.gableTrussPositionsMM});
 const defaultLayout=inputs.gableTrussPositionsMM?buildGableTrussLayout({externalProjectionMM:manufacturingProjectionMM}):baseLayout;
 const initialVents=previewRoofVents(inputs.gableVentQuantities,defaultLayout,widthMM,projectionMM,cos);
 const {layout:ventLayout,preview:roofVentPreview}=baseLayout.valid
  ?resolveGableVentTrusses(initialVents,baseLayout,projectionMM,inputs.gableVentBayPositions,inputs.gableTrussPositionsMM)
  :{layout:baseLayout,preview:initialVents};
 const feet=[leftSoffitMM,rightSoffitMM].map((soffit,i)=>{const hfcMM=frameMM+soffit+lip;return {side:i?'right':'left',hfcMM,vfcMM:depth/cos-hfcMM*tan,internalSlopeMM:half/cos,externalSlopeMM:(half+hfcMM)/cos};});
 if(feet.some(f=>f.vfcMM<=0))errors.push('Selected side soffit leaves no positive VFC.');
 const truss=buildCentralBossTrussAudit({widthMM,projectionMM,frontPitchDeg:pitchDeg,trussPitchDeg:pitchDeg,memberDepthMM:depth,ringBeamHeightMM:ringHeight,sideHfcMM:feet[0].hfcMM});
 if(!ventLayout.valid)errors.push(...ventLayout.errors);if(!truss.valid)errors.push(...truss.errors);
 const fixedGlazing=errors.length?null:resolveGableFixedGlazing({layout:ventLayout,vents:roofVentPreview.openings,
  feet,width:widthMM,projection:projectionMM,frame:frameMM,cos,flatWidth:truss.closure.cutLengthMM,
  selections:inputs.gableFixedGlazing});
 const layout=fixedGlazing?.layout??ventLayout;
 return {valid:!errors.length,errors,...(inputs.sideSoffitMode==='none'?{soffitRequestedNone:true,compulsoryFasciaLipMM:lip}:{}),widthMM,projectionMM,frameMM,pitchDeg,leftSoffitMM,rightSoffitMM,frontOverhangMM,externalWidthMM,externalProjectionMM,manufacturingProjectionMM,frontSoffitClearanceMM,ridgeXMM:half,ridgeLengthMM:manufacturingProjectionMM,
  finishedHeightMM:heightAt(pitchDeg),heightSafetyBufferMM:inputs.maxFinishedHeightMM?5:0,feet,layout,truss,
  roofVentPreview,fixedGlazing,
  ringBeams:[{side:'left',lengthMM:manufacturingProjectionMM},{side:'right',lengthMM:manufacturingProjectionMM}],
  assumptions:['Includes 5mm front soffit clearance—do not add again. Both ring-beams and the front truss use manufacturing projection; customer projection and soffit widths are unchanged.','External dimensions follow the agreed frame + soffit / overhang convention.','Ridge remains centred on the internal width. Each side resolves its own HFC/VFC.','Rear truss has the confirmed rear faceplate/packers; PIR cradles support slabs between trusses.','Finished height uses 220mm joist, 25mm lath and 3mm covering; ridge-cap build-up remains to be confirmed.','This is a geometry preview. Pricing, loading list and manufacture outputs are not yet integrated.']};
}
