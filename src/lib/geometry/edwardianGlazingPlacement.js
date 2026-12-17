import {buildEdwardianGeometry} from './edwardianGeometry';


function fillSpan(start,end) {
  const count=Math.ceil((end-start)/665);
  return Array.from({length:count},(_,index)=>index===count-1?end:start+(end-start)*(index+1)/count);
}

const near=(a,b)=>Math.abs(a-b)<0.01;

export function placeEdwardianVent(inputs,materials,geometry,bay,code) {
  if (!geometry?.valid||!bay||!code) return null;
  const side=bay.facetId,front=side==='front';
  const quantities=inputs.edwardianVentQuantities??{};
  const selected={...quantities[side]};
  const index=Number(selected[code]??0);
  selected[code]=index+1;
  const moveId=`${front?'front':'rear'}-${code}-${index}`;
  const centre=bay.centreMM-(front?0:7.5);
  if (!front&&bay.centreMM>=geometry.terminalTrussCentreMM) return null;
  const existing=geometry.vents.openings;
  if (existing.some(item=>item.side===side&&near(item.centre,centre))) return null;
  const centres=Object.fromEntries(existing.map(item=>[item.moveId,item.centre]));
  if (centres[moveId]!=null&&!near(centres[moveId],centre)) return null;
  centres[moveId]=centre;
  const patch={edwardianVentQuantities:{...quantities,[side]:selected},edwardianVentCentres:centres,
    [front?'frontRafterPositionsMM':'rearTrussPositionsMM']:undefined};
  const result=buildEdwardianGeometry({inputs:{...inputs,...patch},materials});
  if (!result.valid||result.vents.unplaced.length||result.fixedGlazing.errors.length) return null;
  return result.vents.openings.some(item=>item.side===side&&item.moveId===moveId&&near(item.centre,centre))&&
    existing.every(vent=>result.vents.openings.some(item=>item.id===vent.id&&near(item.centre,vent.centre)))?patch:null;
}

export function moveEdwardianFixedGlass(inputs,materials,geometry,unit,direction) {
  const side=unit.facetId,front=side==='front',halfBay=665/2;
  const boss=geometry.terminalTrussCentreMM;
  const rear=!front&&unit.centreMM<boss;
  const start=front?0:rear?geometry.layout.rearCentreMM:boss;
  const end=front?geometry.widthMM:rear?boss:geometry.projectionMM;
  const middle=geometry.widthMM/2;
  const oldCentre=unit.centreMM;
  let centre=oldCentre+direction*50;
  if (rear&&direction>0) centre=Math.max(centre,500);
  if (front&&(middle-oldCentre)*direction>0&&(middle-centre)*direction<=0) centre=middle;
  const units=(inputs.edwardianFixedGlazing??[]).map(item=>item.facetId===side&&near(item.centreMM,oldCentre)?
    {...item,centreMM:centre}:item);
  const affected=units.filter(item=>front?item.facetId==='front':
    item.facetId!=='front'&&(rear?item.centreMM<boss:item.facetId===side&&item.centreMM>boss));
  if (!affected.some(item=>item.facetId===side&&near(item.centreMM,centre))||
      (rear&&centre-300<200)) return null;
  const ventBands=geometry.vents.openings.filter(item=>front?item.side==='front':rear&&item.side!=='front')
    .map(item=>[item.left,item.right]);
  const bands=[...affected.map(item=>[item.centreMM-halfBay,item.centreMM+halfBay]),...ventBands]
    .sort((a,b)=>a[0]-b[0]);
  const anchors=[start];
  let previousBand;
  for(const [left,right] of bands){
    if(previousBand&&near(left,previousBand[0])&&near(right,previousBand[1]))continue;
    previousBand=[left,right];
    const previous=anchors.at(-1);
    if(left<previous-0.01||right>end+0.01)return null;
    if(!near(left,previous)){
      if(left-previous<=48)return null;
      anchors.push(...fillSpan(previous,left));
    }
    anchors.push(right);
  }
  const last=anchors.at(-1);
  if(!near(last,end)){
    if(end-last<=48)return null;
    anchors.push(...fillSpan(last,end));
  }
  const positions=anchors.slice(1,-1);
  const patch={edwardianFixedGlazing:units,...(front?{frontRafterPositionsMM:positions}:rear?
    {rearTrussPositionsMM:positions}:{sideJackPositionsMM:{...inputs.sideJackPositionsMM,[side]:positions}})};
  const result=buildEdwardianGeometry({inputs:{...inputs,...patch},materials});
  if(!result.valid||result.fixedGlazing.errors.length||result.vents.unplaced.length)return null;
  return result.fixedGlazing.openings.some(item=>item.facetId===side&&near(item.centreMM,centre))&&
    geometry.vents.openings.every(vent=>result.vents.openings.some(item=>item.id===vent.id&&near(item.centre,vent.centre)))?patch:null;
}
