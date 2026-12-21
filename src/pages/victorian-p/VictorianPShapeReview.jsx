import PShapeManufactureBookFront from '../../components/PShapeManufactureBookFront';
import ManufacturePlanPage from '../../components/ManufacturePlanPage';
import EdwardianPShapeWallplate from '../edwardian-p/EdwardianPShapeWallplate';
import {TILE_PRODUCTS} from '../../lib/Calculations/tileProductConfig';
import ManufacturingRoofMemberDrawing from '../../components/ManufacturingRoofMemberDrawing';
import {SummaryElementSection} from '../../components/SummaryTemplate';
import SummaryIdiotList from '../../components/SummaryIdiotList';
import {sectionTitles,buildVictorianPShapeChecklist} from './victorianPShapeSummaryRows';
import {buildVictorianPShapeJackReview} from '../../lib/Manufacturing/victorianPShapeJacks';
import {buildVictorianPShapeWorkshop} from '../../lib/Manufacturing/victorianPShapeWorkshop';
import React from 'react';

const mm=value=>Math.round(value).toLocaleString('en-GB');
const m=value=>(value/1000).toFixed(2);
const area=value=>value.toFixed(2);
const money=value=>value==null?'Check rate':new Intl.NumberFormat('en-GB',{style:'currency',currency:'GBP'}).format(value);
const coordinate=p=>`${mm(p.xMM)} / ${mm(p.yMM)} / ${mm(p.zMM??0)}`;

function Table({head,rows}){
 return <div className="vps-table-wrap"><table>
  <thead><tr>{head.map(label=><th key={label} scope="col">{label}</th>)}</tr></thead>
  <tbody>{rows.map(({key,cells})=><tr key={key}>{cells.map((cell,index)=><td key={index}>{cell}</td>)}</tr>)}</tbody>
 </table></div>;
}

export function VictorianPShapeSummary({review,tiling,perimeter,covering,installation,timber,sections,identity,description,children}){
 const {ventPricing}=review;
 return <section className="vps-summary">
  <h1>Summary — Cost &amp; Weight Breakdown</h1>
  <p>{identity}</p>
  <p>{description}</p>
  <p className="vps-help">Weights use installed quantities where known. Order quantities are stock allowances. Blank weights are pending.</p>
  {Object.entries(sections).filter(([,rows])=>rows.length>0).map(([key,rows])=><SummaryElementSection key={key} title={sectionTitles[key]} rows={rows}
   totals={{cost:rows.reduce((sum,row)=>sum+(row.cost??0),0),weight:rows.some(row=>row.weightKg!=null)?rows.reduce((sum,row)=>sum+(row.weightKg??0),0):null}} readOnly showAddItem={false}/>)}
  {children}
  <details className="vps-quantity-checks">
   <summary>Quantity checks and set-out</summary>
  {timber&&<p>Known timber and ring-beam weight {timber.knownWeight.toFixed(2)} kg. Stock and waste allowances affect ordering and cost only.</p>}
  {timber?.notes.map(note=><p key={note}>{note}</p>)}
  <p>Internal roof surface {area(review.grossM2)} m² · Openings {area(review.openingM2)} m² · Remaining surface {area(review.netM2)} m²</p>
  <p>Internal eaves {m(review.eavesMM)} m · {review.framing.length} rafters and jack rafters · {m(review.rafterLengthMM)} m working centreline</p>
  <Table head={['Facet','Pitch','Internal eave (mm)','Surface (m²)','Openings (m²)','Net (m²)']}
   rows={review.facets.map(row=>({key:row.id,cells:[row.label,`${row.pitchDeg.toFixed(1)}°`,mm(row.eavesMM),
    area(row.grossM2),area(row.openingM2),area(row.netM2)]}))}/>
  <VictorianPShapeTiles tiling={tiling} covering={covering} embedded/>
  <h3>Fascia, soffit and guttering</h3>
  {perimeter?.valid?<>
   <p>{perimeter.totalRunM.toFixed(2)} m external eaves · {perimeter.colour} fascia/soffit · {perimeter.gutterProfile} / {perimeter.gutterColour.toLowerCase()} gutter</p>
   <Table head={['Run','External length (mm)','Fascia stock width (mm)','Soffit depth (mm)','Gutter unions']}
    rows={perimeter.rows.map(row=>({key:row.id,cells:[row.label,precise(row.lengthMM),row.fasciaWidthMM,precise(row.soffitMM),row.gutterUnions]}))}/>
   <p>{perimeter.missingRates?'Known perimeter costs':'Perimeter materials'} {money(perimeter.knownCost)} ex VAT
    {perimeter.missingRates?` · ${perimeter.missingRates} rates to check`:''}.</p>
  </>:<p role="status">{perimeter?.errors.join(' ')}</p>}
  {installation?.valid?<>
   <h3>Insulation, membrane and internal laths</h3>
   <Table head={['Item','Basis']}
    rows={installation.internal.map(row=>({key:row.key,cells:[row.label,row.basis]}))}/>
   <h3>Hardware and installation materials</h3>
   <Table head={['Item','Basis']}
    rows={installation.hardware.map(row=>({key:row.key,cells:[row.label,row.basis]}))}/>
   <p>{installation.missing?'Known insulation and hardware costs':'Insulation and hardware materials'} {money(installation.knownCost)} ex VAT
    {installation.missing?` · ${installation.missing} lines to check`:''}.</p>
   {installation.pending.map(note=><p key={note}>{note}</p>)}
  </>:installation&&<p role="status">{installation.errors.join(' ')}</p>}
  </details>
  {ventPricing.error&&<p role="status">{ventPricing.error}</p>}
  {review.fixedPricing?.error&&<p role="status">{review.fixedPricing.error}</p>}

 </section>;
}

export function VictorianPShapeIdiotList({roof,review,inputs,sections}){
 return <section className="vps-card">
  <button className="vps-print-control" type="button" onClick={()=>window.print()}>Print checklist</button>
  <p>Review the picking quantities against Summary before despatch.</p>
  <SummaryIdiotList compact checklist={buildVictorianPShapeChecklist({roof,review,sections})} inputs={{
   widthMM:roof.widthMM,projMM:roof.projectionMM,pitchDeg:roof.mainPitchDeg.toFixed(1),
   tileSystem:inputs.tileProductId,plasticsColor:inputs.fasciaColour,gutterProfile:inputs.gutterProfile,
   gutterColor:inputs.gutterColour,
  }}/>
 </section>;
}

export function VictorianPShapeTiles({tiling,covering,embedded=false}){
 const Wrapper=embedded?'div':'section';
 return <Wrapper className={embedded?undefined:'vps-card'}>
  <h3>External tiles and laths</h3>
  {tiling?.valid?<>
   <p>{tiling.tilesOrdered} field tiles to order, including {tiling.orderAllowance} roof allowance · {tiling.lathM.toFixed(2)} m of field laths</p>
   <p>External surface {area(tiling.grossM2)} m² · Openings {area(tiling.openingM2)} m² · Net {area(tiling.netM2)} m²</p>
   {tiling.openingM2>0&&<p>Solid roof comparison {tiling.solidTilesOrdered} field tiles and {tiling.solidLathM.toFixed(2)} m of field laths.</p>}
   <Table head={['Facet','Courses','Gross tiles','Opening deduction','Net tiles','Net lath (m)']}
    rows={tiling.facets.map(f=>({key:f.id,cells:[f.label,f.courses.length,f.grossTiles.toFixed(2),
     f.tileDeduction.toFixed(2),f.netTiles.toFixed(2),(f.netLathMM/1000).toFixed(2)]}))}/>
   {tiling.facets.map(f=><details key={f.id}>
    <summary>{f.label} · course and lath set-out</summary>
    <Profile outline={f.outline} label={`${f.label} developed covering outline`}/>
    <Table head={['Course','Start (mm)','End (mm)','Gross tile units']}
     rows={f.courses.map((course,index)=>({key:index,cells:[index+1,precise(course.startYMM),
      precise(course.endYMM),(course.tileCountRaw??course.slateQuantity??0).toFixed(2)]}))}/>
    <Table head={['Lath position from eaves (mm)','Full run (mm)','Opening (mm)','Net run (mm)']}
     rows={f.laths.map((line,index)=>({key:index,cells:[line.yMM,line.grossWidthMM,line.deductionMM,line.widthMM].map(precise)}))}/>
   </details>)}
  </>:<p role="status">{tiling?.errors.join(' ')}</p>}
  <h3>Hip and ridge coverings</h3>
  {covering?.valid?<>
   <Table head={['Run','External slope length (mm)','Tile allocation']}
    rows={covering.ordered.map(run=>({key:run.id,cells:[run.id,precise(run.lengthMM),run.allocationTiles??run.tileQty??'Check coverage']}))}/>
   <p>{covering.missing?'Known hip and ridge costs':'Hip and ridge materials'} {money(covering.knownCost)} ex VAT
    {covering.missing?` · ${covering.missing} lines to confirm`:''}. The Dry Valley kit is listed separately.</p>
   {covering.notes.map(note=><p key={note}>{note}</p>)}
  </>:<p role="status">{covering?.errors.join(' ')}</p>}
 </Wrapper>;
}

export function VictorianPShapeTechnical({roof,review,plan}){
 return <section className="vps-card">
  <h2>Technical · geometry and framing</h2>
  <p>Ridge rise {mm(roof.riseMM)} mm · Boss truss {mm(roof.bossTrussMM)} mm from the house wall · Valley centreline {mm(roof.valley.lengthToInternalCornerMM)} mm to the internal corner.</p>
  {plan}
  <Table head={['Facet','Pitch','Internal eave (mm)','Roof surface (m²)','Openings (m²)']}
   rows={review.facets.map(f=>({key:f.id,cells:[f.label,angle(f.pitchDeg),mm(f.eavesMM),area(f.grossM2),area(f.openingM2)]}))}/>
  <p>See Manufacture Book for member and ring-beam profiles.</p>
 </section>;
}

export function VictorianPShapeQuotation({roof,review,inputs,customer,plan}){
 return <section className="vps-card">
  <h2>Quotation · specification preview</h2>
  <p>Indicative roof specification. Selling price, quote saving and order conversion are pending pricing integration.</p>
  {plan}
  <Table head={['Specification','Selection']} rows={[
   {key:'pitch',cells:['Main / lean-to pitch',`${angle(roof.mainPitchDeg)} / ${angle(roof.tailPitchDeg)}`]},
   {key:'tile',cells:['Tile system',[inputs.tileProductId,inputs.tileColour].filter(Boolean).join(' · ')]},
   ...(customer?.name?[{key:'customer',cells:['Customer',customer.name]}]:[]),
   ...(inputs.customerReference?[{key:'reference',cells:['Customer reference',inputs.customerReference]}]:[]),
   ...(inputs.deliveryPostcode?[{key:'postcode',cells:['Delivery postcode',inputs.deliveryPostcode]}]:[]),
   {key:'fascia',cells:['Fascia / soffit',inputs.fasciaColour]},
   {key:'gutter',cells:['Guttering',`${inputs.gutterProfile} / ${inputs.gutterColour}`]},
   {key:'glazing',cells:['Glazing',review.glazing.length?review.glazing.map(item=>`${item.bay} · ${item.label}`).join('; '):'Solid roof']},
  ]}/>
 </section>;
}

const precise=value=>value.toFixed(1);
const angle=value=>`${precise(value)}°`;
const mitre=value=>Math.abs(value)<0.05?'Square':`${angle(Math.abs(value))} ${value<0?'inward':'outward'}`;

function Profile({outline,label}){
 const xs=outline.map(point=>point.xMM),ys=outline.map(point=>point.yMM);
 const left=Math.min(...xs),right=Math.max(...xs),bottom=Math.min(...ys),top=Math.max(...ys);
 const scale=Math.min(620/Math.max(right-left,1),100/Math.max(top-bottom,1));
 const points=outline.map(point=>`${20+(point.xMM-left)*scale},${12+(top-point.yMM)*scale}`).join(' ');
 return <svg viewBox="0 0 660 125" role="img" aria-label={label} style={{display:'block',width:'100%'}}>
  <polygon points={points} fill="#eaf2f8" stroke="#172334" strokeWidth="1.4"/>
 </svg>;
}

function SeatSetOut({beam}){
 const x=station=>24+station*612/beam.internalMM;
 return <>
  <svg viewBox="0 0 660 70" role="img" aria-label={`${beam.ref} seat and upstand set-out`}
   style={{display:'block',width:'100%'}}>
   <rect x="24" y="16" width="612" height="20" fill="#f1f5f9" stroke="#172334"/>
   {beam.upstands.map(bay=><g key={bay.ref}>
    <rect x={x(bay.from)} y="16" width={x(bay.to)-x(bay.from)} height="20" fill="#dbeafe"/>
    <text x={x((bay.from+bay.to)/2)} y="30" textAnchor="middle" fontSize="10">{bay.ref.split(' ')[1]}</text>
   </g>)}
   {beam.seats.map((seat,index)=><rect key={index} x={x(seat.from)} y="16" width={x(seat.to)-x(seat.from)}
    height="20" fill="#64748b"><title>{seat.refs.join(' / ')}</title></rect>)}
   <text x="24" y="55" fontSize="11">0 · start</text>
   <text x="636" y="55" fontSize="11" textAnchor="end">{precise(beam.internalMM)} mm · end</text>
  </svg>
  {beam.overlaps&&<p role="status">Seat slots overlap on this run. Review the support positions before cutting.</p>}
  <Table head={['Set-out item','From start (mm)','To (mm)','Width (mm)']}
   rows={[
    ...beam.seats.map(seat=>({label:`Seat · ${seat.refs.join(' / ')}`,...seat})),
    ...beam.upstands.map(bay=>({label:`${bay.ref} · ply upstand`,...bay})),
    ...beam.ends.map(end=>({label:'End allowance',...end})),
   ].sort((a,b)=>a.from-b.from).map(row=>({key:`${row.from}/${row.label}`,cells:[
    row.label,precise(row.from),precise(row.to),precise(row.to-row.from)]}))}/>
 </>;
}

function WorkshopSheets({roof,review,children}){
 const {beams,hips,valleyBlank,valleyExternalMM}=buildVictorianPShapeWorkshop(roof,review.structure);
 return <>
  <section className="vps-workshop-sheet">
   <h3>Hip and valley profiles</h3>
   <p>Victorian front hips use the 220 mm section, 45 mm plan width and 160 mm sloping boss continuation allowance. A hipped tail uses the shared hipped lean-to cut profile. Review the toe and boss connection at the bench.</p>
   {hips.map(hip=><article key={hip.ref} className="vps-workshop-profile">
    <h4>{hip.ref} · Hip · {angle(hip.pitchDeg)} · {precise(hip.centrelineMM)} mm to internal corner</h4>
    {hip.sharedProfile?<ManufacturingRoofMemberDrawing lengthDecimals={1} group={{
     type:'hip',manufactureRefs:[hip.ref],quantity:1,profile:hip.sharedProfile,
    }}/>:hip.outline?<>
     <Profile outline={hip.outline} label={`${hip.ref} working side profile`}/>
     <Table head={['Top edge (mm)','Bottom edge (mm)','Top cut off square','Top cut face (mm)','Toe range from heel (mm)','Foot height (mm)']}
      rows={[{key:hip.ref,cells:[precise(hip.topEdgeMM),precise(hip.bottomEdgeMM),angle(hip.topCutDeg),
       precise(hip.topCutMM),`${precise(hip.trimMM)}–${precise(hip.footRunMM)}`,precise(hip.footRiseMM)]}]}/>
    </>:<p>Check the toe footprint and the boss detail before preparing this profile.</p>}
   </article>)}
   <article className="vps-workshop-profile">
    <h4>V1 · Valley · {precise(roof.valley.lengthToInternalCornerMM)} mm to internal corner</h4>
    <p>Modelled covering length to the outside foot {precise(valleyExternalMM)} mm.</p>
    {roof.tailEnd==='hip'&&!roof.independentTailHip&&<p>Cut the same square-toe blank as {hips.at(-1)?.ref}. Trim the valley foot to its mitre after assembly.</p>}
    {roof.independentTailHip&&<p>Custom tail side pitch. Confirm the tail hip and valley cuts separately against the workshop set-out.</p>}
    <p>Confirm the valley seat and rafter connections against the workshop set-out.</p>
    {valleyBlank?.valid?<ManufacturingRoofMemberDrawing lengthDecimals={1} showHipToeNote={false} group={{
     type:'hip',manufactureRefs:['V1'],quantity:1,profile:valleyBlank,
    }}/>:<p>V1 cut dimensions are unavailable for this set-out.</p>}
   </article>
  </section>
  {children}
  <section className="vps-workshop-sheet">
   <h3>Ring-beam profiles, seat slots and upstands</h3>
   <p>The set-out uses the current framing, including moved glazing. Nominal seat slots are 48 mm. Upstands between seats are 9 mm ply × 195 mm high. End allowances are shown for workshop review.</p>
   <p>Plan dimensions are in millimetres. Mitres are measured off square. The ply outline shows the outside base at the fitted eaves depth.</p>
   {beams.map(beam=><article key={beam.ref} className="vps-workshop-profile">
    <h4>{beam.ref} · {beam.label} · {precise(beam.internalMM)} mm internal</h4>
    {beam.layers.length===3?<>
     <Profile outline={beam.layers[1].outline} label={`${beam.ref} ply base plan profile`}/>
     <Table head={['Layer','Width','Inner edge','Outer edge','Start mitre','End mitre']}
      rows={beam.layers.map(layer=>({key:layer.label,cells:[layer.label,precise(layer.widthMM),precise(layer.innerMM),
       precise(layer.outerMM),mitre(layer.startAngle),mitre(layer.endAngle)]}))}/>
    </>:<p>Check the base width and adjoining joints before preparing this profile.</p>}
    <SeatSetOut beam={beam}/>
   </article>)}
  </section>
 </>;
}

function JackRafterSheets({roof,review}){
 const {hipRows,valleyRows,unresolved}=buildVictorianPShapeJackReview(roof,review.framing);
 return <>
  <section className="vps-workshop-sheet">
   <h3>Jack rafters · hip connections</h3>
   <p>Working side profiles use the Victorian square-end setback and the resolved foot run. Confirm the hip connection and seat details before cutting.</p>
   {hipRows.map(row=><article key={row.ref} className="vps-workshop-profile">
    <h4>{row.ref} · {row.face} to {row.support} · {angle(row.pitchDeg)}</h4>
    {row.profile?<>
     <Profile outline={row.profile.outline} label={`${row.ref} hip jack side profile`}/>
     <Table head={['Top edge (mm)','Bottom edge (mm)','Setback in plan (mm)','Head face (mm)','Foot run (mm)','Foot rise (mm)']}
      rows={[{key:row.ref,cells:[row.profile.externalSlopeLengthMM,row.profile.internalSlopeLengthMM,
       row.profile.hipCentrelineSetbackMM,row.profile.topVerticalCutMM,row.profile.horizontalFootCutMM,
       row.profile.verticalFootCutMM].map(precise)}]}/>
    </>:<p>Centreline {precise(row.lengthMM)} mm. Confirm the foot and connection to complete this profile.</p>}
   </article>)}
   {!hipRows.length&&<p>No hip jack profiles for this layout.</p>}
  </section>
  <section className="vps-workshop-sheet">
   <h3>Jack rafters · V1 valley connections</h3>
   <p>Working centrelines for the screwed valley detail. Stations are measured down the sloping valley from its high end. The workshop still needs to confirm the valley-face cut and allowance.</p>
   {valleyRows.map(row=>{
    const rising=row.head.zMM>=row.other.zMM;
    return <article key={row.ref} className="vps-workshop-profile">
     <h4>{row.ref} · {row.face} to V1</h4>
     <svg viewBox="0 0 660 90" role="img" aria-label={`${row.ref} valley connection side elevation`} style={{display:'block',width:'100%'}}>
      <line x1="32" y1={rising?58:20} x2="585" y2={rising?20:58} stroke="#334155" strokeDasharray="6 4"/>
      <circle cx="585" cy={rising?20:58} r="4" fill="#08778a"/>
      <text x="598" y={rising?24:62} fontSize="12">V1</text>
     </svg>
     <Table head={['Centreline (mm)','Member pitch','Plan angle to valley','Valley station (mm)','Intersection X / Y / Z (mm)']}
      rows={[{key:row.ref,cells:[precise(row.lengthMM),angle(row.pitchDeg),angle(row.intersectionDeg),
       precise(row.valleySlopeStationMM),coordinate(row.head)]}]}/>
    </article>;
   })}
   {!valleyRows.length&&<p>No valley jack intersections for this layout.</p>}
   {unresolved.length>0&&<Table head={['Member','Facet','Connection to review']}
    rows={unresolved.map(row=>({key:row.ref,cells:[row.ref,row.face,row.reason]}))}/>}
  </section>
 </>;
}

function FactoryValleyDetail({roof,review}){
 const {firstTailFoot,firstTailDistanceMM,bossAtMitre}=roof.factoryValley;
 const rafter=review.framing.find(row=>[row.start,row.end].some(p=>
  Math.hypot(p.xMM-firstTailFoot.xMM,p.yMM-firstTailFoot.yMM)<0.01&&Math.abs(p.zMM)<0.01));
 const boss=review.framing.find(row=>row.group==='Victorian valley slope'&&
  Math.abs(row.start.yMM-roof.bossTrussMM)<0.01&&Math.abs(row.end.yMM-roof.bossTrussMM)<0.01);
 const nearby=review.framing.filter(row=>row.ref!==boss?.ref&&row.connection==='valley-screwed'&&
  [row.start,row.end].some(point=>Math.hypot(point.xMM-roof.valley.end.xMM,point.yMM-roof.valley.end.yMM)<24));
 return <section className="vps-workshop-sheet">
  <h3>Factory detail · valley and internal mitre</h3>
  <p>Measure along the internal lean-to ring beam from the valley mitre towards the tail end. Set the first rafter centre at <strong>{precise(firstTailDistanceMM)} mm</strong>{rafter?` · ${rafter.ref}`:''}.</p>
  <p>Boss truss datum <strong>{precise(roof.bossTrussMM)} mm</strong> from the house wall. Keep this station fixed.</p>
  {bossAtMitre&&<ol>
   <li>Boss valley-side leg{boss?` (${boss.ref})`:''}. Use the factory's plumb end detail at the exposed internal ring-beam mitre.</li>
   <li>Keep the next return-side jack at its scheduled seat. Fit one dummy rafter piece at the mitre to support the tile starter lath. Measure the piece and fixing positions on the test roof.</li>
  </ol>}
  {nearby.length>0&&<p role="status">Review {nearby.map(row=>row.ref).join(', ')} at the internal mitre. The boss-only detail does not define these connections.</p>}
  <Table head={['Comparison at dismantling','Drawing datum','Factory measurement']} rows={[
   {key:'first-tail',cells:['First lean-to rafter centre',`${precise(firstTailDistanceMM)} mm from internal mitre`,'________________']},
   {key:'boss',cells:['Boss truss station',`${precise(roof.bossTrussMM)} mm from wall`,'________________']},
   {key:'valley',cells:['Valley centreline to internal mitre',`${precise(roof.valley.lengthToInternalCornerMM)} mm`,'________________']},
   ...(bossAtMitre?[{key:'dummy',cells:['Dummy starter-lath support','Record length, section and position','________________']}]:[]),
  ]}/>
 </section>;
}

export function VictorianPShapeManufacture({roof,review,inputs,materials,customer,record,perimeter,timber,sections,plan}){
 const style=`${roof.frontFacetCount}-facet Victorian P-Shape · ${inputs.tailSide==='left'?'LH':'RH'} ${roof.tailEnd==='hip'?'hipped':roof.tailEnd==='wall'?'wall-abutting':'open'} tail`;
 const frame=`${materials.side_frame_thickness_mm??70} mm`;
 const tailSoffit=roof.alignedEaves?.tail.soffit??0;
 const mainSoffit=roof.alignedEaves?.main.soffit??0;
 const spec={
  customerName:customer?.name??record?.customer_name??(inputs.selectedCustomerId==='retail'?'Retail':'—'),
  reference:inputs.customerReference,style,frame,
  pitch:`${angle(roof.mainPitchDeg)} main · ${angle(roof.tailPitchDeg)} lean-to`,
  tileType:TILE_PRODUCTS[inputs.tileProductId]?.label,tileColour:inputs.tileColour,
  fasciaColour:inputs.fasciaColour,
  soffit:`Lean-to front ${precise(tailSoffit)} mm · other eaves ${precise(mainSoffit)} mm`,
  gutters:[inputs.gutterColour,inputs.gutterProfile].filter(Boolean).join(' '),
  downpipes:'Round',boxGutters:'Dry Valley',
  glazing:review.glazing.map(unit=>`${unit.bay} · ${unit.label}`).join('; '),
 };
 return <section className="vps-card vps-manufacture">
  <PShapeManufactureBookFront key={record?.id??'draft'} family="victorian-p" draftKey="victorianPShapeBookDetails"
   spec={spec} record={record} postcode={inputs.deliveryPostcode}/>
  <ManufacturePlanPage details={{customer:spec.customerName,reference:spec.reference,roof:style,frame,
   tiles:[spec.tileType,spec.tileColour].filter(Boolean).join(' — '),fascia:spec.fasciaColour,gutter:spec.gutters,
   weight:timber?`${timber.knownWeight.toFixed(2)} kg known timber`:'See Summary',
   ringbeamPerimeter:perimeter?.valid?`${perimeter.totalRunM.toFixed(2)} m`:undefined}}
   facets={review.facets.map(facet=>({id:facet.id,label:facet.label,pitch:angle(facet.pitchDeg),
    support:`${frame} frame`,soffit:`${precise(facet.id==='tail-front'?tailSoffit:mainSoffit)} mm`}))}
   notes={`Overall ${mm(roof.widthMM)} × ${mm(roof.projectionMM)} mm · Tail ${mm(roof.tailWidthMM)} × ${mm(roof.tailProjectionMM)} mm. Rafter references follow the member schedule.`}>
   {plan}
  </ManufacturePlanPage>
  <section className="vps-workshop-sheet vps-wallplate-sheet">
   <h3>Wallplate and boss assembly</h3>
   <EdwardianPShapeWallplate roof={{...roof,tailSide:inputs.tailSide,tailHipRunMM:roof.tailHipRunMM,
    edwardianPitchDeg:roof.mainPitchDeg}} soffitMM={tailSoffit} materials={materials} styleName="Victorian P-Shape"/>
  </section>
  <WorkshopSheets roof={roof} review={review}>
   <section className="vps-workshop-sheet">
  {roof.facetFit?.requiresManufactureReview&&<p role="status">
   Best-fit survey. Confirm facet dimensions, eaves and cuts before manufacture.
   {roof.facetFit.outsideTolerance&&' Some fitted lengths exceed the entered tolerance.'}
  </p>}
  <h3>Member schedule</h3>
  <p>Positions are X / Y / Z in millimetres, measured from the plan’s left side, house wall and internal eaves datum.</p>
  <Table head={['Ref','Member','Start','End','Centreline (mm)']}
   rows={review.structure.map(row=>({key:row.ref,cells:[row.ref,row.group,coordinate(row.start),coordinate(row.end),mm(row.lengthMM)]}))}/>
  <h3>Internal eaves set-out</h3>
  <Table head={['Run','Internal length (mm)','Facet pitch']}
   rows={review.facets.map(row=>({key:row.id,cells:[row.label,mm(row.eavesMM),`${row.pitchDeg.toFixed(1)}°`]}))}/>
   </section>
   <JackRafterSheets roof={roof} review={review}/>
  </WorkshopSheets>
  <FactoryValleyDetail roof={roof} review={review}/>
  <section className="vps-workshop-sheet">
   <h3>Fascia and soffit preparation</h3>
   {perimeter?.valid?<Table head={['Run','External run (mm)','Fascia cut height (mm)','Reveal liner stock (mm)','Finished soffit (mm)']}
    rows={perimeter.rows.map(row=>({key:row.id,cells:[row.label,precise(row.lengthMM),
     precise(row.finishedFasciaHeightMM),row.fasciaWidthMM,precise(row.soffitMM)]}))}/>:
    <p role="status">{perimeter?.errors.join(' ')??'Perimeter quantities are pending.'}</p>}
  </section>
  <section className="vps-workshop-sheet">
  <h3>Glazing and fitting checklist</h3>
  {review.glazing.length?<Table head={['Bay','Facet','Item','Opening','Eave station (mm)']}
   rows={review.glazing.map(unit=>({key:unit.bay,cells:[unit.bay,unit.facetLabel,unit.label,
    unit.heightMM?`${mm(unit.widthMM)} × ${mm(unit.heightMM)} mm`:`${mm(unit.widthMM)} mm · shaped to bay`,mm(unit.eaveStationMM)]}))}/>:
   <p>Solid roof. No fixed units or vents selected.</p>}
  {review.ventNoggins?.length>0&&<>
   <h4>Roof vent noggins</h4>
   <p>Supply loose. Fit one above and one below each vent at the chosen opening height.</p>
   <Table head={['Bay','220 mm I-joist','9 mm ply faceplates']}
    rows={review.ventNoggins.map(row=>({key:row.bay,cells:[row.bay,
     `${row.quantity} × ${precise(row.lengthMM)} mm`,
     `${row.quantity*row.faceplatesPerNoggin} × ${precise(row.lengthMM)} × ${mm(row.faceHeightMM)} mm`]}))}/>
  </>}
  <ul>
   <li>Confirm the front hips, the boss position and the valley connections against the plan.</li>
   <li>Confirm ringbeam mitres, seat cuts and finished member lengths.</li>
   {review.glazing.length>0&&<li>Confirm pane shapes and vent openings against the final framing.</li>}
  </ul>
  </section>
  <section className="vps-workshop-sheet">
   <SummaryIdiotList compact checklist={buildVictorianPShapeChecklist({roof,review,sections})} inputs={{
    widthMM:roof.widthMM,projMM:roof.projectionMM,pitchDeg:roof.mainPitchDeg.toFixed(1),
    tileSystem:inputs.tileProductId,plasticsColor:inputs.fasciaColour,gutterProfile:inputs.gutterProfile,
    gutterColor:inputs.gutterColour,
   }}/>
  </section>
 </section>;
}
