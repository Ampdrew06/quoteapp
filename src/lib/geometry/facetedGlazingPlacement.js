const spacingMM=665;
const stepMM=50;
const rearVentOriginMM=7.5;
const close=(a,b)=>Math.abs(a-b)<0.01;

function facetLocation(geometry,facetId,centreMM){
 const index=geometry.facets.findIndex(facet=>facet.id===facetId);
 const facet=geometry.facets[index];
 const side=index===0?'left':index===geometry.facets.length-1?'right':null;
 const station=side==='right'?facet.internalLengthMM-centreMM:centreMM;
 return {facet,side,station,rear:side!==null&&station<geometry.terminalTrussCentreMM};
}

function sameVents(before,after){
 return before.vents.openings.every(vent=>after.vents.openings.some(item=>
  item.id===vent.id&&close(item.centre,vent.centre)));
}

function validLayout(geometry){
 return geometry.valid&&!geometry.fixedGlazing.errors.length&&!geometry.vents.unplaced.length;
}

export function placeFacetedVent({inputs,geometry,rebuild,prefix,ventFacets},bay,code){
 if(!bay||!code)return null;
 const {facet,side,station,rear}=facetLocation(geometry,bay.facetId,bay.centreMM);
 if(side&&!rear)return null;
 const facetKey=ventFacets?.find(facet=>facet.id===bay.facetId)?.key??bay.facetId;
 const quantityKey=prefix+'VentQuantities';
 const quantities=inputs[quantityKey]??{};
 const count=Number(quantities[facetKey]?.[code]??0);
 const id=`${rear?'rear':facetKey}-${code}-${count}`;
 const origin=rear?rearVentOriginMM:0;
 const centres=Object.fromEntries(geometry.vents.openings.map(vent=>[vent.moveId,vent.centre]));
 const middle=facet.internalLengthMM/2;
 const fallback=!side&&bay.startMM<middle&&middle<bay.endMM?[middle]:[];
 for(const point of [station,...fallback]){
  const centre=point-origin;
  if(geometry.vents.openings.some(vent=>vent.facetId===bay.facetId&&close(vent.centre,centre)))continue;
  if(centres[id]!=null&&!close(centres[id],centre))continue;
  const patch={
   [quantityKey]:{...quantities,[facetKey]:{...quantities[facetKey],[code]:count+1}},
   [prefix+'VentCentres']:{...centres,[id]:centre},
  };
  const result=rebuild({...inputs,...patch});
  if(validLayout(result)&&sameVents(geometry,result)&&result.vents.openings.some(vent=>
   vent.facetId===bay.facetId&&vent.moveId===id&&close(vent.centre,centre)))return patch;
 }
 return null;
}

export function moveFacetedVent({inputs,geometry,rebuild,prefix},id,centre){
 const vent=geometry.vents.openings.find(item=>item.moveId===id);
 if(!vent||centre==null||![vent.previousCentre,vent.nextCentre].includes(centre))return null;
 const centres=Object.fromEntries(geometry.vents.openings.map(item=>[item.moveId,item.moveId===id?centre:item.centre]));
 const patch={[prefix+'VentCentres']:centres};
 if(vent.side)patch[prefix+'RearTrussPositionsMM']=undefined;
 else{
  const key=prefix==='combination'?'combinationRafterPositionsMM':'victorianFacetPositionsMM';
  const positions={...inputs[key]};
  delete positions[vent.facetId];
  patch[key]=positions;
 }
 const result=rebuild({...inputs,...patch});
 if(!validLayout(result))return null;
 return geometry.vents.openings.every(old=>result.vents.openings.some(item=>
  item.id===old.id&&close(item.centre,old.moveId===id?centre:old.centre)))?patch:null;
}

export function facetedVentBays(geometry){
 if(!geometry.valid)return [];
 return geometry.fixedGlazing.bays.filter(bay=>{
  const {side,rear}=facetLocation(geometry,bay.facetId,bay.centreMM);
  return !side||rear;
 });
}

function fillSpan(positions,end){
 const start=positions.at(-1);
 const count=Math.ceil((end-start-1e-7)/spacingMM);
 for(let n=1;n<count;n++)positions.push(start+(end-start)*n/count);
 positions.push(end);
}

export function moveFacetedGlass(context,unit,direction){
 return setFacetedGlassPosition(context,unit,direction);
}

export function placeFacetedGlass(context,bay,glassKey){
 const {inputs,geometry,prefix}=context;
 if(!bay)return null;
 const unitKey=prefix+'FixedGlazing';
 const unit={facetId:bay.facetId,centreMM:bay.centreMM,glassKey};
 const units=inputs[unitKey]??[];
 if(units.some(item=>item.facetId===unit.facetId&&close(item.centreMM,unit.centreMM)))return null;
 const patch={[unitKey]:[...units,unit]};
 const location=facetLocation(geometry,bay.facetId,bay.centreMM);
 if(geometry.fixedGlazing.candidates.some(item=>item.facetId===bay.facetId&&close(item.centreMM,bay.centreMM))&&
  (!location.rear||location.station>=500))return patch;
 return setFacetedGlassPosition({...context,inputs:{...inputs,...patch}},unit,0,bay);
}

function setFacetedGlassPosition({inputs,geometry,rebuild,prefix},unit,direction,bay){
 const {facet,side,station,rear}=facetLocation(geometry,unit.facetId,unit.centreMM);
 const combination=prefix==='combination';
 const length=facet.internalLengthMM,boss=geometry.terminalTrussCentreMM;
 const start=rear?geometry.layout.centresMM[0]:side?boss:combination?0:24;
 const end=rear?boss:length-(combination||side?0:24);
 let centre=station+direction*stepMM;
 const midpoint=length/2;
 if(!side&&(midpoint-station)*direction>0&&(midpoint-centre)*direction<=0)centre=midpoint;
 if(bay&&!side&&bay.startMM<midpoint&&midpoint<bay.endMM)centre=midpoint;
 if(rear){
  if(station<500&&direction<0)return null;
  centre=Math.max(500,centre);
  if(direction&&close(centre,station))return null;
 }
 const unitKey=prefix+'FixedGlazing';
 const units=(inputs[unitKey]??[]).map(item=>item.facetId===unit.facetId&&close(item.centreMM,unit.centreMM)?
  {...item,centreMM:side==='right'?length-centre:centre}:item);
 const bands=units.flatMap(item=>{
  const location=facetLocation(geometry,item.facetId,item.centreMM);
  if(rear?!location.rear:item.facetId!==unit.facetId||location.rear)return [];
  return [[location.station-spacingMM/2,location.station+spacingMM/2]];
 });
 if(!bands.some(([left,right])=>close((left+right)/2,centre)))return null;
 for(const vent of geometry.vents.openings){
  if(rear?Boolean(vent.side):vent.facetId===unit.facetId){
   bands.push([vent.left,vent.right]);
  }
 }
 // Boss connections explicitly selected in the rafter editor stay on their datum.
 if(!side)for(const row of inputs[prefix+'RafterConnections']?.[facet.id]??[]){
  if(row.connection==='boss')bands.push([row.positionMM,row.positionMM]);
 }
 bands.sort((a,b)=>a[0]-b[0]);
 const anchors=[start];
 let previousBand;
 for(const [left,right] of bands){
  if(previousBand&&close(left,previousBand[0])&&close(right,previousBand[1]))continue;
  previousBand=[left,right];
  const previous=anchors.at(-1);
  if(left<previous-0.01||right>end+0.01)return null;
  if(!close(left,previous)){
   if(left-previous<=48)return null;
   fillSpan(anchors,left);
  }
  if(!close(left,right))anchors.push(right);
 }
 if(!close(anchors.at(-1),end)){
  if(end-anchors.at(-1)<=48)return null;
  fillSpan(anchors,end);
 }
 const positions=anchors.slice(1,-1);
 if(!side&&geometry.frontFacetCount===5){
  const index=positions.findIndex(position=>close(position,midpoint));
  if(index>=0&&!bands.some(([left,right])=>close(left,midpoint)||close(right,midpoint))){
   const before=positions[index-1]??start,after=positions[index+1]??end;
   if(after-midpoint>103)positions[index]+=55;
   else if(midpoint-before>103)positions[index]-=55;
  }
 }
 const patch={[unitKey]:units};
 if(rear)patch[prefix+'RearTrussPositionsMM']=positions;
 else if(side&&!combination){
  patch.victorianSideJackPositionsMM={...inputs.victorianSideJackPositionsMM,[side]:positions};
 }else{
  const key=combination?'combinationRafterPositionsMM':'victorianFacetPositionsMM';
  patch[key]={...inputs[key],[facet.id]:positions};
 }
 const result=rebuild({...inputs,...patch});
 return validLayout(result)&&sameVents(geometry,result)&&result.fixedGlazing.openings.some(item=>
  item.facetId===unit.facetId&&close(item.centreMM,side==='right'?length-centre:centre))?patch:null;
}
