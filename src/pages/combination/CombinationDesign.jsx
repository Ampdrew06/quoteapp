import {FacetedVentPicker} from '../../components/FacetedGlazingControls';
import {moveFacetedGlass,moveFacetedVent,placeFacetedGlass,placeFacetedVent} from '../../lib/geometry/facetedGlazingPlacement';
import {FacetedGlassArrows,facetDirection} from '../../components/FacetedGlazingControls';
import RoofOptionsPanel from '../../components/RoofOptionsPanel';
import GlassBayMarker from '../../components/GlassBayMarker';
import {fixedGlassOptions} from '../../lib/fixedGlazingOptions';
import {canSaveTradeRoof,ownsTradeQuote,readTradeRoofDraft} from '../../lib/myQuotes';
import RoofVentOptions from '../../components/RoofVentOptions';
import {roofVentLabel} from '../../lib/Calculations/roofVentPricing';
import {combinationVentFacets,combinationVentLabels} from '../../lib/geometry/combinationVentFacets';
import CustomerPicker from '../../components/CustomerPicker';
import FrameThicknessEditor from '../../components/FrameThicknessEditor';
import CombinationFacetGeometryEditor from './CombinationFacetGeometryEditor';
import GablePricingPanel from '../gable/GablePricingPanel';
import {buildCombinationQuotation,buildCombinationQuoteRecord} from '../../lib/Calculations/combinationQuotation';
import {getCurrentCustomer,getCustomers} from '../../lib/customers';
import {getLabourPricingConfig,getDeliveryPricingConfig,getMarkupPricingConfig} from '../../lib/pricing';
import {clearActiveDesignRecord,readActiveDesignRecord} from '../../lib/activeDesignRecord';
import {combinationDesignDefaults as defaults,normalizeCombinationInputs} from '../../lib/geometry/combinationDesignInputs';
import {tileColoursFor} from '../../lib/tileColours';
import CombinationNavigation from './CombinationNavigation';
import CombinationRafterEditor from './CombinationRafterEditor';
import React,{useState,useEffect} from 'react';
import {NavLink,useLocation,useNavigate} from 'react-router-dom';
import {isAdminUser,isTradeUser} from '../../lib/userRole';
import {getMaterials} from '../../lib/materials';
import {buildCombinationGeometry} from '../../lib/geometry/combinationGeometry';
export const COMBINATION_DRAFT_KEY='combinationGeometryDraft';

const box={background:'#fff',border:'1px solid #e5e7eb',borderRadius:12,padding:12,marginTop:16};
const control={display:'block',width:'100%',height:34,boxSizing:'border-box',padding:'5px 8px',fontSize:13,border:'1px solid #d1d5db',borderRadius:8,background:'white'};
const mm=n=>Number(n.toFixed(1));
export function CombinationPlan({geometry:g,onMoveVent,separateOutlineStrokes=false,onSelectGlassBay,selectedGlassBay,pickerId="glass",pickerBays,onMoveFixedGlazing,canMoveFixedGlazing}){
 const w=g.widthMM,p=g.projectionMM,s=Math.min(660/g.externalWidthMM,420/g.externalProjectionMM),x=a=>130+a*s,y=a=>80+a*s;
 const coords=points=>points.map(a=>`${x(a.xMM)},${y(a.yMM)}`).join(' ');
 const left=Math.min(...g.externalOutline.map(a=>a.xMM)),right=Math.max(...g.externalOutline.map(a=>a.xMM));
 const outline=(points,stroke,width,fill)=>separateOutlineStrokes
  ? <g><polygon points={coords(points)} fill={fill}/>{points.map((a,i)=>{
      const b=points[(i+1)%points.length];
      return <line key={i} x1={x(a.xMM)} y1={y(a.yMM)} x2={x(b.xMM)} y2={y(b.yMM)} stroke={stroke} strokeWidth={width}/>;
    })}</g>
  : <polygon points={coords(points)} fill={fill} stroke={stroke} strokeWidth={width}/>;
 const arrowId=onSelectGlassBay?`combination-${pickerId}-picker-arrow`:'combination-arrow';
 const dim=(x1,y1,x2,y2,label,vertical=false)=><g stroke="#334155" strokeWidth="1"><line x1={x1} y1={y1} x2={x2} y2={y2} markerStart={`url(#${arrowId})`} markerEnd={`url(#${arrowId})`}/><text stroke="none" fill="#0f172a" fontSize="12" textAnchor="middle" transform={vertical?`translate(${x1-8},${(y1+y2)/2}) rotate(-90)`:undefined} x={vertical?0:(x1+x2)/2} y={vertical?0:y1-7}>{label}</text></g>;
 return <><svg viewBox="0 0 940 600" role={(onSelectGlassBay||onMoveVent||onMoveFixedGlazing)?"group":"img"} aria-label="Half Edwardian and Victorian roof plan with internal and external dimensions" style={{width:'100%',display:'block',maxHeight:650,border:'1px solid #f1f5f9',borderRadius:8,fontFamily:'Inter,system-ui,Arial'}}><defs><marker id={arrowId} viewBox="0 0 10 10" refX="5" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M 9 1 L 1 5 L 9 9" fill="none" stroke="#334155"/></marker></defs>
 {outline(g.externalOutline,"#94a3b8",1,"#f8fafc")}{outline(g.internalOutline,"#111827",2,"none")}
 <line x1={x(g.ridge.xMM)} y1={y(0)} x2={x(g.ridge.xMM)} y2={y(g.ridge.yMM)} stroke="#64748b" strokeDasharray="5 4"/>
 {(g.trusses||[]).map(t=><g key={t.id}><line x1={x(t.start.xMM)} y1={y(t.start.yMM)} x2={x(t.end.xMM)} y2={y(t.end.yMM)} stroke={g.vents?.rearLocked.some(p=>Math.abs(p-t.positionMM)<0.01)?'#0f766e':'#2563eb'} strokeWidth="1.5"/><text x={x(w)+12} y={y(t.positionMM)+4} fill="#111827" fontSize="12">{mm(t.positionMM)}</text></g>)}
 {(g.rafters||[]).map(r=><g key={r.id}><line x1={x(r.start.xMM)} y1={y(r.start.yMM)} x2={x(r.end.xMM)} y2={y(r.end.yMM)} stroke={g.vents?.lockedByFacet[r.facetId]?.some(p=>Math.abs(p-r.positionMM)<0.01)?'#0f766e':'#2563eb'} strokeWidth="1.5"/></g>)}
 {g.hips.map((h,i)=><line key={i} x1={x(h.start.xMM)} y1={y(h.start.yMM)} x2={x(h.end.xMM)} y2={y(h.end.yMM)} stroke="#111827" strokeWidth="2"/>)}
 {g.facets.map((f,i)=>{const a=f.start,b=f.end,l=f.internalLengthMM,nx=-(b.yMM-a.yMM)/l,ny=(b.xMM-a.xMM)/l;return <text key={f.id} x={x((a.xMM+b.xMM)/2)-nx*22} y={y((a.yMM+b.yMM)/2)-ny*22} textAnchor="middle" fontSize="12" fill="#111827">F{i+1} · {mm(l)}</text>;})}
 {g.hips.map((h,i)=><text key={i} x={x(h.end.xMM)+(h.end.xMM<w/2?-30:30)} y={y(h.end.yMM)+20} fontSize="11" textAnchor="middle" fill="#475569">{mm(g.cornerAnglesDeg[i])}°</text>)}
 {g.fixedGlazing?.openings.map(unit=><g key={unit.bayNumber}><polygon aria-label={`Fixed glazing in bay B${unit.bayNumber}`}
  points={coords(unit.corners)} fill="#bfdbfe" fillOpacity="0.75" stroke="#2563eb"/>
  {onMoveFixedGlazing&&<FacetedGlassArrows geometry={g} unit={unit} x={x} y={y}
   onMove={onMoveFixedGlazing} canMove={canMoveFixedGlazing}/>}
 </g>)}
 {g.vents?.openings?.map(vent=>{
  const label=`${vent.label} roof vent · ${roofVentLabel(vent.option)}`;
  const [a,b]=vent.corners;
  const size=Math.min(27,vent.option.widthMM*s*0.4);
  return <g key={vent.id} aria-label={label}>
   <title>{label}</title>
   <polygon points={coords(vent.corners)} fill="#dbeafe" stroke="#111827" strokeWidth="2"/>
   <polyline points={coords([a,vent.hinge,b])} fill="none" stroke="#111827"/>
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
 {dim(x(0),45,x(w),45,`${mm(w)} int`)}{dim(x(left),555,x(right),555,`${mm(g.externalWidthMM)} ext`)}
 {dim(x(right)+65,y(0),x(right)+65,y(p),`${mm(p)} int`,true)}{dim(x(left)-65,y(0),x(left)-65,y(g.externalProjectionMM),`${mm(g.externalProjectionMM)} ext`,true)}
 <text x={x(g.ridge.xMM)} y={y(g.ridge.yMM)+35} textAnchor="middle" fontSize="17" fontWeight="bold" fill="#111827">{mm(g.pitchDeg)}°</text>{onSelectGlassBay&&(pickerBays??g.fixedGlazing?.candidates)?.map(bay=><GlassBayMarker key={bay.bayNumber}
  x={x(bay.point.xMM)} y={y(bay.point.yMM)} number={bay.bayNumber}
  selected={bay.bayNumber===selectedGlassBay} onSelect={onSelectGlassBay}/>)}
 </svg>
 {g.vents?.unplaced.length>0&&<p role="status">Vent positions to confirm. No opening fits the current framing on {g.vents.unplaced.map(item=>`${item.label} (${item.count})`).join(', ')}.</p>}
 </>;
}
export default function CombinationDesign(){
 const location=useLocation(),navigate=useNavigate();
 const admin=isAdminUser(),tradeCustomer=isTradeUser()?getCurrentCustomer():null;
 const [inputs,setInputs]=useState(()=>{
  if(tradeCustomer)return normalizeCombinationInputs({...defaults,...(!location.state?.fresh?readTradeRoofDraft('combination',COMBINATION_DRAFT_KEY,tradeCustomer):{}),selectedCustomerId:tradeCustomer.id});
  if(location.state?.fresh)return {...defaults};try{return normalizeCombinationInputs(JSON.parse(localStorage.getItem(COMBINATION_DRAFT_KEY)||'{}'));}catch{return {...defaults};}});
 const [materials,setMaterials]=useState(getMaterials),[customers,setCustomers]=useState([]),[expanded,setExpanded]=useState(false),[ventFacet,setVentFacet]=useState('');
 const [glassBay,setGlassBay]=useState('');
 const [glassKey,setGlassKey]=useState('glazing_fixed_ambi_neutral_12');
 useEffect(()=>{let alive=true;if(!admin)return;const load=async()=>{const rows=await getCustomers();if(alive)setCustomers(Array.isArray(rows)?rows:[]);};load();window.addEventListener('quoteapp_customers_updated',load);return()=>{alive=false;window.removeEventListener('quoteapp_customers_updated',load);};},[admin]);
 useEffect(()=>{if(location.state?.fresh)navigate(location.pathname,{replace:true,state:{...location.state,fresh:false}});},[location.pathname,location.state,navigate]);
 useEffect(()=>{if(admin||tradeCustomer)localStorage.setItem(COMBINATION_DRAFT_KEY,JSON.stringify({...inputs,tradeDraftOwner:tradeCustomer?.id}));},[inputs,admin,tradeCustomer?.id]);
 useEffect(()=>{const refresh=()=>setMaterials(getMaterials());window.addEventListener('materials_updated',refresh);return()=>window.removeEventListener('materials_updated',refresh);},[]);
 if(!admin&&!tradeCustomer?.id)return <main style={{padding:20}}><NavLink to="/quote">Home</NavLink><p>Sign in to a trade account to open this roof.</p></main>;
 const g=buildCombinationGeometry({inputs,materials}),update=(key,value)=>setInputs(old=>({...old,[key]:value,...(['widthMM','projMM','leftSide','rightSide'].includes(key)?{combinationFacetGeometry:undefined}:{}),...(['leftSide','rightSide'].includes(key)&&old.tileProductId==='tapcoSlate'&&value===old[key==='leftSide'?'rightSide':'leftSide']?{tileProductId:'liteSlate',tileColour:tileColoursFor('liteSlate')[0]}:{}),...(key==='fasciaColour'?{plasticsColour:value==='White'?'white':'foiled'}:{}),...(key==='tileProductId'?{tileColour:tileColoursFor(value)[0]}:{}),...(key==='selectedCustomerId'?{customerName:customers.find(c=>c.id===value)?.name||'Retail'}:{}),...(['widthMM','projMM','pitchDeg','soffitMM','maxFinishedHeightMM','leftSide','rightSide'].includes(key)?{combinationRafterPositionsMM:undefined,combinationRafterConnections:undefined,combinationRearTrussPositionsMM:undefined,combinationSpacingOverride:undefined}:{})}));
 const facets=g.valid?combinationVentFacets(g):[];
 const selections=inputs.combinationVentQuantities??{};
 const ventKeys=[...new Set([...facets.map(f=>f.key),...Object.keys(selections)])];
 const activeVentFacet=ventKeys.includes(ventFacet)?ventFacet:'';
 const ventSelection=selections[activeVentFacet]??{};
 const rebuild=next=>buildCombinationGeometry({inputs:next,materials});
 const glazingContext=(next,built)=>({inputs:next,geometry:built,rebuild,prefix:'combination',ventFacets:built.valid?combinationVentFacets(built):[]});
 const currentGlazing=glazingContext(inputs,g);
 const commitGlazing=apply=>setInputs(old=>{
  const built=rebuild(old);
  if(!built.valid)return old;
  const changes=apply(glazingContext(old,built));
  return changes?{...old,...changes}:old;
 });
 const planControls={
  onMoveFixedGlazing:(unit,direction)=>commitGlazing(context=>moveFacetedGlass(context,unit,direction)),
  canMoveFixedGlazing:(unit,direction)=>Boolean(moveFacetedGlass(currentGlazing,unit,direction)),
 };
 const moveVent=(id,centre)=>commitGlazing(context=>moveFacetedVent(context,id,centre));
 const patch=value=>setInputs(old=>({...old,...value})),customer=tradeCustomer??customers.find(c=>c.id===inputs.selectedCustomerId)??null;
 const q=inputs.quoteDisplayed?buildCombinationQuotation({inputs,materials,customer,labourConfig:getLabourPricingConfig(),deliveryConfig:getDeliveryPricingConfig(),markupConfig:getMarkupPricingConfig()}):null;
 const glass=g.fixedGlazing;
 const glassBays=glass?.bays.filter(item=>placeFacetedGlass(currentGlazing,item,glassKey))??[];
 const bay=glassBays.find(item=>String(item.bayNumber)===glassBay);
 const units=Array.isArray(inputs.combinationFixedGlazing)?inputs.combinationFixedGlazing:[];
 const restricted=inputs.sideSoffitMode==='specified';
 const soffitChoice=inputs.sideSoffitMode==='none'?'none':
  restricted||inputs.soffitMode==='specified'||Number(inputs.soffitMM??150)!==150?'custom':'automatic';
 const reset=()=>{setVentFacet('');setGlassBay('');setGlassKey('glazing_fixed_ambi_neutral_12');const record=readActiveDesignRecord('combination');if(record&&(admin||ownsTradeQuote(record,tradeCustomer)))setInputs(normalizeCombinationInputs(record.inputs_json));else{clearActiveDesignRecord();setInputs({...defaults,...(tradeCustomer?{selectedCustomerId:tradeCustomer.id}:{})});}setExpanded(false);};
 const numberField=(label,key,placeholder)=><label key={key}>{label}<input aria-label={label} type="number" min="0" step="any" style={control} value={inputs[key]} placeholder={placeholder} onChange={e=>update(key,e.target.value)}/></label>;
 const textField=(label,key,placeholder)=><label key={key}>{label}<input aria-label={label} style={control} value={inputs[key]} placeholder={placeholder} onChange={e=>update(key,e.target.value)}/></label>;
 const selectField=(label,key,options)=><label key={key}>{label}<select aria-label={label} style={control} value={inputs[key]} onChange={e=>update(key,e.target.value)}>{options.map(([value,text])=><option key={value} value={value}>{text}</option>)}</select></label>;
 return <><CombinationNavigation/>
 <main className="combination-design" style={{maxWidth:1100,margin:'0 auto',padding:16,fontFamily:'Inter,system-ui,Arial'}}><h1 style={{fontSize:24,fontWeight:700,margin:'12px 0 8px'}}>Timberlite Edwardian / Victorian</h1><p style={{color:'#555',marginTop:0,marginBottom:14}}>Enter your sizes and options below. We’ll show a plan preview and your price. Frame thickness is defaulted to 70mm, please confirm this when ordering.</p>
 <section className="gd-card" aria-label="Roof dimensions">{inputs.quoteDisplayed&&g.valid&&<button id="combination-edit-toggle" type="button" style={{width:'100%',background:'#0f766e',border:'1px solid #0f766e',borderRadius:10,color:'#fff',padding:'10px 14px',fontWeight:600,cursor:'pointer',marginBottom:expanded?14:0}} aria-expanded={expanded} aria-controls="combination-input-fields" onClick={()=>setExpanded(v=>!v)}>Edit {expanded?'▴':'▾'}</button>}<div id="combination-input-fields" hidden={inputs.quoteDisplayed&&g.valid&&!expanded}>
 <div className="gd-grid">
 {numberField('Width (internal, mm)','widthMM','e.g. 4000')}{numberField('Projection (internal, mm)','projMM','e.g. 3000')}
 {selectField('Tile system','tileProductId',[['britmetShingle','Britmet'],['liteSlate','LiteSlate'],...(inputs.leftSide!==inputs.rightSide?[['tapcoSlate','Tapco']]:[])])}
 {selectField('Tile colour','tileColour',(tileColoursFor(inputs.tileProductId,inputs.tileColour)).map(v=>[v,v]))}
 {selectField('Fascia / Soffit colour','fasciaColour',['White','Rosewood','Black','Anthracite','Light Oak','Cream','Foiled (unspecified)'].map(v=>[v,v]))}
 <div><label>Soffit<select style={control} value={soffitChoice} onChange={event=>{
  const mode=event.target.value;
  patch({sideSoffitMode:mode==='none'?'none':'automatic',soffitMode:mode==='custom'?'specified':'standard',
   soffitMM:mode==='none'?0:mode==='custom'&&soffitChoice!=='none'?inputs.soffitMM??150:150});
 }}>
  <option value="automatic">150 - Automatic</option><option value="none">No Soffit</option><option value="custom">Custom</option>
 </select></label>
 {soffitChoice==='custom'&&<>
  <label>Custom soffit measured at<select style={control} value={restricted?'side':'front'} onChange={event=>{
   const side=event.target.value==='side';
   patch({sideSoffitMode:side?'specified':'automatic',soffitMode:'specified',
    ...(side?{specifiedSideSoffitMM:inputs.specifiedSideSoffitMM||inputs.soffitMM||150}:{})});
  }}><option value="front">Front</option><option value="side">Side limit</option></select></label>
  {restricted?numberField('Required side soffit (mm)','specifiedSideSoffitMM'):numberField('Custom front soffit (mm)','soffitMM')}
 </>}
 </div>
 {selectField('Gutter profile','gutterProfile',[['square','Square'],['ogee','Ogee'],['round','Round']])}
 {selectField('Gutter colour','gutterColour',['Black','White','Anthracite','Brown'].map(v=>[v,v]))}
 {numberField('Pitch (degrees)','pitchDeg')}{numberField('Max Finished Height (mm)','maxFinishedHeightMM','Optional')}
 <div className="combination-full"><RoofOptionsPanel title="Orientation"><div className="combination-side-grid">{[['leftSide','Left Side'],['rightSide','Right Side']].map(([key,label])=>selectField(label,key,[['edwardian','Edwardian — square corner (90°)'],['victorian','Victorian — faceted corner (135°)']]))}</div></RoofOptionsPanel></div>
 <div className="combination-full"><RoofOptionsPanel title="Glazing Options"><div className="combination-side-grid">
 <fieldset style={{minWidth:0,margin:'14px 0 0',border:'1px solid #d1d5db',borderRadius:8,padding:12}}>
  <legend>Fixed glazing</legend>
  {!!glassBays.length&&<CombinationPlan geometry={g} pickerBays={glassBays} selectedGlassBay={bay?.bayNumber} onSelectGlassBay={number=>setGlassBay(String(number))}/>}
  <label>Bay<select style={control} value={bay?glassBay:''} onChange={event=>setGlassBay(event.target.value)}>
   <option value="">{!g.valid?'Enter roof dimensions':glassBays.length?'Select a bay':'No suitable bay'}</option>
   {facets.filter(f=>glassBays.some(c=>c.facetId===f.id)).map(f=><optgroup key={f.id} label={f.label}>
    {glassBays.filter(item=>item.facetId===f.id).map(item=><option key={item.bayNumber} value={item.bayNumber}>B{item.bayNumber}</option>)}
   </optgroup>)}
  </select></label>
  <label>Glass specification<select style={control} value={glassKey} onChange={event=>setGlassKey(event.target.value)}>
   {fixedGlassOptions.map(item=><option key={item.key} value={item.key}>600 mm · {item.label}</option>)}
  </select></label>
  <button type="button" disabled={!bay} onClick={()=>{
   commitGlazing(context=>placeFacetedGlass(context,bay,glassKey));
   setGlassBay('');
  }}>Add unit</button>
  {units.map((unit,index)=>{
   const opening=glass?.openings.find(item=>item.facetId===unit.facetId&&Math.abs(item.centreMM-unit.centreMM)<0.01);
   return <p key={index}>{opening?`B${opening.bayNumber} · ${opening.finish}`:`Unit ${index+1}`}{' '}
    <button type="button" onClick={()=>update('combinationFixedGlazing',units.filter((_,i)=>i!==index))}>Remove unit</button></p>;
  })}
  {!!glass?.errors.length&&<p role="alert">{glass.errors.join(' ')}</p>}
 </fieldset>
 <fieldset style={{margin:'14px 0 0',minWidth:0,border:'1px solid #d1d5db',borderRadius:8,padding:12,background:'#fff'}}>
  <legend>Roof vents</legend>
  <FacetedVentPicker Plan={CombinationPlan} context={currentGlazing} inputStyle={control}
   onPlace={(bay,code)=>commitGlazing(context=>placeFacetedVent(context,bay,code))}/>
  <details><summary>Vent settings and removal</summary>
  <label style={{display:'block',maxWidth:280}}>Facet
   <select value={activeVentFacet} onChange={e=>setVentFacet(e.target.value)} style={control}>
    <option value="">{g.valid?'Select a facet':'Enter the roof dimensions to select a facet'}</option>
    {ventKeys.map(id=><option key={id} value={id}>{combinationVentLabels[id]??id}</option>)}
   </select>
  </label>
  {activeVentFacet&&<div style={{marginTop:10}}>
   <RoofVentOptions key={activeVentFacet} legend={combinationVentLabels[activeVentFacet]}
    quantities={ventSelection} pricing={{count:Object.values(ventSelection).reduce((sum,n)=>sum+Number(n),0)}} showPrice={false}
    allowAdd={facets.some(f=>f.key===activeVentFacet)} inputStyle={control}
    buttonStyle={{padding:'8px 14px',border:'1px solid #0284c7',borderRadius:8,background:'#0284c7',color:'#fff',fontWeight:600}}
    onChange={quantities=>setInputs(old=>{
     const next={...old.combinationVentQuantities};
     if(Object.keys(quantities).length)next[activeVentFacet]=quantities;
     else delete next[activeVentFacet];
     return {...old,combinationVentQuantities:next};
    })}/>
  </div>}
  </details>
 </fieldset></div></RoofOptionsPanel></div>
 <div className="combination-full combination-side-grid"> {textField('Delivery postcode (required)','deliveryPostcode','')}{textField('Customer Reference','customerReference','e.g. SMITH')}</div>
 </div>
 {admin&&<div style={{marginTop:12}}><label>Customer <CustomerPicker customers={customers} value={inputs.selectedCustomerId} onChange={e=>update('selectedCustomerId',e.target.value)} style={{marginLeft:10}}/></label></div>}
 </div><GablePricingPanel family="combination" inputs={inputs} materials={materials} customers={admin?customers:[tradeCustomer]} canSaveQuote={admin?undefined:canSaveTradeRoof} onChange={patch} compact actionsOnly showQuote={inputs.quoteDisplayed} quotationBuilder={buildCombinationQuotation} recordBuilder={buildCombinationQuoteRecord} onSaved={()=>patch({quoteDisplayed:true})} onQuote={()=>{patch({quoteDisplayed:true});setExpanded(false);}} onReset={reset}/>
 <style>{`.combination-design{font-size:14px}.combination-design .gd-card{background:#fff;border:1px solid #e5e7eb;border-radius:12px;padding:12px}.combination-design .gd-grid{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:10px}.combination-design .gd-grid label{min-width:0}.combination-full{grid-column:1/-1}.combination-side-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}.combination-design .gd-actions{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px;margin-top:14px}.combination-design .gd-actions button{padding:10px 14px;border-radius:10px;border:1px solid #0ea5e9;background:#0284c7;color:#fff;font-weight:600;width:100%;cursor:pointer}.combination-design .gd-actions button:disabled{opacity:.5;cursor:default}.combination-design .gd-actions button:nth-child(2){background:#10b981;border-color:#10b981}.combination-design .gd-actions button:nth-child(3){background:#64748b;border-color:#64748b}@media(max-width:800px){.combination-design .gd-grid{grid-template-columns:repeat(2,minmax(0,1fr))}}@media(max-width:450px){.combination-side-grid{grid-template-columns:1fr}}`}</style></section>
 {admin&&<><FrameThicknessEditor admin value={inputs.frameThicknessMM??70} onApply={value=>patch({frameThicknessMM:value})}/>
 <CombinationFacetGeometryEditor key={`${inputs.widthMM}/${inputs.projMM}/${inputs.leftSide}/${inputs.rightSide}`} inputs={inputs} geometry={g} materials={materials} onChange={patch}/>
 <CombinationRafterEditor inputs={inputs} geometry={g} materials={materials} onChange={patch=>setInputs(old=>({...old,...patch}))}/>
 </>}
 {admin&&g.rafterWarnings?.map(w=><p key={w} role="status" style={{color:'#92400e'}}>{w}</p>)}
 {g.valid?<section style={box}><h2 style={{fontSize:18,fontWeight:600,margin:'0 0 8px'}}>Plan preview</h2>{g.appliedFacetGeometry?.requiresManufactureReview&&<p role="status" style={{fontWeight:700}}>Survey-adjusted design: materials and price use the applied lengths, angles, pitches and aligned eaves. Manufacture cut release remains pending connection review.</p>}<CombinationPlan geometry={g} onMoveVent={moveVent} {...planControls}/><div style={{color:'#555',lineHeight:1.45,marginTop:8}}><p style={{margin:0}}><strong>Internal width:</strong> {mm(g.widthMM)} mm · <strong>External width:</strong> {mm(g.externalWidthMM)} mm</p><p style={{margin:0}}><strong>Internal projection:</strong> {mm(g.projectionMM)} mm · <strong>External projection:</strong> {mm(g.externalProjectionMM)} mm</p><p style={{margin:0}}><strong>External Finished Height:</strong> {mm(g.finishedHeightMM)} mm</p><div><b>Roof Pitch:</b> {Number(g.pitchDeg).toFixed(1)}°</div><div><b>Tile:</b> {({britmetShingle:'Britmet',liteSlate:'LiteSlate',metrotileShingle:'Metrotile',tapcoSlate:'Tapco'})[inputs.tileProductId]} — <b>{inputs.tileColour}</b></div><div><b>Fascia/Soffit:</b> <b>{inputs.fasciaColour||'White'}</b> · <b>Gutter:</b> {inputs.gutterProfile} / {(inputs.gutterColour||'Black').toLowerCase()}, one outlet</div></div>{admin&&<details style={{marginTop:12}}><summary>Facet dimensions and geometry details</summary><p><strong>Ridge point:</strong> {mm(g.ridge.xMM)} mm from left · {mm(g.ridge.yMM)} mm from house wall</p><table style={{borderCollapse:'collapse',width:'100%'}}><thead><tr>{['Facet','Internal length (mm)','External length (mm)','Pitch',...(g.facetEaves?['Ply-base projection (mm)']:[])].map(s=><th style={{textAlign:'left',border:'1px solid #cbd5e1',padding:6}} key={s}>{s}</th>)}</tr></thead><tbody>{g.facets.map((f,i)=><tr key={f.id}>{[i+1,mm(f.internalLengthMM),mm(f.externalLengthMM),`${mm(f.pitchDeg)}°`,...(g.facetEaves?[mm(g.facetEaves[i].plyBaseWidthMM)]:[])].map((v,j)=><td key={j} style={{border:'1px solid #cbd5e1',padding:6}}>{v}</td>)}</tr>)}</tbody></table><p style={{fontSize:13}}>External dimensions follow the existing style’s ply-base allowances. The dashed centre line marks the ridge datum. Blue lines show trusses and rafters. Member references are preview references; cutting details are not included. Changing roof dimensions or side configuration restores the automatic rafter layout.</p></details>}</section>:<p role="status">{inputs.widthMM&&inputs.projMM?g.errors.join(' '):'Enter width and projection to display the roof plan.'}</p>}
 {q&&<section style={box} aria-label="Your price"><h2 style={{fontSize:18,fontWeight:600,margin:'0 0 8px'}}>Your price</h2>{q.ready?<><div>Subtotal: <strong>£{q.pricing.net.toFixed(2)}</strong></div>{q.fixedPricing&&<div>Fixed glazing included: £{q.fixedPricing.net.toFixed(2)} ex VAT</div>}<div>VAT ({Number(q.pricing.vatRate*100)}%): £{q.pricing.vat.toFixed(2)}</div><div>Total (gross): <strong>£{q.pricing.gross.toFixed(2)}</strong></div><p style={{fontSize:12,color:'#6b7280',margin:'8px 0 0'}}>Quotations are valid for 31 days.</p></>:<p role="status">{!q.valid?q.errors.join(' '):<>{!q.distanceReady?'Calculate delivery distance before quoting. ':''}{!q.customerReady?'Selected customer details are loading or unavailable. ':''}{q.model.missingPrices?.length?'Configure missing Materials prices in Summary. ':''}{q.model.supplyReviews?.join(' ')}</>}</p>}</section>}
 </main></>;
}
