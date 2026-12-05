import React,{useState} from 'react';
import RafterPositionEditor from './RafterPositionEditor';
import {buildGableTrussLayout} from '../lib/geometry/gableGeometry';

export default function GableTrussPositionEditor({geometry:g,inputs={},admin,onApply}) {
 const [facet,setFacet]=useState('');
 // Keep the editor available to repair a manual layout after dimensions change.
 const length=Number(g?.manufacturingProjectionMM);
 if(!admin||!(length>0))return null;
 const automatic=buildGableTrussLayout({externalProjectionMM:length});
 const start=31.5,end=length-22.5;
 if(end-start<=48)return null;
 const bays=[...(g.roofVentPreview?.openings??[]).map(vent=>vent.bay),...(g.fixedGlazing?.openings??[])];
 const locked=bays.flatMap(({rear,front})=>[rear,front]);
 const apply=positions=>{
  if(locked.length&&positions!==null){
   const proposed=buildGableTrussLayout({externalProjectionMM:length,trussPositionsMM:positions});
   const preservesBays=bays.every(bay=>
    proposed.centresMM.some((centre,index)=>Math.abs(centre-bay.rear)<0.01&&
     Math.abs(proposed.centresMM[index+1]-bay.front)<0.01));
   if(!preservesBays)return 'Keep the trusses on either side of each vent or fixed glazing bay. Use the plan arrows to move the opening.';
  }
  return onApply(positions);
 };
 return <section style={{margin:'14px 0'}}>
  <label style={{fontWeight:700}}>Edit Rafter Position <select aria-label="Edit Rafter Position" value={facet} onChange={e=>setFacet(e.target.value)} style={{padding:7,marginLeft:8}}>
   <option value="">Select facet…</option><option value="left">Facet 1 — Left</option><option value="right">Facet 2 — Right</option>
  </select></label>
  {facet&&<RafterPositionEditor key={facet} admin widthMM={length}
   lockedCentresMM={locked} lockedMemberLabel="Opening support truss — locked"
   positions={g.layout.valid?g.layout.centresMM.slice(1,-1):inputs.gableTrussPositionsMM??null} automaticPositions={automatic.centresMM.slice(1,-1)}
   boundaryStartMM={start} boundaryEndMM={end} memberLabel="Truss"
   boundaryStartLabel="Wall truss — locked" boundaryEndLabel="Front truss — locked"
   facetLabel={`Gable ${facet}`} showFacetSelector={false} onApply={apply}/>}
 </section>;
}
