import {roofVentOptions} from '../glazingOptions';
import {resolveVictorianHippedFacetVents} from './victorianHippedVentLayout';

export function resolveEdwardianVents({inputs,widthMM,projectionMM,ridgeEndYMM,terminalTrussCentreMM,pitchDeg,frontPitchDeg,frontPositions,rearPositions}) {
 const selections=inputs.edwardianVentQuantities??{};
 const centres=inputs.edwardianVentCentres;
 const count=(side,code)=>Number(selections[side]?.[code])||0;
 const half=widthMM/2;
 const start=31.5-24,length=terminalTrussCentreMM-start+24;
 const fixedSupports=(filter,offset=0)=>[...new Set((inputs.edwardianFixedGlazing??[])
  .filter(filter)
  .flatMap(unit=>[unit.centreMM-332.5-offset,unit.centreMM+332.5-offset]))];
 const front=resolveVictorianHippedFacetVents({
  facet:{id:'front',internalLengthMM:widthMM,pitchDeg:frontPitchDeg,start:{xMM:0,yMM:projectionMM},end:{xMM:widthMM,yMM:projectionMM}},
  quantities:selections.front,centres,positions:frontPositions,spacing:665,protectedCentres:fixedSupports(unit=>unit.facetId==='front'),
  hitBoundary:(_,point)=>({run:(projectionMM-ridgeEndYMM)*Math.min(point.xMM,widthMM-point.xMM)/half}),
 });
 const rear=resolveVictorianHippedFacetVents({
  facet:{id:'rear',internalLengthMM:length,pitchDeg,start:{xMM:0,yMM:start},end:{xMM:0,yMM:start+length}},
  quantities:Object.fromEntries(roofVentOptions.map(({code})=>[code,Math.max(count('left',code),count('right',code))])),
  centres,positions:rearPositions.map(p=>p-start),spacing:665,protectedCentres:fixedSupports(unit=>unit.facetId!=='front'&&unit.centreMM<terminalTrussCentreMM,start),hitBoundary:()=>({run:half}),
 });
 const reflect=point=>({...point,xMM:widthMM-point.xMM});
 const openings=front.openings.map(vent=>({...vent,side:'front',moveId:vent.id}));
 for(const side of ['left','right']){
  for(const vent of rear.openings){
   const index=Number(vent.id.split('-').at(-1));
   if(index>=count(side,vent.option.code))continue;
   openings.push({...vent,id:`${side}-${vent.id}`,moveId:vent.id,side,left:vent.left+start,right:vent.right+start,
    corners:side==='right'?vent.corners.map(reflect):vent.corners,
    buttonPoints:side==='right'?vent.buttonPoints.map(reflect):vent.buttonPoints,
    hinge:side==='right'?reflect(vent.hinge):vent.hinge});
  }
 }
 const unplaced=['left','front','right'].map(side=>({side,count:roofVentOptions.reduce((sum,{code})=>sum+count(side,code),0)
  -openings.filter(vent=>vent.side===side).length})).filter(item=>item.count>0);
 return {openings,unplaced,frontPositions:front.positions,rearPositions:rear.positions.map(p=>p+start),
  frontLocked:front.locked??[],rearLocked:(rear.locked??[]).map(p=>p+start)};
}
