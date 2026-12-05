import {distributeVentRafters} from './ventRafterSpacing';
import {fixedGlassOptions} from '../fixedGlazingOptions';

const widthMM=600;
const halfBay=332.5;
const clearance=49;
const same=(a,b)=>Math.abs(a-b)<0.001;

export function resolveGableFixedGlazing({layout,vents,feet,width,projection,frame,cos,flatWidth,selections=[]}){
 const openings=[],errors=[],bays=[],candidates=[];
 const {rearCentreMM,frontCentreMM}=layout;
 const bands=vents.map(vent=>[vent.bay.rear,vent.bay.front]);
 const protectedCentres=bands.flat();
 const ridge=width/2;
 const fits=(side,centre,exclude)=>{
  const rear=centre-halfBay,front=centre+halfBay;
  return Number.isFinite(centre)&&rear>=rearCentreMM+clearance&&front<=frontCentreMM-clearance&&
   centre+widthMM/2<=projection&&centre-widthMM/2>=0&&
   bands.every(([a,b])=>front<=a+0.001||rear>=b-0.001)&&
   protectedCentres.every(p=>same(p,rear)||same(p,front)||p<=rear-clearance||p>=front+clearance)&&
   openings.every(unit=>unit===exclude||
    ((unit.facetId!==side&&same(unit.centreMM,centre))||
     ((front<=unit.rear+0.001||rear>=unit.front-0.001)&&
      (same(front,unit.rear)||same(rear,unit.front)||front<=unit.rear-clearance||rear>=unit.front+clearance))));
 };
 for(const selection of selections??[]){
  const {facetId,glassKey}=selection,centreMM=Number(selection.centreMM);
  const foot=feet.find(f=>f.side===facetId);
  const specification=fixedGlassOptions.find(option=>option.key===glassKey);
  if(!foot||!specification||!fits(facetId,centreMM)){
   errors.push('A fixed unit no longer fits its Gable bay. Remove or reposition the unit.');
   continue;
  }
  const left=facetId==='left',eaves=left?0:width,outer=left?-foot.hfcMM-50:width+foot.hfcMM+50;
  const y=centreMM-widthMM/2;
  const rectangle=(start,end)=>[{x:start,y},{x:end,y},{x:end,y:y+widthMM},{x:start,y:y+widthMM}];
  const slope=Math.abs(ridge-outer)/cos;
  openings.push({facetId,centreMM,rear:centreMM-halfBay,front:centreMM+halfBay,widthMM,specification,
   finish:specification.label,cappingColour:'Grey',corners:rectangle(eaves,ridge),outline:rectangle(outer,ridge),
   areaM2:slope*widthMM/1e6,internalAreaM2:ridge/cos*widthMM/1e6,
   ceilingAreaM2:Math.max(0,ridge-flatWidth/2)/cos*widthMM/1e6,
   frameAreaM2:(ridge+frame)/cos*widthMM/1e6,
   leftCapMM:slope,rightCapMM:slope,supportRun:2*foot.externalSlopeMM,
   perimeterMM:2*(ridge/cos+widthMM)});
 }
 let centresMM=layout.centresMM;
 if(openings.length){
  const occupied=[...bands,...openings.map(unit=>[unit.rear,unit.front])]
   .sort((a,b)=>a[0]-b[0]).filter(([a,b],i,list)=>!i||!same(a,list[i-1][0])||!same(b,list[i-1][1]))
   .map(([left,right])=>({left,right}));
  // Rebuild automatic bays from the openings, just as for roof vents.
  // The standard set-out must follow the openings as they move.
  const manualCentres=layout.manual?centresMM.filter(p=>occupied.every(({left,right})=>
   p<=left-clearance||p>=right+clearance)):[];
  const anchors=[rearCentreMM,...manualCentres,...occupied.flatMap(({left,right})=>[left,right]),frontCentreMM]
   .sort((a,b)=>a-b).filter((p,i,list)=>!i||!same(p,list[i-1]));
  const interior=distributeVentRafters({boundaries:anchors,bays:occupied,spacingMM:layout.targetSpacingMM??665,manual:layout.manual});
  if(interior)centresMM=[rearCentreMM,...interior,frontCentreMM];
  else errors.push('The selected openings cannot be set out within the truss layout limits.');
 }
 for(const side of ['left','right']){
  for(const [i,front] of centresMM.slice(1).entries()){
   const rear=centresMM[i],centre=(rear+front)/2,bayNumber=side==='left'?i+1:2*(centresMM.length-1)-i;
   bays.push({facetId:side,bayNumber,centreMM:centre});
   const unit=openings.find(item=>item.facetId===side&&same(item.rear,rear)&&same(item.front,front));
   if(unit){
    unit.bayNumber=bayNumber;
    unit.previousCentreMM=fits(side,unit.centreMM-50,unit)?unit.centreMM-50:undefined;
    unit.nextCentreMM=fits(side,unit.centreMM+50,unit)?unit.centreMM+50:undefined;
   }else if(fits(side,centre))candidates.push({facetId:side,bayNumber,centreMM:centre});
  }
 }
 if(openings.some(unit=>unit.bayNumber==null))errors.push('Fixed glazing supports could not be set out.');
 return {openings,errors,bays,candidates,layout:openings.length?{...layout,centresMM,
  secondCentreRetained:same(centresMM[1],layout.centresMM[1])&&layout.secondCentreRetained,
  gapsMM:centresMM.slice(1).map((b,i)=>b-centresMM[i]),trussCount:centresMM.length}:layout};
}
