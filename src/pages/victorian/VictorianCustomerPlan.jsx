import {FacetedGlassArrows,facetDirection} from '../../components/FacetedGlazingControls';
import GlassBayMarker from '../../components/GlassBayMarker';
import {roofVentLabel} from '../../lib/Calculations/roofVentPricing';
import QuotationOutline from '../../components/QuotationOutline';
import React from 'react';
const red='#b91c1c';
const differs=(a,b,precision)=>a!=null&&b!=null&&Number(a).toFixed(precision)!==Number(b).toFixed(precision);
export function victorianSurveyChanges(g){
 const fit=g.customFacetGeometry;
 if(!fit||g.frontFacetCount!==3)return {lengths:[],corners:[],pitches:[],any:false};
 const lengths=g.facets.map((f,i)=>differs(f.internalLengthMM,fit.suppliedMM?.[i],1));
 const corners=g.cornerAnglesDeg.map((angle,i)=>{
  const spec=g.facetGeometrySpec;
  const selected=i<2?spec?.leftCornerDeg:spec?.rightCornerDeg;
  const original=fit.mode==='angles'&&selected!=null?(i===0||i===3?Number(selected):270-Number(selected)):135;
  return differs(angle,original,3);
 });
 const pitches=g.facets.map(f=>differs(f.pitchDeg,g.pitchDeg,1));
 return {lengths,corners,pitches,any:[...lengths,...corners,...pitches].some(Boolean)};
}
export function VictorianSurveyNotice(){
 return <p style={{margin:'4px 0',fontSize:'11px'}}><strong>Check survey dimensions before ordering. Red values show adjusted dimensions or angles. Please confirm the sizes and angles shown on the drawing.</strong></p>;
}
export default function VictorianCustomerPlan({geometry:g,separateOutlineStrokes=false,showSurvey=true,onMoveVent,onSelectGlassBay,selectedGlassBay,pickerId="glass",pickerBays,onMoveFixedGlazing,canMoveFixedGlazing}){
 const minX=Math.min(...g.externalOutline.map(p=>p.xMM)),scale=Math.min(560/g.externalWidthMM,430/g.externalProjectionMM),x=v=>125+(v-minX)*scale,y=v=>105+v*scale,mid=x(g.widthMM/2),bottom=y(g.externalProjectionMM);
 const changes=victorianSurveyChanges(g);
 const poly=points=>points.map(p=>[x(p.xMM),y(p.yMM)]);
 const line=(a,b,stroke,width=2)=><line x1={x(a.xMM)} y1={y(a.yMM)} x2={x(b.xMM)} y2={y(b.yMM)} stroke={stroke} strokeWidth={width}/>;
 const arrowId=onSelectGlassBay?`victorian-${pickerId}-picker-arrow`:'victorian-customer-arrow';
 const dim=(x1,y1,x2,y2)=><line x1={x1} y1={y1} x2={x2} y2={y2} stroke="#334155" markerStart={`url(#${arrowId})`} markerEnd={`url(#${arrowId})`}/>;
 return <><svg viewBox="0 0 820 670" role={(onSelectGlassBay||onMoveVent||onMoveFixedGlazing)?"group":"img"} aria-label="Victorian plan preview" style={{width:'100%',display:'block',border:'1px solid #f1f5f9',borderRadius:8}}>
 <defs><marker id={arrowId} viewBox="0 0 10 10" refX="5" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse"><path d="M0 0 L10 5 L0 10" fill="none" stroke="#334155" strokeWidth="2"/></marker></defs>
 <QuotationOutline editable={separateOutlineStrokes} points={poly(g.externalOutline)} fill="#f8fafc" stroke="#64748b"/><QuotationOutline editable={separateOutlineStrokes} points={poly(g.internalOutline)} fill="none" stroke="#111827"/>
 {g.layout.centresMM.map((centre,n)=><g key={n}>{line({xMM:0,yMM:centre},{xMM:g.widthMM,yMM:centre},g.vents?.lockedByFacet[g.facets[0].id]?.some(p=>Math.abs(p-centre)<0.01)?'#0f766e':'#2563eb',3)}{n>0&&<text x={x(g.widthMM)+9} y={y(centre)+4} fontSize="12">{Math.round(centre)}</text>}</g>)}
 {line({xMM:g.widthMM/2,yMM:0},g.ridge,'#111827',3)}{g.hips.map(h=><g key={h.id}>{line(h.start,h.end,'#111827',3)}</g>)}{[...g.intermediateBars,...g.jackRafters].map(r=><g key={r.id}>{line(r.start,r.end,g.vents?.lockedByFacet[r.facetId]?.some(p=>Math.abs(p-r.positionMM)<0.01)?'#0f766e':'#2563eb',3)}</g>)}
 {g.facets.map((f,n)=><text key={f.id} fill={changes.pitches[n]?red:undefined} x={x((f.start.xMM+f.end.xMM+g.ridge.xMM)/3)} y={y((f.start.yMM+f.end.yMM+g.ridge.yMM)/3)} textAnchor="middle" fontWeight="bold" fontSize="17">{f.pitchDeg.toFixed(1)}°</text>)}
 {g.customFacetGeometry&&g.facets.map((f,n)=><text key={`length-${f.id}`} fill={changes.lengths[n]?red:undefined} x={x((f.start.xMM+f.end.xMM)/2)+(n===0?-12:n===g.facets.length-1?12:0)} y={y((f.start.yMM+f.end.yMM)/2)+(n===Math.floor(g.facets.length/2)?19:-8)} textAnchor="middle" fontSize="12">{Number(f.internalLengthMM.toFixed(1))} mm</text>)}
 {g.customFacetGeometry&&g.internalOutline.slice(1,-1).map((p,n)=><text key={`angle-${n}`} fill={changes.corners[n]?red:undefined} x={x(p.xMM)+(n===0?-12:n===g.cornerAnglesDeg.length-1?12:0)} y={y(p.yMM)+(n===0||n===g.cornerAnglesDeg.length-1?16:34)} textAnchor="middle" fontSize="11">{g.cornerAnglesDeg[n].toFixed(3)}°</text>)}
 {g.vents?.openings?.map(vent=>{
  const label=`${g.facets.find(f=>f.id===vent.facetId)?.label??vent.facetId} roof vent · ${roofVentLabel(vent.option)}`;
  const [a,b]=vent.corners;
  const size=Math.min(27,vent.option.widthMM*scale*0.4);
  return <g key={vent.id} aria-label={label}>
   <title>{label}</title>
   <polygon points={poly(vent.corners).map(point=>point.join(',')).join(' ')} fill="#dbeafe" stroke="#111827" strokeWidth="2"/>
   <polyline points={poly([a,vent.hinge,b]).map(point=>point.join(',')).join(' ')} fill="none" stroke="#111827"/>
   {onMoveVent&&[vent.previousCentre,vent.nextCentre].map((centre,index)=>{
    const point=vent.buttonPoints[index];
    const direction=index===0?'decrease':'increase';
    return <foreignObject key={direction} x={x(point.xMM)-size/2} y={y(point.yMM)-size/2} width={size} height={size}>
     <button type="button" disabled={centre==null} aria-label={`${label}: ${direction} centre by 50 mm`}
      onClick={()=>onMoveVent(vent.moveId,centre)} style={{display:'block',width:'100%',height:'100%',padding:0,border:'1px solid #0284c7',borderRadius:5,color:centre==null?'#475569':'#fff',background:centre==null?'#e2e8f0':'#0284c7'}}>
      {facetDirection(point.xMM-vent.buttonPoints[1-index].xMM,point.yMM-vent.buttonPoints[1-index].yMM)[0]}
     </button>
    </foreignObject>;
   })}
  </g>;
 })}
 {g.fixedGlazing?.openings.map(unit=><g key={unit.bayNumber}><polygon
  aria-label={`Fixed glazing in bay B${unit.bayNumber}`}
  points={poly(unit.corners).map(point=>point.join(',')).join(' ')} fill="#bfdbfe" fillOpacity="0.75" stroke="#2563eb"/>
  {onMoveFixedGlazing&&<FacetedGlassArrows geometry={g} unit={unit} x={x} y={y}
   onMove={onMoveFixedGlazing} canMove={canMoveFixedGlazing}/>}
 </g>)}
 {onSelectGlassBay&&(pickerBays??g.fixedGlazing?.candidates)?.map(bay=><GlassBayMarker key={bay.bayNumber}
  x={x(bay.point.xMM)} y={y(bay.point.yMM)} number={bay.bayNumber}
  selected={bay.bayNumber===selectedGlassBay} onSelect={onSelectGlassBay}/>)}
 {dim(x(0),y(0)-20,x(g.widthMM),y(0)-20)}<text x={mid} y={y(0)-27} textAnchor="middle" fontSize="13">{Math.round(g.widthMM)} int</text>
 {dim(x(minX),bottom+25,x(minX+g.externalWidthMM),bottom+25)}<text x={mid} y={bottom+19} textAnchor="middle" fontSize="13">{Math.round(g.externalWidthMM)} ext</text>
 {dim(x(minX)-35,y(0),x(minX)-35,bottom)}<text transform={`translate(${x(minX)-42},${(y(0)+bottom)/2}) rotate(-90)`} textAnchor="middle" fontSize="13">{Math.round(g.externalProjectionMM)} ext</text>
 {dim(x(minX+g.externalWidthMM)+65,y(0),x(minX+g.externalWidthMM)+65,y(g.projectionMM))}<text transform={`translate(${x(minX+g.externalWidthMM)+80},${(y(0)+y(g.projectionMM))/2}) rotate(-90)`} textAnchor="middle" fontSize="13">{Math.round(g.projectionMM)} int</text>
 </svg>{g.vents?.unplaced.length>0&&<p role="status">Vent positions to confirm. No opening fits the current framing on {g.vents.unplaced.map(item=>`${g.facets.find(f=>f.id===item.facetId)?.label??item.facetId} (${item.count})`).join(', ')}.</p>}{showSurvey&&<VictorianSurveyFit geometry={g}/>}</>;
}

export function VictorianSurveyFit({geometry:g}){
 if(g.frontFacetCount===3)return victorianSurveyChanges(g).any?<VictorianSurveyNotice/>:null;
 if(!g.customFacetGeometry?.requiresManufactureReview)return null;
 return <section style={{marginTop:12}}><strong>Survey fit — proposed dimensions for customer acceptance</strong><p>Internal width {g.widthMM} mm · projection {g.projectionMM} mm. Square rear corners; parallel sides and front. Dimensions below are internal plan lengths.</p><table style={{width:'100%'}}><thead><tr><th>Facet</th><th>Supplied mm</th><th>Proposed mm</th><th>Difference mm</th><th>Pitch</th></tr></thead><tbody>{g.facets.map((f,i)=><tr key={f.id}><td>{i+1}</td><td>{g.customFacetGeometry.suppliedMM[i].toFixed(1)}</td><td>{f.internalLengthMM.toFixed(1)}</td><td>{g.customFacetGeometry.differencesMM[i]>=0?'+':''}{g.customFacetGeometry.differencesMM[i].toFixed(1)}</td><td>{f.pitchDeg.toFixed(3)}°</td></tr>)}</tbody></table><p>Corner angles: {g.cornerAnglesDeg.map(a=>a.toFixed(3)+'°').join(' / ')}. {g.customFacetGeometry.outsideTolerance?'Some differences exceed the entered survey tolerance. ':''}Please confirm acceptance of the proposed dimensions and angles before ordering.</p><p>Customer signature: ____________________ Date: __________</p></section>;
}
