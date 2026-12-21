import {readActiveDesignRecord} from '../../lib/activeDesignRecord';
import VictorianPShapeEditors from './VictorianPShapeEditors';
import {applyVictorianPShapeRafterEdits} from '../../lib/geometry/victorianPShapeRafterEdits';
import {victorianPShapeDraftKey as draftKey,victorianPShapeQuoteKey,victorianQuoteSignature} from './victorianPShapeQuoteRecord';
import VictorianPShapePrice from './VictorianPShapePrice';
import {victorianPShapeOffsetOutline} from '../../lib/Manufacturing/victorianPShapeWorkshop';
import CustomerPicker from '../../components/CustomerPicker';
import {getCustomers} from '../../lib/customers';
import {tileColoursFor} from '../../lib/tileColours';
import {TILE_PRODUCTS} from '../../lib/Calculations/tileProductConfig';
import {useRememberRoofNavigation} from '../../lib/roofNavigation';
import '../../components/AppPageLayout.css';
import '../../components/UnifiedRoofNavigation.css';
import {buildVictorianPShapeTimber} from '../../lib/Calculations/victorianPShapeTimber';
import RoofOptionsPanel from '../../components/RoofOptionsPanel';
import {buildVictorianPShapeSummaryRows} from './victorianPShapeSummaryRows';
import {buildVictorianPShapeMaterials} from '../../lib/Calculations/victorianPShapeMaterials';
import {buildVictorianPShapeEdgeCovering} from '../../lib/Calculations/victorianPShapeEdgeCovering';
import {buildVictorianPShapePerimeter} from '../../lib/Calculations/victorianPShapePerimeter';
import {buildVictorianPShapeTiling} from '../../lib/Calculations/victorianPShapeTiling';
import {buildVictorianPShapeReview} from '../../lib/Calculations/victorianPShapeReview';
import {VictorianPShapeSummary,VictorianPShapeManufacture,VictorianPShapeIdiotList,VictorianPShapeTechnical,VictorianPShapeTiles,VictorianPShapeQuotation} from './VictorianPShapeReview';
import {fixedGlassOptions} from '../../lib/fixedGlazingOptions';
import {glazingDimensions,roofVentOptions} from '../../lib/glazingOptions';
import {victorianPGlazingBays,victorianPGlazingOpening,victorianPGlazingFits,victorianPGlazingFraming,moveVictorianPGlazing} from '../../lib/geometry/victorianPShapeGlazing';
import React,{useEffect,useState} from 'react';
import {Link,useLocation} from 'react-router-dom';
import {getMaterials} from '../../lib/materials';
import {isAdminUser} from '../../lib/userRole';
import {buildVictorianPShapeGeometry} from '../../lib/geometry/victorianPShapeGeometry';

const dimensionFields=[
 ['overallWidthMM','Overall Width'],
 ['overallProjectionMM','Overall Projection'],
 ['tailWidthMM','Tail Width'],
 ['tailProjectionMM','Tail Projection'],
];
const defaults={
 overallWidthMM:'',overallProjectionMM:'',tailWidthMM:'',tailProjectionMM:'',
 frontFacetCount:3,tailSide:'right',tailEnd:'open',pitchDeg:'',tailPitchOverrideDeg:'',tailHipPitchOverrideDeg:'',
 maxFinishedHeightMM:'',tileProductId:'britmetShingle',soffitMode:'automatic',soffitMM:150,
 tailEndOverhangMM:0,fasciaColour:'White',gutterProfile:'square',gutterColour:'White',tileColour:'Titanium',
 selectedCustomerId:'retail',customerReference:'',deliveryPostcode:'',victorianCornerAngles:null,victorianFacetGeometry:null,rafterPositions:{},
};
const mm=value=>Math.round(value);
const pitch=value=>Number(value.toFixed(1));

function planEnvelope(roof){
 const outline=victorianPShapeOffsetOutline(roof,roof.facets.map(facet=>
  facet.id==='tail-front'?roof.eavesBaseMM.tail:facet.id==='tail-end'?roof.eavesBaseMM.tailEnd:roof.eavesBaseMM.main));
 if(!outline.length||outline.some(point=>!point))return null;
 const left=Math.min(...outline.map(point=>point.xMM));
 const right=Math.max(...outline.map(point=>point.xMM));
 const top=Math.min(...outline.map(point=>point.yMM));
 const bottom=Math.max(...outline.map(point=>point.yMM));
 return {outline,left,right,top,bottom,width:right-left,projection:bottom-top};
}

export function VictorianPShapePlan({roof,openings=[],bays=[],selected,onSelect,onMove,references=[],showPitches=false}){
 const outer=planEnvelope(roof);
 const scale=Math.min(610/(outer?.width??roof.widthMM),430/(outer?.projection??roof.projectionMM));
 const x=value=>90+(value-(outer?.left??0))*scale,y=value=>65+(value-(outer?.top??0))*scale;
 const horizontal=(start,end,at,label,below=false)=><g fill="#172334" stroke="#64748b">
  <line x1={x(start)} x2={x(end)} y1={at} y2={at}/>
  <path d={`M ${x(start)+4} ${at-3} L ${x(start)} ${at} L ${x(start)+4} ${at+3} M ${x(end)-4} ${at-3} L ${x(end)} ${at} L ${x(end)-4} ${at+3}`} fill="none"/>
  <text x={(x(start)+x(end))/2} y={at+(below?15:-7)} textAnchor="middle" stroke="none" fontSize="12">{label}</text>
 </g>;
 const vertical=(start,end,at,label,right=false)=><g fill="#172334" stroke="#64748b">
  <line x1={at} x2={at} y1={y(start)} y2={y(end)}/>
  <path d={`M ${at-3} ${y(start)+4} L ${at} ${y(start)} L ${at+3} ${y(start)+4} M ${at-3} ${y(end)-4} L ${at} ${y(end)} L ${at+3} ${y(end)-4}`} fill="none"/>
  <text transform={`translate(${at+(right?15:-8)},${(y(start)+y(end))/2}) rotate(-90)`}
   textAnchor="middle" stroke="none" fontSize="12">{label}</text>
 </g>;
 const points=outline=>outline.map(p=>`${x(p.xMM)},${y(p.yMM)}`).join(' ');
 const line=({start,end},stroke,strokeWidth)=>(
  <line x1={x(start.xMM)} y1={y(start.yMM)} x2={x(end.xMM)} y2={y(end.yMM)}
   stroke={stroke} strokeWidth={strokeWidth}/>
 );
 const framing=victorianPGlazingFraming(roof,openings);
 const tailOuter=roof.outline.at(-1).xMM;
 return <svg viewBox="0 0 820 590" role={onSelect||onMove?"group":"img"} aria-label={`Victorian P-Shape with ${roof.frontFacetCount} front facets`}
  style={{display:'block',width:'100%',maxHeight:660}}>
  {outer&&<polygon points={points(outer.outline)} fill="none" stroke="#a1aab8" strokeWidth="1"/>}
  {roof.facets.map((f,index)=><polygon key={f.id} points={points(f.outline)}
   fill={index%2?'#eef4fa':'#f7f9fc'}><title>{`${f.label} · ${pitch(f.pitchDeg)}°`}</title></polygon>)}
  {framing.map(member=><g key={member.id}>{line(member,member.connection==='valley-screwed'?'#036985':'#2563a6',1.35)}</g>)}
  <polygon points={points(roof.outline)} fill="none" stroke="#172334" strokeWidth="2"/>
  {roof.hips.map((hip,index)=><g key={index}>{line(hip,'#172334',2)}</g>)}
  {line(roof.ridge,'#172334',2.5)}{line(roof.valley,'#08778a',2.75)}
  {openings.map(item=><g key={item.bay.key}>
   <polygon points={points(item.corners)} fill={item.kind==='fixed'?'#bfdbfe':'#fff'}
    fillOpacity="0.9" stroke={item.kind==='fixed'?'#2563eb':'#0f766e'} strokeWidth="1.5"><title>{item.label}</title></polygon>
   {item.kind==='vent'&&<polyline points={points([item.corners[0],
    {xMM:(item.corners[2].xMM+item.corners[3].xMM)/2,yMM:(item.corners[2].yMM+item.corners[3].yMM)/2},item.corners[1]])}
    fill="none" stroke="#0f766e"/>}
   {onMove&&[-1,1].map(direction=>{
    const dx=item.bay.local.axis.x*direction,dy=item.bay.local.axis.y*direction;
    const centre=item.corners.reduce((sum,p)=>({xMM:sum.xMM+p.xMM/item.corners.length,yMM:sum.yMM+p.yMM/item.corners.length}),{xMM:0,yMM:0});
    const arrow=Math.abs(dx)>=Math.abs(dy)?dx<0?'‹':'›':dy<0?'↑':'↓';
    const disabled=!moveVictorianPGlazing(item,direction,openings);
    return <foreignObject key={direction} x={x(centre.xMM)+dx*14-11} y={y(centre.yMM)+dy*14-11} width="22" height="22">
     <button className="vps-arrow" type="button" disabled={disabled} aria-label={`Move ${item.label} ${arrow} by 50 mm`}
      onClick={()=>onMove(item.bay.key,direction)}>{arrow}</button>
    </foreignObject>;
   })}
  </g>)}
  {showPitches&&roof.facets.map(facet=>{
   const centre=facet.outline.reduce((sum,p)=>({xMM:sum.xMM+p.xMM/facet.outline.length,
    yMM:sum.yMM+p.yMM/facet.outline.length}),{xMM:0,yMM:0});
   return <text key={facet.id} x={x(centre.xMM)} y={y(centre.yMM)} textAnchor="middle"
    fontSize="13" fontWeight="700" fill="#172334" stroke="white" strokeWidth="3"
    paintOrder="stroke" pointerEvents="none">{pitch(facet.pitchDeg)}°</text>;
  })}
  {references.map(row=><text key={row.ref} x={x((row.start.xMM+row.end.xMM)/2)+3}
   y={y((row.start.yMM+row.end.yMM)/2)-4} fontSize="9" fill="#172334"
   paintOrder="stroke" stroke="white" strokeWidth="2">{row.ref}</text>)}
  {onSelect&&bays.map(bay=>{
   const active=bay.key===selected;
   const colour=bay.valley?'#b91c1c':'#2563eb';
   return <g key={bay.key} transform={`translate(${x(bay.point.xMM)},${y(bay.point.yMM)})`}
    role="button" tabIndex={0} aria-pressed={active}
    aria-label={`Select bay ${bay.label}${bay.valley?' · contact the office':''}`}
    style={{cursor:'pointer'}} onClick={()=>onSelect(bay.key)}
    onKeyDown={event=>{
     if(event.key==='Enter'||event.key===' '){event.preventDefault();onSelect(bay.key);}
    }}>
    <rect x="-18" y="-12" width="36" height="24" rx="5" fill={active?colour:bay.valley?'#fef2f2':'white'} stroke={colour}/>
    <text textAnchor="middle" dominantBaseline="central" fill={active?'white':colour} fontSize="14" fontWeight="700">{bay.label}</text>
   </g>;
  })}
  {references.length>0&&<g stroke="#08778a">
   <line x1={x(roof.valley.end.xMM)} y1={y(roof.tailProjectionMM)+10}
    x2={x(roof.factoryValley.firstTailFoot.xMM)} y2={y(roof.tailProjectionMM)+10}/>
   <text x={x((roof.valley.end.xMM+roof.factoryValley.firstTailFoot.xMM)/2)}
    y={y(roof.tailProjectionMM)+21} stroke="none" fill="#08778a" textAnchor="middle" fontSize="10">{roof.factoryValley.firstTailDistanceMM}</text>
  </g>}
  {horizontal(0,roof.widthMM,y(0)-28,`${mm(roof.widthMM)} int`)}
  {vertical(0,roof.projectionMM,x(outer?.right??roof.widthMM)+53,`${mm(roof.projectionMM)} int`,true)}
  {vertical(0,roof.tailProjectionMM,x(outer?.right??roof.widthMM)+27,`${mm(roof.tailProjectionMM)} tail int`,true)}
  {horizontal(Math.min(roof.valley.end.xMM,tailOuter),Math.max(roof.valley.end.xMM,tailOuter),
   y(roof.tailProjectionMM)+29,`${mm(roof.tailWidthMM)} tail int`,true)}
  {outer&&<>
   {vertical(outer.top,outer.bottom,x(outer.left)-35,`${mm(outer.projection)} ext`)}
   {horizontal(outer.left,outer.right,y(outer.bottom)+33,`${mm(outer.width)} ext`,true)}
  </>}
 </svg>;
}

function GlazingPicker({kind,roof,bays,openings,onAdd,onRemove}){
 const [key,setKey]=useState('');
 const [spec,setSpec]=useState(kind==='fixed'?'glazing_fixed_ambi_neutral_12':'');
 const fixed=kind==='fixed';
 const selected=bays.find(bay=>bay.key===key);
 const option=fixed?fixedGlassOptions.find(item=>item.key===spec):roofVentOptions.find(item=>item.code===spec);
 const unit=option&&(fixed?{kind,specCode:option.key,widthMM:600,label:option.label}:
  {kind,specCode:option.code,widthMM:option.widthMM,heightMM:option.heightMM,label:`${glazingDimensions(option)} · ${option.finish}`});
 const available=bay=>!openings.some(item=>item.bay.key===bay.key);
 const fit=victorianPGlazingFits(selected,unit,openings);
 return <fieldset className="vps-picker">
  <legend>{fixed?'Fixed glazing':'Roof vents'}</legend>
  <VictorianPShapePlan roof={roof} openings={openings} bays={bays.filter(available)} selected={key} onSelect={setKey}/>
  <p>{selected?`${selected.label} · ${selected.facet.label}`:'Select a numbered bay on the plan.'}</p>
  <label>{fixed?'Glass specification':'Size and finish'}
   <select value={spec} onChange={event=>setSpec(event.target.value)}>
    {!fixed&&<option value="">Select a vent</option>}
    {fixed?fixedGlassOptions.map(item=><option key={item.key} value={item.key}>600 mm · {item.label}</option>):
     roofVentOptions.map(item=><option key={item.code} value={item.code}>{glazingDimensions(item)} · {item.finish}</option>)}
   </select>
  </label>
  <button type="button" disabled={!fit} onClick={()=>{onAdd({...unit,bayKey:key});setKey('');}}>{fixed?'Add unit':'Add vent'}</button>
  {selected?.valley?<p role="status">This bay meets the valley. Contact the Timberlite office about glazing here.</p>:
   selected&&unit&&!fit&&<p role="status">This unit does not fit the available framing in the selected bay.</p>}
  {openings.filter(item=>item.kind===kind).map(item=><p key={item.bay.key}>
   {item.bay.label} · {item.label} <button type="button" onClick={()=>onRemove(item.bay.key)}>Remove</button>
  </p>)}
 </fieldset>;
}

const roofTabs=[
 ['design','Design/Options'],['manufacture','Manufacture Book'],['technical','Technical'],
 ['tiles','Tiles/Laths'],['checklist','Idiot List'],['summary','Summary'],['quotation','Quotation'],
];
const legacyViews={'plan-manufacture':'manufacture',technical:'technical','tiles-laths':'tiles',
 'idiot-list':'checklist',summary:'summary',quotation:'quotation'};

function VictorianPShapeNavigation({view,printDisabled}){
 return <nav className="unified-roof-nav nav-strip vps-nav" aria-label="Roof navigation">
  <div className="nav-inner">
   <div className="nav-tabs-left">
    <Link className="nav-tab" to="/quote">Home</Link>
    {roofTabs.map(([key,label])=><Link key={key} className={`nav-tab${view===key?' nav-tab-active':''}`}
     aria-current={view===key?'page':undefined}
     to={key==='design'?'/quote/victorian-p':`/quote/victorian-p?view=${key}`}>{label}</Link>)}
    <Link className="nav-tab" to="/quotes">Quotes</Link>
    <Link className="nav-tab" to="/jobs">Jobs</Link>
   </div>
   <div className="nav-tabs-right">
    <button className="nav-tab nav-tab-ghost" type="button" disabled={printDisabled} onClick={()=>window.print()}>Print</button>
    <Link className="nav-tab" to="/schedule">Schedule</Link>
    <Link className="nav-tab" to="/customers">Customers</Link>
    <Link className="nav-tab" to="/materials">Materials</Link>
   </div>
  </div>
 </nav>;
}

export default function VictorianPShapeDesign(){
 const [inputs,setInputs]=useState(()=>{
  try{return {...defaults,...JSON.parse(sessionStorage.getItem(draftKey)??'{}')};}
  catch{return defaults;}
 });
 const [units,setUnits]=useState(()=>{
  try{
   const saved=JSON.parse(sessionStorage.getItem(draftKey+'Glazing')??'null');
   return saved&&Array.isArray(saved.units)&&saved.design===sessionStorage.getItem(draftKey)?saved.units:[];
  }catch{return [];}
 });
 const {pathname,search}=useLocation();
 useRememberRoofNavigation('victorian-p');
 const queryView=new URLSearchParams(search).get('view');
 const view=roofTabs.some(([key])=>key===queryView)?queryView:legacyViews[pathname.split('/').filter(Boolean).at(-1)]??'design';
 useEffect(()=>{
  if(isAdminUser()){
   const design=JSON.stringify(inputs);
   sessionStorage.setItem(draftKey,design);
   sessionStorage.setItem(draftKey+'Glazing',JSON.stringify({design,units}));
  }
 },[inputs,units]);
 const [notice,setNotice]=useState('');
 const [saveButtonSlot,setSaveButtonSlot]=useState(null);
 const [savedQuote,setSavedQuote]=useState(()=>{
  try{return JSON.parse(sessionStorage.getItem(victorianPShapeQuoteKey)??'null');}
  catch{return null;}
 });
 const [useSavedPrice,setUseSavedPrice]=useState(Boolean(savedQuote));
 const [showQuotePreview,setShowQuotePreview]=useState(Boolean(savedQuote));
 const [optionsExpanded,setOptionsExpanded]=useState(!savedQuote);
 const quoteSignature=victorianQuoteSignature(inputs,units);
 const savedPrice=useSavedPrice&&savedQuote?.signature===quoteSignature?savedQuote.price:null;
 const rememberQuote=data=>{
  setSavedQuote(data);
  sessionStorage.setItem(victorianPShapeQuoteKey,JSON.stringify(data));
 };
 const [customers,setCustomers]=useState([]);
 useEffect(()=>{
  let active=true;
  if(isAdminUser())Promise.resolve().then(getCustomers).then(rows=>{
   if(active)setCustomers(Array.isArray(rows)?rows:[]);
  }).catch(()=>{if(active)setCustomers([]);});
  return()=>{active=false;};
 },[]);
 if(!isAdminUser())return <main><Link to="/quote">Home</Link><p>The Victorian P-Shape preview is available to administrators.</p></main>;
 const update=(key,value)=>{
  const changesOutline=dimensionFields.some(([field])=>field===key)||key==='frontFacetCount';
  const changesSupports=changesOutline||['tailSide','tailEnd','tailHipPitchOverrideDeg','pitchDeg','tailPitchOverrideDeg','maxFinishedHeightMM','tileProductId'].includes(key);
  const next={...inputs,
   ...(changesOutline?{victorianCornerAngles:null,victorianFacetGeometry:null}:{}),
   ...(changesSupports?{rafterPositions:{}}:{}),
   ...(key==='pitchDeg'?{tailPitchOverrideDeg:''}:key==='tailPitchOverrideDeg'?{pitchDeg:''}:{}),
   ...(key==='tileProductId'?{tileColour:tileColoursFor(value)[0]}:{}),
   [key]:value};
  setInputs(next);
  if(units.length&&inputs[key]!==value&&!['fasciaColour','gutterProfile','gutterColour','tileColour','selectedCustomerId','customerReference','deliveryPostcode'].includes(key)){
   setUnits([]);
   setNotice('The roof changed. Select the bays again to preview glazing on the new layout.');
  }
  sessionStorage.setItem(draftKey,JSON.stringify(next));
 };
 const reset=()=>{
  setInputs({...defaults});
  setUnits([]);
  setNotice('');
  setSavedQuote(null);
  setUseSavedPrice(false);
  sessionStorage.removeItem(victorianPShapeQuoteKey);
  setShowQuotePreview(false);
  setOptionsExpanded(true);
  sessionStorage.removeItem(draftKey);
  sessionStorage.removeItem(draftKey+'Glazing');
 };
 const customer=customers.find(row=>String(row.id)===String(inputs.selectedCustomerId));
 const dimensionsEntered=dimensionFields.every(([key])=>inputs[key]!=='');
 const materials=getMaterials();
 const buildRoof=values=>buildVictorianPShapeGeometry({...values,materials,
  tailHip:values.tailEnd==='hip',tailAgainstWall:values.tailEnd==='wall'});
 const autoRoof=dimensionsEntered?buildRoof(inputs):null;
 const roof=autoRoof?.valid?(applyVictorianPShapeRafterEdits(autoRoof,inputs.rafterPositions)??{
  valid:false,errors:['The saved rafter positions no longer fit. Reset the design to restore automatic spacing.'],
 }):autoRoof;
 const applyFacetGeometry=(angles,measurement=null)=>{
  if(units.length)return 'Remove glazing before changing the facet geometry.';
  const next={...inputs,victorianCornerAngles:angles,victorianFacetGeometry:measurement,rafterPositions:{}};
  const result=buildRoof(next);
  if(!result.valid)return result.errors.join(' ');
  setInputs(next);
 };
 const applyRafterPositions=patch=>{
  const positions=patch?{...inputs.rafterPositions,...patch}:{};
  const nextRoof=applyVictorianPShapeRafterEdits(autoRoof,positions);
  if(!nextRoof)
   return 'Keep the rafter on the same connections with at least 48 mm between centres.';
  const onGlazedFacets=members=>members.filter(member=>protectedGroups.has(member.group));
  if(JSON.stringify(onGlazedFacets(roof.framing))!==JSON.stringify(onGlazedFacets(nextRoof.framing)))
   return 'Remove glazing on the affected facet before changing its rafters.';
  setInputs({...inputs,rafterPositions:positions});
 };
 const bays=victorianPGlazingBays(roof);
 const openings=units.flatMap(unit=>{
  const bay=bays.find(item=>item.key===unit.bayKey);
  const opening=victorianPGlazingOpening(bay,unit);
  return opening?[{...unit,...opening,bay}]:[];
 });
 const protectedGroups=new Set(openings.flatMap(({bay})=>[bay.facet.group,bay.layout?.pairedFacet?.group]));
 const review=roof?.valid&&(view!=='design'||showQuotePreview)?buildVictorianPShapeReview({roof,openings,materials,fasciaFinish:inputs.fasciaColour}):null;
 const reviewMaterials=view==='summary'||view==='checklist'||view==='manufacture'||(view==='design'&&showQuotePreview);
 const tiling=(reviewMaterials||view==='tiles')&&roof?.valid?buildVictorianPShapeTiling({roof,openings,productId:inputs.tileProductId,materials}):null;
 const perimeter=reviewMaterials&&tiling?buildVictorianPShapePerimeter({roof,inputs,materials}):null;
 const covering=tiling?buildVictorianPShapeEdgeCovering({roof,tiling,productId:inputs.tileProductId,materials}):null;
 const installation=reviewMaterials&&tiling?buildVictorianPShapeMaterials({roof,review,openings,tiling,perimeter,covering,productId:inputs.tileProductId,materials}):null;
 const timber=reviewMaterials&&review?buildVictorianPShapeTimber({roof,review,materials}):null;
 const sections=reviewMaterials&&review?buildVictorianPShapeSummaryRows({review,tiling,perimeter,covering,installation,timber}):null;
 const manufactureRecord=view==='manufacture'&&savedQuote?.signature===quoteSignature
  ?readActiveDesignRecord('victorian-p'):null;
 const outer=roof?.valid?planEnvelope(roof):null;
 const materialRows=sections?Object.values(sections).flat():[];
 const materialsReady=tiling?.valid&&perimeter?.valid&&covering?.valid&&installation?.valid&&
  materialRows.length>0&&materialRows.every(row=>Number.isFinite(row.cost))&&
  !review.fixedPricing?.error&&!review.ventPricing?.error&&openings.length===units.length;
 const materialSubtotal=materialsReady?materialRows.reduce((sum,row)=>sum+row.cost,0):null;
 const add=unit=>{setNotice('');setUnits(old=>{
  const validKeys=new Set(openings.map(item=>item.bay.key));
  const valid=old.filter(item=>validKeys.has(item.bayKey));
  return valid.some(item=>item.bayKey===unit.bayKey)?valid:[...valid,unit];
 });};
 const remove=key=>setUnits(old=>old.filter(item=>item.bayKey!==key));
 const move=(key,direction)=>{
  const item=openings.find(opening=>opening.bay.key===key);
  if(!item)return;
  const next=moveVictorianPGlazing(item,direction,openings);
  if(next)setUnits(old=>old.map(unit=>unit.bayKey===key?{...unit,offsetMM:next.offsetMM}:unit));
 };
 const field=(key,label,suffix='mm')=><label key={key}>{label} ({suffix})
  <input type="number" min="0" step="any" value={inputs[key]} onChange={event=>update(key,event.target.value)}/>
 </label>;
 const select=(key,label,options)=><label key={key}>{label}
  <select value={inputs[key]} onChange={event=>update(key,event.target.value)}>
   {options.map(([value,text])=><option key={value} value={value}>{text}</option>)}
  </select>
 </label>;
 const pitchInput=(key,label,placeholder)=><input type="number" min="0" max="90" step="any"
  aria-label={label} value={inputs[key]} placeholder={placeholder} onChange={event=>update(key,event.target.value)}/>;
 const description=`${inputs.frontFacetCount}-facet Victorian P-Shape · ${inputs.overallWidthMM} × ${inputs.overallProjectionMM} mm internal · ${inputs.tailWidthMM} × ${inputs.tailProjectionMM} mm ${inputs.tailSide} tail`;
 return <>
 <VictorianPShapeNavigation view={view} printDisabled={!roof?.valid}/>
 <main className="vps-design">
  {view!=='summary'&&(view!=='manufacture'||!roof?.valid)&&<h1>Timberlite Victorian P-Shape</h1>}
  {view!=='design'&&!roof?.valid&&<section className="vps-card" role="status">
   <p>{roof?.errors.join(' ')??'Enter the four internal dimensions to prepare this view.'}</p>
   <Link to="/quote/victorian-p">Open Design/Options</Link>
  </section>}
  {roof?.valid&&view!=='design'&&view!=='summary'&&view!=='manufacture'&&<p>{description}</p>}
  {roof?.valid&&openings.length!==units.length&&<p role="status">One or more draft glazing positions no longer fit the revised set-out. Re-select those units in Design/Options before using this pack.</p>}
  {view==='technical'&&review&&<VictorianPShapeTechnical roof={roof} review={review}
   plan={<VictorianPShapePlan roof={roof} openings={openings} references={review.structure}/>}/>}
  {view==='tiles'&&tiling&&<VictorianPShapeTiles tiling={tiling} covering={covering}/>}
  {view==='quotation'&&review&&<VictorianPShapeQuotation roof={roof} review={review} inputs={inputs} customer={customer}
   plan={<VictorianPShapePlan roof={roof} openings={openings} showPitches/>}/>}
  {view==='summary'&&sections&&<VictorianPShapeSummary review={review} perimeter={perimeter} tiling={tiling}
   covering={covering} installation={installation} timber={timber} sections={sections}
   identity={`${customer?.name??(inputs.selectedCustomerId==='retail'?'Retail':'Customer loading')} · ${inputs.customerReference||'No reference'} · Victorian P-Shape`}
   description={`${description} · ${{open:'Open-ended tail',hip:'Hipped tail',wall:'Tail against a wall'}[inputs.tailEnd]} · ${TILE_PRODUCTS[inputs.tileProductId]?.label} · ${inputs.tileColour}`}>
   <VictorianPShapePrice roof={roof} review={review} materials={materials}
    materialSubtotal={materialSubtotal} postcode={inputs.deliveryPostcode.trim()} customer={customer}
    customerReady={inputs.selectedCustomerId==='retail'||Boolean(customer)}
    savedQuote={savedQuote} savedPrice={savedPrice} inputs={inputs} showCostBreakdown
    onReprice={()=>setUseSavedPrice(false)}
    onOverride={value=>{setInputs(current=>({...current,labourDaysOverride:value}));setUseSavedPrice(false);}}/>
   <p>Plasterboard reference · {Math.ceil(review.netM2/2.88-1e-9)} sheets</p>
   <p><Link to="/quote/victorian-p">Open Design/Options</Link></p>
  </VictorianPShapeSummary>}
  {view==='checklist'&&sections&&<VictorianPShapeIdiotList roof={roof} review={review} inputs={inputs} sections={sections}/>}
  {view==='manufacture'&&review&&<VictorianPShapeManufacture roof={roof} review={review} inputs={inputs} materials={materials} customer={customer}
   record={manufactureRecord?.id===savedQuote?.id?manufactureRecord:null}
   perimeter={perimeter} timber={timber} sections={sections}
   plan={<VictorianPShapePlan roof={roof} openings={openings} references={review.structure}/>}/>}
  {view==='design'&&<>
  <p className="vps-help">Enter the four internal dimensions. The main pitch starts at 25°. Edit either pitch to set the shared height. Clear the edited pitch to return to automatic.</p>
  <section className="vps-card vps-options" aria-label="Design options">
   {showQuotePreview&&<button className="vps-edit-options" type="button" aria-controls="vps-quote-inputs"
    aria-expanded={optionsExpanded} onClick={()=>setOptionsExpanded(open=>!open)}>
    {optionsExpanded?'Close Edit ▴':'Edit ▾'}
   </button>}
   <div id="vps-quote-inputs" hidden={!optionsExpanded}>
   <h2><select className="vps-title-select" aria-label="Design/Options Victorian front facet count"
    value={inputs.frontFacetCount} onChange={event=>update('frontFacetCount',Number(event.target.value))}>
    <option value={3}>Design/Options · 3 facets</option>
    <option value={5}>Design/Options · 5 facets</option>
   </select></h2>
   <div className="vps-fields">
    {dimensionFields.map(([key,label])=>field(key,label))}
    <fieldset className="vps-pitches">
     <legend>Main / lean-to pitch (°)</legend>
     <div>
      {pitchInput('pitchDeg','Main pitch (degrees)',roof?.valid?roof.mainPitchDeg.toFixed(1):'25 auto')}
      {pitchInput('tailPitchOverrideDeg','Lean-to pitch (degrees)',roof?.valid?roof.tailPitchDeg.toFixed(1):'Auto')}
     </div>
    </fieldset>
   </div>
   <div className="vps-fields">
    {field('maxFinishedHeightMM','Max finished height')}
    {select('soffitMode','Soffit depth',[['automatic','Automatic — 150 mm main side'],['none','No soffit'],['custom','Custom main depth']])}
    {select('fasciaColour','Fascia / soffit colour',['White','Rosewood','Black','Anthracite','Light Oak','Cream','Foiled (unspecified)'].map(colour=>[colour,colour]))}
    {select('gutterProfile','Gutter style',[['square','Square'],['ogee','Ogee'],['round','Round']])}
    {select('gutterColour','Gutter colour',['White','Black','Anthracite','Brown'].map(colour=>[colour,colour]))}
   </div>
   {inputs.soffitMode==='custom'&&<div className="vps-fields">{field('soffitMM','Main soffit depth')}</div>}
   <div className="vps-fields vps-pair">
    {select('tileProductId','Tile system',Object.values(TILE_PRODUCTS).map(tile=>[tile.id,tile.label]))}
    {select('tileColour','Tile colour',tileColoursFor(inputs.tileProductId,inputs.tileColour).map(colour=>[colour,colour]))}
   </div>
   <RoofOptionsPanel title="Orientation"><div className="vps-fields">
    {select('tailSide','Lean-to tail',[['right','Right'],['left','Left']])}
    {select('tailEnd','Tail end',[['open','Open end'],['wall','Against a wall'],['hip','Hipped end']])}
    {inputs.tailEnd==='open'&&field('tailEndOverhangMM','Tail end overhang')}
    {inputs.tailEnd==='hip'&&<label>Tail side pitch (°)
     <input type="number" min="0" max="90" step="any" value={inputs.tailHipPitchOverrideDeg??''}
      placeholder="Auto" onChange={event=>update('tailHipPitchOverrideDeg',event.target.value)}/>
     {roof.valid&&<small>Hip position: {Math.round(roof.tailHipRunMM)} mm in from tail end · {roof.tailHipPitchDeg.toFixed(1)}°</small>}
    </label>}
   </div></RoofOptionsPanel>
  <RoofOptionsPanel title="Glazing Options">
   {roof?.valid?<>
   {notice&&<p role="status">{notice}</p>}
   <div className="vps-pickers">
    <GlazingPicker kind="fixed" roof={roof} bays={bays} openings={openings} onAdd={add} onRemove={remove}/>
    <GlazingPicker kind="vent" roof={roof} bays={bays} openings={openings} onAdd={add} onRemove={remove}/>
   </div>
   </>:<p className="vps-help">Enter the four internal dimensions to choose glazing bays.</p>}
  </RoofOptionsPanel>
  <div className="vps-fields vps-contact">
   <label>Customer<CustomerPicker customers={customers} value={inputs.selectedCustomerId}
    onChange={event=>update('selectedCustomerId',event.target.value)}/></label>
   <label>Customer reference<input value={inputs.customerReference} placeholder="e.g. Smith"
    onChange={event=>update('customerReference',event.target.value)}/></label>
   <label>Delivery postcode<input value={inputs.deliveryPostcode}
    onChange={event=>update('deliveryPostcode',event.target.value)}/></label>
  </div>
  </div>
  <div className="vps-fields vps-contact vps-actions">
   <button type="button" disabled={!roof?.valid} onClick={()=>{
    setShowQuotePreview(true);
    setUseSavedPrice(false);
    setOptionsExpanded(false);
   }}>Quote</button>
   <div className="vps-save-slot" ref={setSaveButtonSlot}>
    {(!showQuotePreview||!review)&&<button type="button" disabled title="Run Quote to calculate the price.">
     {savedQuote?.id?'Update Quote':'Save Quote'}
    </button>}
   </div>
   <button className="vps-reset-button" type="button" onClick={reset}>Reset</button>
  </div>
  </section>
  {roof?.valid&&<VictorianPShapeEditors
   key={JSON.stringify([inputs.frontFacetCount,inputs.overallWidthMM,inputs.overallProjectionMM,inputs.tailWidthMM,inputs.tailSide])}
   roof={roof} onFacetChange={applyFacetGeometry} onRafterChange={applyRafterPositions} isFacetLocked={facet=>protectedGroups.has(facet.group)}/>}
  {!roof?<p className="vps-help">Enter all four internal dimensions in millimetres.</p>:<section className="vps-card">
   <h2>Plan preview</h2>
   {roof.valid?<>
    <VictorianPShapePlan roof={roof} openings={openings} onMove={move} showPitches/>
    <p><strong>Internal Width</strong> — {mm(roof.widthMM)} mm{outer&&<> · <strong>External Width</strong> — {mm(outer.width)} mm</>}<br/>
     <strong>Internal Projection</strong> — {mm(roof.projectionMM)} mm{outer&&<> · <strong>External Projection</strong> — {mm(outer.projection)} mm</>}<br/>
     <strong>Finished Height</strong> — {mm(roof.finishedHeightMM)} mm<br/>
     <strong>Tile</strong> — {TILE_PRODUCTS[inputs.tileProductId]?.label} · {inputs.tileColour}<br/>
     <strong>Fascia/Soffit colour</strong> — {inputs.fasciaColour}<br/>
     <strong>Lean-to soffit</strong> — {Math.round(roof.alignedEaves?.tail.soffit??0)} mm · <strong>Victorian soffit</strong> — {Math.round(roof.alignedEaves?.main.soffit??0)} mm<br/>
     {roof.alignedEaves?.tailSoffitCapped&&<span role="status">Lean-to soffit capped at 200 mm. The main roof soffit was reduced to align the eaves.<br/></span>}
     <strong>Gutter</strong> — {inputs.gutterProfile} / {inputs.gutterColour}
    </p>
   </>:<p role="status">{roof.errors.join(' ')}</p>}
  </section>}
  {showQuotePreview&&review&&<VictorianPShapePrice roof={roof} review={review} materials={materials}
   materialSubtotal={materialSubtotal} postcode={inputs.deliveryPostcode.trim()} customer={customer}
   customerReady={inputs.selectedCustomerId==='retail'||Boolean(customer)}
   inputs={inputs} units={units} savedQuote={savedQuote} savedPrice={savedPrice}
   quoteSignature={quoteSignature} onSaved={rememberQuote} saveButtonSlot={saveButtonSlot}/>}
  </>}
  <style>{`
   .vps-design{max-width:1080px;margin:auto;padding:20px;font-family:Inter,system-ui,sans-serif;color:#172334}
   .vps-card{padding:16px;margin-top:16px;border:1px solid #dbe2eb;border-radius:10px;background:white}
   .vps-card h2{font-size:18px;margin:0 0 12px}
   .vps-pickers{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,320px),1fr));gap:12px}
   .vps-picker{min-width:0;margin:0;border:1px solid #dbe2eb;border-radius:8px;padding:12px}
   .vps-picker label,.vps-picker select{display:block;margin-bottom:8px}
   .vps-arrow{display:block;width:100%;height:100%;border:1px solid #0284c7;border-radius:5px;background:#0284c7;color:white;padding:0}
   .vps-arrow:disabled{opacity:.45}
   .vps-print-control{padding:7px 12px;border:1px solid #b8c6d5;border-radius:6px;background:white;color:#172334}
   .vps-table-wrap{overflow:auto}
   .vps-table-wrap table{width:100%;border-collapse:collapse;font-size:13px}
   .vps-table-wrap th,.vps-table-wrap td{padding:7px;border-bottom:1px solid #dbe2eb;text-align:left}
   .vps-manufacture .p-manufacture-front{width:194mm;max-width:100%;margin:0 auto}
   .vps-wallplate-sheet .p-book-ring-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px}
   .vps-wallplate-sheet figure{margin:0;break-inside:avoid}
   .vps-workshop-profile{padding:10px 0 14px;border-bottom:1px solid #dbe2eb}
   @media print{
    .vps-manufacture .p-manufacture-front{break-after:page}
    .vps-workshop-sheet{break-before:page}
    .vps-manufacture .mpp-page + .vps-wallplate-sheet{break-before:auto}
    .vps-manufacture .p-manufacture-front{width:194mm;max-width:100%;margin:0 auto}
   .vps-wallplate-sheet .p-book-ring-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px}
   .vps-wallplate-sheet figure{margin:0;break-inside:avoid}
   .vps-workshop-profile{break-inside:avoid}
    .vps-print-control{display:none}
    .vps-design .vps-card{border:0;margin:0;padding:0}
    .vps-design thead{display:table-header-group}
    .vps-design,.vps-manufacture{padding:0;border:0;margin:0;max-width:none}
    .vps-table-wrap{overflow:visible}
    .vps-table-wrap tr{break-inside:avoid}
    .vps-manufacture svg{max-height:150mm}
   }
   .vps-summary h1{font-size:22px;margin:0 0 10px}
   .vps-quantity-checks{margin-top:16px}
   @media print{.vps-quantity-checks{display:none}}
   .vps-help{font-size:13px}
   .vps-options{padding:12px}
   .vps-edit-options{width:100%;margin-bottom:10px;border:0;border-radius:6px;padding:8px;color:white;background:#0f766e;font-weight:600}
   .vps-title-select{font:inherit;color:inherit;max-width:100%;padding:4px;border:0;background:white}
   .vps-fields{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:10px;align-items:end;margin-bottom:12px}
   .vps-pair{grid-template-columns:repeat(2,minmax(0,1fr))}
   .vps-contact{grid-template-columns:repeat(3,minmax(0,1fr));margin-top:12px}
   .vps-actions{grid-template-columns:repeat(3,minmax(0,1fr));margin-bottom:0}
   .vps-fields label{display:grid;min-width:0;gap:4px;font-size:13px}
   .vps-fields input,.vps-fields select{width:100%;min-width:0;box-sizing:border-box;padding:7px;border:1px solid #c9d2df;border-radius:6px;background:white}
   .vps-pitches{min-width:0;border:0;margin:0;padding:0;font-size:13px}
   .vps-pitches legend{padding:0;margin-bottom:4px}
   .vps-pitches div{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:5px}
   .vps-actions a,.vps-actions button{border:0;border-radius:6px;padding:8px;text-align:center;color:white;font-weight:600;text-decoration:none;background:#0284c7}
   .vps-actions .vps-reset-button{background:#64748b}
   .vps-save-slot button{width:100%;background:#059669}
   .vps-actions button:disabled{opacity:.5}
   @media(max-width:800px){.vps-fields{grid-template-columns:repeat(2,minmax(0,1fr))}}
   @media(max-width:420px){.vps-contact:not(.vps-actions){grid-template-columns:1fr}}
  `}</style>
 </main></>;
}
