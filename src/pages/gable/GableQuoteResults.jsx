import GlassBayMarker from '../../components/GlassBayMarker';
import {roofVentLabel} from '../../lib/Calculations/roofVentPricing';
import QuotationOutline from '../../components/QuotationOutline';
import React from 'react';
import {buildGableQuotation} from '../../lib/Calculations/gableQuotation';
import {getLabourPricingConfig,getDeliveryPricingConfig,getMarkupPricingConfig} from '../../lib/pricing';
const card={background:'#fff',border:'1px solid #e5e7eb',borderRadius:12,padding:12,marginTop:16};
const rounded=v=>Math.round(Number(v)),money=v=>'£'+Number(v).toFixed(2);
export function GableCustomerPlan({geometry:g,separateOutlineStrokes=false,onMoveVent,onMoveFixedGlazing,onSelectGlassBay,selectedGlassBay,pickerBays,pickerId}){
 const scale=Math.min(560/g.externalWidthMM,430/g.externalProjectionMM),x=v=>125+(v+g.feet[0].hfcMM)*scale,y=v=>105+v*scale,left=x(-g.feet[0].hfcMM),right=x(g.widthMM+g.feet[1].hfcMM),bottom=y(g.externalProjectionMM),mid=x(g.widthMM/2);
 const markerId=onSelectGlassBay?`gable-preview-arrow-${pickerId??'picker'}`:'gable-preview-arrow';
 const dim=(x1,y1,x2,y2)=><line x1={x1} y1={y1} x2={x2} y2={y2} stroke="#334155" markerStart={`url(#${markerId})`} markerEnd={`url(#${markerId})`}/>;
 return <><svg viewBox="0 0 820 670" role={onSelectGlassBay?"group":"img"} aria-label="Gable plan preview" style={{width:'100%',display:'block',border:'1px solid #f1f5f9',borderRadius:8}}>
 <defs><marker id={markerId} viewBox="0 0 10 10" refX="5" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse"><path d="M 0 0 L 10 5 L 0 10" fill="none" stroke="#334155" strokeWidth="2"/></marker></defs>
 <QuotationOutline editable={separateOutlineStrokes} x={left} y={y(0)} width={g.externalWidthMM*scale} height={g.externalProjectionMM*scale} fill="#f8fafc" stroke="#64748b"/>
 <QuotationOutline editable={separateOutlineStrokes} x={x(0)} y={y(0)} width={g.widthMM*scale} height={g.projectionMM*scale} fill="none" stroke="#111827"/>
 {g.layout.centresMM.map((centre,n)=><g key={n}><line x1={left} x2={right} y1={y(centre)} y2={y(centre)} stroke="#2563eb" strokeWidth="3"/>{n>0&&<text x={right+9} y={y(centre)+4} fontSize="12">{rounded(centre)}</text>}</g>)}
 <line x1={mid} x2={mid} y1={y(0)} y2={bottom} stroke="#111827" strokeWidth="3"/>
 <text x={x(g.widthMM/4)} y={g.roofVentPreview?.openings.length ? y(0)+17 : y(g.projectionMM/2)-14} textAnchor="middle" fontWeight="bold" fontSize="17">{Number(g.pitchDeg).toFixed(1)}°</text><text x={x(g.widthMM*3/4)} y={g.roofVentPreview?.openings.length ? y(0)+17 : y(g.projectionMM/2)-14} textAnchor="middle" fontWeight="bold" fontSize="17">{Number(g.pitchDeg).toFixed(1)}°</text>
 {dim(x(0),y(0)-20,x(g.widthMM),y(0)-20)}<text x={mid} y={y(0)-27} textAnchor="middle" fontSize="13">{rounded(g.widthMM)} int</text>
 {dim(left,bottom+25,right,bottom+25)}<text x={mid} y={bottom+19} textAnchor="middle" fontSize="13">{rounded(g.externalWidthMM)} ext</text>
 {dim(left-35,y(0),left-35,bottom)}<text transform={`translate(${left-42},${(y(0)+bottom)/2}) rotate(-90)`} textAnchor="middle" fontSize="13">{rounded(g.externalProjectionMM)} ext</text>
 {dim(right+65,y(0),right+65,y(g.projectionMM))}<text transform={`translate(${right+80},${(y(0)+y(g.projectionMM))/2}) rotate(-90)`} textAnchor="middle" fontSize="13">{rounded(g.projectionMM)} int</text>
 {g.roofVentPreview?.openings.map(vent=>{
  const left=x(vent.xMM),top=y(vent.yMM),width=vent.planWidthMM*scale,height=vent.planDepthMM*scale;
  const size=Math.min(26,height*0.42,width*0.45);
  const label=`${vent.side==='left'?'Left':'Right'} slope vent · ${roofVentLabel(vent)}`;
  return <g key={vent.id} aria-label={label}>
   <title>{label}</title>
   <rect x={left} y={top} width={width} height={height} fill="#dbeafe" stroke="#111827" strokeWidth="2"/>
   <path d={vent.side==='left'
    ? `M ${left} ${top} L ${left+width} ${top+height/2} L ${left} ${top+height}`
    : `M ${left+width} ${top} L ${left} ${top+height/2} L ${left+width} ${top+height}`} fill="none" stroke="#111827"/>
   {[vent.bay.rear,vent.bay.front].map(centre=><line key={centre} x1={left} x2={left+width}
    y1={y(centre)} y2={y(centre)} stroke="#0f766e" strokeWidth="4"/>)}
   {onMoveVent&&[
    {direction:'towards the rear wall',bay:vent.previousBay,top:top+1,glyph:'↑'},
    {direction:'towards the front',bay:vent.nextBay,top:top+height-size-1,glyph:'↓'},
   ].map(move=><foreignObject key={move.direction} x={left+width/2-size/2} y={move.top} width={size} height={size}>
    <button type="button" aria-label={`Move ${label} ${move.direction}`} disabled={!move.bay}
     title={move.direction} onClick={()=>onMoveVent(vent.id,move.bay)}
     style={{width:'100%',height:'100%',padding:0,border:'1px solid #0284c7',borderRadius:5,color:move.bay?'#fff':'#475569',background:move.bay?'#0284c7':'#e2e8f0'}}>
     {move.glyph}
    </button>
   </foreignObject>)}
  </g>;
 })}
 {onSelectGlassBay&&(pickerBays??g.fixedGlazing?.bays.filter(bay=>g.fixedGlazing.candidates.some(candidate=>candidate.bayNumber===bay.bayNumber)))?.map(bay=>
  <GlassBayMarker key={bay.bayNumber} x={x(g.widthMM*(bay.facetId==='left'?0.22:0.78))} y={y(bay.centreMM)} number={bay.bayNumber}
   selected={bay.bayNumber===selectedGlassBay} onSelect={onSelectGlassBay}/>) }
 {!onSelectGlassBay&&onMoveFixedGlazing&&g.fixedGlazing?.bays.map(bay=><text key={bay.bayNumber}
  x={x(bay.facetId==='left'?60:g.widthMM-60)} y={y(bay.centreMM)} textAnchor="middle" fontSize="10" fill="#1e40af">B{bay.bayNumber}</text>)}
 {g.fixedGlazing?.openings.map(unit=>{
  const [a,,b]=unit.corners,centreX=(a.x+b.x)/2,centreY=(a.y+b.y)/2;
  return <g key={unit.bayNumber} aria-label={`Fixed glazing in bay B${unit.bayNumber}`}>
   <polygon points={unit.corners.map(p=>`${x(p.x)},${y(p.y)}`).join(' ')} fill="#bfdbfe" stroke="#2563eb"/>
   {onMoveFixedGlazing&&[unit.previousCentreMM,unit.nextCentreMM].map((target,i)=><foreignObject key={i}
    x={x(centreX)-12} y={y(centreY)-12+(i?14:-14)} width="24" height="24">
    <button type="button" disabled={target==null} aria-label={`Move fixed glazing in bay B${unit.bayNumber} ${i?'towards front':'towards wall'}`}
     style={{width:'100%',height:'100%',padding:0,border:'1px solid #0284c7',borderRadius:5,
      color:target==null?'#475569':'#fff',background:target==null?'#e2e8f0':'#0284c7'}} onClick={()=>onMoveFixedGlazing(unit,target)}>{i?'↓':'↑'}</button>
   </foreignObject>)}
  </g>;
 })}
 <circle cx={left+5} cy={bottom+7} r="5" fill="#111827"/><circle cx={right-5} cy={bottom+7} r="5" fill="#111827"/>
 </svg>
 {g.roofVentPreview?.unplaced.length>0&&<p role="status">Vent positions to confirm. No existing truss bay fits {g.roofVentPreview.unplaced.map(({side,count})=>`${count} on the ${side} slope`).join(' and ')}.</p>}
 </>;
}
export default function GableQuoteResults({inputs,geometry:g,materials,customers=[],quotationBuilder=buildGableQuotation,Plan=GableCustomerPlan,frontPitch=false,onMoveVent,onMoveFixedGlazing,outletText='one outlet per side'}){
 const customer=customers.find(c=>c.id===inputs.selectedCustomerId)||null;
 const q=quotationBuilder({inputs,materials,customer,labourConfig:getLabourPricingConfig(),deliveryConfig:getDeliveryPricingConfig(),markupConfig:getMarkupPricingConfig()});
 const tile=inputs.tileProductId==='liteSlate'?'LiteSlate':inputs.tileProductId==='metrotileShingle'?'Metrotile':inputs.tileProductId==='tapcoSlate'?'TapcoSlate':'Britmet';
 return <><section style={card}><h2 style={{fontSize:18,fontWeight:600,margin:'0 0 8px'}}>Plan preview</h2><Plan geometry={g} onMoveVent={onMoveVent} onMoveFixedGlazing={onMoveFixedGlazing}/><div style={{color:'#555',lineHeight:1.45,marginTop:8}}>
 <div><b>Internal width:</b> {rounded(g.widthMM)} mm · <b>External width:</b> {rounded(g.externalWidthMM)} mm</div>
 <div><b>Internal projection:</b> {rounded(g.projectionMM)} mm · <b>External projection:</b> {rounded(g.externalProjectionMM)} mm</div>
 <div><b>External Finished Height:</b> {rounded(g.finishedHeightMM)} mm</div><div><b>Roof Pitch:</b> {Number(g.pitchDeg).toFixed(1)}°{frontPitch&&<> · <b>Front Pitch:</b> {Number(g.frontPitchDeg).toFixed(1)}°</>}</div>
 <div><b>Tile:</b> {tile} — <b>{inputs.tileColour}</b></div><div><b>Fascia/Soffit:</b> <b>{inputs.fasciaColour||'White'}</b> · <b>Gutter:</b> {inputs.gutterProfile} / {(inputs.gutterColour||'White').toLowerCase()}, {outletText}</div></div></section>
 <section style={card}><h2 style={{fontSize:18,fontWeight:600,margin:'0 0 8px'}}>Your price</h2>{q.ready?<><div>Subtotal: <b>{money(q.pricing.net)}</b></div>{q.fixedPricing&&<div>Fixed glazing included: {money(q.fixedPricing.net)} ex VAT</div>}<div>VAT ({Number(q.pricing.vatRate*100)}%): {money(q.pricing.vat)}</div><div>Total (gross): <b>{money(q.pricing.gross)}</b></div><p style={{fontSize:12,color:'#6b7280',margin:'8px 0 0'}}>Quotations are valid for 31 days.</p></>:<p role="status">{!q.valid?q.errors.join(' '):<>{!q.postcodeReady?'Enter a delivery postcode before quoting. ':!q.distanceReady?'Calculating delivery distance or awaiting a valid route. ':''}{!q.customerReady?'Customer details are loading or unavailable. ':''}{q.model.missingPrices?.length?'Configure missing Materials prices in Summary. ':''}{q.model.supplyReviews?.join(' ')||''}</>}</p>}</section></>;
}
