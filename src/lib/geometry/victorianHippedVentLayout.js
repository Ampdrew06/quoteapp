import {roofVentOptions} from '../glazingOptions';
import {splitOversizedSupportBays} from './automaticSupportSpacing';
import {minimumVentRafterGapMM,ventBayWidthMM} from './ventRafterSpacing';

const stepMM=50;

export function resolveVictorianHippedFacetVents({
 facet, quantities, centres, positions, spacing, protectedCentres, hitBoundary, fan, avoidCentre, clearOpening, lowerRunMM=0, preferredAlongMM, shareProtectedSupports=false, preferProtectedSupports=false, minimumOpeningGapMM=0,
}) {
 const length=facet.internalLengthMM, start=24, end=length-24;
 const ux=(facet.end.xMM-facet.start.xMM)/length,uy=(facet.end.yMM-facet.start.yMM)/length;
 const point=(along,run=0)=>{
  const u=facet.id==='F5'?length-along:along;
  return {xMM:facet.start.xMM+u*ux+run*uy,yMM:facet.start.yMM+u*uy-run*ux};
 };
 const selected=roofVentOptions.map(option=>({...option,count:Number(quantities?.[option.code])}))
  .filter(option=>Number.isSafeInteger(option.count)&&option.count>0)
  .sort((a,b)=>b.widthMM-a.widthMM||b.heightMM-a.heightMM);
 if(!selected.length)return {positions,openings:[],unplaced:0};
 const placed=[];
 const sharesSupport=(position,left,right)=>shareProtectedSupports&&
  (Math.abs(position-left)<1e-6||Math.abs(position-right)<1e-6);
 const maxCount=Math.min(49,Math.floor(length/550));
 const cosine=Math.cos(facet.pitchDeg*Math.PI/180);
 const shape=(option,centre)=>{
  const half=ventBayWidthMM(option.widthMM)/2, left=centre-half,right=centre+half;
  if(fan||[left,right].some(p=>Math.abs(p-avoidCentre)<0.1)||left-start<minimumVentRafterGapMM||end-right<minimumVentRafterGapMM||
   protectedCentres.some(p=>!sharesSupport(p,left,right)&&p>left-minimumVentRafterGapMM&&p<right+minimumVentRafterGapMM))return null;
  const run=Math.min(hitBoundary(facet,point(left))?.run??0,hitBoundary(facet,point(right))?.run??0);
  const depth=option.heightMM*cosine;
  if(run-lowerRunMM<depth+2*minimumVentRafterGapMM)return null;
  const low=(run+lowerRunMM-depth)/2,high=low+depth,halfOpening=option.widthMM/2;
  if(clearOpening&&!clearOpening({left,right,low,high}))return null;
  const corners=[point(centre-halfOpening,low),point(centre+halfOpening,low),point(centre+halfOpening,high),point(centre-halfOpening,high)];
  return {centre,left,right,openingLeft:centre-halfOpening,openingRight:centre+halfOpening,corners,buttonPoints:[point(centre-halfOpening/2,(low+high)/2),point(centre+halfOpening/2,(low+high)/2)],
   hinge:point(centre,high)};
 };
 const hasClearance=(bay,other)=>
  Math.max(bay.left-other.right,other.left-bay.right)>=minimumVentRafterGapMM&&
  Math.max(bay.openingLeft-other.openingRight,other.openingLeft-bay.openingRight)>=minimumOpeningGapMM;
 const fits=(bay,id)=>bay&&placed.every(other=>other.id===id||hasClearance(bay,other));
 const candidates=Array.from({length:Math.min(2000,Math.floor(length/stepMM)+1)},(_,i)=>i*stepMM);
 candidates.push(length/2);
 candidates.sort((a,b)=>Math.abs(a-(preferredAlongMM??length/2))-Math.abs(b-(preferredAlongMM??length/2)));
 const requests=selected.flatMap(option=>Array.from({length:Math.min(option.count,maxCount)},(_,index)=>({
  option,id:`${facet.id}-${option.code}-${index}`,
 })));
 const bossCandidates=request=>{
  const half=ventBayWidthMM(request.option.widthMM)/2;
  return protectedCentres.flatMap(position=>[position+half,position-half]);
 };
 for(const request of requests){
  const centre=Number(centres?.[request.id]);
  const bay=Number.isFinite(centre)?shape(request.option,centre):null;
  if(fits(bay,request.id))placed.push({...request,...bay});
 }
 if(preferProtectedSupports&&requests.length<=2&&protectedCentres.length===2){
  const [first,last]=protectedCentres;
  for(const [index,request] of requests.entries()){
   if(placed.some(bay=>bay.id===request.id))continue;
   const half=ventBayWidthMM(request.option.widthMM)/2;
   const bay=shape(request.option,index===0?first+half:last-half);
   if(fits(bay,request.id))placed.push({...request,...bay});
  }
 }
 for(const request of requests){
  if(placed.some(bay=>bay.id===request.id))continue;
  for(const centre of shareProtectedSupports?[...bossCandidates(request),...candidates]:candidates){
   const bay=shape(request.option,centre);
   if(!fits(bay,request.id))continue;
   placed.push({...request,...bay});
   break;
  }
 }
 const openings=placed.map(bay=>({
  ...bay,
  previousCentre:fits(shape(bay.option,bay.centre-stepMM),bay.id)?bay.centre-stepMM:null,
  nextCentre:fits(shape(bay.option,bay.centre+stepMM),bay.id)?bay.centre+stepMM:null,
 }));
 if(!openings.length)return {positions,openings,unplaced:selected.reduce((sum,item)=>sum+item.count,0)};
 const locked=openings.flatMap(bay=>[bay.left,bay.right]);
 const manualFits=openings.every(bay=>positions.some(p=>Math.abs(p-bay.left)<0.01)&&
  positions.some(p=>Math.abs(p-bay.right)<0.01)&&!positions.some(p=>p>bay.left+0.01&&p<bay.right-0.01));
 const anchors=[start,...protectedCentres,...locked,end];
 const sorted=[...new Set(anchors)].sort((a,b)=>a-b);
 let automatic=sorted.slice(1).flatMap((right,i)=>{
  const left=sorted[i];
  return openings.some(bay=>bay.left===left&&bay.right===right)
   ? [right]:splitOversizedSupportBays([left,right],spacing).slice(1);
 }).slice(0,-1);
 const middle=automatic.findIndex(p=>Math.abs(p-avoidCentre)<0.1);
 if(middle>=0){
  const before=automatic[middle-1]??start,after=automatic[middle+1]??end;
  automatic.splice(middle,1,...(avoidCentre-before>=2*minimumVentRafterGapMM?[(before+avoidCentre)/2]:[]),
   ...(after-avoidCentre>=2*minimumVentRafterGapMM?[(avoidCentre+after)/2]:[]));
 }
 return {positions:manualFits?positions:automatic,openings,locked,unplaced:selected.reduce((sum,item)=>sum+item.count,0)-openings.length};
}
