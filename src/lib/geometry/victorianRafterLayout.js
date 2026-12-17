import {buildVictorianFixedGlazing} from './victorianFixedGlazing';
import {resolveVictorianHippedFacetVents} from './victorianHippedVentLayout';
import {resolveEdwardianVents} from './edwardianVentLayout';
import {resolveLeanToRafterLayout} from './leanToRafterLayout';
import {resolveEdwardianRearTrusses} from './edwardianSideLayout';

export function victorianConnectionAt(connections,position){
 return connections?.find(row=>Math.abs(row.positionMM-position)<0.001)?.connection;
}

export function applyVictorianRafterLayout({geometry:g,inputs,jackAt}) {
 const errors=[];
 let layout=g.layout;
 if(inputs.victorianRearTrussPositionsMM!=null){
  const edited=resolveEdwardianRearTrusses(inputs.victorianRearTrussPositionsMM,g.terminalTrussCentreMM);
  if(!edited.valid)errors.push(...edited.errors);else layout={...layout,...edited};
 }
 const selections=inputs.victorianVentQuantities??{};
 const openings=[],unplaced=[],lockedByFacet={};
 const leftFacet=g.facets[0],rightFacet=g.facets.at(-1);
 const units=Array.isArray(inputs.victorianFixedGlazing)?inputs.victorianFixedGlazing:[];
 const sidePitch=Math.min(leftFacet.pitchDeg,rightFacet.pitchDeg);
 const rear=resolveEdwardianVents({
  inputs:{edwardianVentQuantities:{left:selections[leftFacet.id],right:selections[rightFacet.id]},edwardianVentCentres:inputs.victorianVentCentres,
   edwardianFixedGlazing:units.flatMap(unit=>unit.facetId===leftFacet.id?[{...unit,facetId:'left'}]:
    unit.facetId===rightFacet.id?[{...unit,facetId:'right',centreMM:rightFacet.internalLengthMM-unit.centreMM}]:[]) },
  widthMM:g.widthMM,projectionMM:g.projectionMM,ridgeEndYMM:g.ridgeEndYMM,terminalTrussCentreMM:g.terminalTrussCentreMM,
  pitchDeg:sidePitch,frontPositions:[],rearPositions:layout.centresMM.slice(1,-1),
 });
 if(rear.rearLocked.length){
  const edited=resolveEdwardianRearTrusses(rear.rearPositions,g.terminalTrussCentreMM);
  if(!edited.valid)errors.push(...edited.errors);
  else layout={...layout,...edited,manual:inputs.victorianRearTrussPositionsMM!=null,
   secondCentreRetained:Math.abs(edited.centresMM[1]-696.5)<0.01};
  lockedByFacet[leftFacet.id]=rear.rearLocked;
  lockedByFacet[rightFacet.id]=rear.rearLocked;
 }
 const sideFacet=side=>side==='left'?leftFacet:rightFacet;
 for(const vent of rear.openings){
  const f=sideFacet(vent.side);
  const ratio=Math.cos(f.pitchDeg*Math.PI/180)/Math.cos(sidePitch*Math.PI/180);
  const centreX=vent.corners.reduce((sum,point)=>sum+point.xMM,0)/4;
  const project=point=>({...point,xMM:centreX+(point.xMM-centreX)*ratio});
  openings.push({...vent,facetId:f.id,corners:vent.corners.map(project),buttonPoints:vent.buttonPoints.map(project),hinge:project(vent.hinge)});
 }
 unplaced.push(...rear.unplaced.map(item=>({...item,facetId:sideFacet(item.side).id})));
 let intermediateBars=[...g.intermediateBars],jackRafters=[...g.jackRafters];
 const check=(positions,length,start=24)=>resolveLeanToRafterLayout({widthMM:length,positions,boundaryStartMM:start,boundaryEndMM:length-24});
 for(const [i,f] of g.facets.entries()){
  const side=i===0?'left':i===g.facets.length-1?'right':null;
  let positions=side?inputs.victorianSideJackPositionsMM?.[side]:inputs.victorianFacetPositionsMM?.[f.id];
  const connections=!side&&g.frontFacetCount===3?inputs.victorianRafterConnections?.[f.id]:undefined;
  const connectionAt=position=>victorianConnectionAt(connections,position);
  if(connections?.length&&positions==null){
   positions=[...intermediateBars,...jackRafters].filter(r=>r.facetId===f.id).map(r=>r.positionMM).sort((a,b)=>a-b);
  }
  if(!side&&selections[f.id]){
   const existing=[...intermediateBars,...jackRafters].filter(r=>r.facetId===f.id).map(r=>r.positionMM);
   const bossCentres=[...new Set([
    ...intermediateBars.filter(r=>r.facetId===f.id&&connectionAt(r.positionMM)!=='jack').map(r=>r.positionMM),
    ...(positions??[]).filter(position=>connectionAt(position)==='boss'),
   ])];
   const ridgeAlong=((g.ridge.xMM-f.start.xMM)*(f.end.xMM-f.start.xMM)+
    (g.ridge.yMM-f.start.yMM)*(f.end.yMM-f.start.yMM))/f.internalLengthMM;
   const clearOpening=({left,right,low,high})=>bossCentres.every(centre=>{
    const near=centre+(ridgeAlong-centre)*low/f.planRunMM,far=centre+(ridgeAlong-centre)*high/f.planRunMM;
    return Math.max(near,far)<left-24||Math.min(near,far)>right+24;
   });
   const vents=resolveVictorianHippedFacetVents({
    facet:f,quantities:selections[f.id],centres:inputs.victorianVentCentres,positions:positions??existing,
    spacing:665,protectedCentres:[...bossCentres,...units.filter(unit=>unit.facetId===f.id)
     .flatMap(unit=>[unit.centreMM-332.5,unit.centreMM+332.5])],clearOpening,avoidCentre:g.frontFacetCount===5?f.internalLengthMM/2:undefined,
    hitBoundary:(_,point)=>{
     const t=((point.xMM-f.start.xMM)*(f.end.xMM-f.start.xMM)+(point.yMM-f.start.yMM)*(f.end.yMM-f.start.yMM))/f.internalLengthMM**2;
     const hit=jackAt(f,t,'vent-check');
     return hit&&{run:Math.hypot(hit.start.xMM-point.xMM,hit.start.yMM-point.yMM)};
    },
   });
   openings.push(...vents.openings.map(vent=>({...vent,facetId:f.id,moveId:vent.id})));
   if(vents.unplaced)unplaced.push({facetId:f.id,count:vents.unplaced});
   if(vents.openings.length){positions=vents.positions;lockedByFacet[f.id]=vents.locked;}
  }
  if(positions==null)continue;
  const resolved=check(positions,f.internalLengthMM,side?g.terminalTrussCentreMM:24);
  if(!resolved.valid){errors.push(`${f.label}: ${resolved.errors.join(' ')}`);continue;}
  intermediateBars=intermediateBars.filter(r=>r.facetId!==f.id);
  jackRafters=jackRafters.filter(r=>r.facetId!==f.id);
  resolved.interiorMM.forEach((positionMM,n)=>{
   const facetPosition=side==='right'?f.internalLengthMM-positionMM:positionMM;
   const id=`M${i+1}.${n+1}`;
   // Retain the existing central boss-rafter arrangement on front facets
   // using that manufacturing method. The best-fit plan also uses a midpoint boss on wide facets.
   const bossAligned=g.frontFacetCount===3&&!side&&(g.customFacetGeometry?.mode==='survey'||f.internalLengthMM<=2*g.maxSupportSpacingMM+1e-7)&&Math.abs(facetPosition-f.internalLengthMM/2)<0.01;
   const connection=connectionAt(positionMM);
   if(connection==='boss'||(bossAligned&&connection!=='jack')){
    const fraction=facetPosition/f.internalLengthMM;
    intermediateBars.push({id,facetId:f.id,positionMM:facetPosition,start:g.ridge,connection:connection==='boss'?'boss':undefined,end:{
     xMM:f.start.xMM+(f.end.xMM-f.start.xMM)*fraction,
     yMM:f.start.yMM+(f.end.yMM-f.start.yMM)*fraction,
    }});
   }
   else {
    const member=jackAt(f,facetPosition/f.internalLengthMM,id);
    if(member&&g.frontFacetCount===5&&(Math.abs(facetPosition-f.internalLengthMM/2)<0.1||Math.hypot(member.start.xMM-g.ridge.xMM,member.start.yMM-g.ridge.yMM)<1e-6))errors.push(`${f.label}: move the jack off the facet centre so it connects to a hip, clear of the boss.`);
    else if(member)jackRafters.push(member);else errors.push(`${f.label}: could not resolve the hip connection at ${positionMM}mm.`);
   }
  });
 }
 const geometry={...g,valid:errors.length===0,errors,layout,intermediateBars,jackRafters,vents:{openings,unplaced,lockedByFacet}};
 if(geometry.valid){
  geometry.fixedGlazing=buildVictorianFixedGlazing(geometry,units);
 }
 return geometry;
}
