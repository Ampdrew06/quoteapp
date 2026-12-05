import {validateHippedRafterPositions} from './hippedRafterLayout';
import {roofVentOptions} from '../glazingOptions';

export function hippedVentQuantitiesByProduct(byFacet = {}) {
 const totals = {};
 for (const quantities of Object.values(byFacet ?? {})) {
  for (const {code} of roofVentOptions) {
   const quantity=Number(quantities?.[code]);
   if(Number.isSafeInteger(quantity)&&quantity>0)totals[code]=(totals[code]??0)+quantity;
  }
 }
 return totals;
}

const MAX_AUTOMATIC_FRONT_SPACING_WITH_VENTS_MM = 750;

function frontVentBays(geometry, items, facet, top, cosine, overrides) {
 const base=geometry.ventBaseFrontRafterLayout??geometry.frontRafterLayoutV2;
 const rafters=base?.allRafters??[];
 const centres=rafters.map(row=>row.centreMM).sort((a,b)=>a-b);
 // The central-boss layout has a dedicated centre member. Offset boss positions
 // do not divide the automatic set-out once a vent fixes the bay positions.
 const fixed=geometry.bossArrangement==='central'
  ? rafters.filter(row=>row.bossSide==='central'||row.role==='boss-rafter').map(row=>row.centreMM)
  : [];
 const [hipStart,hipEnd]=facet.bounds(top);
 const start=Math.max(73,hipStart+24),end=Math.min(facet.length-73,hipEnd-24);
 const midpoint=(start+end)/2;
 const bays=items.map(item=>({...item,bayMM:2*Math.floor((item.widthMM+47+10)/2)}));
 const existing=centres.slice(1).map((right,index)=>({centre:(right+centres[index])/2,width:right-centres[index]}));
 const clearanceMM=24;
 const travelLimits=row=>{
  const [a,b]=facet.bounds(row.heightMM*cosine+clearanceMM);
  return [Math.max(73,a+clearanceMM)+row.bayMM/2,
   Math.min(facet.length-73,b-clearanceMM)-row.bayMM/2];
 };
 const fits=(row,centre)=>{
  const [minimum,maximum]=travelLimits(row);
  return Number.isFinite(centre)&&centre>=minimum-0.001&&centre<=maximum+0.001&&
   fixed.every(position=>{
    const clearance=Math.abs(position-centre)-row.bayMM/2;
    return Math.abs(clearance)<0.001||clearance>=49;
   });
 };
 const topAt=row=>{
  // Keep the preferred row until a hip requires the opening to move eavesward.
  const [a,b]=facet.bounds(facet.run);
  const leftLimit=a>0?facet.run*(row.left-clearanceMM)/a:top;
  const rightInset=facet.length-b;
  const rightLimit=rightInset>0?facet.run*(facet.length-row.right-clearanceMM)/rightInset:top;
  return Math.min(top,leftLimit,rightLimit);
 };
 const nearBays=(row,centre)=>(geometry.ventFrontManuallyEdited?existing:[]).filter(bay=>Math.abs(bay.width-row.bayMM)<0.1&&fits(row,bay.centre))
  .map(bay=>bay.centre).sort((a,b)=>Math.abs(a-centre)-Math.abs(b-centre));
 const middleSpan=Number(base?.centreZoneWidthMM)||end-start;
 const spread=Math.min((end-start)/2-Math.max(...bays.map(row=>row.bayMM))/2,middleSpan/3);
 const symmetric=bays.length===2&&bays[0].bayMM===bays[1].bayMM;
 const mirrored=symmetric?nearBays(bays[0],midpoint-spread).find(centre=>centre<midpoint&&
  nearBays(bays[1],2*midpoint-centre).some(other=>Math.abs(other-(2*midpoint-centre))<0.1)):null;
 const gap=(end-start-bays.reduce((sum,row)=>sum+row.bayMM,0))/(bays.length+1);
 let cursor=start+gap;
 const placed=bays.map((row,index)=>{
  const target=symmetric?(mirrored!=null?(index===0?mirrored:2*midpoint-mirrored):midpoint+(index===0?-spread:spread)):cursor+row.bayMM/2;
  const existingCentre=bays.length===1?nearBays(row,target)[0]:null;
  const centreMM=overrides?.[index]??existingCentre??Math.round(target*10)/10;
  cursor+=row.bayMM+gap;
  return {...row,centreMM,left:centreMM-row.bayMM/2,right:centreMM+row.bayMM/2};
 });
 const valid=candidate=>candidate.every(row=>fits(row,row.centreMM))&&
  [...candidate].sort((a,b)=>a.left-b.left).every((row,index,sorted)=>!index||row.left-sorted[index-1].right>48);
 if(!valid(placed))return null;
 const clearsVents=centre=>placed.every(row=>centre<=row.left-49||centre>=row.right+49);
 const ventEdges=placed.flatMap(row=>[row.left,row.right]);
 const ordered=[...placed].sort((a,b)=>a.left-b.left);
 const innerLeft=ordered[0].right,innerRight=ordered.at(-1).left;
 const centreRafter=(innerLeft+innerRight)/2;
 const keepCentre=symmetric&&innerRight-innerLeft>=98&&Math.abs((ordered[0].centreMM+ordered[1].centreMM)/2-midpoint)<0.11&&clearsVents(centreRafter);
 const anchors=[...new Set([
  ...(geometry.ventFrontManuallyEdited?centres:fixed).filter(clearsVents),
  ...ventEdges,
  ...(!geometry.ventFrontManuallyEdited&&keepCentre?[centreRafter]:[]),
 ])].sort((a,b)=>a-b);
 const boundaries=[24,...anchors,facet.length-24];
 const frontPositionsMM=boundaries.slice(1).flatMap((right,index)=>{
  const left=boundaries[index],span=right-left;
  const isVent=placed.some(row=>row.left===left&&row.right===right);
  const divisions=isVent||geometry.ventFrontManuallyEdited?1:
   Math.max(1,Math.ceil((span-0.001)/MAX_AUTOMATIC_FRONT_SPACING_WITH_VENTS_MM));
  return Array.from({length:divisions},(_,n)=>n===divisions-1?right:left+(n+1)*span/divisions);
 }).slice(0,-1);
 if(!validateHippedRafterPositions({positions:frontPositionsMM,widthMM:facet.length}).valid)return null;
 return {frontPositionsMM,placed:placed.map((row,index)=>{
  const half=row.bayMM/2;
  const [minimum,maximum]=travelLimits(row);
  const stepIn=direction=>{
   const neighbours=placed.filter(other=>other!==row&&direction*(other.centreMM-row.centreMM)>0);
   const limit=direction<0
    ?Math.max(minimum,...neighbours.map(other=>other.right+49+half))
    :Math.min(maximum,...neighbours.map(other=>other.left-49-half));
   const target=direction<0?Math.max(limit,row.centreMM-50):Math.min(limit,row.centreMM+50);
   const edge=direction<0?row.left:row.right;
   const lock=fixed.find(u=>direction*(u-edge)>=-0.001&&direction*(u-edge)<=99);
   const seat=lock==null?target:Math.abs(edge-lock)<0.001?lock+direction*half:lock-direction*half;
   const candidate=direction*(seat-row.centreMM)>0.001&&direction*(limit-seat)>=-0.001?seat:target;
   return direction*(candidate-row.centreMM)>0.001&&valid(placed.map((other,i)=>i===index
    ?{...row,centreMM:candidate,left:candidate-half,right:candidate+half}:other))?candidate:undefined;
  };
  return {...row,top:topAt(row),previousCentreMM:stepIn(-1),nextCentreMM:stepIn(1)};
 })};
}

// A side facet's triangle gets narrower towards the wallplate boss.
function sideVentBays(items, facet, cosine, glassCentres, overrides) {
 const edgeCentre = 24;
 const minimumGap = 49;
 const edgeClearance = edgeCentre + minimumGap;
 const spacing = 665;
 const clearanceToEaves = 24;
 const clearanceToHip = 24;
 const glassBands = glassCentres.map(centre=>[centre-spacing/2,centre+spacing/2]);
 const bays = items.map(item=>{
  const halfBay = Math.floor((item.widthMM+47+10)/2);
  const depth = item.heightMM*cosine;
  const earliest = edgeClearance+halfBay;
  const latest = Math.min(facet.length-edgeClearance,facet.bounds(clearanceToEaves+depth)[1]-clearanceToHip)-halfBay;
  return {...item,halfBay,depth,earliest,latest};
 }).sort((a,b)=>a.latest-b.latest);

 // Work backwards to reserve room for every opening, then choose positions
 // towards the centre of the available space without moving any fixed glass.
 const latestCentres = Array(bays.length);
 const protectedBands = [...glassBands].sort((a,b)=>b[0]-a[0]);
 const avoidGlass = (centre,halfBay,direction) => {
  const bands=direction>0?[...protectedBands].reverse():protectedBands;
  for(const [left,right] of bands){
   if(centre+halfBay+minimumGap>left&&centre-halfBay-minimumGap<right){
    centre=direction>0?right+minimumGap+halfBay:left-minimumGap-halfBay;
   }
  }
  return centre;
 };
 let nextEdge = Infinity;
 for(let i=bays.length-1;i>=0;i--){
  const {earliest,latest,halfBay}=bays[i];
  const centre=avoidGlass(Math.min(latest,nextEdge-minimumGap-halfBay),halfBay,-1);
  if(centre<earliest)return null;
  latestCentres[i]=centre;
  nextEdge=centre-halfBay;
 }

 let previousEdge = -Infinity;
 const placed = bays.map((bay,index)=>{
  const {earliest,halfBay,depth}=bay;
  const lower=avoidGlass(Math.max(earliest,previousEdge+minimumGap+halfBay),halfBay,1);
  const upper=latestCentres[index];
  const ideal=facet.length*(index+1)/(bays.length+1);
  const target=Math.max(lower,Math.min(upper,ideal));
  const shifted=avoidGlass(target,halfBay,1);
  const automaticCentre=shifted<=upper?shifted:avoidGlass(target,halfBay,-1);
  const centreMM=overrides?.[index]??automaticCentre;
  const left=centreMM-halfBay,right=centreMM+halfBay;
  previousEdge=right;
  const top=depth+clearanceToEaves;
  return {...bay,centreMM,left,right,top,bottom:top-depth,valid:Number.isFinite(centreMM)&&centreMM>=lower&&centreMM<=upper&&avoidGlass(centreMM,halfBay,1)===centreMM&&top-depth>=clearanceToEaves-0.001};
 });
 if(placed.some(item=>!item.valid))return null;

 const bands = [...glassBands,...placed.map(({left,right})=>[left,right])];
 const anchors=[...new Set([edgeCentre,...bands.flat(),facet.length-edgeCentre])].sort((a,b)=>a-b);
 const positions=anchors.slice(1).flatMap((end,i)=>{
  const start=anchors[i];
  if(bands.some(([a,b])=>start>=a&&end<=b))return [end];
  const divisions=Math.ceil((end-start)/spacing);
  return Array.from({length:divisions},(_,j)=>j===divisions-1?end:start+(end-start)*(j+1)/divisions);
 }).slice(0,-1);
 if(!validateHippedRafterPositions({positions,widthMM:facet.length}).valid)return null;
 const stepMM=50;
 const movable=placed.map((item,index)=>{
  const {centreMM,halfBay,left,right,earliest,latest}=item;
  const minimum=Math.max(earliest,(placed[index-1]?.right??-Infinity)+minimumGap+halfBay,
   ...glassBands.filter(([,end])=>end<=left).map(([,end])=>end+minimumGap+halfBay));
  const maximum=Math.min(latest,(placed[index+1]?.left??Infinity)-minimumGap-halfBay,
   ...glassBands.filter(([start])=>start>=right).map(([start])=>start-minimumGap-halfBay));
  return {...item,
   previousCentreMM:centreMM-minimum>0.001?Math.max(minimum,centreMM-stepMM):undefined,
   nextCentreMM:maximum-centreMM>0.001?Math.min(maximum,centreMM+stepMM):undefined};
 });
 return {placed:movable,positions};
}

export function buildHippedLeanToVentLayout(geometry, byFacet = {}) {
 const g=geometry??{};
 const width=Number(g.widthMM), depth=Number(g.projectionMM);
 const left=g.hasLeftHip?Number(g.resolvedLeftHipWidthMM??g.leftPitchDerivedHipWidthMM??g.leftHipWidthMM):0;
 const right=g.hasRightHip?Number(g.resolvedRightHipWidthMM??g.rightPitchDerivedHipWidthMM??g.rightHipWidthMM):0;
 const definitions={
  front:{label:'Front facet',pitch:g.frontFacet?.geometry?.pitchDeg??g.frontPitchDeg,run:depth,length:width,
   bounds:v=>[left*v/depth,width-right*v/depth],point:(u,v)=>[u,depth-v]},
  left:{label:'Left facet',pitch:g.leftSidePitchDeg,run:left,length:depth,
   bounds:v=>[0,depth*(1-v/left)],point:(u,v)=>[v,u]},
  right:{label:'Right facet',pitch:g.rightSidePitchDeg,run:right,length:depth,
   bounds:v=>[0,depth*(1-v/right)],point:(u,v)=>[width-v,u]},
 };
 const facets=Object.entries(definitions).filter(([,f])=>f.run>0&&f.length>0).map(([id,f])=>({id,label:f.label}));
 const errors=[],openings=[];
 let frontPositionsMM=null;
 const sidePositionsMM={};
 for(const [facet,quantities] of Object.entries(byFacet??{})){
  const selected=roofVentOptions.map(item=>({...item,quantity:Number(quantities?.[item.code])}))
   .filter(item=>Number.isSafeInteger(item.quantity)&&item.quantity>0);
  const count=selected.reduce((total,item)=>total+item.quantity,0);
  if(!count)continue;
  const f=definitions[facet];
  if(!facets.some(item=>item.id===facet)){errors.push(`The ${f?.label.toLowerCase()??'selected facet'} is unavailable.`);continue;}
  if(!(f.pitch>=15&&f.pitch<90)){errors.push(`${f.label}: Liteleader roof vents require a pitch of at least 15°.`);continue;}
  const cosine=Math.cos(f.pitch*Math.PI/180);
  if(facet==='left'||facet==='right'){
   if(count>49){errors.push(`${f.label}: too many roof vents.`);continue;}
   const items=selected.flatMap(item=>Array.from({length:item.quantity},()=>item));
   const fixedCentres=(g.sideVentFixedGlazing??[]).filter(unit=>unit.facetId===facet).map(unit=>Number(unit.centreMM));
   const bays=sideVentBays(items,f,cosine,fixedCentres,byFacet.sideCentresMM?.[facet]);
   if(!bays){
    errors.push(`${f.label}: the selected vents need a clear bay between the wall, hip, ringbeam and fixed units.`);
    continue;
   }
   sidePositionsMM[facet]=bays.positions;
   bays.placed.forEach((item,index)=>{
    const a=item.centreMM-item.widthMM/2,b=item.centreMM+item.widthMM/2;
    const corners=[f.point(a,item.bottom),f.point(b,item.bottom),f.point(b,item.top),f.point(a,item.top)];
    openings.push({id:`${facet}-vent-${index+1}`,facet,corners,widthMM:item.widthMM,heightMM:item.heightMM,
     centreMM:item.centreMM,previousCentreMM:item.previousCentreMM,nextCentreMM:item.nextCentreMM,supportCentresMM:[item.left,item.right],areaM2:item.widthMM*item.heightMM/1e6});
   });
   continue;
  }
  const height=Math.max(...selected.map(item=>item.heightMM))*cosine;
  const span=selected.reduce((total,item)=>total+item.quantity*(item.widthMM+(facet==='front'&&g.frontRafterLayoutV2?56:0)),0);
  const near=f.bounds(height);
  if(height>f.run||span>=near[1]-near[0]||count>49){
   errors.push(`${f.label}: insufficient space between the hip and internal ringbeam for the selected vents.`);
   continue;
  }
  // Use the shared available width at the upper edge of the tallest vent.
  // Move the row towards the ringbeam only as far as needed to fit.
  const centred=(f.run+height)/2;
  const topBounds=f.bounds(centred);
  const contraction=(near[1]-near[0]-(topBounds[1]-topBounds[0]))/(centred-height||1);
  const top=contraction>0?Math.min(centred,height+(near[1]-near[0]-span)/contraction/2):centred;
  if(facet==='front'&&g.frontRafterLayoutV2){
   const items=selected.flatMap(item=>Array.from({length:item.quantity},()=>item));
   const bays=frontVentBays(g,items,f,top,cosine,byFacet.frontCentresMM);
   if(!bays){errors.push('Front facet: the vent bays need clearance from the hips, fixed rafters and each other.');continue;}
   frontPositionsMM=bays.frontPositionsMM;
   bays.placed.forEach((item,index)=>{
    const u=item.centreMM-item.widthMM/2,bottom=item.top-item.heightMM*cosine;
    const corners=[f.point(u,bottom),f.point(u+item.widthMM,bottom),f.point(u+item.widthMM,item.top),f.point(u,item.top)];
    openings.push({id:`front-vent-${index+1}`,facet,corners,widthMM:item.widthMM,heightMM:item.heightMM,areaM2:item.widthMM*item.heightMM/1e6,
     centreMM:item.centreMM,previousCentreMM:item.previousCentreMM,nextCentreMM:item.nextCentreMM,bayMM:item.bayMM});
   });
   continue;
  }
  const [start,end]=f.bounds(top);
  const gap=(end-start-span)/(count+1);
  let cursor=start+gap;
  for(const item of selected){
   for(let n=0;n<item.quantity;n++){
    const bottom=top-item.heightMM*cosine;
    const corners=[f.point(cursor,bottom),f.point(cursor+item.widthMM,bottom),f.point(cursor+item.widthMM,top),f.point(cursor,top)];
    openings.push({id:`hipped-vent-${openings.length+1}`,facet,corners,widthMM:item.widthMM,heightMM:item.heightMM,areaM2:item.widthMM*item.heightMM/1e6});
    cursor+=item.widthMM+gap;
   }
  }
 }
 return {facets,openings,errors,frontPositionsMM,sidePositionsMM,areaM2:openings.reduce((total,item)=>total+item.areaM2,0)};
}
