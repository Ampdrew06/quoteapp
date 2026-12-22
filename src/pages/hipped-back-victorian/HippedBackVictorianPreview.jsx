import {victorianPShapeOffsetOutline} from '../../lib/Manufacturing/victorianPShapeWorkshop';
import {buildHippedBackVictorianInstalledWeights} from '../../lib/Calculations/hippedBackVictorianInstalledWeights';
import {SummaryElementSection,SummaryPricingOverview} from '../../components/SummaryTemplate';
import {buildSummaryAddedItemLines,buildSummaryItemCatalog} from '../../lib/Calculations/summaryAddedItems';
import VictorianFrontWidthReview from '../../components/VictorianFrontWidthReview';
import {doubleEdwardianTileLabels} from '../../lib/doubleEdwardianTileOptions';
import {designRecordPatch} from '../../lib/activeDesignRecord';
import {tileColoursFor} from '../../lib/tileColours';
import {getNextQuoteNumber,saveQuote,updateQuote} from '../../lib/quotes';
import {buildHippedBackVictorianQuoteRecord} from '../../lib/Calculations/hippedBackVictorianQuoteRecord';
import {resolveCustomerDeliveryMiles} from '../../lib/customerRecords';
import {lookupDeliveryDistance} from '../../lib/deliveryDistance';
import CustomerPicker from '../../components/CustomerPicker';
import {getCustomers} from '../../lib/customers';
import './hippedBackVictorianHome.css';
import ManufactureBookFront from '../../components/ManufactureBookFront';
import ExternalTilingFacetDrawing from '../../components/ExternalTilingFacetDrawing';
import {getMaterials} from '../../lib/materials';
import {computePricing,computeDeliveryPricing,getDeliveryPricingConfig,getLabourPricingConfig,getMarkupPricingConfig,saveDeliveryPricingConfig,saveLabourPricingConfig,saveMarkupPricingConfig} from '../../lib/pricing';
import {buildHippedBackVictorianTrialMaterials} from '../../lib/Calculations/hippedBackVictorianTrialPricing';
import {valleySurfaces} from '../../lib/Calculations/doubleEdwardianValleyOrder';
import {buildHippedBackVictorianMaterialReview} from '../../lib/Calculations/hippedBackVictorianMaterialReview';
import ManufacturePlanPage from '../../components/ManufacturePlanPage';
import React, {useEffect,useRef,useState} from 'react';
import {Link, NavLink, Navigate,useLocation,useNavigate} from 'react-router-dom';
import {buildHippedBackVictorianHipReview,buildHippedBackVictorianRidgeEndSetout,buildHippedBackVictorianValleySetout,buildHippedBackVictorianWorkshop} from '../../lib/Manufacturing/hippedBackVictorianWorkshop';
import {isAdminUser} from '../../lib/userRole';
import {buildHippedBackVictorianGeometry} from '../../lib/geometry/hippedBackVictorianGeometry';

const reference = {widthMM: 5000, projMM: 3000, pitchDeg: 25, chamferMM: 1000};
const valleyFinishes={epdm:'EPDM — rubber and adhesives',grp:'No rubber or adhesives supplied'};
const gutterProfiles={square:'Square',ogee:'Ogee',round:'Round'};
const fasciaColours=['White','Rosewood','Black','Anthracite','Light Oak','Cream','Foiled (unspecified)'];
const gutterColours=['Black','White','Anthracite','Brown'];
const referenceTeamDays=3;
const emptyDimensions={widthMM:'',projMM:'',pitchDeg:reference.pitchDeg,chamferMM:''};
const roofPath='/quote/hipped-back-victorian';
const draftKey='hippedBackVictorianGeometryDraft';
const roofTabs=[
  ['design','Design/Options',roofPath],
  ['manufacture','Manufacture Book',roofPath+'?view=manufacture'],
  ['technical','Technical',roofPath+'?view=technical'],
  ['tiles-laths','Tiles/Laths',roofPath+'?view=tiles-laths'],
  ['summary','Summary',roofPath+'?view=summary'],
  ['quotation','Quotation',roofPath+'?view=quotation'],
];

function resolveRoofView(pathname,search){
  const path=pathname.replace(/\/+$/,'');
  const requested=path===roofPath
    ? new URLSearchParams(search).get('view')
    : path.slice(roofPath.length+1);
  return roofTabs.some(([view])=>view===requested)?requested:'design';
}
const fields = [
  ['widthMM', 'Internal width (mm)'], ['projMM', 'Internal projection (mm)'],
];
const mm = value => Math.round(value).toLocaleString('en-GB');

function RoofPlan({geometry:g,showMembers,showReferences=false}) {
  const scale = Math.min(650/g.widthMM, 360/g.projectionMM);
  const x = point => 75 + point.x * scale;
  const y = point => 94 + point.y * scale;
  const path = vertices => vertices.map(point => [x(point),y(point)].join(',')).join(' ');
  const line = ([a,b], props) => <line x1={x(a)} y1={y(a)} x2={x(b)} y2={y(b)} {...props}/>;
  const right = 75 + g.widthMM*scale, bottom = 94 + g.projectionMM*scale;
  const centre = (75+right)/2;
  return <svg viewBox="0 0 820 508" aria-label="Hipped Back Victorian plan with six hips" role="img"
    style={{width:'100%',display:'block',background:'#f8fafb',border:'1px solid #d9e4e8',borderRadius:8}}>
    <text x={centre} y="29" textAnchor="middle" fontSize="16">Rear / valley side</text>
    <line x1="75" y1="61" x2={right} y2="61" stroke="#52616b"/>
    <text x={centre} y="56" textAnchor="middle" fontSize="14">{mm(g.widthMM)} int</text>
    <line x1={right+30} y1="94" x2={right+30} y2={bottom} stroke="#52616b"/>
    <text transform={`translate(${right+49} ${(bottom+94)/2}) rotate(-90)`} textAnchor="middle" fontSize="14">{mm(g.projectionMM)} int</text>
    <rect x="75" y="73" width={right-75} height="21" fill="#dceeea" stroke="#13716a"/>
    {showReferences&&<text x={centre} y="88" textAnchor="middle" fontSize="12">
      {g.memberRefs.valleyPlate} · Valley plate
    </text>}
    {showReferences&&g.outline.slice(1).map((start,index)=>{
      const end=g.outline[(index+2)%g.outline.length];
      const dx=end.x-start.x,dy=end.y-start.y;
      const length=Math.hypot(dx,dy);
      return <text key={index} x={(x(start)+x(end))/2+13*dy/length} y={(y(start)+y(end))/2-13*dx/length}
        textAnchor="middle" dominantBaseline="central" fontSize="11">{g.memberRefs[`RB${index+1}`]}</text>;
    })}
    {g.facets.map((facet,index)=><polygon key={facet.name} points={path(facet.vertices)} fill={index%2?'#edf3f8':'#e4eef5'}/>)}
    <polygon points={path(g.outline)} fill="none" stroke="#293c48" strokeWidth="2"/>
    {g.hips.map((hip,index)=>line(hip,{key:index,stroke:index<2?'#2a4656':'#156b78',strokeWidth:2.2}))}
    {line(g.ridge,{stroke:'#152e40',strokeWidth:3})}
    {g.hips.map(([corner,boss],index)=><text key={index}
      x={x(corner)*0.67+x(boss)*0.33+7} y={y(corner)*0.67+y(boss)*0.33-8}
      fontSize="12" fill="#245064">{g.memberRefs[`H${index+1}`]}</text>)}
    {showMembers&&g.members.map(member=>line([member.start,member.end],{
      key:member.id,stroke:'#216caa',strokeWidth:1.4,
    }))}
    {showMembers&&showReferences&&g.members.map(member=>{
      const label={x:0.85*member.start.x+0.15*member.end.x,y:0.85*member.start.y+0.15*member.end.y};
      return <text key={member.id} x={x(label)+3} y={y(label)-3} fontSize="10" fill="#174977"
        style={{paintOrder:'stroke',stroke:'#f8fafb',strokeWidth:2}}>{g.memberRefs[member.id]}</text>;
    })}
    {g.facets.map(facet=>{
      const n=facet.vertices.length;
      const position=facet.vertices.reduce((point,p)=>({x:point.x+p.x/n,y:point.y+p.y/n}),{x:0,y:0});
      return <text key={facet.name} x={x(position)} y={y(position)} textAnchor="middle" fontSize="15" fill="#152e40">{facet.pitchDeg.toFixed(1)}°</text>;
    })}
    <text x={centre} y={bottom+30} textAnchor="middle" fontSize="14">{mm(g.frontMM)} straight front</text>
  </svg>;
}

function DesignPlan({geometry,inputs}) {
  const {outline,widthMM,projectionMM,frameMM,soffitMM}=geometry;
  const extension=frameMM+soffitMM;
  const outside=victorianPShapeOffsetOutline({
    outline:outline.map(({x,y})=>({xMM:x,yMM:y})),
  },outline.map((_,index)=>index===0?0:extension));
  if(outside.some(point=>!point||!Number.isFinite(point.xMM)||!Number.isFinite(point.yMM))) {
    return <RoofPlan geometry={geometry} showMembers showReferences/>;
  }
  const minX=Math.min(...outside.map(point=>point.xMM));
  const maxX=Math.max(...outside.map(point=>point.xMM));
  const maxY=Math.max(...outside.map(point=>point.yMM));
  const externalWidth=maxX-minX;
  const scale=Math.min(720/externalWidth,460/maxY);
  const x=value=>470+(value-(minX+maxX)/2)*scale;
  const houseWallY=92;
  const y=value=>112+value*scale;
  const dimensionMM=value=>String(Math.round(value));
  const valleyLabel=inputs.valleyFinish==='epdm'?'EPDM Rubber/OSB Valley':'OSB Valley';
  const selectedOutlets=inputs.valleyOutlets??'left';
  const points=vertices=>vertices.map(point=>`${x(point.x)},${y(point.y)}`).join(' ');
  const line=([a,b],colour='#111827',width=2)=>
    <line x1={x(a.x)} y1={y(a.y)} x2={x(b.x)} y2={y(b.y)} stroke={colour} strokeWidth={width}/>;
  const dimension=(x1,y1,x2,y2,label,vertical=false)=><g>
    <line x1={x1} y1={y1} x2={x2} y2={y2} stroke="#475569" strokeWidth="0.8"
      markerStart="url(#hbv-design-arrow)" markerEnd="url(#hbv-design-arrow)"/>
    <text x={vertical?0:(x1+x2)/2} y={vertical?0:y1-8} textAnchor="middle" fontSize="13"
      transform={vertical?`translate(${x1-9} ${(y1+y2)/2}) rotate(-90)`:undefined}>{label}</text>
  </g>;
  const facetDimension=(start,end,facet)=>{
    const dx=end.x-start.x,dy=end.y-start.y;
    const length=Math.hypot(dx,dy);
    if(facet===1||facet===5){
      const sideX=facet===1?x(minX)-16:x(maxX)+20;
      return <g key={facet}>{dimension(sideX,houseWallY,sideX,y(Math.max(start.y,end.y)),
        `F${facet} · ${dimensionMM(length)}`,true)}</g>;
    }
    const offset=facet===3?y(maxY)+29-y(start.y):27;
    const offsetX=offset*dy/length,offsetY=-offset*dx/length;
    let angle=Math.atan2(dy,dx)*180/Math.PI;
    if(angle>90)angle-=180;
    if(angle<-90)angle+=180;
    const x1=x(start.x)+offsetX,y1=y(start.y)+offsetY;
    const x2=x(end.x)+offsetX,y2=y(end.y)+offsetY;
    return <g key={facet} transform={`translate(${(x1+x2)/2} ${(y1+y2)/2}) rotate(${angle})`}>
      {dimension(-length*scale/2,0,length*scale/2,0,`F${facet} · ${dimensionMM(length)}`)}
    </g>;
  };
  const memberLabel=(a,b,label,colour)=><text x={x((a.x+b.x)/2)+4} y={y((a.y+b.y)/2)-4}
    fontSize="10" fill={colour} paintOrder="stroke" stroke="white" strokeWidth="2">{label}</text>;

  return <>
    <svg viewBox={`0 0 940 ${y(maxY)+84}`} role="img" aria-label="Hipped Back Victorian roof plan with internal and external dimensions"
      style={{display:'block',width:'100%',height:'auto'}}>
      <defs><marker id="hbv-design-arrow" refX="8" refY="5" viewBox="0 0 10 10" markerWidth="9" markerHeight="9"
        markerUnits="userSpaceOnUse" orient="auto-start-reverse"><path d="M1 1 L9 5 L1 9 Z" fill="white" stroke="#475569"/></marker></defs>
      <text x="470" y="24" fontSize="13" textAnchor="middle" fontWeight="600">Rear / valley side</text>
      <polygon points={points(outside.map(({xMM,yMM})=>({x:xMM,y:yMM})))} fill="#f8fafc" stroke="#94a3b8"/>
      <rect x={x(minX)} y={houseWallY} width={externalWidth*scale} height="20" fill="white" stroke="#111827"/>
      <text x="470" y="106" textAnchor="middle" fontSize="12">
        {valleyLabel}
      </text>
      {['left','right'].filter(side=>selectedOutlets==='both'||selectedOutlets===side).map(side=>
        <circle key={side} cx={side==='left'?x(minX)-9:x(maxX)+9} cy={(houseWallY+y(0))/2}
          r="4.5" fill="white" stroke="#111827"><title>{side==='left'?'Left':'Right'} valley outlet</title></circle>
      )}
      <polygon points={points(outline)} fill="white" stroke="#111827" strokeWidth="2"/>
      {geometry.members.map(({id,start,end,facet})=><g key={id}>
        {line([start,end],'#2563eb',1.2)}
        {memberLabel(start,end,geometry.memberRefs[id],'#2563eb')}
        {facet==='Rear / valley'&&<text x={x(start.x)} y="83" textAnchor="middle" fontSize="9" fill="#475569">
          {Math.round(start.x*10)/10}
        </text>}
      </g>)}
      {geometry.hips.map(([toe,boss],index)=><g key={index}>
        {line([toe,boss])}{memberLabel(toe,boss,geometry.memberRefs[`H${index+1}`],'#111827')}
      </g>)}
      {line(geometry.ridge)}
      {geometry.facets.map(({name,vertices,pitchDeg})=><text key={name}
        x={x(vertices.reduce((sum,point)=>sum+point.x,0)/vertices.length)}
        y={y(vertices.reduce((sum,point)=>sum+point.y,0)/vertices.length)}
        fontSize="15" fontWeight="600" textAnchor="middle" fill="#111827" stroke="white" strokeWidth="3" paintOrder="stroke">
        {Number(pitchDeg.toFixed(1))}°
      </text>)}
      {dimension(x(0),56,x(widthMM),56,`${dimensionMM(widthMM)} int`)}
      {dimension(x(maxX)+55,houseWallY,x(maxX)+55,y(projectionMM),`${dimensionMM(projectionMM)} int`,true)}
      {dimension(x(minX)-49,houseWallY,x(minX)-49,y(maxY),`${dimensionMM(maxY)} ext`,true)}
      {dimension(x(minX),y(maxY)+58,x(maxX),y(maxY)+58,`${dimensionMM(externalWidth)} ext`)}
      {outline.slice(1).map((start,index)=>facetDimension(start,outline[(index+2)%outline.length],5-index))}
    </svg>
    <p className="hbv-plan-spec">
      <strong>Internal</strong> {dimensionMM(widthMM)} × {dimensionMM(projectionMM)} mm · <strong>External</strong> {dimensionMM(externalWidth)} × {dimensionMM(maxY)} mm<br/>
      <strong>Pitch</strong> {geometry.facets[0].pitchDeg}° · <strong>Tile</strong> {doubleEdwardianTileLabels[inputs.tileProductId??'britmetShingle']}{inputs.tileColour?` — ${inputs.tileColour}`:''}<br/>
      <strong>Fascia/Soffit</strong> {inputs.fasciaColour??'White'} · <strong>Gutter</strong> {gutterProfiles[inputs.gutterProfile??'square']} / {inputs.gutterColour??'Black'}<br/>
      <strong>Rear valley</strong> {valleyLabel}
    </p>
  </>;
}

function DesignPrice({price}) {
  return <p className="hbv-plan-spec">
    Subtotal <strong>{gbp.format(price.net)}</strong><br/>
    VAT{Number.isFinite(price.vatRate)?` (${Math.round(price.vatRate*100)}%)`:''} {gbp.format(price.vat)}<br/>
    Total (gross) <strong>{gbp.format(price.gross)}</strong>
  </p>;
}

function WorkshopSection({book,title,children}) {
  if (book) return <section className="hbv-book-chapter"><h2>{title}</h2>{children}</section>;
  return <details><summary>{title}</summary>{children}</details>;
}

function WorkshopProfile({example}) {
  const {points,title}=example;
  const minX=Math.min(...points.map(point=>point.xMM));
  const maxX=Math.max(...points.map(point=>point.xMM));
  const maxY=Math.max(...points.map(point=>point.yMM));
  const scale=Math.min(600/(maxX-minX),140/maxY);
  const outline=points.map(point=>[30+(point.xMM-minX)*scale,165-point.yMM*scale].join(',')).join(' ');
  return <svg viewBox="0 0 660 185" role="img" aria-label={title+' side profile'}
    style={{display:'block',width:'100%',maxWidth:660}}>
    <polygon points={outline} fill="#eaf1f6" stroke="#203645" strokeWidth="2"/>
  </svg>;
}

const hipDimension=value=>Number.isFinite(value)?value.toFixed(1):'—';

function HipChecks({geometry,frontHips,book}) {
  const rows=buildHippedBackVictorianHipReview(geometry);
  return <section className={book?'hbv-book-chapter':undefined} aria-label="Hip set-out checks">
    <h3>Hip set-out checks</h3>
    <p>The rear timber check runs from the square upper cut to the long point at the valley plate. The set-out table gives the slope to each internal corner before the toe and upper cut allowances.</p>
    <div style={{overflowX:'auto'}}><table cellPadding="6" style={{textAlign:'left',width:'100%'}}>
      <thead><tr><th>Ref</th><th>Position</th><th>Hip pitch</th><th>Plan to corner (mm)</th><th>Slope to corner (mm)</th><th>Slope to plate face (mm)</th><th>Rear timber review (mm)</th></tr></thead>
      <tbody>{rows.map(row=><tr key={row.id}>
        <td>{geometry.memberRefs[row.id]}</td><td>{row.position}</td><td>{row.pitchDeg.toFixed(1)}°</td>
        <td>{hipDimension(row.planRunMM)}</td><td>{hipDimension(row.slopeToCornerMM)}</td>
        <td>{hipDimension(row.slopeToPlateMM)}</td><td>{hipDimension(row.reviewLengthMM)}</td>
      </tr>)}</tbody>
    </table></div>
    {frontHips.length>0&&<>
      <h3>Front Victorian hip blanks</h3>
      <p>Working 220 mm depth and 45 mm plan width. The square toe extends to the longest point across the blank. Trim to the eaves mitre after assembly. Confirm the 160 mm sloping boss allowance before cutting.</p>
      <div style={{overflowX:'auto'}}><table cellPadding="6" style={{textAlign:'left',width:'100%'}}>
        <thead><tr><th>Ref</th><th>Top edge (mm)</th><th>Bottom edge (mm)</th><th>Toe extension in plan (mm)</th><th>Toe trim range in plan (mm)</th><th>Foot height (mm)</th><th>Upper cut off square</th></tr></thead>
        <tbody>{frontHips.map(hip=><tr key={hip.ref}>
          <td>{geometry.memberRefs[hip.ref]}</td><td>{hipDimension(hip.topEdgeMM)}</td><td>{hipDimension(hip.bottomEdgeMM)}</td>
          <td>{hipDimension(hip.footRunMM)}</td><td>{hipDimension(hip.trimMM)}–{hipDimension(hip.footRunMM)}</td>
          <td>{hipDimension(hip.footRiseMM)}</td><td>{hip.topCutDeg.toFixed(1)}°</td>
        </tr>)}</tbody>
      </table></div>
      <details open={book||undefined}>
        <summary>Shoulder and front hip profiles</summary>
        {frontHips.filter(hip=>hip.ref==='H3'||hip.ref==='H4').map(hip=><article key={hip.ref}>
          <h4>{geometry.memberRefs[hip.ref]} · {hip.ref==='H3'?'Shoulder hip':'Front hip'}</h4>
          <WorkshopProfile example={{title:hip.ref,points:hip.outline}}/>
        </article>)}
      </details>
    </>}
  </section>;
}

function RidgeEndDiagram({joint,memberRefs}) {
  const scale=0.32;
  const position=({x,y})=>({x:250+(x-joint.boss.x)*scale,y:175+(y-joint.boss.y)*scale});
  const origin=position(joint.boss);
  const ray=(member,index,isTruss=false)=>{
    const dx=member.start.x-member.end.x,dy=member.start.y-member.end.y;
    const run=Math.hypot(dx,dy);
    const at=distance=>position({x:member.end.x+dx*distance/run,y:member.end.y+dy*distance/run});
    const end=at(Math.min(385,run));
    const stop=member.stopMM;
    const hasStop=Number.isFinite(stop)&&stop>=0&&stop<Math.min(385,run);
    const start=hasStop?at(stop):position(member.end);
    const color=isTruss?'#7891a3':member.kind.includes('hip')?'#246274':'#2365a0';
    return <g key={member.ref||member.id}>
      {hasStop&&<line x1={origin.x} y1={origin.y} x2={start.x} y2={start.y} stroke={color} strokeDasharray="4 3"/>}
      <line x1={start.x} y1={start.y} x2={end.x} y2={end.y} stroke={color} strokeWidth={isTruss?1.5:2}/>
      {hasStop&&<circle cx={start.x} cy={start.y} r="3" fill={color}/>}
      <text x={end.x+(dx<0?-8:8)} y={end.y+(index%2?10:-3)} textAnchor={dx<0?'end':'start'} fontSize="12">{memberRefs[member.ref||member.id]}</text>
    </g>;
  };
  return <svg viewBox="0 0 500 350" role="img" aria-label={joint.label+' approach and cut datum plan'}
    style={{display:'block',width:'100%',maxWidth:560,background:'#f8fafb'}}>
    <line x1={origin.x} y1={origin.y} x2={origin.x+joint.direction*Math.min(430,joint.ridgeLengthMM)*scale}
      y2={origin.y} stroke="#324657" strokeDasharray="6 4"/>
    {joint.terminalLegs.map((member,index)=>ray(member,index,true))}
    {joint.approaches.map((member,index)=>ray(member,index))}
    <circle cx={origin.x} cy={origin.y} r="4" fill="#172e40"/>
    <text x={origin.x+17*joint.direction} y={origin.y-13} textAnchor={joint.direction===1?'start':'end'} fontSize="12">Ridge datum</text>
  </svg>;
}

function RidgeEndChecks({geometry,book}) {
  const joints=buildHippedBackVictorianRidgeEndSetout(geometry);
  return <WorkshopSection book={book} title="Ridge-end boss set-out">
    <p>Dots identify the projected stopping points using the working connection allowances. Dashed lines continue to the geometric ridge end. The plan shows member centrelines for checking the assembly.</p>
    {joints.map(joint=><article key={joint.label}>
      <h4>{joint.label}</h4>
      {joint.terminalLegs.length>0?<p>Nearest paired truss {joint.terminalLegs.map(member=>geometry.memberRefs[member.id]).join(' / ')} · centre {hipDimension(joint.terminalOffsetMM)} mm from ridge end · {joint.terminalAssemblyMM} mm assembly.</p>:
        <p>Paired terminal truss position requires workshop review.</p>}
      <RidgeEndDiagram joint={joint} memberRefs={geometry.memberRefs}/>
      <div style={{overflowX:'auto'}}><table cellPadding="6" style={{textAlign:'left',width:'100%'}}>
        <thead><tr><th>Ref</th><th>Member</th><th>Plan setback from ridge end (mm)</th><th>Cut datum</th></tr></thead>
        <tbody>{joint.approaches.map(member=><tr key={member.ref}>
          <td>{geometry.memberRefs[member.ref]}</td><td>{member.kind}</td><td>{hipDimension(member.stopMM??undefined)}</td><td>{member.datum}</td>
        </tr>)}</tbody>
      </table></div>
    </article>)}
    <p>Confirm the 160 mm Victorian allowance and connector clearances at both ridge ends before fabrication.</p>
  </WorkshopSection>;
}

function ValleyEndCuts({plate,memberRefs}) {
  return <section aria-label="Valley plate end cuts and seating">
    <h4>Rear elevation · end cuts and seating</h4>
    <p>Left and right are oriented as on the plan above. The profile follows the adjoining side pitch down from each internal frame line to the outer end. Confirm the working end heights against the actual side rafter feet before cutting.</p>
    <div style={{display:'flex',gap:18,flexWrap:'wrap'}}>
      {plate.ends.map(end=>{
        const left=end.label==='Left';
        const toeX=left?28:272, shoulderX=left?178:122;
        const continuationX=left?282:18;
        const shape=`${toeX},110 ${toeX},78 ${shoulderX},40 ${continuationX},40 ${continuationX},110`;
        return <figure key={memberRefs[end.ref]} style={{margin:0,width:'min(100%, 315px)'}}>
          <figcaption><strong>{end.label} end · seats on {memberRefs[end.ref]}</strong></figcaption>
          <svg viewBox="0 0 300 148" role="img" aria-label={end.label+' valley plate end profile, schematic'}
            style={{display:'block',width:'100%',background:'#f8fafb'}}>
            <rect x={Math.min(toeX,shoulderX)} y="110" width={Math.abs(shoulderX-toeX)} height="22" fill="#e5edf2" stroke="#728a98"/>
            <polygon points={shape} fill="#dceeea" stroke="#176d65"/>
            <line x1={shoulderX} x2={shoulderX} y1="28" y2="134" stroke="#52616b" strokeDasharray="4 3"/>
            <text x={shoulderX} y="21" textAnchor="middle" fontSize="11">Internal frame line</text>
            <text x={toeX} y="97" textAnchor={left?'start':'end'} fontSize="11" dx={left?5:-5}>Plate end</text>
            <text x={(toeX+shoulderX)/2} y="125" textAnchor="middle" fontSize="11">{memberRefs[end.ref]} seat</text>
          </svg>
        </figure>;
      })}
    </div>
    <div style={{overflowX:'auto'}}><table cellPadding="6" style={{textAlign:'left',width:'100%'}}>
      <thead><tr><th>End</th><th>Plate end station (mm)</th><th>Frame line station (mm)</th><th>Side pitch</th><th>Working drop to end (mm)</th></tr></thead>
      <tbody>{plate.ends.map(end=><tr key={memberRefs[end.ref]}>
        <td>{end.label} · {memberRefs[end.ref]}</td><td>{hipDimension(end.toeMM)}</td><td>{hipDimension(end.shoulderMM)}</td>
        <td>{end.pitchDeg.toFixed(1)}°</td><td>{hipDimension(end.endDropMM)}</td>
      </tr>)}</tbody>
    </table></div>
    <p>Stations are from the left plate end. Elevations are schematic. The table gives a relative drop, with the final plate height and bearing to be checked at the bench.</p>
  </section>;
}

function ValleyPlateChecks({geometry,book}) {
  const plate=buildHippedBackVictorianValleySetout(geometry);
  const x=station=>45+station/plate.plateLengthMM*660;
  const frameLeft=x(plate.endAllowanceMM), frameRight=x(plate.endAllowanceMM+plate.widthMM);
  return <WorkshopSection book={book} title={`${geometry.memberRefs.valleyPlate} · Rear valley plate and hanger set-out`}>
    <p>The {mm(plate.plateThicknessMM)} mm plate sits on the square rear ends of {geometry.memberRefs.RB5} and {geometry.memberRefs.RB1} at the house wall. The plate has a {mm(plate.endAllowanceMM)} mm allowance beyond each internal frame line, giving a {mm(plate.plateLengthMM)} mm overall set-out.</p>
    <svg viewBox="0 0 750 150" role="img" aria-label="Rear valley plate and hanger centres, viewed from above"
      style={{display:'block',width:'100%',maxWidth:750}}>
      <text x="375" y="18" textAnchor="middle" fontSize="13">House wall · rear face of plate</text>
      <rect x="45" y="43" width={frameLeft-45} height="57" fill="#e5edf2" stroke="#728a98"/>
      <rect x={frameRight} y="43" width={705-frameRight} height="57" fill="#e5edf2" stroke="#728a98"/>
      <rect x="45" y="43" width="660" height="30" fill="#dceeea" stroke="#176d65"/>
      {[frameLeft,frameRight].map((position,index)=><line key={index} x1={position} x2={position} y1="33" y2="101" stroke="#52616b" strokeDasharray="4 3"/>)}
      {plate.stations.map((row,index)=>{
        const position=x(row.plateStationMM), labelY=index%2?123:108;
        return <g key={row.ref}>
          <line x1={position} x2={position} y1="73" y2={labelY-12} stroke="#78909c"/>
          <circle cx={position} cy="73" r="3" fill={row.kind==='Rear hip'?'#176d65':'#216caa'}/>
          <text x={position} y={labelY} textAnchor="middle" fontSize="11">{geometry.memberRefs[row.ref]}</text>
        </g>;
      })}
      <text x="45" y="144" fontSize="12">{geometry.memberRefs.RB5} · left</text><text x="705" y="144" textAnchor="end" fontSize="12">{geometry.memberRefs.RB1} · right</text>
    </svg>
    <p>Plan view with the plate thickness exaggerated. Hips and rafters are marked at the roof-facing side of the plate. </p>
    <div style={{overflowX:'auto'}}><table cellPadding="6" style={{textAlign:'left',width:'100%'}}>
      <thead><tr><th>Ref</th><th>Member</th><th>Hanger</th><th>From left internal frame (mm)</th><th>From left plate end (mm)</th></tr></thead>
      <tbody>{plate.stations.map(row=><tr key={row.ref}>
        <td>{geometry.memberRefs[row.ref]}</td><td>{row.kind}</td><td>{row.hanger}</td>
        <td>{hipDimension(row.internalStationMM)}</td><td>{hipDimension(row.plateStationMM)}</td>
      </tr>)}</tbody>
    </table></div>
    <ValleyEndCuts plate={plate} memberRefs={geometry.memberRefs}/>
  </WorkshopSection>;
}

function RingBeamChecks({beams,book,geometry}) {
  return <WorkshopSection book={book} title={`Ringbeam set-out · ${beams.length} runs`}>
    <p>References run counterclockwise from the rear left. Each run’s cut stations follow its original clockwise datum, from rear right around to rear left. The side corners are {geometry.sideCornerDeg.toFixed(1)}° and the front corners are {geometry.frontCornerDeg.toFixed(1)}°. Cut angles in the table are measured off square for each layer, allowing for the different ply widths at the chamfers.</p>
    {[...beams].reverse().map(beam=><article key={beam.ref} style={{border:'1px solid #d9e4e8',borderRadius:8,padding:12,marginBottom:12}}>
      <h4>{geometry.memberRefs[beam.ref]} · {beam.label}</h4>
      <div style={{overflowX:'auto'}}><table cellPadding="6" style={{textAlign:'left',width:'100%'}}>
        <thead><tr><th>Layer</th><th>Width (mm)</th><th>Inside edge (mm)</th><th>Outside edge (mm)</th><th>Start off square</th><th>End off square</th></tr></thead>
        <tbody>{beam.layers.map((layer,index)=>layer?<tr key={layer.label}>
          <td>{layer.label}</td><td>{hipDimension(layer.widthMM)}</td>
          <td>{hipDimension(layer.innerMM)}</td><td>{hipDimension(layer.outerMM)}</td>
          <td>{Math.abs(layer.startAngle).toFixed(1)}°</td><td>{Math.abs(layer.endAngle).toFixed(1)}°</td>
        </tr>:<tr key={index}><td colSpan={6}>Layer requires workshop review.</td></tr>)}</tbody>
      </table></div>
      <p><strong>Seat slots from run start</strong> · {beam.seats.map(seat=>`${seat.refs.map(ref=>geometry.memberRefs[ref]).join(' / ')} ${hipDimension(seat.from)}–${hipDimension(seat.to)} mm`).join(' · ')||'None'}</p>
      {beam.upstands.length>0&&<p><strong>Clear upstand bays</strong> · {beam.upstands.map(bay=>hipDimension(bay.widthMM)+' mm').join(' · ')}</p>}
      {beam.overlaps&&<p role="status">Some seats overlap. Check the combined slot before cutting.</p>}
    </article>)}
  </WorkshopSection>;
}

function WorkshopExamples({geometry,book}) {
  const {examples,jacks=[],frontHips=[],ringBeams=[],message}=buildHippedBackVictorianWorkshop(geometry);
  const profiledRefs=new Set([...examples,...jacks].flatMap(example=>example.refs));
  const pending=geometry.members.filter(member=>!profiledRefs.has(member.id));
  const content=<>
    {book&&<h2>Rafter cut checks</h2>}
    <p>Provisional cut profiles. Confirm the rear seat and the 160 mm boss allowance before releasing these cuts.</p>
    {examples.map(example=><article key={example.title} style={{border:'1px solid #d9e4e8',borderRadius:8,padding:12,marginBottom:12}}>
      <h3>{example.title} · ×{example.refs.length}</h3>
      <p>{example.refs.map(ref=>geometry.memberRefs[ref]).join(' · ')}</p>
      <p>{example.detail}</p>
      <WorkshopProfile example={example}/>
      <dl style={{display:'grid',gridTemplateColumns:'max-content auto',gap:'4px 16px'}}>
        <dt>Top edge</dt><dd style={{margin:0}}>{example.topMM.toFixed(1)} mm</dd>
        <dt>Bottom edge</dt><dd style={{margin:0}}>{example.bottomMM.toFixed(1)} mm</dd>
        <dt>Upper cut</dt><dd style={{margin:0}}>{example.upperCutMM.toFixed(1)} mm at {example.upperAngleDeg.toFixed(1)}° off square</dd>
        <dt>Lower cut</dt><dd style={{margin:0}}>{example.footCutMM.toFixed(1)} mm</dd>
        {example.seatMM!=null&&<><dt>Horizontal foot cut</dt><dd style={{margin:0}}>{example.seatMM.toFixed(1)} mm</dd></>}
      </dl>
    </article>)}
    {jacks.length>0&&<section aria-label="Jack rafter checks">
      <h3>Jack rafter length checks</h3>
      <p>Working lengths allow for clearance at the hip bracket. Rear jacks terminate at the valley plate face. Side jacks include the ringbeam foot cut.</p>
      <div style={{overflowX:'auto'}}><table cellPadding="6" style={{textAlign:'left',width:'100%'}}>
        <thead><tr><th>Members</th><th>Lower support</th><th>Hip setback (mm)</th><th>Top edge (mm)</th><th>Bottom edge (mm)</th><th>Horizontal foot cut (mm)</th><th>Lower cut (mm)</th></tr></thead>
        <tbody>{jacks.map(row=><tr key={row.refs[0]}>
          <td>{row.refs.map(ref=>geometry.memberRefs[ref]).join(' · ')}</td><td>{row.lowerSupport}</td><td>{row.setbackMM.toFixed(1)}</td>
          <td>{row.topMM.toFixed(1)}</td><td>{row.bottomMM.toFixed(1)}</td>
          <td>{row.seatMM?row.seatMM.toFixed(1):'—'}</td><td>{row.footCutMM.toFixed(1)}</td>
        </tr>)}</tbody>
      </table></div>
    </section>}
    {message&&<p role="status">{message}</p>}
    <HipChecks geometry={geometry} frontHips={frontHips} book={book}/>
    {ringBeams.length>0&&<RingBeamChecks beams={ringBeams} book={book} geometry={geometry}/>}
    <ValleyPlateChecks geometry={geometry} book={book}/>
    <RidgeEndChecks geometry={geometry} book={book}/>
    <h3>Cut details still to check</h3>
    <ul>
      {pending.length>0&&<li>{pending.length} rafters · {pending.map(member=>geometry.memberRefs[member.id]).join(', ')}</li>}
      <li>{frontHips.length===4?'Rear hip cut drawings and factory confirmation of the front toes and boss cuts':'Hip cut profiles and factory set-out'}</li>
      <li>Ridge-end connector clearances and factory confirmation of the valley plate end cuts{ringBeams.length<5?' · ringbeam set-out also pending':''}</li>
    </ul>
  </>;
  return book?content:<details>
    <summary>Workshop check · {profiledRefs.size} of {geometry.members.length} rafter checks</summary>
    {content}
  </details>;
}

function RafterSetout({geometry,book}) {
  return <WorkshopSection book={book} title={`Rafter set-out · ${geometry.members.length} members`}>
        <p>Lengths are between the modelled connection points. Rear rafters start on the roof face of the valley plate.</p>
        <div style={{overflowX:'auto'}}><table cellPadding="6" style={{textAlign:'left',width:'100%'}}>
          <thead><tr><th>Ref</th><th>Facet</th><th>Member</th><th>Pitch</th><th>Plan run (mm)</th><th>Slope length (mm)</th><th>Connection</th></tr></thead>
          <tbody>{[...geometry.members].sort((a,b)=>Number(geometry.memberRefs[a.id].slice(1))-Number(geometry.memberRefs[b.id].slice(1))).map(member=><tr key={member.id}>
            <td>{geometry.memberRefs[member.id]}</td><td>{member.facet}</td><td>{member.kind}</td><td>{member.pitchDeg.toFixed(1)}°</td>
            <td>{mm(member.planRunMM)}</td><td>{mm(member.slopeMM)}</td><td>{member.support}</td>
          </tr>)}</tbody>
        </table></div>
      </WorkshopSection>;
}

function DraftManufactureBook({geometry,inputs,onSave}) {
  const [details,setDetails]=useState(inputs.bookDetails??{});
  const [message,setMessage]=useState('');
  const roof={
    style:'Hipped Back Victorian',customerName:inputs.customerName,reference:inputs.customerReference||inputs.savedTrial?.number,
    pitch:`${geometry.facets[0].pitchDeg.toFixed(1)}°`,frame:`${mm(geometry.frameMM)} mm`,
    tileType:doubleEdwardianTileLabels[inputs.tileProductId??'britmetShingle'],tileColour:inputs.tileColour||'To be confirmed',fasciaColour:inputs.fasciaColour??'White',gutters:`${gutterProfiles[inputs.gutterProfile??'square']} / ${inputs.gutterColour??'Black'}`,downpipes:'Round',
    boxGutters:`Rear valley · ${valleySurfaces[inputs.valleySurface]??'Surface to confirm'} · ${valleyFinishes[inputs.valleyFinish??'epdm']??'Covering to confirm'} · Outlets: ${inputs.valleyOutlets??'left'}`,
  };
  const size=`${mm(geometry.widthMM)} × ${mm(geometry.projectionMM)} mm internal`;
  return <main className="hbv-draft-book">
    <nav className="hbv-book-actions" aria-label="Manufacture book actions">
      <NavLink to={roofPath}>Back to Design/Options</NavLink>{' '}
      <button type="button" onClick={()=>window.print()}>Print / Save PDF</button>
    </nav>
    <div className="hbv-standard-cover">
      <ManufactureBookFront roof={roof} details={details} onChange={setDetails}
        onSave={()=>{onSave(details);setMessage('Saved to this draft');}} message={message}/>
    </div>
    <ManufacturePlanPage details={{roof:'Hipped Back Victorian',frame:`${mm(geometry.frameMM)} mm`,reference:'Workshop draft'}}
      facets={[...geometry.facets].reverse().map((facet,index)=>({label:index<5?`F${index+1} · ${facet.name}`:facet.name,pitch:`${facet.pitchDeg.toFixed(1)}°`}))}
      notes={`${size} · Ridge ${mm(geometry.ridgeLengthMM)} mm long, ${mm(geometry.ridge[0].y)} mm from rear.`}>
      <RoofPlan geometry={geometry} showMembers showReferences/>
    </ManufacturePlanPage>
    <section className="hbv-book-cover">
      <h2>Workshop review · Hipped Back Victorian</h2>
      <p><strong>Draft · Workshop review</strong></p>
      <table><tbody>
        <tr><th>Internal frame</th><td>{size}</td></tr>
        <tr><th>Main pitch</th><td>{geometry.facets[0].pitchDeg.toFixed(1)}°</td></tr>
        <tr><th>Frame thickness</th><td>{mm(geometry.frameMM)} mm</td></tr>
        <tr><th>Front</th><td>Three facets · {mm(geometry.frontMM)} mm straight front</td></tr>
        <tr><th>{geometry.memberRefs.valleyPlate} · Rear valley plate</th><td>{mm(geometry.plateThicknessMM)} mm thick</td></tr>
      </tbody></table>
      <h3>Workshop confirmation</h3>
      <ul>
        <li>Check the 160 mm Victorian boss allowance and ridge-end connector clearances.</li>
        <li>Check the rear seat, valley plate end heights and bearing against the side rafter feet.</li>
        <li>Check front hip toes and rear hip cuts before releasing the book for fabrication.</li>
      </ul>
      <p>Contents: roof plan, rafter set-out and cut checks, hips, ringbeams, rear valley plate and ridge ends.</p>
    </section>
    <RafterSetout geometry={geometry} book/>
    <WorkshopExamples geometry={geometry} book/>
    <style>{`
      .hbv-draft-book{max-width:194mm;margin:24px auto;padding:0 6px;font:14px Arial,sans-serif;color:#172633}
      .hbv-book-actions{margin:0 0 16px}
      .hbv-book-cover{border:1px solid #9aaebb;padding:24px;min-height:110mm}
      .hbv-book-cover h1{margin-top:0}
      .hbv-draft-book table{width:100%;border-collapse:collapse}
      .hbv-draft-book td,.hbv-draft-book th{border:1px solid #bdcbd3;text-align:left;padding:5px}
      .hbv-book-chapter{margin-top:24px}
      @media print{
        @page{size:A4;margin:9mm}
        .hbv-draft-book{max-width:none;margin:0;padding:0;font-size:10px;print-color-adjust:exact}
        .hbv-book-actions{display:none!important}
        .hbv-book-cover{break-after:page;min-height:150mm}
        .hbv-book-chapter{break-before:page;margin-top:0}
        .hbv-standard-cover{break-after:page;page-break-after:always}
        .hbv-draft-book article{break-inside:avoid}
        .hbv-draft-book thead{display:table-header-group}
        .hbv-draft-book tr{break-inside:avoid}
        .hbv-draft-book svg{max-height:120mm}
        .hbv-draft-book .mpp-page{height:270mm;min-height:270mm;width:auto;break-after:auto;page-break-after:auto}
      }
    `}</style>
  </main>;
}

function ExternalTilingReview({review,showDrawings=false,showSetout=false}) {
  if (!review.valid) return <p role="status">{review.errors.join(' ')}</p>;
  const {tiling,facets,edges,product,steel}=review;
  const quantities=tiling.facets;
  const hipRidgeTiles=edges.reduce((sum,edge)=>sum+edge.tileQty,0);
  return <section aria-label="External tiling take-off">
    <h3>External tiling check · {product.label}</h3>
    <p>The rear facet uses the Double Hipped Edwardian valley set-out with its lowest field course omitted. Hip and ridge tiles use shared stock allocation.</p>
    {showDrawings&&<>
      <p>Blue bands show field courses, dashed lines show fixing laths, and the amber band marks the omitted course at the rear valley starter. Sloping side outlines follow the hip edges where they meet the facet. Drawings are scaled individually.</p>
      <div className="hbv-tiling-grid">{facets.map((facet,index)=>
        <ExternalTilingFacetDrawing key={facet.id} facet={facet} result={quantities[index]}/>
      )}</div>
    </>}
    <div style={{overflowX:'auto'}}><table cellPadding="6" style={{textAlign:'left',width:'100%'}}>
      <thead><tr><th>Facet</th><th>External slope area (m²)</th><th>Field courses</th><th>Field tile estimate</th><th>Field laths (m)</th></tr></thead>
      <tbody>{quantities.map((row,index)=><tr key={facets[index].id}>
        <td>{facets[index].label}</td><td>{row.grossFacetAreaM2.toFixed(2)}</td><td>{row.courses.length}</td>
        <td>{row.tileQuantityRaw.toFixed(2)}</td><td>{(row.lathLengthMM/1000).toFixed(2)}</td>
      </tr>)}</tbody>
    </table></div>
    {showSetout&&quantities.map((result,index)=><details key={facets[index].id}>
      <summary>{facets[index].label} · course and lath set-out</summary>
      <div className="hbv-table"><table>
        <thead><tr><th scope="col">Course starts (mm)</th><th scope="col">Course ends (mm)</th>
          <th scope="col">Average width (mm)</th><th scope="col">Field tile estimate</th></tr></thead>
        <tbody>{result.courses.map(course=><tr key={course.index}>
          <td>{mm(course.startYMM)}</td><td>{mm(course.endYMM)}</td>
          <td>{mm(course.widthMM)}</td><td>{course.tileCountRaw.toFixed(2)}</td>
        </tr>)}</tbody>
      </table></div>
      <p>Lath positions from facet base (mm) · {result.lathRows.map(row=>mm(row.yMM)).join(', ')}</p>
    </details>)}
    <p><strong>{tiling.tileQuantityOrdered} field tiles to order</strong> · {(tiling.lathLengthMM/1000).toFixed(2)} m field laths{steel&&<> · <strong>{hipRidgeTiles} hip and ridge tiles</strong></>}</p>

  </section>;
}

const gbp=new Intl.NumberFormat('en-GB',{style:'currency',currency:'GBP'});
function MaterialsReview({review,trialDays,onTrialDays,inputs,onQuoteSaved,onRevise,onSupplyChange,onReset,compact=false}) {
  const saved=inputs.savedTrial;
  const saving=useRef(false);
  const [busy,setBusy]=useState(false);
  const [saveError,setSaveError]=useState('');
  const postcode=String(inputs.deliveryPostcode??'').trim().toUpperCase();
  const customerId=String(inputs.selectedCustomerId||'retail');
  const [directory,setDirectory]=useState({rows:[],loaded:false});
  const [delivery,setDelivery]=useState(null);
  const [attempt,setAttempt]=useState(0);
  useEffect(()=>{
    let active=true;
    const refresh=async()=>{
      try {
        const rows=await getCustomers();
        if(active)setDirectory({rows:Array.isArray(rows)?rows:[],loaded:true});
      } catch {
        if(active)setDirectory({rows:[],loaded:true});
      }
    };
    refresh();
    window.addEventListener('quoteapp_customers_updated',refresh);
    return ()=>{active=false;window.removeEventListener('quoteapp_customers_updated',refresh);};
  },[]);
  useEffect(()=>{
    if(!postcode||saved)return;
    let active=true;
    lookupDeliveryDistance(postcode).then(result=>{
      if(active)setDelivery({postcode,attempt,miles:result.deliveryDistanceMiles});
    }).catch(error=>{
      if(active)setDelivery({postcode,attempt,error:error.message||'Delivery distance could not be calculated.'});
    });
    return ()=>{active=false;};
  },[postcode,attempt,saved]);
  const [materials,setMaterials]=useState(getMaterials);
  const [labourConfig,setLabourConfig]=useState(getLabourPricingConfig);
  const [markupConfig,setMarkupConfig]=useState(getMarkupPricingConfig);
  const [deliveryConfig,setDeliveryConfig]=useState(getDeliveryPricingConfig);
  useEffect(()=>{
    const refresh=()=>setMaterials(getMaterials());
    window.addEventListener('materials_updated',refresh);
    return ()=>window.removeEventListener('materials_updated',refresh);
  },[]);
  const [rafters,frontHips,rearHips,plate,pse,ply,lath,...hangers]=review.rows;
  const timber=[rafters,frontHips,rearHips,plate,pse,ply,lath].map(([label,,qty,unit,note])=>[label,qty,unit,note]);
  const covering=review.covering?.rows??[];
  const tileLabels=new Set(['90° rear hip end caps','135° front hip end caps','Universal ridge/hip adaptor','Steel tile touch-up kit']);
  const metalLabels=new Set(['Standard tile starter','150 mm rear valley starter']);
  const timberLabels=new Set(['18 mm valley OSB','25 × 50 hip and ridge support laths']);
  const perimeter=review.perimeter?.rows??[];
  const plasticsLabels=/fascia|soffit|eaves ventilation|polytop/i;
  const tiling=review.externalTiling;
  const tiles=tiling.valid?[
    ['Field tiles',tiling.tiling.tileQuantityOrdered,'each',`${tiling.product.label} · roof-wide order quantity`],
    ...(tiling.steel?[['Hip and ridge tiles',tiling.edges.reduce((total,edge)=>total+edge.tileQty,0),'each','Shared hip and ridge stock']]:[]),
  ]:[];
  const sections=[
    ['Timber Elements',[
      ['220 mm joist total',review.joistM,'m','Includes the rear valley plate. Member quantities below show the breakdown.'],
      ...timber,...review.assemblyTimber,...review.valleyPlywood,...covering.filter(([label])=>timberLabels.has(label)),
      ...review.quantities.insulation.filter(([label])=>label.startsWith('25 × 50')),
    ]],
    ['Tile Elements',[...tiles,...covering.filter(([label])=>tileLabels.has(label))]],
    ['Plastics Elements',perimeter.filter(([label])=>plasticsLabels.test(label))],
    ['Metal Elements',[
      ...hangers.map(([label,,qty,unit,note])=>[label,qty,unit,note]),
      ...covering.filter(([label])=>metalLabels.has(label)),
      ...review.quantities.fixings.slice(0,5),
    ]],
    ['Guttering Elements',perimeter.filter(([label])=>!plasticsLabels.test(label))],
    ['Miscellaneous',[
      ...review.quantities.insulation.filter(([label])=>!label.startsWith('25 × 50')),
      ...covering.filter(([label])=>![tileLabels,metalLabels,timberLabels].some(group=>group.has(label))),
      ...review.quantities.fixings.slice(5),
    ]],
  ];
  const errors=[...(tiling.errors??[]),...(review.perimeter?.errors??[]),...review.quantities.errors,...review.assemblyErrors,...(tiling.valid&&!tiling.steel?['Slate field take-off is available. Confirm the hip, ridge and accessory package before pricing this covering.']:[]),
    ...(review.covering?.valley?.error?[review.covering.valley.error]:[])];
  const base=buildHippedBackVictorianTrialMaterials(sections,materials,inputs);
  const installedWeights=buildHippedBackVictorianInstalledWeights(review,materials,inputs,base.sections);
  const sectionKeys=['timber','tiles','plastics','metal','gutters','misc'];
  const adjustments=inputs.summaryPricingState?.adjustments??{};
  const exclusions=inputs.summaryPricingState?.exclusions??{};
  const addedItems=inputs.summaryAddedItems??[];
  const extras=buildSummaryAddedItemLines(addedItems,materials);
  const catalog=compact?[]:buildSummaryItemCatalog(materials);
  const materialSections=base.sections.map(([title,rows],index)=>{
    const section=sectionKeys[index];
    return [title,[
      ...rows.filter(row=>!row.reference).map(row=>{
        const key=section+':'+row.label;
        const adjustable=Number.isFinite(row.rate)&&Number.isFinite(row.qty);
        const orderQty=adjustable?Math.max(0,row.qty+(adjustments[key]??0)):row.qty;
        const cost=adjustable?Math.round(orderQty*row.rate*100)/100:row.cost;
        return {...row,key,section,orderQty,cost,weightKg:installedWeights[row.label],excluded:Boolean(exclusions[key]),fixedQuantity:!adjustable};
      }),
      ...extras.filter(row=>row.section===section).map(row=>({...row,unit:row.units,orderQty:row.qty,
        cost:row.price_unconfigured?null:row.line,excluded:row.extraExcluded})),
    ]];
  });
  const displaySections=(saved?.pricing.materialSections??materialSections).map(([title,rows])=>[title,
    rows.filter(row=>!row.reference).map(row=>({
      ...row,weightKg:row.isAddedItem?null:Object.hasOwn(row,'weightKg')?row.weightKg:installedWeights[row.label]??null,
    })),
  ]);
  const knownWeight=displaySections.reduce((total,[,rows])=>total+
    rows.reduce((subtotal,row)=>subtotal+(row.weightKg??0),0),0);
  const ceilingM2=review.quantities.ceilingM2;
  const plasterboardQty=Number.isFinite(ceilingM2)?Math.ceil(ceilingM2/2.88):0;
  const installedWeight=knownWeight+(Number.isFinite(ceilingM2)?ceilingM2*8.5:0);
  const chargeable=materialSections.flatMap(([,rows])=>rows.filter(row=>!row.excluded));
  const estimate={sections:materialSections,
    materialsCost:chargeable.reduce((pence,row)=>pence+Math.round((row.cost??0)*100),0)/100,
    missing:chargeable.filter(row=>row.cost===null).map(row=>row.label)};
  const updateExtra=(row,values)=>onSupplyChange({summaryAddedItems:addedItems.map(item=>
    item.section===row.section&&item.catalogId===row.catalogId?{...item,...values}:item)});
  const updateSupply=(map,key,value)=>onSupplyChange({summaryPricingState:{
    adjustments,exclusions,[map]:{...(map==='adjustments'?adjustments:exclusions),[key]:value},
  }});
  const dayRate=Number(labourConfig.dayRate);
  const profitPct=Number(markupConfig.profitPct??materials.profit_pct??50);
  const labourDays=Number(trialDays==null||trialDays===''?referenceTeamDays:trialDays);
  const labourCost=labourDays*dayRate;
  const labourReady=labourDays>0&&Number.isFinite(labourCost)&&dayRate>0;
  const customer=directory.rows.find(row=>String(row.id)===customerId&&row.active!==false);
  const discountPct=customerId==='retail'?0:Number(customer?.discountPct??customer?.discount_pct??0);
  const customerReady=(customerId==='retail'||Boolean(customer))&&Number.isFinite(discountPct)&&discountPct>=0&&discountPct<100;
  const currentDelivery=delivery?.postcode===postcode&&delivery.attempt===attempt?delivery:null;
  const fallbackMiles=!postcode&&customerId!=='retail'&&customerReady?resolveCustomerDeliveryMiles(null,customer):0;
  const usingFallback=fallbackMiles>0;
  const deliveryMiles=postcode?currentDelivery?.miles:fallbackMiles;
  const deliveryBasis=postcode?'postcode':usingFallback?'customer-allowance':'zero-mile-allowance';
  const deliveryPricing=Number.isFinite(deliveryMiles)
    ?computeDeliveryPricing(deliveryMiles,deliveryConfig):{deliveryCost:null};
  const {deliveryCost}=deliveryPricing;
  const trialReady=errors.length===0&&estimate.missing.length===0&&review.perimeter&&review.covering?.valley&&
    labourReady&&Number.isFinite(profitPct)&&customerReady&&Number.isFinite(deliveryCost)&&deliveryCost>=0;
  const price=trialReady?computePricing(estimate.materialsCost,{...materials,profit_pct:profitPct},
    {labourCost,deliveryCost,discountPct}):null;
  const recalculate=()=>{
    setMaterials(getMaterials());
    setAttempt(value=>value+1);
  };
  const save=async()=>{
    if(saved||saving.current)return;
    if(!price){setSaveError('Complete pricing and delivery in the estimate before saving.');return;}
    saving.current=true;
    setBusy(true);
    setSaveError('');
    try{
      const quoteNumber=inputs.quoteNumber??await getNextQuoteNumber();
      if(!quoteNumber)throw new Error('Could not allocate a quote number.');
      const record=buildHippedBackVictorianQuoteRecord({
        quoteNumber,inputs,customer:customerId==='retail'?null:customer,materials,estimate,price,
        deliveryMiles,deliveryBasis,labourDays,dayRate,
      });
      const result=inputs.quoteId?await updateQuote(inputs.quoteId,designRecordPatch(record)):await saveQuote(record);
      if(!result?.id)throw new Error('Could not save the quote. Check the connection and try again.');
      onQuoteSaved({id:result.id,number:quoteNumber,pricing:record.pricing_json},record.customer_name);
    }catch(error){
      setSaveError(error.message||'Could not save the quote.');
    }finally{
      saving.current=false;
      setBusy(false);
    }
  };
  return <>
    {!compact&&<>
      <p><strong>Provisional roof package.</strong> The selected valley material allowances are included. Workshop details are pending.</p>
      <h1>Summary — Cost &amp; Weight Breakdown</h1>
      <p className="summary-quote-identity" aria-label="Current quote">
        {inputs.quoteNumber??'New quote'} · {customer?.name??inputs.customerName??'Retail'} · {inputs.customerReference||'No reference'} · Hipped Back Victorian
      </p>
      {!saved&&<p>Exclude or adjust supplied items to update the quote cost. Use Add item for extras.</p>}

      <div className="hbv-standard-summary">
      {displaySections.map(([title,activeRows],index)=>{
        const section=sectionKeys[index];
        const subtotal=activeRows.reduce((sum,row)=>sum+(row.excluded?0:row.cost??0),0);
        return <SummaryElementSection key={title} title={title} showChargeable={section==='timber'}
          rows={activeRows.map(row=>({...row,key:row.key??section+':'+row.label,
            qty:Number.isFinite(row.qty)?row.qty:undefined,orderQty:row.orderQty??row.qty,
            qtyBasis:row.note,orderBasis:row.note,units:section==='plastics'&&/^(?:Soffit H-section$|H-trim\b)/i.test(row.label)?'Stock':row.unit,weightText:row.isAddedItem?'—':row.weightKg==null?'Unconfigured':row.weightKg.toFixed(2)+' kg',
            fixedQuantity:Boolean(saved)||row.fixedQuantity,cost:row.cost??0,priceMissing:row.cost===null,
            chargeableCost:row.excluded?0:row.cost,adjustment:row.isAddedItem?row.qty-1:adjustments[row.key]}))}
          totals={{cost:subtotal,chargeableCost:subtotal,weight:activeRows.reduce((sum,row)=>sum+(row.weightKg??0),0)}}
          readOnly={Boolean(saved)} showAddItem={!saved}
          choices={catalog.filter(item=>item.section===section&&!addedItems.some(row=>row.section===section&&row.catalogId===item.id))}
          onAdd={catalogId=>onSupplyChange({summaryAddedItems:[...addedItems,{section,catalogId,qty:1}]})}
          onRemove={row=>onSupplyChange({summaryAddedItems:addedItems.filter(item=>item.section!==section||item.catalogId!==row.catalogId)})}
          onExclude={row=>{if(!saved)row.isAddedItem?updateExtra(row,{excluded:!row.excluded}):updateSupply('exclusions',row.key,!row.excluded);}}
          onAdjust={(row,value)=>{
            const delta=Number(value);
            if(saved||!Number.isFinite(delta))return;
            if(row.isAddedItem)updateExtra(row,{qty:Math.max(0,1+delta)});
            else updateSupply('adjustments',row.key,delta);
          }}/>;
      })}
      </div>
      <p><strong>Weight review pending.</strong> Totals include known weights only. Workshop allowances remain provisional.</p>
      <h2>Glazing Elements</h2>
      <p>Glazing options are pending for this roof style.</p>
      <details>
        <summary>Material take-off notes</summary>
        <ul>{base.sections.flatMap(([,rows])=>rows.filter(row=>row.reference).map(row=>
          <li key={row.label}>{row.label} · {Number.isFinite(row.qty)?Number(row.qty.toFixed(2)):'Pending'} {row.unit} · {row.note}</li>))}</ul>
      </details>
    </>}
    {!compact&&<SummaryPricingOverview
      admin={!saved} materialsWeight={knownWeight} installedWeight={installedWeight} plasterboardQty={plasterboardQty}
      labourConfig={labourConfig} markupConfig={markupConfig} deliveryConfig={deliveryConfig}
      overrideDays={trialDays??''} onOverride={onTrialDays}
      onLabourConfig={patch=>{
        const config={...labourConfig,...patch};
        saveLabourPricingConfig(config);
        setLabourConfig(config);
      }}
      onMarkupConfig={patch=>{
        const config={...markupConfig,...patch};
        saveMarkupPricingConfig(config);
        setMarkupConfig(config);
      }}
      onDeliveryConfig={patch=>{
        const config={...deliveryConfig,...patch};
        saveDeliveryPricingConfig(config);
        setDeliveryConfig(config);
      }}
      baseCost={saved?.pricing.materialsCost??estimate.materialsCost}
      materialsCost={saved?.pricing.materialsCost??estimate.materialsCost}
      labour={{days:saved?.pricing.labourDays??labourDays,labourCost:saved?.pricing.labourCost??(labourReady?labourCost:0)}}
      delivery={saved?{deliveryCost:saved.pricing.delivery}:deliveryPricing}
      deliveryFields={<p className="sfo-muted">
        {usingFallback?'Saved customer delivery allowance':postcode||'Minimum delivery allowance · no postcode entered'}
      </p>}
      pricing={saved?.pricing??price??{}}
      sellingPriceReady={Boolean(saved||price)}
      sellingPriceMessage="Complete the delivery and materials details to calculate the selling price."/>}
    <section className="hbv-panel" aria-labelledby="hbv-price">
      <h2 id="hbv-price">{compact?'Your price':'Quote details'}</h2>
      {compact&&(saved?.pricing??price)&&<DesignPrice price={saved?.pricing??price}/>}
      {saved?<div>
        {!compact&&<>
        <p>Customer · {inputs.customerName} · {saved.pricing.discountPct}% discount</p>

        <p>{saved.pricing.deliveryBasis==='customer-allowance'?'Saved customer delivery allowance':postcode?`Delivery to ${postcode}`:'Minimum delivery allowance'} · {saved.pricing.deliveryDistanceMiles} miles one way · {gbp.format(saved.pricing.delivery)}</p>
        <p>Customer discount {gbp.format(saved.pricing.discountAmount)} · Net {gbp.format(saved.pricing.net)} · VAT {gbp.format(saved.pricing.vat)}</p>
        </>}
        <button type="button" onClick={onRevise}>Start revision</button>
      </div>:<>

      {estimate.missing.length>0&&<p role="status">Check Materials rates or quantities for {Array.from(new Set(estimate.missing)).join(', ')}.</p>}
      {!compact&&<p>Customer · {customerId==='retail'?'Retail (No Discount)':customer?.name??(directory.loaded?'Customer unavailable':'Loading customer…')}
        {customerReady&&discountPct>0?` · ${discountPct}% discount`:''}</p>}
      {(!compact||(postcode&&!Number.isFinite(currentDelivery?.miles)))&&(usingFallback?<p>Saved customer delivery allowance · {fallbackMiles.toFixed(1)} miles one way · {Number.isFinite(deliveryCost)?gbp.format(deliveryCost):'Check delivery settings'}</p>
        :!postcode?<p>Minimum delivery allowance · 0.0 miles one way · {gbp.format(deliveryCost)}. Add a postcode in <Link to={roofPath}>Design/Options</Link> to price the route.</p>
        :currentDelivery?.error?<p role="status">{currentDelivery.error} <button type="button" onClick={()=>setAttempt(value=>value+1)}>Retry delivery lookup</button></p>
        :!currentDelivery?<p role="status">Calculating delivery to {postcode}…</p>
        :<p>Delivery to {postcode} · {currentDelivery.miles.toFixed(1)} miles one way · {Number.isFinite(deliveryCost)?gbp.format(deliveryCost):'Check delivery settings'}</p>)}
      {compact&&!price&&<p role="status">Complete the quote details in <Link to={roofPath+'?view=summary'}>Summary</Link> to calculate the price.</p>}
      <form id="hbv-save-quote" onSubmit={event=>{event.preventDefault();save();}}>
        {compact&&busy&&<p role="status">Saving quote…</p>}
      </form>
      {saveError&&<p role="status">{saveError}</p>}
      </>}
      {!compact&&review.nonStandardCorners&&<p>Corner accessories use the standard 135° costing allowance. Confirm fitting suitability for the measured angles.</p>}
      {!compact&&<p>The estimate excludes site-specific valley work. Workshop allowances and installed weights still need reconciliation before quote issue.</p>}
    </section>
    {errors.map((error,index)=><p role="status" key={index}>{error}</p>)}
    {!compact&&<details><summary>External tiling set-out</summary><ExternalTilingReview review={tiling}/></details>}
    {!compact&&<p>The 595 mm ceiling closure and variable joist hanger screw allowance are provisional. Rear hip weathering and site-specific valley fixings still need confirmation.</p>}
    {!compact&&<div className="hbv-actions print:hidden">
      <button className="hbv-primary" type="button" disabled={busy||Boolean(saved)} onClick={recalculate}>Quote</button>
      <button className="hbv-review" type="submit" form="hbv-save-quote" disabled={!price||busy||Boolean(saved)}>
        {busy?'Saving…':inputs.quoteId?'Update Quote':'Save Quote'}
      </button>
      <button type="button" disabled={busy} onClick={onReset}>Reset</button>
    </div>}
  </>;
}

function newDraft(){
  return {...emptyDimensions,valleySurface:'',valleyFinish:'',valleyOutlets:'both',trialDays:'',
    soffitMM:150,frameThicknessMM:70,tileProductId:'britmetShingle',gutterProfile:'square',gutterColour:'Black',tileColour:tileColoursFor('britmetShingle')[0]};
}

function readDraft(){
  try {
    const saved=JSON.parse(localStorage.getItem(draftKey));
    return saved?{...newDraft(),tileColour:'',valleySurface:'wall',valleyFinish:'epdm',valleyOutlets:'left',...saved}:newDraft();
  } catch {
    return newDraft();
  }
}

export function HippedBackVictorianHomeCard(){
  const roof=buildHippedBackVictorianGeometry(reference);
  const xy=({x,y})=>[15+x*.054,52+y*.054].join(',');
  return <NavLink to={roofPath} state={{freshRoof:true}} className="th-roof-card hbv-home-card" style={{textDecoration:'none',color:'inherit'}}>
    <div className="th-roof-diagram">
      <svg className="th-plan" viewBox="0 0 300 260" aria-hidden="true">
        <polygon className="th-plane" points={roof.outline.map(xy).join(' ')}/>
        {roof.members.map(member=><polyline key={member.id} className="th-rafter" points={[member.start,member.end].map(xy).join(' ')}/>)}
        {roof.hips.map((hip,index)=><polyline key={index} className="th-member" points={hip.map(xy).join(' ')}/>)}
        <polyline className="th-member" points={roof.ridge.map(xy).join(' ')}/>
        <rect className="hbv-home-valley" x="15" y="52" width="270" height="11"
          fill="#e3efeb" stroke="#24463e" strokeWidth="2"/>
      </svg>
    </div>
    <strong>Hipped Back Victorian</strong>
  </NavLink>;
}

function DesignOptions({inputs,onChange,geometry}){
  const [customers,setCustomers]=useState([]);
  const [customerError,setCustomerError]=useState(false);
  const [editing,setEditing]=useState(!inputs.previewReady);
  const showPreview=()=>{
    onChange({...inputs,previewReady:true});
    setEditing(false);
  };
  useEffect(()=>{
    let active=true;
    const load=async()=>{
      try {
        const rows=await getCustomers();
        if(active){setCustomers(Array.isArray(rows)?rows:[]);setCustomerError(false);}
      } catch {
        if(active)setCustomerError(true);
      }
    };
    load();
    window.addEventListener('quoteapp_customers_updated',load);
    return ()=>{active=false;window.removeEventListener('quoteapp_customers_updated',load);};
  },[]);
  const patch=values=>onChange({...inputs,...values,savedTrial:undefined});
  const patchDimensions=values=>patch({...values,memberPositionsMM:undefined,frontWidthReviewedMM:undefined});
  const outletSelected=side=>['both',side].includes(inputs.valleyOutlets??'left');
  const valleyReady=Boolean(valleyFinishes[inputs.valleyFinish]&&valleySurfaces[inputs.valleySurface]);
  return <section className="hbv-panel" aria-labelledby="hbv-design">
    <h2 id="hbv-design" className="hbv-visually-hidden">Design/Options</h2>
    {inputs.previewReady&&<button type="button" className="hbv-edit"
      aria-expanded={editing} aria-controls="hbv-design-fields" onClick={()=>setEditing(value=>!value)}>
      {editing?'Close Edit ▴':'Edit ▾'}
    </button>}
    <div id="hbv-design-fields" hidden={!editing}>
    <div className="hbv-fields hbv-design-grid">
      {fields.map(([key,label])=><label key={key}>{label}
        <input type="number" min="0" step="any" value={inputs[key]} onChange={event=>patchDimensions({[key]:event.target.value})}/>
      </label>)}
      <label>Tile system
        <select value={inputs.tileProductId??'britmetShingle'} onChange={event=>{
          const tileProductId=event.target.value;
          patch({tileProductId,tileColour:tileColoursFor(tileProductId)[0]});
        }}>
          {Object.entries(doubleEdwardianTileLabels).map(([id,label])=><option key={id} value={id}>{label}</option>)}
        </select>
      </label>
      <label>Tile colour
        <select value={inputs.tileColour??''} onChange={event=>patch({tileColour:event.target.value})}>
          <option value="">To be confirmed</option>
          {tileColoursFor(inputs.tileProductId,inputs.tileColour).map(colour=><option key={colour} value={colour}>{colour}</option>)}
        </select>
      </label>
      <label>Fascia / Soffit colour
        <select value={inputs.fasciaColour??'White'} onChange={event=>patch({fasciaColour:event.target.value})}>
          {fasciaColours.map(colour=><option key={colour}>{colour}</option>)}
        </select>
      </label>
      <label>Soffit — open sides (mm)
        <input type="number" min="0" step="any" value={inputs.soffitMM??150} onChange={event=>patchDimensions({soffitMM:event.target.value})}/>
      </label>
      <label>Gutter profile
        <select value={inputs.gutterProfile??'square'} onChange={event=>patch({gutterProfile:event.target.value})}>
          {Object.entries(gutterProfiles).map(([id,label])=><option key={id} value={id}>{label}</option>)}
        </select>
      </label>
      <label>Gutter colour
        <select value={inputs.gutterColour??'Black'} onChange={event=>patch({gutterColour:event.target.value})}>
          {gutterColours.map(colour=><option key={colour}>{colour}</option>)}
        </select>
      </label>
      <label>Pitch (degrees)
        <input type="number" min="0" step="any" value={inputs.pitchDeg} onChange={event=>patchDimensions({pitchDeg:event.target.value})}/>
      </label>
      <fieldset className="hbv-outlets">
        <legend>Valley outlets required</legend>
        {['left','right'].map(side=><label key={side}>
          <input type="checkbox" checked={outletSelected(side)} onChange={event=>{
            const other=side==='left'?'right':'left';
            const keepOther=outletSelected(other);
            patch({valleyOutlets:event.target.checked?(keepOther?'both':side):(keepOther?other:'none')});
          }}/>{side==='left'?'Left':'Right'}
        </label>)}
      </fieldset>
    </div>
    <fieldset className="hbv-valley hbv-fields">
      <legend>Rear valley</legend>
      <label>Rear valley covering (required)
        <select value={inputs.valleyFinish??''} onChange={event=>patch({valleyFinish:event.target.value})}>
          <option value="">Select a covering</option>
          {Object.entries(valleyFinishes).map(([key,label])=><option key={key} value={key}>{label}</option>)}
        </select>
      </label>
      <label>Valley meets
        <select value={inputs.valleySurface} onChange={event=>patch({valleySurface:event.target.value})}>
          <option value="">Select the adjoining surface</option>
          {Object.entries(valleySurfaces).map(([key,label])=><option key={key} value={key}>{label}</option>)}
        </select>
      </label>
    </fieldset>
    <details className="hbv-glazing">
      <summary>Glazing Options</summary>
      <p>Glazing options are pending for this roof style.</p>
    </details>
    <div className="hbv-fields hbv-enquiry">
      <label>Delivery postcode
        <input value={inputs.deliveryPostcode??''} autoComplete="postal-code"
          onChange={event=>patch({deliveryPostcode:event.target.value.toUpperCase()})}/>
      </label>
      <label>Customer reference
        <input value={inputs.customerReference??''} onChange={event=>patch({customerReference:event.target.value})}/>
      </label>
      <label>Customer
        <CustomerPicker customers={customers} value={inputs.selectedCustomerId??'retail'} style={{display:'block',width:'100%'}}
          onChange={event=>{
            const id=event.target.value;
            patch({selectedCustomerId:id,customerName:customers.find(customer=>String(customer.id)===id)?.name??(id==='retail'?'Retail':'')});
          }}/>
      </label>
    </div>
    {customerError&&<p role="status">The customer list could not be loaded.</p>}
    {inputs.customerName&&!inputs.selectedCustomerId&&<p>Draft customer · {inputs.customerName}</p>}
    </div>
    <div className="hbv-actions">
      <button className="hbv-primary" type="button" disabled={!geometry.valid||!valleyReady} onClick={showPreview}>Quote</button>
      <button className="hbv-review" type="submit" form="hbv-save-quote"
        disabled={!geometry.valid||!inputs.previewReady||!valleyReady||Boolean(inputs.savedTrial)}>
        {inputs.quoteId?'Update Quote':'Save Quote'}
      </button>
      <button type="button" onClick={()=>{onChange(newDraft());setEditing(true);}}>Reset</button>
    </div>
    {editing&&<details className="hbv-glazing"><summary>Reference roof</summary><button type="button" className="hbv-reference" onClick={()=>patchDimensions({...reference,frontFacetWidthMM:undefined,valleySurface:'wall',valleyFinish:'epdm',valleyOutlets:'left',trialDays:''})}>Restore reference roof</button></details>}
    {geometry.valid&&!valleyReady&&<p role="status">Select the rear valley covering and adjoining surface before quoting.</p>}
  </section>;
}

function GeometryEditors({geometry,inputs,onChange}){
  const rear=geometry.rearRafterLayout;
  const editable=rear?.editableCentresMM;
  const [centres,setCentres]=useState(null);
  const [error,setError]=useState('');
  const apply=()=>{
    const tokens=(centres??'').split(',').map(value=>value.trim());
    const numbers=tokens.filter(Boolean).map(Number);
    if(!numbers.length||tokens.some(value=>!value)||numbers.some(value=>!Number.isFinite(value))){
      setError('Enter comma-separated rafter centres in millimetres.');
      return;
    }
    const memberPositionsMM={rear:numbers};
    const next={...inputs,memberPositionsMM,savedTrial:undefined};
    const candidate=buildHippedBackVictorianGeometry(next);
    const layout=candidate.rearRafterLayout;
    if(!candidate.valid||layout.gapsMM.some(gap=>gap>665.001)){
      setError(candidate.error||'Keep rear rafter spacing within 665 mm, including the locked stations.');
      return;
    }
    onChange(next);
    setCentres(null);
    setError('');
  };
  return <>
    <details className="hbv-panel">
      <summary>Edit Facet Geometry</summary>
      <div className="hbv-fields">
        <label>Symmetric chamfer setback (mm)
          <input type="number" min="0" step="any" value={inputs.chamferMM??''}
            placeholder={geometry.valid?String(Math.round(geometry.chamferMM)):'Automatic'}
            onChange={event=>onChange({...inputs,chamferMM:event.target.value,memberPositionsMM:undefined,frontWidthReviewedMM:undefined,savedTrial:undefined})}/>
        </label>
      </div>
    </details>
    {editable&&<details className="hbv-panel">
      <summary>Edit Rafter Positions · Rear / valley</summary>
      <p>Enter centres from the left internal frame line. Ridge-end supports stay locked. Paired front truss legs follow the rear changes.</p>
      <div className="hbv-fields"><label>Editable centres (mm)
        <input value={centres??editable.join(', ')} onChange={event=>setCentres(event.target.value)}/>
      </label></div>
      <button type="button" disabled={centres===null} onClick={apply}>Apply positions</button>{' '}
      <button type="button" onClick={()=>{onChange({...inputs,memberPositionsMM:undefined,savedTrial:undefined});setCentres(null);setError('');}}>Restore automatic positions</button>
      {error&&<p role="status">{error}</p>}
    </details>}
  </>;
}

function Quotation({geometry,inputs}){
  const saved=inputs.savedTrial;
  const price=saved?.pricing;
  if(!price||![price.net,price.vat,price.gross].every(Number.isFinite)){
    return <section>
      <h1>Quotation</h1>
      <p>Save the quote in <Link to={roofPath+'?view=summary'}>Summary</Link> to prepare the quotation.</p>
    </section>;
  }
  const rows=[
    ['Customer',inputs.customerName||'Retail'],
    ['Customer reference',inputs.customerReference||'—'],
    ['Internal dimensions',`${mm(geometry.widthMM)} × ${mm(geometry.projectionMM)} mm`],
    ['Straight front',`${mm(geometry.frontMM)} mm`],
    ['Tile',`${doubleEdwardianTileLabels[inputs.tileProductId??'britmetShingle']} · ${inputs.tileColour||'Colour to be confirmed'}`],
    ['Fascia and soffit',inputs.fasciaColour??'White'],
    ['Gutters',`${gutterProfiles[inputs.gutterProfile??'square']} · ${inputs.gutterColour??'Black'}`],
    ['Rear valley',`${valleyFinishes[inputs.valleyFinish??'epdm']} · ${valleySurfaces[inputs.valleySurface]??'Surface to confirm'}`],
    ['Valley outlets',({both:'Left and right',left:'Left',right:'Right',none:'None'})[inputs.valleyOutlets??'left']],
    ['Delivery',price.deliveryBasis==='customer-allowance'?'Customer delivery allowance · address to confirm':inputs.deliveryPostcode||'Minimum delivery allowance · address to confirm'],
  ];
  return <article className="hbv-quotation">
    <h1>Timberlite Quotation · {saved.number}</h1>
    <h2>Hipped Back Victorian</h2>
    <div className="hbv-table"><table><tbody>
      {rows.map(([label,value])=><tr key={label}><th scope="row">{label}</th><td>{value}</td></tr>)}
    </tbody></table></div>
    <RoofPlan geometry={geometry} showMembers={false}/>
    <div className="hbv-table"><table><tbody>
      <tr><th scope="row">Net including delivery</th><td>{gbp.format(price.net)}</td></tr>
      <tr><th scope="row">VAT</th><td>{gbp.format(price.vat)}</td></tr>
      <tr><th scope="row">Total including VAT</th><td><strong>{gbp.format(price.gross)}</strong></td></tr>
    </tbody></table></div>
    <p>Subject to confirmed survey dimensions and workshop review. Site-specific valley work is excluded.</p>
    <button className="print:hidden" type="button" onClick={()=>window.print()}>Print / Save PDF</button>
  </article>;
}

export default function HippedBackVictorianPreview(){
  const {pathname,search,state}=useLocation();
  const navigate=useNavigate();
  const [inputs,setInputs]=useState(()=>state?.freshRoof?newDraft():readDraft());
  useEffect(()=>{
    if(!state?.freshRoof||!isAdminUser())return;
    localStorage.setItem(draftKey,JSON.stringify(newDraft()));
    navigate(pathname+search,{replace:true,state:null});
  },[state,pathname,search,navigate]);
  if(!isAdminUser())return <Navigate to="/quote" replace/>;
  const view=resolveRoofView(pathname,search);
  const geometry=buildHippedBackVictorianGeometry(inputs);
  const changeInputs=values=>{
    localStorage.setItem(draftKey,JSON.stringify(values));
    setInputs(values);
  };
  const pricingPanel=compact=><MaterialsReview review={buildHippedBackVictorianMaterialReview(geometry,inputs)}
    compact={compact} inputs={inputs} trialDays={inputs.trialDays} onTrialDays={trialDays=>changeInputs({...inputs,trialDays})}
    onQuoteSaved={(savedTrial,customerName)=>changeInputs({...inputs,savedTrial,customerName,quoteId:savedTrial.id,quoteNumber:savedTrial.number})}
    onSupplyChange={values=>{if(!inputs.savedTrial)changeInputs({...inputs,...values});}}
    onRevise={()=>changeInputs({...inputs,savedTrial:undefined})}
    onReset={()=>{changeInputs(newDraft());navigate(roofPath);}}/>;
  const summary=view==='summary';
  const quotation=view==='quotation';
  const manufacture=view==='manufacture';
  const technical=view==='technical';
  const tilesLaths=view==='tiles-laths';
  const pageTitle=roofTabs.find(([tab])=>tab===view)?.[1];
  return <>
    <nav className="print:hidden nav-strip" aria-label="Hipped Back Victorian navigation">
      <div className="nav-inner"><div className="nav-tabs-left">
        <Link to="/quote" className="nav-tab">Home</Link>
        {roofTabs.map(([tab,label,to])=><Link key={tab} to={to}
          aria-current={tab===view?'page':undefined}
          className={'nav-tab'+(tab===view?' nav-tab-active':'')}>{label}</Link>)}
        <Link to="/quotes" className="nav-tab">Quotes</Link>
        <Link to="/jobs" className="nav-tab">Jobs</Link>
      </div><div className="nav-tabs-right">
        <button className="nav-tab nav-tab-ghost" type="button" onClick={()=>window.print()}>Print</button>
        <Link to="/schedule" className="nav-tab">Schedule</Link>
        <Link to="/customers" className="nav-tab">Customers</Link>
        <Link to="/materials" className="nav-tab">Materials</Link>
      </div></div>
    </nav>
    {manufacture&&geometry.valid?<DraftManufactureBook geometry={geometry} inputs={inputs} onSave={bookDetails=>changeInputs({...inputs,bookDetails})}/>:<main className="hbv-workflow">
      {quotation&&geometry.valid?<Quotation geometry={geometry} inputs={inputs}/>: (technical||tilesLaths)&&geometry.valid?<><h1>{pageTitle}</h1>
        <ExternalTilingReview review={buildHippedBackVictorianMaterialReview(geometry,inputs).externalTiling} showDrawings showSetout={tilesLaths}/>
      </>:summary&&geometry.valid?pricingPanel(false):<>
        {(summary||manufacture||technical||tilesLaths||quotation)?<>
          <h1>{pageTitle}</h1>
          <p role="status">{geometry.error} <NavLink to={roofPath}>Return to Design/Options</NavLink></p>
        </>:<>
          <h1>Timberlite Hipped Back Victorian</h1>
          <p className="hbv-design-intro">Enter your sizes and options, then select Quote. Frame thickness is set to 70 mm for new quotes.</p>
          <DesignOptions inputs={inputs} onChange={changeInputs} geometry={geometry}/>
          {geometry.valid&&<VictorianFrontWidthReview key={`${geometry.widthMM}:${geometry.projectionMM}:${geometry.frontMM}`}
            widthMM={geometry.frontMM} collapseOnReview assumed={Boolean(inputs.frontWidthStandardCorners&&inputs.frontFacetWidthMM)} reviewed={inputs.frontWidthReviewedMM===geometry.frontMM}
            onAccept={()=>changeInputs({...inputs,frontWidthReviewedMM:geometry.frontMM})}
            onApply={frontFacetWidthMM=>{
              const next={...inputs,frontFacetWidthMM,frontWidthStandardCorners:true,frontWidthReviewedMM:frontFacetWidthMM,
                memberPositionsMM:undefined,savedTrial:undefined};
              const revised=buildHippedBackVictorianGeometry(next);
              if(!revised.valid)return revised.error;
              changeInputs(next);
              return null;
            }}/>}
          <GeometryEditors key={`${inputs.widthMM}:${inputs.projMM}`} inputs={inputs} geometry={geometry} onChange={changeInputs}/>
          {geometry.valid&&inputs.previewReady?<section className="hbv-panel" aria-labelledby="hbv-plan">
            <h2 id="hbv-plan">Plan preview</h2>
            <DesignPlan geometry={geometry} inputs={inputs}/>
          </section>:inputs.widthMM&&inputs.projMM&&!geometry.valid?<p role="status">{geometry.error}</p>:null}
          {geometry.valid&&inputs.previewReady&&inputs.valleySurface&&inputs.valleyFinish&&pricingPanel(true)}
        </>}
      </>}
    </main>}
    <style>{`
      .hbv-workflow{max-width:1100px;margin:0 auto;padding:16px;font:14px Inter,system-ui,Arial;color:#111827}
      .hbv-workflow h1{font-size:24px;margin:8px 0 12px}
      .hbv-workflow h2{font-size:18px;margin:0 0 10px}
      .hbv-panel{border:1px solid #d1d5db;border-radius:8px;padding:14px;margin:0 0 14px}
      .hbv-fields{display:grid;grid-template-columns:repeat(auto-fit,minmax(145px,1fr));gap:10px;margin-bottom:12px}
      .hbv-fields input,.hbv-fields select{display:block;width:100%;box-sizing:border-box;margin-top:4px;padding:7px;border:1px solid #aeb7c3;border-radius:5px;background:white;font:inherit}
      .hbv-fields label{min-width:0}
      .hbv-spec{display:grid;grid-template-columns:repeat(auto-fit,minmax(140px,1fr));gap:10px;margin:0 0 14px}
      .hbv-spec dd,.hbv-valley p{margin:4px 0;font-weight:600}
      .hbv-valley{border:1px solid #d1d5db;border-radius:8px;padding:8px 12px 12px}
      .hbv-enquiry{grid-template-columns:1fr 1fr 1.35fr;margin-top:14px}
      .hbv-actions{display:grid;grid-template-columns:repeat(auto-fit,minmax(145px,1fr));gap:10px;margin-top:12px}
      .hbv-actions a,.hbv-actions button{padding:9px;border:0;border-radius:8px;font:inherit;font-weight:600;text-align:center;text-decoration:none;color:white;background:#526579}
      .hbv-design-grid{grid-template-columns:repeat(5,minmax(0,1fr))}
      @media(max-width:780px){.hbv-design-grid{grid-template-columns:repeat(2,minmax(0,1fr))}}
      .hbv-fields .hbv-outlets{min-width:0;margin:0;border:1px solid #d1d5db;border-radius:8px;padding:0 8px 5px}
      .hbv-outlets label{display:inline-flex;align-items:center;margin-right:8px;white-space:nowrap}
      .hbv-fields .hbv-outlets input{display:inline;width:auto;margin:0 3px 0 0;padding:0}
      .hbv-glazing{border:1px solid #d1d5db;border-radius:8px;padding:8px 12px}
      .hbv-glazing p{margin:8px 0 0}
      .hbv-glazing summary{cursor:pointer}
      .hbv-actions button{padding:10px 14px;border-radius:10px}
      .hbv-actions .hbv-primary{background:#0284c7}
      .hbv-actions .hbv-review{background:#10b981}
      .hbv-actions button{background:#64748b}
      .hbv-actions button:disabled{opacity:.5;cursor:default}
      .hbv-edit{display:block;width:100%;margin-bottom:12px;padding:9px;border:0;border-radius:8px;background:#0f766e;color:white;font:inherit;font-weight:600}
      .hbv-visually-hidden{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%)}
      .hbv-design-intro{margin:0 0 12px}
      .hbv-reference{margin-top:10px}
      .hbv-enquiry-note{color:#475569;font-size:13px;margin-bottom:0}
      @media(max-width:580px){.hbv-enquiry{grid-template-columns:1fr}}
      .hbv-tiling-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,285px),1fr));gap:12px;margin:14px 0}
      .hbv-tiling-facet{margin:0;padding:10px;border:1px solid #d1d5db;border-radius:8px;break-inside:avoid}
      .hbv-tiling-facet svg{display:block;width:100%;height:auto}
      .hbv-quotation{max-width:840px;margin:0 auto}
      .hbv-quotation .hbv-table{margin:12px 0}
      @media print{.hbv-quotation button{display:none!important}.hbv-quotation svg{max-height:115mm}}
      .hbv-summary-section{margin:16px 0}
      .hbv-table{overflow:auto}
      .hbv-table table{width:100%;border-collapse:collapse}
      .hbv-table th,.hbv-table td{border:1px solid #d1d5db;padding:5px 7px;text-align:left}
      .hbv-table th{background:#f3f4f6}
      @media print{body:has(.hbv-workflow,.hbv-draft-book) .nav-strip{display:none!important}.hbv-table{overflow:visible}.hbv-table tr{break-inside:avoid}}
    `}</style>
  </>;
}
