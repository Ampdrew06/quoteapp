import {glazingDimensions,roofVentOptions} from '../../lib/glazingOptions';
import {fixedGlassOptions} from '../../lib/fixedGlazingOptions';
import {pShapeVentFacets,pShapeGlazingBays,numberedPShapeGlazingBays,pShapeGlazingMove,pShapeGlazingPlacement,pShapeGlazingStationOffsets,valleyGlazingNotice} from '../../lib/geometry/edwardianPShapeVentPreview';
import EdwardianPShapeQuotationCAD,{pShapeQuotationOutline} from './EdwardianPShapeQuotationCAD';
import EdwardianPShapeIdiotList from './EdwardianPShapeIdiotList';
import EdwardianPShapeManufactureBook from './EdwardianPShapeManufactureBook';
import EdwardianPShapeSummary from './EdwardianPShapeSummary';
// Unified roof header integration
import NavTabs from '../../components/NavTabs';
import {readActiveDesignRecord,clearActiveDesignRecord} from '../../lib/activeDesignRecord';
import React,{useEffect,useState} from 'react';
import {buildEdwardianPShapeTiling} from '../../lib/Calculations/edwardianPShapeTiling';
import EdwardianPShapeBetaEstimate from './EdwardianPShapeBetaEstimate';
import {NavLink,Navigate} from 'react-router-dom';
import {buildEdwardianPShapeGeometry} from '../../lib/geometry/edwardianPShapeGeometry';
import {buildValleyCutPreview} from '../../lib/geometry/edwardianPShapeValleyCut';
import {TILE_PRODUCTS} from '../../lib/Calculations/tileProductConfig';
import CustomerPicker from '../../components/CustomerPicker';
import {getCustomers} from '../../lib/customers';
import {tileColoursFor} from '../../lib/tileColours';
import {getMaterials} from '../../lib/materials';
import {isAdminUser} from '../../lib/userRole';

const defaults={overallWidthMM:'',overallProjectionMM:'',tailWidthMM:'',tailProjectionMM:'',
 tailEavesExtensionMM:220,returnBaseWidthMM:220,tailBaseWidthMM:220,pitchDeg:'',tailPitchOverrideDeg:'',tailHipPitchOverrideDeg:'',tileProductId:'britmetShingle',tailSide:'right',tailHip:false,tailAgainstWall:false,tailEndOverhangMM:'',tileColour:'Titanium',fasciaColour:'White',gutterProfile:'square',gutterColour:'White',soffitMode:'automatic',soffitMM:150,maxFinishedHeightMM:'',selectedCustomerId:'retail',deliveryPostcode:'',customerReference:''};
const draftKey='edwardianPShapeBetaDraft';
function readDraft(){
 try{
  const draft=JSON.parse(sessionStorage.getItem(draftKey));
  const saved=readActiveDesignRecord('edwardian-p');
  const inputs=saved?.inputs_json;
  if(!draft&&inputs)return {inputs:{...defaults,...inputs},removedIds:inputs.removedRafterIds??[],fields:inputs.estimateFields,saved:true};
  return {
   inputs:{...defaults,...draft?.inputs},
   saved:Boolean(saved),
   removedIds:Array.isArray(draft?.removedIds)?draft.removedIds:[],
  };
 }catch{
  return {inputs:defaults,removedIds:[]};
 }
}

const dimensions=[
 ['overallWidthMM','Overall Width'],['overallProjectionMM','Overall Projection'],
 ['tailWidthMM','Tail Width'],['tailProjectionMM','Tail Projection'],
];

const connectionLabels = {
 'ridge':'Ridge',
 'front-boss':'Front boss',
 'front-hip':'Front hip',
 'tail-hip':'Tail hip',
 'wallplate':'Wallplate',
 'valley-screwed':'Screwed to valley',
};

function ValleyFootPlan({roof,returnBaseWidthMM,tailBaseWidthMM,book=false}){
 const {valley,returnMM}=roof;
 const dx=valley.end.xMM-valley.start.xMM;
 const dy=valley.end.yMM-valley.start.yMM;
 const ux=dx/valley.planLengthMM, uy=dy/valley.planLengthMM;
 const hand=Math.sign(ux);
 const toe=valley.hip.horizontalFootCutMM;
 const toeX=toe*ux, toeY=toe*uy;
 const coveringX=valley.externalFoot.xMM-valley.end.xMM;
 const coveringY=valley.externalFoot.yMM-valley.end.yMM;
 const halfTimber=47/2;
 // The preview has no separate Edwardian front base control.
 const frontBaseWidthMM=tailBaseWidthMM;
 const outsideFront=returnMM+frontBaseWidthMM;
 const startY=-90;
 const margin=85;
 const right=Math.max(returnBaseWidthMM,Math.abs(toeX)+halfTimber,Math.abs(coveringX))+margin;
 const bottom=Math.max(outsideFront,toeY+halfTimber,coveringY)+margin;
 const left=-130;
 const boundsX=hand>0?left:-right;
 const ringbeam=[
  [right,tailBaseWidthMM],[returnBaseWidthMM,tailBaseWidthMM],
  [returnBaseWidthMM,outsideFront],[left,outsideFront],[left,returnMM],[0,returnMM],[0,0],[right,0],
 ];
 // Draw just the three adjoining base runs, clipped at the view edges.
 const basePoints=ringbeam.map(([x,y])=>`${hand*x},${y}`).join(' ');
 const Container=book?'section':'details';
 const Heading=book?'h2':'summary';
 return <Container open={book?undefined:true}>
  <Heading>Valley foot plan</Heading>
  <p className="p-help">For this plan check, the Edwardian front base uses the tail base width of {frontBaseWidthMM} mm. The drawing shows the three ringbeam runs around the return.</p>
  <svg role="img" aria-label="Valley seat, square timber toe and covering endpoint against the ringbeam base"
   viewBox={`${boundsX} ${startY-30} ${right-left} ${bottom-startY+30}`}
   style={{display:'block',width:'100%',maxWidth:600,maxHeight:460}}>
   <polygon points={basePoints} fill="#e2e8f0" stroke="#64748b" strokeWidth="3"/>
   <line x1={hand*left} y1={returnMM} x2={hand*returnBaseWidthMM} y2={returnMM}
    stroke="#64748b" strokeWidth="2" strokeDasharray="9 5"/>
   <line x1="0" y1="0" x2={toeX} y2={toeY} stroke="#b45309" strokeWidth="4"/>
   <line x1={toeX-uy*halfTimber} y1={toeY+ux*halfTimber} x2={toeX+uy*halfTimber} y2={toeY-ux*halfTimber}
    stroke="#b45309" strokeWidth="7"><title>Square timber toe</title></line>
   <circle cx="0" cy="0" r="7" fill="#0f172a"><title>Internal mitre seat</title></circle>
   <circle cx={coveringX} cy={coveringY} r="7" fill="#0369a1"><title>Dry Valley covering endpoint</title></circle>
  </svg>
  <p>Black dot · Internal mitre seat<br/>Orange bar · Square timber toe<br/>Blue dot · Dry Valley covering endpoint<br/>Dashed line · Edwardian front internal frame line</p>
  <dl>
   <dt>Edwardian front outside edge from seat</dt><dd>{outsideFront} mm in the projection direction</dd>
   <dt>Square toe centre from seat</dt><dd>{Math.round(toeY)} mm in the projection direction</dd>
   <dt>Covering endpoint from seat</dt><dd>{Math.round(coveringY)} mm in the projection direction</dd>
  </dl>
 </Container>;
}

function ValleyCutPreview({roof,book=false}){
 const [valleyWidth,setValleyWidth]=useState('47');
 const [rafterWidth,setRafterWidth]=useState('47');
 const [memberId,setMemberId]=useState('');
 const member=roof.framing.valleyMembers.find(rafter=>rafter.id===memberId);
 const dimensionsEntered=Number(valleyWidth)>0&&Number(rafterWidth)>0;
 const cutRows=roof.framing.valleyMembers.map(rafter=>({
  member:rafter,
  cut:dimensionsEntered?getValleyCut(roof,rafter,Number(valleyWidth),Number(rafterWidth)):null,
 }));
 const cut=cutRows.find(row=>row.member.id===memberId)?.cut;
 return <><details className={book?"p-book-controls":undefined}>
  <summary>Valley cut preview — admin</summary>
  <p className="p-help">The preview starts with 47 mm for both the valley hip and the rafter. Adjust these if your stock differs. The preview assumes a vertical valley face. The selected member shows its measurement datum below.</p>
  <div className="p-grid">
   <label>Valley hip width across the plan (mm)
    <input type="number" min="0" step="any" value={valleyWidth} onChange={event=>setValleyWidth(event.target.value)}/>
   </label>
   <label>Rafter or truss width (mm)
    <input type="number" min="0" step="any" value={rafterWidth} onChange={event=>setRafterWidth(event.target.value)}/>
   </label>
   <label>Member<select value={member?.id??''} onChange={event=>setMemberId(event.target.value)}>
    <option value="">Select a valley member</option>
    {roof.framing.valleyMembers.map(rafter=><option key={rafter.id} value={rafter.id}>{rafter.id} · {rafter.group}</option>)}
   </select></label>
  </div>
  {member&&dimensionsEntered&&(cut?<CutMarks cut={cut} member={member}/>:<p role="status">These widths leave insufficient room for both cut marks on this member.</p>)}
 </details>
 <WorkshopCuttingList roof={roof} rows={cutRows} dimensionsEntered={dimensionsEntered}
  valleyWidth={valleyWidth} rafterWidth={rafterWidth} book={book}/>
 <WorkshopFitCheck rows={cutRows} book={book} key={JSON.stringify([
  roof.outline,roof.riseMM,roof.framing.removedMembers.map(rafter=>rafter.id),
  roof.wallplateThicknessMM,valleyWidth,rafterWidth,
 ])}/>
 </>;
}

function getValleyCut(roof,member,valleyWidthMM,rafterWidthMM){
 const startHip=member.startConnection==='tail-hip'?roof.hips[2]:
  member.startConnection==='front-hip'?roof.hips[1]:undefined;
 const outerLeg=member.startConnection==='truss-apex'?roof.framing.members.find(rafter=>
  rafter.group==='Edwardian outer slope'&&rafter.trussStationMM===member.trussStationMM):undefined;
 return buildValleyCutPreview({
  member,startHip,outerLeg,valley:roof.valley,valleyWidthMM,rafterWidthMM,
  wallplateThicknessMM:roof.wallplateThicknessMM,
 });
}

function WorkshopCuttingList({roof,rows,dimensionsEntered,valleyWidth,rafterWidth,book=false}){
 const {hip,takeoff}=roof.valley;
 const mm=value=>`${value.toFixed(1)} mm`;
 const Container=book?'section':'details';
 const Heading=book?'h2':'summary';
 return <Container>
  <Heading>Workshop cutting list preview</Heading>
  <p className="p-help">Valley assembly only · Provisional dimensions for workshop comparison</p>
  <dl>
   <dt>Valley hip timber · top edge</dt><dd>{hip.valid?mm(hip.externalSlopeLengthMM):'Check ringbeam base widths'}</dd>
   {hip.valid&&<>
    <dt>Seat to square toe · horizontal</dt><dd>{mm(hip.horizontalFootCutMM)}</dd>
   </>}
   <dt>Dry Valley covering · slope to external foot</dt><dd>{mm(takeoff.installedLengthMM)}</dd>
  </dl>
  {dimensionsEntered?<p>Rafter marks use {valleyWidth} mm valley hip and {rafterWidth} mm rafter widths from the valley cut preview. The hip profile uses the standard 47 mm stock width. Face the valley to identify left and right.</p>:
   <p>Enter positive timber widths in Valley cut preview to calculate the rafter marks.</p>}
  <div className="p-table-scroll">
   <table>
    <thead><tr><th scope="col">Member</th><th scope="col">Measure from</th><th scope="col">Left mark</th><th scope="col">Right mark</th><th scope="col">Plumb cut off square</th></tr></thead>
    <tbody>{rows.map(({member,cut})=><tr key={member.id}>
     <th scope="row">{member.id} · {member.group}</th>
     <td>{cut?valleyCutDatum(member,cut):'Check fit and inputs'}
      {cut&&member.startConnection==='truss-apex'&&<><br/>{cut.outerLegMM===undefined?'Outer leg removed':`Outer ringbeam seat to apex · ${mm(cut.outerLegMM)}`}</>}
     </td>
     <td>{cut?mm(cut.leftMM):'—'}</td><td>{cut?mm(cut.rightMM):'—'}</td>
     <td>{cut?`${cut.plumbAngleDeg.toFixed(1)}°`:'—'}</td>
    </tr>)}</tbody>
   </table>
  </div>
 </Container>;
}

function WorkshopFitCheck({rows,book}){
 const [memberId,setMemberId]=useState('');
 const [readings,setReadings]=useState({});
 const eligible=rows.filter(row=>row.cut);
 const selected=eligible.find(row=>row.member.id===memberId);
 return <details className={book?"p-book-controls":undefined}>
  <summary>Workshop fit check</summary>
  <p className="p-help">Offer up the member and record both top-edge marks from the stated datum, facing the valley. On the reference roof, start with R3 and R24. Readings reset when the roof set-out changes.</p>
  <label>Member for fit check
   <select value={selected?.member.id??''} onChange={event=>setMemberId(event.target.value)}>
    <option value="">Select a valley member</option>
    {eligible.map(({member})=><option key={member.id} value={member.id}>{member.id} · {member.group}</option>)}
   </select>
  </label>
  {selected&&<WorkshopFitMeasurements {...selected} measured={readings[memberId]??{left:'',right:''}}
   updateReading={(edge,value)=>setReadings(previous=>({
    ...previous,[memberId]:{left:'',right:'',...previous[memberId],[edge]:value},
   }))}/> }
 </details>;
}

function WorkshopFitMeasurements({member,cut,measured,updateReading}){
 const edges=[['left',cut.leftMM],['right',cut.rightMM]];
 return <>
  <p><strong>Measure from</strong> {valleyCutDatum(member,cut)}.
   {cut.outerLegMM!==undefined&&` Outer ringbeam seat to apex · ${cut.outerLegMM.toFixed(1)} mm.`}
  </p>
  <div className="p-table-scroll">
   <table>
    <thead><tr><th scope="col">Top edge</th><th scope="col">QuoteApp (mm)</th><th scope="col">Measured (mm)</th><th scope="col">Measured minus QuoteApp (mm)</th></tr></thead>
    <tbody>{edges.map(([edge,expected])=>{
     const value=measured[edge];
     const rounded=Number(expected.toFixed(1));
     const difference=Number((Number(value)-rounded).toFixed(1));
     const valid=value!==''&&Number.isFinite(Number(value))&&Number(value)>=0;
     return <tr key={edge}>
      <th scope="row">{edge==='left'?'Left':'Right'}</th><td>{rounded.toFixed(1)}</td>
      <td><input aria-label={`Measured ${edge} mark in millimetres`} type="number" min="0" step="any"
       value={value} onChange={event=>updateReading(edge,event.target.value)}/></td>
      <td>{valid?`${difference>0?'+':''}${difference.toFixed(1)}`:'—'}</td>
     </tr>;
    })}</tbody>
   </table>
  </div>
 </>;
}

function valleyCutDatum(member,cut){
 switch(member.startConnection){
  case 'wallplate': return `Roof-facing wallplate cut (${cut.datumPlanMM} mm from rear wall in plan)`;
  case 'front-hip':
  case 'tail-hip': return 'Square cut at the supporting hip';
  case 'truss-apex': return 'Truss apex transfer line';
  default: return 'Opposite end of the internal plan line';
 }
}

function CutMarks({cut,member}){
 const {leftMM,rightMM,plumbAngleDeg}=cut;
 const fromApex=member.startConnection==='truss-apex';
 const scale=250/Math.max(leftMM,rightMM);
 const left=30+leftMM*scale,right=30+rightMM*scale;
 return <>
  {fromApex&&<p>{cut.outerLegMM===undefined?'The outer leg was removed. Apex marks are shown on their own.':
   `On the outer leg, project the inner edge of the ringbeam seat up to the top face. Measure ${cut.outerLegMM.toFixed(1)} mm along the outer top edge to the apex, then transfer that line across the truss.`}</p>}
  <p>Measure both top edges from the {valleyCutDatum(member,cut).toLowerCase()}. Face the valley to identify left and right.</p>
  <svg role="img" aria-label="Top edge cutting marks from the opposite end datum" viewBox="0 0 320 84" style={{display:'block',width:'100%',maxWidth:480}}>
   <polygon points={`30,27 ${left},27 ${right},56 30,56`} fill="#e0f2fe" stroke="#334155"/>
   <line x1={left} y1="27" x2={right} y2="56" stroke="#b45309" strokeWidth="2"/>
   <text x="30" y="19" fontSize="11">Datum</text>
   <text x={left} y="19" textAnchor="end" fontSize="11">Left top edge</text>
   <text x={right} y="73" textAnchor="end" fontSize="11">Right top edge</text>
  </svg>
  <dl>
   <dt>Left top edge</dt><dd>{leftMM.toFixed(1)} mm</dd>
   <dt>Right top edge</dt><dd>{rightMM.toFixed(1)} mm</dd>
   <dt>Side-face cut</dt><dd>Plumb · {plumbAngleDeg.toFixed(1)}° from square to the top edge</dd>
  </dl>
  <p className="p-help">Workshop comparison. Check the marks against a member offered up in the workshop.</p>
 </>;
}

function MaterialsTakeoff({takeoff}){
 const {rafters,screwedValleyConnections,valleyTimberCount,bossSparHookCount,osb,dryValley}=takeoff;
 return <section aria-labelledby="p-materials-heading">
  <h2 id="p-materials-heading">Materials takeoff</h2>
  <div className="p-table-scroll">
   <table>
    <thead><tr><th scope="col">Item</th><th scope="col">Quantity</th></tr></thead>
    <tbody>
     <tr><th scope="row">Rafters</th><td>{rafters.quantity} · {(rafters.centrelineLengthMM/1000).toFixed(2)} m of internal centreline</td></tr>
     <tr><th scope="row">Valley timber</th><td>{valleyTimberCount}</td></tr>
     <tr><th scope="row">Valley boss spar hook</th><td>{bossSparHookCount}</td></tr>
     <tr><th scope="row">Screwed valley connections</th><td>{screwedValleyConnections} connection points</td></tr>
     <tr><th scope="row">Valley OSB strips</th><td>{osb.stripCount} × {osb.stripWidthMM} mm wide × {Math.round(osb.lengthPerStripMM)} mm long ({osb.installedAreaM2.toFixed(3)} m²)</td></tr>
     <tr><th scope="row">Metrotile {dryValley.label} kits</th><td>{dryValley.quantity} × {dryValley.stockLengthMM/1000} m{` · £${dryValley.costGBP.toFixed(2)} cost`}</td></tr>
    </tbody>
   </table>
  </div>
  <p className="p-help">Rafter lengths are for review. Cutting lengths and timber stock quantities are pending.</p>
 </section>;
}

function MemberSchedule({framing,rafters}){
 const {members,valleyMembers,trussStationsMM}=framing;
 return <details>
  <summary>Member schedule</summary>
  <p>{rafters.quantity} rafter centre lines · {(rafters.centrelineLengthMM/1000).toFixed(2)} m combined</p>
  <p>{valleyMembers.length} screwed valley connections. These are connection points.</p>
  <p>Paired ridge stations from house wall: {trussStationsMM.length?trussStationsMM.map(mm=>`${mm} mm`).join(', '):'None'}</p>
  <div className="p-table-scroll">
   <table>
    <caption>Internal centreline lengths for workshop comparison</caption>
    <thead><tr><th scope="col">Ref.</th><th scope="col">Roof section</th><th scope="col">Centreline (mm)</th><th scope="col">Connection</th></tr></thead>
    <tbody>{members.map(member=><tr key={member.id}>
     <th scope="row">{member.id}</th><td>{member.group}</td><td>{Math.round(member.centrelineLengthMM)}</td>
     <td>{connectionLabels[member.connection]}</td>
    </tr>)}</tbody>
   </table>
  </div>
 </details>;
}

const defaultGlassKey='glazing_fixed_ambi_neutral_12';

export default function EdwardianPShapeDesign({technical=false,summary=false,tilesLaths=false,checklist=false,manufacture=false}){
 const design=!technical&&!summary&&!tilesLaths&&!checklist&&!manufacture;
 const [ventCode,setVentCode]=useState('');
 const [ventBay,setVentBay]=useState('');
 const [glassKey,setGlassKey]=useState(defaultGlassKey);
 const [glassBay,setGlassBay]=useState('');
 const [glazing,setGlazing]=useState([]);
 const [draft]=useState(readDraft);
 const [inputs,setInputs]=useState(draft.inputs);
 const [removedRafterIds,setRemovedRafterIds]=useState(draft.removedIds);
 useEffect(()=>{setGlazing([]);setGlassBay('');setVentBay('');},[
  inputs.overallWidthMM,inputs.overallProjectionMM,inputs.tailWidthMM,inputs.tailProjectionMM,
  inputs.tailSide,inputs.tailHip,inputs.tailAgainstWall,inputs.pitchDeg,inputs.tailPitchOverrideDeg,inputs.tailHipPitchOverrideDeg,
  inputs.maxFinishedHeightMM,inputs.tileProductId,removedRafterIds,
 ]);
 useEffect(()=>{
  try{
   sessionStorage.setItem(draftKey,JSON.stringify({inputs,removedIds:removedRafterIds}));
  }catch{
   // Keep editing available when browser storage is disabled.
  }
 },[inputs,removedRafterIds]);
 const [selectedRafter,setSelectedRafter]=useState('');
 const [customers,setCustomers]=useState([]);
 const [saveRequested,setSaveRequested]=useState(null);
 const [editingQuote,setEditingQuote]=useState(Boolean(draft.saved));
 const [optionsExpanded,setOptionsExpanded]=useState(!draft.saved);
 const [showQuote,setShowQuote]=useState(Boolean(draft.saved));
 const [quoteReset,setQuoteReset]=useState(0);
 const [loadedFields,setLoadedFields]=useState(draft.fields??null);
 useEffect(()=>{
  let alive=true;
  if(isAdminUser())Promise.resolve().then(getCustomers).then(rows=>{
   if(alive)setCustomers(Array.isArray(rows)?rows:[]);
  }).catch(()=>{if(alive)setCustomers([]);});
  return()=>{alive=false;};
 },[]);
 const resetRafterEdits=()=>{
  setRemovedRafterIds([]);
  setSelectedRafter('');
 };
 const update=(key,value)=>{
  setSaveRequested(null);
  setLoadedFields(null);
  setInputs(old=>({...old,[key]:value,...(value===true&&key==='tailHip'?{tailAgainstWall:false}:{}),
   ...(value===true&&key==='tailAgainstWall'?{tailHip:false}:{}),...(key==='tileProductId'?{tileColour:tileColoursFor(value)[0]}:{})}));
  if(!['tailSide','tailEavesExtensionMM','returnBaseWidthMM','tailBaseWidthMM','tileColour','fasciaColour','gutterProfile','gutterColour','soffitMode','soffitMM','selectedCustomerId','deliveryPostcode','customerReference'].includes(key))resetRafterEdits();
 };
 if(!isAdminUser())return <Navigate to="/quote" replace/>;
 const materials=getMaterials();
 const customer=customers.find(row=>String(row.id)===String(inputs.selectedCustomerId));
 const customerReady=inputs.selectedCustomerId==='retail'||Boolean(customer);
 const frame=Number(materials.side_frame_thickness_mm??70);
 const soffit=inputs.soffitMode==='custom'?Number(inputs.soffitMM):inputs.soffitMode==='none'?0:150;
 const base=frame+(inputs.soffitMode==='none'?Number(materials.fascia_lip_mm??25):soffit);
 const designInputs={...inputs,returnBaseWidthMM:base,tailBaseWidthMM:base,tailEavesExtensionMM:base,soffitDepthMM:soffit};
 const buildPreviewRoof=stationOffsets=>buildEdwardianPShapeGeometry({...designInputs,materials,removedRafterIds,stationOffsets});
 const baseRoof=inputs.soffitMode==='custom'&&(inputs.soffitMM===''||!Number.isFinite(soffit)||soffit<0)?
  {valid:false,errors:['Enter a non-negative custom soffit depth.']}:
  buildPreviewRoof({});
 const stationOffsets=pShapeGlazingStationOffsets(baseRoof,glazing);
 const roof=stationOffsets&&Object.keys(stationOffsets).length?buildPreviewRoof(stationOffsets):baseRoof;
 const previewingVent=design&&glazing.length>0;
 const numberedBays=numberedPShapeGlazingBays(roof);
 const ventOption=roofVentOptions.find(option=>option.code===ventCode);
 const glassOption=fixedGlassOptions.find(option=>option.key===glassKey);
 const fixedUnit={kind:'fixed',widthMM:600,label:glassOption.label};
 const placements=unit=>new Map(unit?numberedBays.flatMap(bay=>{
  if(bay.meetsValley||bay.bayId.split('/').some(id=>/^(tail|front)-extra-/.test(id)))return [];
  const [left,right]=bay.bayId.split('/');
  if((stationOffsets?.[left]??0)!==(stationOffsets?.[right]??0))return [];
  const candidate=pShapeGlazingPlacement(baseRoof,roof,glazing,{...unit,facetId:bay.facetId,bayId:bay.bayId,
   stationOffsetMM:stationOffsets?.[left]??0},buildPreviewRoof);
  return candidate?[[bay.key,candidate]]:[];
 }):[]);
 const glassFits=placements(fixedUnit);
 const ventFits=placements(ventOption);
 const selectedGlassBay=numberedBays.find(bay=>bay.key===glassBay);
 const selectedVentBay=numberedBays.find(bay=>bay.key===ventBay);
 const glassNeedsOffice=selectedGlassBay?.meetsValley;
 const previews=glazing.map(unit=>({
  ...unit,
  bayLabel:numberedBays.find(bay=>bay.facetId===unit.facetId&&bay.bayId===unit.bayId)?.label,
  ...pShapeGlazingBays(roof,unit.facetId,unit).find(bay=>bay.bayId===unit.bayId),
  moveTargets:[-1,1].map(direction=>pShapeGlazingMove(baseRoof,glazing,unit,direction,buildPreviewRoof)
   ?.find(item=>item.facetId===unit.facetId&&item.bayId===unit.bayId)?.stationOffsetMM??null),
 }));
 const moveGlazing=(unit,direction)=>setGlazing(items=>{
  const current=items.find(item=>item.facetId===unit.facetId&&item.bayId===unit.bayId);
  if(!current)return items;
  return pShapeGlazingMove(baseRoof,items,current,direction===0?-1:1,buildPreviewRoof)??items;
 });
 const addGlazing=(unit,bay)=>{
  const placement=(unit.kind==='fixed'?glassFits:ventFits).get(bay?.key);
  if(!placement)return;
  setGlazing(items=>items===glazing?[...items,{...placement,label:unit.label}]:items);
  if(unit.kind==='fixed')setGlassBay('');
  else setVentBay('');
 };
 const external=design&&roof.valid?pShapeQuotationOutline(roof,designInputs):null;
 const signature=JSON.stringify([designInputs,removedRafterIds]);
 const select=(key,label,options)=><label>{label}<select value={inputs[key]} onChange={e=>update(key,e.target.value)}>
  {options.map(option=>{const [value,title]=Array.isArray(option)?option:[option,option];return <option key={value} value={value}>{title}</option>;})}
 </select></label>;
 const text=(key,label,placeholder)=><label>{label}<input placeholder={placeholder} value={inputs[key]} onChange={e=>update(key,e.target.value)}/></label>;
 const numeric=(key,label,unit)=><label key={key}>{label} ({unit})
  <input type="number" min="0" step="any" value={inputs[key]} onChange={event=>update(key,event.target.value)}/>
 </label>;
 const changePitch=(key,value)=>{
  setSaveRequested(null);
  setLoadedFields(null);
  setInputs(old=>({...old,pitchDeg:'',tailPitchOverrideDeg:'',[key]:value}));
  resetRafterEdits();
 };
 const pitchInput=(key,label,resolved)=><input type="number" step="any" min="0" max="90"
  aria-label={label} value={inputs[key]??''} placeholder={resolved} onChange={event=>changePitch(key,event.target.value)}/>;
 return <>
  <NavTabs family="edwardian-p"/>
  <main className={(summary||checklist||manufacture) ? "p-shape p-shape-summary" : "p-shape"}>
  <style>{`
   .p-shape{max-width:1100px;margin:0 auto;padding:16px;font-family:Inter,system-ui,Arial;color:#0f172a}.p-shape h1{font-size:24px;margin:10px 0}.p-shape h2{font-size:17px}.p-shape .p-help{color:#475569;font-size:.9rem}
   .p-shape section{background:#fff;border:1px solid #e5e7eb;border-radius:12px;padding:12px;margin:14px 0}
   .p-shape .p-grid{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:10px}
   .p-options .p-options-row{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:10px;align-items:end;margin-bottom:12px}
   .p-options .p-options-pair{grid-template-columns:repeat(2,minmax(0,1fr))}
   .p-options .p-options-contact,.p-options .p-options-actions{grid-template-columns:repeat(3,minmax(0,1fr))}
   .p-options .p-glazing-panels{align-items:stretch}
   .p-options .p-glazing-panels fieldset{min-width:0;border:1px solid #d1d5db;border-radius:6px;padding:10px}
   .p-options .p-glazing-panels fieldset fieldset{margin-top:10px}
   .p-options .p-glazing-plan{border:1px solid #e5e7eb;border-radius:4px;margin-bottom:8px}
   .p-options .p-orientation-ends{display:flex;flex-wrap:wrap;gap:8px 20px;margin-top:8px}
   .p-options .p-pitches{min-width:0;margin:0;padding:0;border:0}
   .p-options .p-pitches legend{padding:0}
   .p-options .p-pitch-inputs{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:5px}
   .p-options .p-pitch-inputs input{padding-inline:5px}
   .p-options .p-options-actions{margin-bottom:0}
   .p-options button.p-edit-options{width:100%;margin-bottom:10px;background:#0f766e}
   .p-options button.p-save-copy{margin-top:14px;background:#fff;color:#0f766e;border:1px solid #0f766e}
   .p-options .p-quote-button{background:#0284c7}
   .p-options .p-save-button{background:#10b981}
   .p-options button:disabled{opacity:.5}
   @media(max-width:800px){.p-options .p-options-row{grid-template-columns:repeat(2,minmax(0,1fr))}}
   @media(max-width:380px){.p-options .p-options-contact{grid-template-columns:1fr}}
   .p-shape label{display:block;min-width:0}
   .p-shape input:not([type=checkbox]),.p-shape select{box-sizing:border-box;display:block;width:100%;padding:8px;margin-top:4px;border:1px solid #d1d5db;border-radius:8px;background:white;color:inherit;font:inherit}
   .p-shape details{margin:12px 0;border:1px solid #d1d5db;border-radius:8px;padding:10px}
   .p-shape summary{font-weight:600;cursor:pointer;color:#334155}
   .p-shape summary+*{margin-top:10px}
   .p-shape button{background:#64748b;color:#fff;font:inherit;font-weight:600;border:0;border-radius:8px;padding:8px 12px;cursor:pointer}
   .p-shape button:disabled{opacity:.5;cursor:default}
   .p-shape .p-rafter-actions{display:flex;align-items:end;gap:10px;flex-wrap:wrap}
   .p-shape .p-rafter-actions label{flex:1 1 240px}
   .p-shape .p-removed{display:flex;align-items:center;gap:10px;margin:8px 0}
   .p-shape dl{display:grid;grid-template-columns:max-content 1fr;gap:6px 14px}.p-shape dd{margin:0}
   .p-shape .p-table-scroll{overflow-x:auto}.p-shape table{width:100%;border-collapse:collapse}
   .p-shape caption{text-align:left;margin-bottom:8px;color:#475569}
   .p-shape td,.p-shape th{text-align:left;padding:6px 8px;border-bottom:1px solid #e2e8f0}
   .p-shape .p-regular-summary section{border:0;padding:0;background:transparent}
   .p-shape .p-print-design{display:none}
   @media print{
    .p-shape .p-book-controls{display:none}
    .p-shape .p-book-plan{break-inside:avoid}
    .p-shape .p-book-plan svg{max-height:130mm!important}

    .p-shape-summary{max-width:none;margin:0;padding:0;font-size:10pt}
    .p-shape-summary .p-print-design{display:block;break-inside:avoid}
    .p-shape-summary section{border:0;padding:0;margin:12pt 0}
    .p-shape-summary h1,.p-shape-summary h2,.p-shape-summary caption{break-after:avoid}
    .p-shape-summary .p-table-scroll,.p-regular-summary section > div{overflow:visible!important}
    .p-shape-summary thead{display:table-header-group}
    .p-shape-summary tr{break-inside:avoid}
    .p-shape-summary td,.p-shape-summary th{padding:4pt 5pt}
   }
   @media(max-width:650px){.p-shape .p-grid{grid-template-columns:repeat(2,minmax(0,1fr))}}
   @media(max-width:400px){.p-shape dl{grid-template-columns:1fr}.p-shape dd{margin-bottom:4px}}
  `}</style>
  {!summary&&!manufacture&&<h1>{technical?'Edwardian P-Shape Technical':summary?'Edwardian P-Shape Summary':checklist?'Edwardian P-Shape Idiot List':tilesLaths?'Edwardian P-Shape Tiles/Laths':'Timberlite Edwardian P-Shape'}</h1>}
  {checklist&&roof.valid&&<div>
   <p>Overall {roof.widthMM} × {roof.projectionMM} mm · Tail {roof.tailWidthMM} × {roof.tailProjectionMM} mm · {inputs.tailHip?'Hipped tail':inputs.tailAgainstWall?'Tail against a wall':'Open-ended tail'}</p>
   <p>{TILE_PRODUCTS[inputs.tileProductId].label} · {inputs.tileColour}</p>
  </div>}
  {design&&<>
  <p className="p-help">Enter the four internal dimensions. The main pitch starts at 25°. Edit either pitch to set the shared height. Clear the edited pitch to return to automatic.</p>
  <section className="p-options" aria-label="Design options">
   {(showQuote||editingQuote)&&<button className="p-edit-options" type="button" aria-controls="p-quote-inputs"
    aria-expanded={optionsExpanded} onClick={()=>setOptionsExpanded(open=>!open)}>
    {optionsExpanded?'Close Edit ▴':'Edit ▾'}
   </button>}
   <div id="p-quote-inputs" hidden={!optionsExpanded}>
   <div className="p-options-row">
    {dimensions.map(([key,label])=>numeric(key,label,'mm'))}
    <fieldset className="p-pitches">
     <legend>Main / lean-to pitch (°)</legend>
     <div className="p-pitch-inputs">
      {pitchInput('pitchDeg','Main pitch (degrees)',roof.valid?roof.edwardianPitchDeg.toFixed(1):'25 auto')}
      {pitchInput('tailPitchOverrideDeg','Lean-to pitch (degrees)',roof.valid?roof.tailPitchDeg.toFixed(1):'Auto')}
     </div>
    </fieldset>
   </div>
   <div className="p-options-row">
    {numeric('maxFinishedHeightMM','Max finished height','mm')}
    {select('soffitMode','Soffit depth',[['automatic','Automatic — 150 mm main side'],['none','No soffit'],['custom','Custom Edwardian depth']])}
    {select('fasciaColour','Fascia / soffit colour',['White','Rosewood','Black','Anthracite','Light Oak','Cream','Foiled (unspecified)'])}
    {select('gutterProfile','Gutter style',[['square','Square'],['ogee','Ogee'],['round','Round']])}
    {select('gutterColour','Gutter colour',['White','Black','Anthracite','Brown'])}
   </div>
   {inputs.soffitMode==='custom'&&<div className="p-options-row">{numeric('soffitMM','Edwardian soffit','mm')}</div>}
   <div className="p-options-row p-options-pair">
    <label>Tile system<select value={inputs.tileProductId} onChange={event=>update('tileProductId',event.target.value)}>
     {Object.values(TILE_PRODUCTS).map(tile=><option key={tile.id} value={tile.id}>{tile.label}</option>)}
    </select></label>
    {select('tileColour','Tile colour',tileColoursFor(inputs.tileProductId,inputs.tileColour))}
   </div>
   <details><summary>Orientation</summary>
    <label>Lean-to tail<select value={inputs.tailSide} onChange={event=>update('tailSide',event.target.value)}>
     <option value="right">Right</option><option value="left">Left</option>
    </select></label>
    <div className="p-orientation-ends"><label><input type="checkbox" checked={inputs.tailHip} onChange={event=>update('tailHip',event.target.checked)}/> Hip the outside end of the tail</label>
    <label><input type="checkbox" checked={Boolean(inputs.tailAgainstWall)} onChange={event=>update('tailAgainstWall',event.target.checked)}/> Against a wall</label></div>
    {inputs.tailHip&&<label>Tail side pitch (°)
     <input type="number" min="0" max="90" step="any" value={inputs.tailHipPitchOverrideDeg??''}
      placeholder="Auto" onChange={event=>update('tailHipPitchOverrideDeg',event.target.value)}/>
     {roof.valid&&<small>Hip position: {Math.round(roof.tailHipRunMM)} mm in from tail end · {roof.tailHipPitchDeg.toFixed(1)}°</small>}
    </label>}
    {inputs.tailAgainstWall&&<p className="p-help">The side wall sits at the internal tail dimension, with no frame or overhang allowance.</p>}
    {!inputs.tailAgainstWall&&!inputs.tailHip&&<>
     {numeric('tailEndOverhangMM','Tail end overhang','mm')}
     <p className="p-help">Measured past the end frame. Leave blank to use the standard fascia lip.</p>
    </>}
   </details>
   <details><summary>Glazing Options</summary>
    <div className="p-options-row p-options-pair p-glazing-panels">
     <fieldset>
      <legend>Fixed glazing</legend>
      {roof.valid&&<div className="p-glazing-plan">
       <EdwardianPShapeQuotationCAD roof={roof} inputs={designInputs} glazingPreviews={previews}
        onMoveGlazing={moveGlazing} moveKind="fixed"
        bayMarkers={numberedBays} selectedBay={glassBay} onSelectBay={setGlassBay}/>
      </div>}
      <label>Bay<select value={selectedGlassBay?glassBay:''}
       onChange={event=>setGlassBay(event.target.value)}>
       <option value="">Select a bay</option>
       {numberedBays.map(bay=><option key={bay.key} value={bay.key}>{bay.label} · {bay.faceLabel}{bay.meetsValley?' · Office enquiry':''}</option>)}
      </select></label>
      {glassNeedsOffice&&<p role="status">{valleyGlazingNotice}</p>}
      {selectedGlassBay&&!glassNeedsOffice&&!glassFits.has(glassBay)&&<p role="status">This bay is occupied or does not fit the fixed unit.</p>}
      <label>Glass specification<select value={glassKey} onChange={event=>setGlassKey(event.target.value)}>
       {fixedGlassOptions.map(option=><option key={option.key} value={option.key}>600 mm · {option.label}</option>)}
      </select></label>
      <button type="button" disabled={!glassFits.has(glassBay)}
       onClick={()=>addGlazing(fixedUnit,selectedGlassBay)}>Add unit</button>
     </fieldset>
     <fieldset>
      <legend>Roof vents</legend>
      {roof.valid&&<div className="p-glazing-plan">
       <EdwardianPShapeQuotationCAD roof={roof} inputs={designInputs} glazingPreviews={previews}
        onMoveGlazing={moveGlazing} moveKind="vent"
        bayMarkers={numberedBays} selectedBay={ventBay} onSelectBay={setVentBay}/>
      </div>}
      <label>Bay<select value={selectedVentBay?ventBay:''} onChange={event=>setVentBay(event.target.value)}>
       <option value="">Select a bay</option>
       {numberedBays.map(bay=><option key={bay.key} value={bay.key}>
        {bay.label} · {bay.faceLabel}{bay.meetsValley?' · Office enquiry':''}
       </option>)}
      </select></label>
      <label>Size and finish<select value={ventCode} onChange={event=>setVentCode(event.target.value)}>
       <option value="">Select a roof vent</option>
       {roofVentOptions.map(option=><option key={option.code} value={option.code}>{glazingDimensions(option)} · {option.finish}</option>)}
      </select></label>
      {selectedVentBay?.meetsValley&&<p role="status">{valleyGlazingNotice}</p>}
      {selectedVentBay&&!selectedVentBay.meetsValley&&ventCode&&!ventFits.has(ventBay)&&
       <p role="status">This bay is occupied or does not fit the selected vent.</p>}
      <button type="button" className="p-quote-button" disabled={!ventFits.has(ventBay)}
       onClick={()=>addGlazing({...ventOption,kind:'vent',label:`${glazingDimensions(ventOption)} · ${ventOption.finish}`},
        selectedVentBay)}>Add vent</button>
     </fieldset>
    </div>
    {previewingVent&&<>
     <ul>{previews.map(unit=><li key={`${unit.facetId}/${unit.bayId}`}>
      {pShapeVentFacets.find(face=>face.id===unit.facetId).label} · {unit.bayLabel??unit.bayId} · {unit.label}
      {unit.corners?<span role="status"> · Offset {unit.stationOffsetMM?(unit.stationOffsetMM>0?'+':'')+unit.stationOffsetMM:'0'} mm</span>:
       ' · Bay no longer available'}{' '}
      <button type="button" onClick={()=>setGlazing(items=>items.filter(item=>
       item.facetId!==unit.facetId||item.bayId!==unit.bayId))}>{unit.kind==='fixed'?'Remove unit':'Remove vent'}</button>
     </li>)}</ul>
     <p className="p-help">Placement preview only. Remove the glazing to quote or save the solid roof.</p>
    </>}
   </details>
   <div className="p-options-row p-options-contact">
    <label>Customer<CustomerPicker customers={customers} value={inputs.selectedCustomerId} onChange={e=>update('selectedCustomerId',e.target.value)}/></label>
    {text('customerReference','Customer reference','e.g. Smith')}
    {text('deliveryPostcode','Delivery postcode')}
   </div>
   </div>
   <div className="p-options-row p-options-actions">
    <button className="p-quote-button" type="button" disabled={!roof.valid||previewingVent} onClick={()=>{setShowQuote(true);setOptionsExpanded(false);}}>Quote</button>
    <button className="p-save-button" type="button" disabled={!roof.valid||previewingVent||saveRequested}
     onClick={()=>{setShowQuote(true);setSaveRequested('update');}}>{editingQuote?'Update Quote':'Save Quote'}</button>
    <button type="button" onClick={()=>{if(readActiveDesignRecord('edwardian-p'))clearActiveDesignRecord();sessionStorage.removeItem('edwardianPShapeItemisedEstimateDraft');setInputs(defaults);setVentCode('');setVentBay('');setGlassKey(defaultGlassKey);setGlassBay('');setGlazing([]);setEditingQuote(false);setOptionsExpanded(true);setSaveRequested(null);resetRafterEdits();setShowQuote(false);setLoadedFields(null);setQuoteReset(n=>n+1);}}>Reset</button>
   </div>
   {editingQuote&&<button className="p-save-copy" type="button" disabled={!roof.valid||previewingVent||Boolean(saveRequested)}
    onClick={()=>{setShowQuote(true);setSaveRequested('copy');}}>Save as New Quote</button>}
   {roof.valid&&<details>
    <summary>Edit rafters — admin</summary>
    <p className="p-help">Choose a rafter to highlight it on the plan. Changing the roof dimensions, pitch, tile system or tail hip restores the automatic layout.</p>
    <div className="p-rafter-actions">
     <label>Rafter<select value={selectedRafter} onChange={event=>setSelectedRafter(event.target.value)}>
      <option value="">Select a rafter</option>
      {roof.framing.members.map(member=><option key={member.id} value={member.id}>
       {member.id} · {member.group} · {Math.round(member.centrelineLengthMM)} mm
      </option>)}
     </select></label>
     <button type="button" disabled={!selectedRafter} onClick={()=>{
      setSaveRequested(null);
      setRemovedRafterIds(ids=>[...ids,selectedRafter]);
      setSelectedRafter('');
     }}>Remove rafter</button>
    </div>
    {roof.framing.removedMembers.length>0&&<>
     <p role="status">{roof.framing.removedMembers.length} removed from the plan and schedule</p>
     {roof.framing.removedMembers.map(member=><div className="p-removed" key={member.id}>
      <span>{member.id} · {member.group} · {Math.round(member.centrelineLengthMM)} mm</span>
      <button type="button" aria-label={`Restore ${member.id}`} onClick={()=>{
       setSaveRequested(null);
       setRemovedRafterIds(ids=>ids.filter(id=>id!==member.id));
      }}>Restore</button>
     </div>)}
    </>}
   </details>}
  </section>
  {roof.valid?<section aria-label="Roof plan">
   <h2>Plan preview</h2>
   {roof.pitchRaised&&<p role="status">Pitches adjusted to meet the {roof.minimumPitchDeg}° tile minimum.</p>}
   {roof.pitchLimitedByHeight&&<p role="status">Pitches reduced to fit the maximum finished height.</p>}
   {roof.eaves?.tailSoffitCapped&&<p role="status">Lean-to soffit capped at 200 mm. The main roof soffit was reduced to align the eaves.</p>}
   {roof.eaves&&<p><strong>Resolved soffits</strong> Lean-to front {Math.round(roof.eaves.tail.soffit)} mm · Edwardian{inputs.tailHip&&!roof.independentTailHip?' and tail hip':''} {Math.round(roof.eaves.main.soffit)} mm</p>}
   <p>Resolved main pitch {roof.edwardianPitchDeg.toFixed(1)}° · lean-to {roof.tailPitchDeg.toFixed(1)}°{inputs.tailHip&&` · tail side ${roof.edwardianPitchDeg.toFixed(1)}°`} · estimated finished height {Math.round(roof.finishedHeightMM)} mm</p>
   <div style={{maxWidth:750,margin:'0 auto'}}><EdwardianPShapeQuotationCAD roof={roof} inputs={designInputs} selectedRafter={selectedRafter} glazingPreviews={previews} onMoveGlazing={moveGlazing}/></div>
   {roof.tailOverhangMM>0&&<p><strong>Tail end overhang</strong> {roof.tailOverhangMM} mm beyond the {roof.tailSide}-hand frame · <strong>Manufactured tail span</strong> {roof.tailWidthMM+roof.tailOverhangMM} mm</p>}
   <p><strong>Internal width</strong> {roof.widthMM} mm · <strong>External width</strong> {Number(external.widthMM.toFixed(1))} mm<br/>
    <strong>Internal projection</strong> {roof.projectionMM} mm · <strong>External projection</strong> {Number(external.projectionMM.toFixed(1))} mm<br/>
    <strong>Tile</strong> {TILE_PRODUCTS[inputs.tileProductId].label} — {inputs.tileColour}<br/>
    <strong>Fascia / soffit</strong> {inputs.fasciaColour} · <strong>Gutter</strong> {inputs.gutterProfile} / {inputs.gutterColour}</p>

  </section>:<p role="status">{roof.errors.join(' ')}</p>}
  {roof.valid&&showQuote&&!previewingVent&&<EdwardianPShapeBetaEstimate roof={roof} materials={materials}
   draftSignature={signature} key={JSON.stringify([signature,quoteReset])} designInputs={inputs} quantityInputs={designInputs} removedRafterIds={removedRafterIds}
   customer={customer} customerReady={customerReady} loadedFields={loadedFields} saveRequested={saveRequested}
   onSaveHandled={()=>setSaveRequested(null)} onSaved={()=>{setEditingQuote(true);setOptionsExpanded(false);}} onLoad={item=>{
    if(readActiveDesignRecord('edwardian-p'))clearActiveDesignRecord();
    setSaveRequested(null);
    setEditingQuote(false);
    setOptionsExpanded(true);
    setInputs({...defaults,...item.designInputs});
    setRemovedRafterIds(item.removedRafterIds??[]);
    setSelectedRafter('');
    setLoadedFields(item.fields);
    setQuoteReset(n=>n+1);
   }}/>}
  </>}
  {technical&&(roof.valid?<><section aria-label="Valley geometry">
   <h2>Valley geometry</h2>
   <dl>
    <dt>Edwardian width</dt><dd>{roof.edwardianWidthMM} mm</dd>
    <dt>Return</dt><dd>{roof.returnMM} mm</dd>
    <dt>Edwardian pitch</dt><dd>{roof.edwardianPitchDeg.toFixed(1)}°</dd>
    <dt>Tail pitch</dt><dd>{roof.tailPitchDeg.toFixed(1)}°</dd>
    <dt>Screwed valley connections</dt><dd>{roof.framing.valleyMembers.length}</dd>
    <dt>Valley hip timber length at internal mitre</dt><dd>{roof.valley.hip.valid?`${Math.round(roof.valley.hip.externalSlopeLengthMM)} mm`:'Check ringbeam base widths'}</dd>
    {roof.valley.hip.valid&&<><dt>Hip seat to square toe (plan)</dt><dd>{Math.round(roof.valley.hip.horizontalFootCutMM)} mm</dd></>}
    <dt>Dry Valley covering to external foot</dt><dd>{Math.round(roof.valley.externalLengthMM)} mm</dd>
   </dl>
   {roof.valley.hip.valid&&<ValleyFootPlan roof={roof}
    returnBaseWidthMM={roof.eaves?.main.base??base} tailBaseWidthMM={roof.eaves?.tail.base??base}/>}
   <ValleyCutPreview roof={roof}/>
   <MemberSchedule framing={roof.framing} rafters={roof.materialsTakeoff.rafters}/>
  </section>
  <MaterialsTakeoff takeoff={roof.materialsTakeoff}/>
  </>:<p role="status">{roof.errors.join(' ')} <NavLink to="/quote/edwardian-p">Return to Design/Options</NavLink>.</p>)}
  {manufacture&&(roof.valid?<EdwardianPShapeManufactureBook roof={roof} inputs={designInputs} materials={materials}
   customer={customer} removedRafterIds={removedRafterIds}
   valley={<>{roof.valley.hip.valid?<ValleyFootPlan book roof={roof} returnBaseWidthMM={roof.eaves?.main.base??base} tailBaseWidthMM={roof.eaves?.tail.base??base}/>:
    <p role="status">Check ringbeam base widths before using the valley seat detail.</p>}
    <ValleyCutPreview roof={roof} book/></>}
   checklist={<EdwardianPShapeIdiotList roof={roof} inputs={designInputs} materials={materials} customer={customer} book/>}/>:
   <p role="status">{roof.errors.join(' ')} <NavLink to="/quote/edwardian-p">Return to Design/Options</NavLink>.</p>)}
  {checklist&&(roof.valid?<EdwardianPShapeIdiotList roof={roof} inputs={designInputs} materials={materials} customer={customer}/>:<p role="status">{roof.errors.join(' ')} <NavLink to="/quote/edwardian-p">Return to Design/Options</NavLink>.</p>)}
  {summary&&(roof.valid?<EdwardianPShapeSummary roof={roof} inputs={designInputs} materials={materials}
   signature={signature} loadedFields={loadedFields} customer={customer} customerReady={customerReady}/>:
   <p role="status">{roof.errors.join(' ')} <NavLink to="/quote/edwardian-p">Return to Design/Options</NavLink>.</p>)}
  {tilesLaths&&(roof.valid?<LiveTiling roof={roof} inputs={designInputs}/>:
   <p role="status">{roof.errors.join(' ')} <NavLink to="/quote/edwardian-p">Return to Design/Options</NavLink>.</p>)}
 </main></>;
}

function TilingReference(){
 return <section aria-label="External tiling comparison">
  <h2>External tiling comparison</h2>
  <p className="p-help">Windows Designer facet dimensions entered in Tile Calcs for the 6,000 × 4,500 mm reference roof with a 2,500 × 2,000 mm tail. These comparison figures apply to that example only.</p>
  <dl>
   <dt>Britmet Shingle provisional order</dt><dd>90 tiles</dd>
   <dt>External field laths</dt><dd>110.489 m</dd>
   <dt>External facet area used for comparison</dt><dd>26.750 m²</dd>
   <dt>Tile fixings</dt><dd>360</dd>
  </dl>
  <NavLink to="/tiles-laths?mode=manual">Open Tile Calcs</NavLink>
 </section>;
}

function LiveTiling({roof,inputs}){
 const result=buildEdwardianPShapeTiling({roof,inputs});
 return <>
  <section aria-label="Live field tiling">
   <h2>Live field tiles and laths</h2>
   {!result.valid?<p role="status">{result.errors.join(' ')}</p>:<>
    <p>{TILE_PRODUCTS[inputs.tileProductId].label} · {inputs.tileColour}</p>
    <dl>
     <dt>External facet area</dt><dd>{result.facetAreaM2.toFixed(3)} m²</dd>
     <dt>Field laths</dt><dd>{(result.lathLengthMM/1000).toFixed(3)} m</dd>
     <dt>Provisional tile order</dt><dd>{result.tileQuantityOrdered} tiles ({result.tileQuantityRounded} rounded + {result.orderAllowanceTiles} allowance)</dd>
     <dt>Field tile fixings</dt><dd>{result.fixingQuantity}</dd>
    </dl>
    <p className="p-help">The tile edge extends 50 mm beyond the tail eaves. The Edwardian eaves are projected to the same level so the valley joins both sides. Hip and ridge accessories and the Dry Valley kits are outside these field totals.</p>
    <div className="p-table-scroll"><table>
     <thead><tr><th scope="col">Facet</th><th scope="col">Area (m²)</th><th scope="col">Courses</th><th scope="col">Field laths (m)</th><th scope="col">Raw tiles</th></tr></thead>
     <tbody>{result.facets.map(row=><tr key={row.facet.id}><th scope="row">{row.facet.label}</th>
      <td>{row.facetAreaM2.toFixed(3)}</td><td>{row.courses.length}</td><td>{(row.lathLengthMM/1000).toFixed(3)}</td><td>{row.tileQuantityRaw.toFixed(2)}</td>
     </tr>)}</tbody>
    </table></div>
    <details><summary>Developed facet outlines</summary><div className="p-grid">
     {result.facets.map(({facet})=>{
      const width=Math.max(...facet.outline.map(point=>point.xMM));
      const height=facet.heightMM;
      const pad=Math.max(width,height)*0.06;
      const points=facet.outline.map(point=>`${point.xMM},${height-point.yMM}`).join(' ');
      return <div key={facet.id}>
       <p>{facet.label}</p>
       <svg role="img" aria-label={facet.label+' developed tiling outline'} viewBox={`${-pad} ${-pad} ${width+2*pad} ${height+2*pad}`} style={{width:'100%',height:160}}>
        <polygon points={points} fill="#e0f2fe" stroke="#334155" vectorEffect="non-scaling-stroke"/>
       </svg>
      </div>;
     })}
    </div></details>
    {result.warnings.map(note=><p className="p-help" key={note}>{note}</p>)}
   </>}
  </section>
  <TilingReference/>
 </>;
}
