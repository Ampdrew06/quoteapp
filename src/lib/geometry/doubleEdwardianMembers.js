import {resolveDoubleEdwardianFacetVents} from './doubleEdwardianVentLayout';
const EPS=1e-6;
const RIDGE_END_OFFSET_MM=33;
const TRUSS_SPACING_MM=665;
const unique=values=>[...new Set(values.map(n=>Math.round(n*1e6)/1e6))].sort((a,b)=>a-b);
const gaps=values=>values.slice(1).map((v,i)=>v-values[i]);
function ventFacetCentres(length,openings){
 const bays=openings.map(vent=>[...vent.supportCentresMM].sort((a,b)=>a-b)).sort((a,b)=>a[0]-b[0]);
 const fromHip=run=>{
  const positions=[];
  for(let t=run-TRUSS_SPACING_MM;t>72;t-=TRUSS_SPACING_MM)positions.unshift(t);
  const first=positions[0]??run;
  if(first>TRUSS_SPACING_MM+EPS)positions.unshift(first/2);
  return positions;
 };
 const centres=[...fromHip(bays[0][0])];
 bays.forEach(([left,right],index)=>{
  if(index){
   const previous=bays[index-1][1],count=Math.ceil((left-previous-EPS)/TRUSS_SPACING_MM);
   for(let i=1;i<count;i++)centres.push(previous+(left-previous)*i/count);
  }
  centres.push(left,right);
 });
 centres.push(...fromHip(length-bays.at(-1)[1]).map(t=>length-t));
 return unique(centres);
}
// Distances are plan centres on the internal outline, not manufacturing cuts.
export function buildDoubleEdwardianMembers(g,overrides={},ventQuantities={},ventCentres={},pairedFrontVents=false){
 const w=g.widthMM,p=g.projectionMM,d=Math.min(w,p)/2;
 const horizontal=g.ridgeParallelToFront??(w>=p);
 const ridgeLow=horizontal?g.ridge[0].x:g.ridge[0].y;
 const ridgeHigh=horizontal?g.ridge[1].x:g.ridge[1].y;
 // Set out towards each corner from the ridge-end support at 665 mm.
 // Map the same hip stations onto both adjacent fascia runs.
 const jackStations=(run,offset)=>{
  const count=Math.max(0,Math.ceil((run+offset-EPS)/TRUSS_SPACING_MM)-1);
  return Array.from({length:count},(_,i)=>run+offset-(i+1)*TRUSS_SPACING_MM).filter(t=>t>48&&t<run);
 };
 const offset=g.ridgeLengthMM>2*RIDGE_END_OFFSET_MM?RIDGE_END_OFFSET_MM:g.ridgeLengthMM/2;
 const cornerJacks=(run,adjacentRun)=>{
  const longest=Math.max(run,adjacentRun);
  return jackStations(longest,offset).map(t=>t*run/longest);
 };
 const specs=[{id:'left',name:'Left facet',length:p,origin:'rear towards front',point:t=>({x:0,y:t}),end:(t,h)=>({x:h,y:t})},{id:'front',name:'Front facet',length:w,origin:'left towards right',point:t=>({x:t,y:p}),end:(t,h)=>({x:t,y:p-h})},{id:'right',name:'Right facet',length:p,origin:'rear towards front',point:t=>({x:w,y:t}),end:(t,h)=>({x:w-h,y:t})},{id:'rear',name:'Rear / valley facet',length:w,origin:'left towards right',point:t=>({x:t,y:0}),end:(t,h)=>({x:t,y:h})}];
 const errors=[],members=[],groups=[],ventOpenings=[],unplacedVents=[];
 let pairedCentres;
 for(const f of specs){
  const acrossWidth=f.id==='front'||f.id==='rear';
  const alongRidge=acrossWidth===horizontal;
  const low=alongRidge?ridgeLow:d,high=alongRidge?ridgeHigh:d;
  const depth=alongRidge?d:horizontal?(f.id==='left'?g.ridge[0].x:w-g.ridge[1].x):(f.id==='rear'?ridgeLow:p-ridgeHigh);
  const leftRun=low,rightRun=f.length-high;
  const adjacentLeft=alongRidge?(horizontal?d:ridgeLow):horizontal?depth:ridgeLow;
  const adjacentRight=alongRidge?(horizontal?d:p-ridgeHigh):horizontal?depth:p-ridgeHigh;
  const runAt=t=>depth*Math.min(t/leftRun,(f.length-t)/rightRun,1);
  const hasTrussRun=high-low>EPS;
  const first=low+offset,last=high-offset;
  const locked=hasTrussRun?unique(last-first>EPS?[first,last]:[(low+high)/2]):[];
  const bays=locked.length===2?Math.ceil((last-first-EPS)/TRUSS_SPACING_MM):0;
  const middle=bays>0?Array.from({length:bays+1},(_,i)=>first+(last-first)*i/bays):locked.length?locked:[(low+high)/2];
  const automatic=unique([...cornerJacks(leftRun,adjacentLeft),...middle,...cornerJacks(rightRun,adjacentRight).map(t=>f.length-t)]);
  const manual=Object.prototype.hasOwnProperty.call(overrides,f.id)&&overrides[f.id]!=null;
  let centres=manual?overrides[f.id]:automatic;
  if(!Array.isArray(centres)||centres.some(t=>typeof t!=='number'||!Number.isFinite(t)||t<=0||t>=f.length)||new Set(centres).size!==centres.length){errors.push(`${f.name}: centres must be unique numbers between 0 and ${f.length} mm.`);continue;}
  // Ridge-end supports stay fixed; only intermediate members are editable.
  centres=unique([...centres,...locked]);
  if(f.id==='rear'&&pairedCentres)centres=unique([...centres.filter(t=>t<low-EPS||t>high+EPS),...pairedCentres]);
  const fixed=unique([...locked,...centres.filter(t=>t>=low-EPS&&t<=high+EPS)]);
  const pairedFront=pairedFrontVents&&f.id==='front'&&hasTrussRun;
  const vents=ventQuantities[f.id]?resolveDoubleEdwardianFacetVents({
   geometry:g,group:f,quantities:ventQuantities[f.id],ventCentres,positions:centres,middle:!hasTrussRun?[]:pairedFront?locked:fixed,pairedFront,runAt,low,high,editableBoss:!hasTrussRun,
  }):null;
  if(vents?.openings.length){
   // Leave the two central truss layouts paired even when a short ridge has
   // fewer centres than the automatically repartitioned jack zones.
   if(pairedFront){
    pairedCentres=unique(vents.positions.filter(t=>t>=low-EPS&&t<=high+EPS));
    centres=unique([...centres.filter(t=>t<low-EPS||t>high+EPS),...pairedCentres]);
   }else if(!hasTrussRun){
    const supportsMatch=vents.openings.every(({supportCentresMM})=>{
     const [left,right]=[...supportCentresMM].sort((a,b)=>a-b);
     return [left,right].every(t=>centres.some(p=>Math.abs(p-t)<0.01))&&
      !centres.some(p=>p>left+0.01&&p<right-0.01);
    });
    centres=manual&&supportsMatch?centres:ventFacetCentres(f.length,vents.openings);
   }else{
    centres=unique([...vents.positions.filter(t=>t<low-EPS||t>high+EPS),...fixed]);
   }
   ventOpenings.push(...vents.openings);
  }
  if(vents?.unplaced)unplacedVents.push({facetId:f.id,label:f.name,count:vents.unplaced});
  const rows=[];
  for(const t of centres){
   const run=runAt(t),eave=f.point(t),tip=f.end(t,run);
   if(f.id==='rear'&&tip.y<=g.plateThicknessMM+EPS){errors.push('A rear member is too close to the corner to reach beyond the valley plate.');continue;}
   const start=f.id==='rear'?{x:eave.x,y:g.plateThicknessMM}:eave;
   const kind=run>=depth-EPS?(hasTrussRun?'Rafter / truss leg':'Boss rafter'):'Jack rafter';
   const hipWidthRunMM=acrossWidth?(t<low?leftRun:rightRun):depth;
   const hipProjectionRunMM=acrossWidth?depth:(t<low?leftRun:rightRun);
   const row={hipWidthRunMM,hipProjectionRunMM,pitchDeg:g.facetPitches[f.id],facet:f.id,positionMM:t,eave,start,end:tip,kind,rearSupport:f.id==='rear'?'Variable Joist Hanger':null};
   rows.push(row);members.push(row);
  }
  groups.push({...f,centresMM:centres,editableCentresMM:centres.filter(t=>!locked.some(v=>Math.abs(v-t)<EPS)),lockedCentresMM:locked,ventSupportCentresMM:unique((vents?.openings??[]).flatMap(vent=>vent.supportCentresMM)),gapsMM:gaps([0,...centres,f.length]),manual,members:rows});
 }
 const hips=g.hips.map(([eave,end])=>({kind:'Hip',eave,hipWidthRunMM:Math.abs(end.x-eave.x),hipProjectionRunMM:Math.abs(end.y-eave.y),pitchDeg:Math.atan2(g.riseMM,Math.hypot(end.x-eave.x,end.y-eave.y))*180/Math.PI,start:eave.y===0?{x:eave.x+(end.x-eave.x)*g.plateThicknessMM/end.y,y:g.plateThicknessMM}:eave,end,rearSupport:eave.y===0?'Hip Hanger':null}));
 const perimeterOrder=a=>a.x===0?a.y:a.y===p?p+a.x:a.x===w?p+w+(p-a.y):2*p+w+(w-a.x);
 const ordered=[...hips,...members].sort((a,b)=>perimeterOrder(a.eave)-perimeterOrder(b.eave));
 ordered.forEach((r,i)=>{r.id=`R${i+2}`;});
 const ridge=g.ridgeLengthMM>EPS?{id:`R${ordered.length+2}`,kind:'Ridge',start:g.ridge[0],end:g.ridge[1]}:null;
 let next=ordered.length+2+(ridge?1:0);
 const ringbeams=['Left ringbeam','Front ringbeam','Right ringbeam'].map(kind=>({id:`R${next++}`,kind}));
 const trusses=[];
 for(const a of members.filter(r=>r.kind==='Rafter / truss leg')){
  if(trusses.some(t=>t.legs.includes(a.id)))continue;
  const opposite={left:'right',right:'left',front:'rear',rear:'front'}[a.facet];
  const b=members.find(r=>r.facet===opposite&&Math.hypot(r.end.x-a.end.x,r.end.y-a.end.y)<EPS);
  if(b)trusses.push({id:`T${trusses.length+1}`,legs:[a.id,b.id]});
 }
 const warnings=groups.filter(f=>f.manual&&Math.max(...f.gapsMM)>TRUSS_SPACING_MM+EPS).map(f=>`${f.name}: manual spacing exceeds ${TRUSS_SPACING_MM} mm.`);
 if(members.some(r=>r.kind==='Rafter / truss leg'&&!trusses.some(t=>t.legs.includes(r.id))))warnings.push('Some ridge rafters no longer align with an opposite truss leg. Review the opposite facet positions.');
 return {valid:errors.length===0,errors,groups,members:ordered,ventOpenings,unplacedVents,ridge,ringbeams,trusses,valleyPlate:{id:'R1',kind:'Valley plate'},hangers:{variable:members.filter(r=>r.rearSupport).length,hip:hips.filter(r=>r.rearSupport).length},warnings};
}
