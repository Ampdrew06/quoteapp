import GlassBayMarker from '../../components/GlassBayMarker';
import {roofVentLabel} from '../../lib/Calculations/roofVentPricing';
import QuotationOutline from '../../components/QuotationOutline';
import React from 'react';
export default function EdwardianCustomerPlan({geometry:g,separateOutlineStrokes=false,onMoveVent,onSelectGlassBay,selectedGlassBay,pickerId="glass",pickerBays,onMoveFixedGlazing,canMoveFixedGlazing}){
 const scale=Math.min(550/g.externalWidthMM,430/g.externalProjectionMM),x=v=>125+(v+g.externalLeftMM)*scale,y=v=>105+v*scale;
 const left=x(-g.externalLeftMM),right=x(g.widthMM+g.externalRightMM),bottom=y(g.externalProjectionMM),mid=x(g.widthMM/2);
 const line=(x1,y1,x2,y2,props={})=><line x1={x(x1)} y1={y(y1)} x2={x(x2)} y2={y(y2)} {...props}/>;
 const arrowId=onSelectGlassBay?`edwardian-${pickerId}-picker-arrow`:'edwardian-preview-arrow';
 const dim=(x1,y1,x2,y2)=><line x1={x1} y1={y1} x2={x2} y2={y2} stroke="#334155" markerStart={`url(#${arrowId})`} markerEnd={`url(#${arrowId})`}/>;
 const outline=points=>points.map(p=>[x(p.xMM),y(p.yMM)]);
 return <><svg viewBox="0 0 820 670" role={(onSelectGlassBay||onMoveFixedGlazing||onMoveVent)?"group":"img"} aria-label="Edwardian plan preview" style={{width:'100%',display:'block',border:'1px solid #f1f5f9',borderRadius:8}}>
 <defs><marker id={arrowId} viewBox="0 0 10 10" refX="5" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse"><path d="M 0 0 L 10 5 L 0 10" fill="none" stroke="#334155" strokeWidth="2"/></marker></defs>
 <QuotationOutline editable={separateOutlineStrokes} x={left} y={y(0)} width={g.externalWidthMM*scale} height={g.externalProjectionMM*scale} fill="#f8fafc" stroke="#64748b"/>
 <QuotationOutline editable={separateOutlineStrokes} x={x(0)} y={y(0)} width={g.widthMM*scale} height={g.projectionMM*scale} fill="none" stroke="#111827"/>
 {g.layout.centresMM.map((centre,n)=><g key={n}>{line(0,centre,g.widthMM,centre,{stroke:g.vents?.rearLocked.some(p=>Math.abs(p-centre)<0.01)?'#0f766e':'#2563eb',strokeWidth:3})}{n>0&&<text x={right+8} y={y(centre)+4} fontSize="12">{Math.round(centre)}</text>}</g>)}
 {g.sideJacks.map(r=><g key={r.id}>{line(r.side==='left'?0:g.widthMM,r.positionMM,r.side==='left'?r.hipMeetingXMM:g.widthMM-r.hipMeetingXMM,r.positionMM,{stroke:'#2563eb',strokeWidth:3})}</g>)}
 {g.frontRafters.map(r=><g key={r.id}>{line(r.centreMM,g.projectionMM,r.centreMM,r.hipMeetingYMM,{stroke:g.vents?.frontLocked.some(p=>Math.abs(p-r.centreMM)<0.01)?'#0f766e':'#2563eb',strokeWidth:3})}<text x={x(r.centreMM)} y={bottom+15} textAnchor="middle" fontSize="12">{Math.round(r.centreMM)}</text></g>)}
 {line(g.widthMM/2,0,g.widthMM/2,g.ridgeEndYMM,{stroke:'#111827',strokeWidth:3})}
 {g.hips.map(h=>line(h.start.xMM,h.start.yMM,h.end.xMM,h.end.yMM,{key:h.side,stroke:'#111827',strokeWidth:3}))}
 <text x={x(g.widthMM/4)} y={y(g.ridgeEndYMM/2)} textAnchor="middle" fontWeight="bold" fontSize="16">{g.pitchDeg.toFixed(1)}°</text><text x={x(g.widthMM*3/4)} y={y(g.ridgeEndYMM/2)} textAnchor="middle" fontWeight="bold" fontSize="16">{g.pitchDeg.toFixed(1)}°</text>
 <text x={mid} y={y((g.ridgeEndYMM+g.projectionMM)/2)} textAnchor="middle" fontWeight="bold" fontSize="16">{g.frontPitchDeg.toFixed(1)}°</text>
 {g.vents?.openings?.map(vent=>{
  const label=`${vent.side} roof vent · ${roofVentLabel(vent.option)}`;
  const [a,b]=vent.corners;
  const size=Math.min(27,vent.option.widthMM*scale*0.4);
  return <g key={vent.id} aria-label={label}>
   <title>{label}</title>
   <polygon points={outline(vent.corners).map(point=>point.join(',')).join(' ')} fill="#dbeafe" stroke="#111827" strokeWidth="2"/>
   <polyline points={outline([a,vent.hinge,b]).map(point=>point.join(',')).join(' ')} fill="none" stroke="#111827"/>
   {onMoveVent&&[vent.previousCentre,vent.nextCentre].map((centre,index)=>{
    const point=vent.buttonPoints[index];
    const direction=index===0?'decrease':'increase';
    return <foreignObject key={direction} x={x(point.xMM)-size/2} y={y(point.yMM)-size/2} width={size} height={size}>
     <button type="button" disabled={centre==null} aria-label={`${label}: ${direction} centre by 50 mm`}
      onClick={()=>onMoveVent(vent.moveId,centre)} style={{display:'block',width:'100%',height:'100%',padding:0,border:'1px solid #0284c7',borderRadius:5,color:centre==null?'#475569':'#fff',background:centre==null?'#e2e8f0':'#0284c7'}}>
      {vent.side==='front'?['‹','›'][index]:['↑','↓'][index]}
     </button>
    </foreignObject>;
   })}
  </g>;
 })}
 {g.fixedGlazing?.openings.map(unit=>{
  const label=`Fixed glazing in bay B${unit.bayNumber}`;
  const front=unit.facetId==='front';
  const size=22;
  const centre=unit.point;
  return <g key={unit.bayNumber} aria-label={label}>
   <polygon points={outline(unit.corners).map(point=>point.join(',')).join(' ')} fill="#bfdbfe" fillOpacity="0.75" stroke="#2563eb"/>
   {onMoveFixedGlazing&&[-1,1].map((direction,index)=>{
    const disabled=!canMoveFixedGlazing?.(unit,direction);
    const dx=front?direction*13:0,dy=front?0:direction*13;
    const name=(front?['left','right']:['up','down'])[index];
    return <foreignObject key={direction} x={x(centre.xMM)+dx-size/2} y={y(centre.yMM)+dy-size/2} width={size} height={size}>
     <button type="button" disabled={disabled} aria-label={`${label}: move ${name}`}
      onClick={()=>onMoveFixedGlazing(unit,direction)}
      style={{display:'block',width:'100%',height:'100%',padding:0,border:'1px solid #0284c7',borderRadius:5,color:disabled?'#475569':'#fff',background:disabled?'#e2e8f0':'#0284c7'}}>
      {(front?['‹','›']:['↑','↓'])[index]}
     </button>
    </foreignObject>;
   })}
  </g>;
 })}
 {onSelectGlassBay&&(pickerBays??g.fixedGlazing?.candidates)?.map(bay=><GlassBayMarker key={bay.bayNumber}
  x={x(bay.point.xMM)} y={y(bay.point.yMM)} number={bay.bayNumber}
  selected={bay.bayNumber===selectedGlassBay} onSelect={onSelectGlassBay}/>)}
 {dim(x(0),y(0)-20,x(g.widthMM),y(0)-20)}<text x={mid} y={y(0)-27} textAnchor="middle" fontSize="13">{Math.round(g.widthMM)} int</text>
 {dim(left,bottom+36,right,bottom+36)}<text x={mid} y={bottom+30} textAnchor="middle" fontSize="13">{Math.round(g.externalWidthMM)} ext</text>
 {dim(left-35,y(0),left-35,bottom)}<text transform={`translate(${left-42},${(y(0)+bottom)/2}) rotate(-90)`} textAnchor="middle" fontSize="13">{Math.round(g.externalProjectionMM)} ext</text>
 {dim(right+65,y(0),right+65,y(g.projectionMM))}<text transform={`translate(${right+80},${(y(0)+y(g.projectionMM))/2}) rotate(-90)`} textAnchor="middle" fontSize="13">{Math.round(g.projectionMM)} int</text>
 <circle cx={left+5} cy={bottom+7} r="5" fill="#111827"/>
 </svg>{g.vents?.unplaced.length>0&&<p role="status">Vent positions to confirm. No opening fits the current framing on the {g.vents.unplaced.map(item=>`${item.side} slope (${item.count})`).join(' and ')}.</p>}</>;
}
