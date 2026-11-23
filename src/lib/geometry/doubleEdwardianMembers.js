import {resolveDoubleEdwardianFacetVents} from './doubleEdwardianVentLayout';
const EPS=1e-6;
const RIDGE_END_OFFSET_MM=33;
const TRUSS_SPACING_MM=665;
const unique=values=>[...new Set(values.map(n=>Math.round(n*1e6)/1e6))].sort((a,b)=>a-b);
const gaps=values=>values.slice(1).map((v,i)=>v-values[i]);
// Distances are plan centres on the internal outline, not manufacturing cuts.
export function buildDoubleEdwardianMembers(g,overrides={},ventQuantities={},ventCentres={}){
 const w=g.widthMM,p=g.projectionMM,d=Math.min(w,p)/2;
 // Use the same division on both sides of every hip so opposing jacks
 // meet at the same station. Include the offset to the nearest truss
 // when checking the longest remaining bay.
 const trussOffset=Math.min(RIDGE_END_OFFSET_MM,g.ridgeLengthMM/2);
 const jackBays=Math.ceil(d/(TRUSS_SPACING_MM-trussOffset));
 const endCentres=Array.from({length:jackBays-1},(_,i)=>d*(i+1)/jackBays);
 const specs=[{id:'left',name:'Left facet',length:p,origin:'rear towards front',point:t=>({x:0,y:t}),end:(t,h)=>({x:h,y:t})},{id:'front',name:'Front facet',length:w,origin:'left towards right',point:t=>({x:t,y:p}),end:(t,h)=>({x:t,y:p-h})},{id:'right',name:'Right facet',length:p,origin:'rear towards front',point:t=>({x:w,y:t}),end:(t,h)=>({x:w-h,y:t})},{id:'rear',name:'Rear / valley facet',length:w,origin:'left towards right',point:t=>({x:t,y:0}),end:(t,h)=>({x:t,y:h})}];
 const errors=[],members=[],groups=[],ventOpenings=[],unplacedVents=[];
 for(const f of specs){
  const ridgeSpan=f.length-2*d;
  const hasTrussRun=ridgeSpan>EPS;
  const first=d+RIDGE_END_OFFSET_MM,last=f.length-first;
  // A short ridge cannot fit two distinct offset centres.
  const locked=unique(hasTrussRun&&last-first>EPS?[first,last]:[f.length/2]);
  const bays=locked.length===2?Math.ceil((last-first-EPS)/TRUSS_SPACING_MM):0;
  const middle=bays>0?Array.from({length:bays+1},(_,i)=>first+(last-first)*i/bays):locked;
  const automatic=unique([...endCentres,...middle,...endCentres.map(t=>f.length-t)]);
  const manual=Object.prototype.hasOwnProperty.call(overrides,f.id)&&overrides[f.id]!=null;
  let centres=manual?overrides[f.id]:automatic;
  if(!Array.isArray(centres)||centres.some(t=>typeof t!=='number'||!Number.isFinite(t)||t<=0||t>=f.length)||new Set(centres).size!==centres.length){errors.push(`${f.name}: centres must be unique numbers between 0 and ${f.length} mm.`);continue;}
  // Ridge-end supports stay fixed; only intermediate members are editable.
  centres=unique([...centres,...locked]);
  const fixed=unique([...locked,...centres.filter(t=>t>=d-EPS&&t<=f.length-d+EPS)]);
  const vents=ventQuantities[f.id]?resolveDoubleEdwardianFacetVents({
   geometry:g,group:f,quantities:ventQuantities[f.id],ventCentres,positions:centres,middle:fixed,
  }):null;
  if(vents?.openings.length){
   // Leave the two central truss layouts paired even when a short ridge has
   // fewer centres than the automatically repartitioned jack zones.
   centres=unique([...vents.positions.filter(t=>t<d-EPS||t>f.length-d+EPS),...fixed]);
   ventOpenings.push(...vents.openings);
  }
  if(vents?.unplaced)unplacedVents.push({facetId:f.id,label:f.name,count:vents.unplaced});
  const rows=[];
  for(const t of centres){
   const depth=Math.min(t,f.length-t,d),eave=f.point(t),tip=f.end(t,depth);
   if(f.id==='rear'&&tip.y<=g.plateThicknessMM+EPS){errors.push('A rear member is too close to the corner to reach beyond the valley plate.');continue;}
   const start=f.id==='rear'?{x:eave.x,y:g.plateThicknessMM}:eave;
   const kind=depth>=d-EPS?(hasTrussRun?'Rafter / truss leg':'Boss rafter'):'Jack rafter';
   const row={facet:f.id,positionMM:t,eave,start,end:tip,kind,rearSupport:f.id==='rear'?'Variable Joist Hanger':null};
   rows.push(row);members.push(row);
  }
  groups.push({...f,centresMM:centres,editableCentresMM:centres.filter(t=>!locked.some(v=>Math.abs(v-t)<EPS)),lockedCentresMM:locked,ventSupportCentresMM:unique((vents?.openings??[]).flatMap(vent=>vent.supportCentresMM)),gapsMM:gaps([0,...centres,f.length]),manual,members:rows});
 }
 const hips=g.hips.map(([eave,end])=>({kind:'Hip',eave,start:eave.y===0?{x:eave.x===0?g.plateThicknessMM:w-g.plateThicknessMM,y:g.plateThicknessMM}:eave,end,rearSupport:eave.y===0?'Hip Hanger':null}));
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
