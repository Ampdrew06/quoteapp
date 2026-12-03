import QuotationOutline from '../../components/QuotationOutline';
import RoofVentOptions from '../../components/RoofVentOptions';
import {roofVentLabel} from '../../lib/Calculations/roofVentPricing';
import {doubleEdwardianVentFacets} from '../../lib/geometry/doubleEdwardianVentLayout';
import {doubleEdwardianTileLabels,DEFAULT_METROTILE_CARRIAGE_GBP} from '../../lib/doubleEdwardianTileOptions';
import {tileColoursFor} from '../../lib/tileColours';
import DoubleEdwardianValleyReview from './DoubleEdwardianValleyReview';
import CustomerPicker from '../../components/CustomerPicker';
import FrameThicknessEditor from '../../components/FrameThicknessEditor';
import DoubleEdwardianNavigation from './DoubleEdwardianNavigation';
import DoubleEdwardianActions from './DoubleEdwardianActions';
import DoubleEdwardianPricing from './DoubleEdwardianPricing';
import {getMaterials} from '../../lib/materials';
import {getCustomers} from '../../lib/customers';
import DoubleEdwardianMemberEditor from './DoubleEdwardianMemberEditor';
import React,{useState,useEffect} from 'react';
import {Link,useLocation} from 'react-router-dom';
import {isAdminUser} from '../../lib/userRole';
import {buildDoubleEdwardianGeometry,doubleEdwardianDefaults} from '../../lib/geometry/doubleEdwardianGeometry';
const KEY='doubleEdwardianGeometryDraft';
const mm=n=>Number(n.toFixed(1));
const card={border:'1px solid #e5e7eb',borderRadius:12,padding:12,marginTop:16,background:'#fff'};
export function DoubleEdwardianPlan({geometry:g,valleyFinish,onMoveVent,separateOutlineStrokes=false,manufacture=false,ringBeamSchedule}){
 if(!g?.valid||!g.layout?.hangers)return null;
 const width=940;
 const sideAllowance=side=>ringBeamSchedule?.members.find(member=>member.side===side)?.ringBeam.baseWidthMM ?? g.extensionMM;
 const leftAllowance=sideAllowance('left'),rightAllowance=sideAllowance('right');
 const externalWidth=g.widthMM+leftAllowance+rightAllowance;
 const s=Math.min(720/externalWidth,490/g.externalProjectionMM);
 const left=(width-externalWidth*s)/2;
 const x=v=>left+(v+leftAllowance)*s,y=v=>118+v*s;
 const footprintBottom=y(g.externalProjectionMM);
 const dimensionBottom=footprintBottom+64;
 const diagramHeight=dimensionBottom+18;
 const bandTop=y(0)-20;
 const line=(a,b,colour='#111827',width=2)=><line x1={x(a.x)} y1={y(a.y)} x2={x(b.x)} y2={y(b.y)} stroke={colour} strokeWidth={width}/>;
 const dim=(x1,y1,x2,y2,text,vertical=false)=><g stroke="#334155" strokeWidth="0.7"><line x1={x1} y1={y1} x2={x2} y2={y2} markerStart="url(#double-ed-arrow)" markerEnd="url(#double-ed-arrow)"/><text stroke="none" fill="#111827" textAnchor="middle" fontSize="12" x={vertical?0:(x1+x2)/2} y={vertical?0:y1-8} transform={vertical?`translate(${x1-10} ${(y1+y2)/2}) rotate(-90)`:undefined}>{text}</text></g>;
 const coords=points=>points.map(p=>`${x(p.xMM)},${y(p.yMM)}`).join(' ');
 return <><svg viewBox={`0 0 ${width} ${diagramHeight}`} role="img" aria-label="Double Hipped Edwardian plan, valley plate at rear" style={{display:'block',width:'100%',height:'auto',fontFamily:'Inter,system-ui,Arial'}}><defs><marker id="double-ed-arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="10" markerHeight="10" markerUnits="userSpaceOnUse" orient="auto-start-reverse"><path d="M1 1 L9 5 L1 9 Z" fill="#fff" stroke="#334155" strokeLinejoin="round"/></marker></defs>
 <text x={width/2} y="23" textAnchor="middle" fontSize="13" fontWeight="600">Rear / valley side</text>
 <QuotationOutline editable={separateOutlineStrokes} x={x(-leftAllowance)} y={y(0)} width={externalWidth*s} height={g.externalProjectionMM*s} fill="#f8fafc" stroke="#94a3b8"/>
 <QuotationOutline editable={separateOutlineStrokes} x={x(0)} y={y(0)} width={g.widthMM*s} height={g.projectionMM*s} fill="none" stroke="#111827" strokeWidth="2"/>
 <QuotationOutline editable={separateOutlineStrokes} x={left} y={bandTop} width={externalWidth*s} height="20" fill="none" stroke="#111827"/>
 <text x={width/2} y={bandTop+10} dominantBaseline="central" textAnchor="middle" fontSize="11">{valleyFinish==='epdm'?'EPDM Rubber/OSB Valley':'OSB Valley'}</text>
 {g.layout.members.map(r=><g key={r.id}>{line(r.start,r.end,r.kind==='Hip'?'#111827':g.layout.groups.find(f=>f.id===r.facet)?.ventSupportCentresMM?.some(p=>Math.abs(p-r.positionMM)<0.01)?'#0f766e':'#2563eb',r.kind==='Hip'?2:1.3)}<text x={x((r.start.x+r.end.x)/2)+5} y={y((r.start.y+r.end.y)/2)-5} fontSize="10" fill={r.kind==='Hip'?'#111827':'#2563eb'}>{r.id}</text></g>)}{line(...g.ridge)}{g.layout.ridge&&<text x={x((g.ridge[0].x+g.ridge[1].x)/2)+8} y={y((g.ridge[0].y+g.ridge[1].y)/2)-8} fontSize="10" fill="#111827">{g.layout.ridge.id}</text>}
 {g.layout.groups.map(f=>{
  if(!manufacture)return f.centresMM.map((t,index)=>{const a=f.point(t),left=f.id==='left',right=f.id==='right',rear=f.id==='rear';return <text key={f.id+t} x={x(a.x)+(left?-(10+index%2*18):right?10+index%2*18:0)} y={y(a.y)+(rear?-(25+index%2*12):f.id==='front'?16+index%2*12:3)} textAnchor={left?'end':right?'start':'middle'} fontSize="9" fill="#334155">{mm(t)}</text>;});
  const isSide=f.id==='left'||f.id==='right',isLeft=f.id==='left',isRear=f.id==='rear';
  const perimeter=[0,...f.centresMM,f.length];
  const label=(position,value,outside,key)=>{
   const a=f.point(position);
   const cx=isSide?(outside?(isLeft?left-9:left+externalWidth*s+9):x(a.x)+(isLeft?12:-12)):x(a.x);
   const cy=isSide?y(a.y):(outside?(isRear?bandTop-9:footprintBottom+15):y(a.y)+(isRear?13:-10));
   return <text key={key} x={cx} y={cy} textAnchor="middle" dominantBaseline="central" transform={isSide?`rotate(-90 ${cx} ${cy})`:undefined} fontSize={outside?11:9} fontWeight={outside?700:400} fill="#111827">{mm(value)}</text>;
  };
  return <g key={f.id} aria-label={f.name+' centres and gaps'}>
   {f.centresMM.map(t=>label(t,t,true,'centre-'+t))}
   {perimeter.slice(1).map((t,i)=>label((t+perimeter[i])/2,t-perimeter[i],false,'gap-'+i))}
  </g>;
 })}
 {manufacture&&g.layout.members.filter(member=>member.kind==='Hip').map(member=>{
  const cx=x((member.start.x+member.end.x)/2),cy=y((member.start.y+member.end.y)/2);
  return <text key={'pitch-'+member.id} x={cx} y={cy+12} textAnchor="middle" fontSize="11" fontWeight="700" fill="#b91c1c">{member.pitchDeg.toFixed(1)}°</text>;
 })}
 {g.facets.map((f,index)=>{const c=f.vertices.reduce((r,a)=>({x:r.x+a.x/4,y:r.y+a.y/4}),{x:0,y:0});return <text key={f.name} x={x(c.x)} y={y(c.y)+12} textAnchor="middle" fontSize="16" fontWeight="bold">{Number(g.facetPitches[['rear','right','front','left'][index]].toFixed(2))}°</text>;})}
 {g.layout.ventOpenings?.map(vent=>{
  const label=`${vent.label} roof vent · ${roofVentLabel(vent.option)}`;
  const [a,b]=vent.corners;
  const size=Math.min(27,vent.option.widthMM*s*0.4);
  return <g key={vent.id} aria-label={label}>
   <title>{label}</title>
   <polygon points={coords(vent.corners)} fill="#dbeafe" stroke="#111827" strokeWidth="2"/>
   <polyline points={coords([a,vent.hinge,b])} fill="none" stroke="#111827"/>
   {onMoveVent&&[vent.previousCentre,vent.nextCentre].map((centre,index)=>{
    const point=vent.buttonPoints[index];
    const opposite=vent.buttonPoints[1-index];
    const vertical=Math.abs(point.yMM-opposite.yMM)>Math.abs(point.xMM-opposite.xMM);
    const direction=vertical?(point.yMM<opposite.yMM?'up':'down'):(point.xMM<opposite.xMM?'left':'right');
    const arrow={up:'↑',down:'↓',left:'‹',right:'›'}[direction];
    return <foreignObject key={direction} x={x(point.xMM)-size/2} y={y(point.yMM)-size/2} width={size} height={size}>
     <button type="button" disabled={centre==null} aria-label={`${label}: move ${direction} 50 mm along the eaves`}
      onClick={()=>onMoveVent(vent.id,centre)} style={{display:'block',width:'100%',height:'100%',padding:0,border:'1px solid #0284c7',borderRadius:5,color:centre==null?'#475569':'#fff',background:centre==null?'#e2e8f0':'#0284c7'}}>
      {arrow}
     </button>
    </foreignObject>;
   })}
  </g>;
 })}
 {dim(x(0),55,x(g.widthMM),55,`${mm(g.widthMM)} int`)}{dim(x(-leftAllowance),dimensionBottom,x(g.widthMM+rightAllowance),dimensionBottom,`${ringBeamSchedule ? Math.round(externalWidth) : mm(externalWidth)} ext`)}
 {dim(x(g.widthMM+rightAllowance)+80,bandTop,x(g.widthMM+rightAllowance)+80,y(g.projectionMM),`${mm(g.projectionMM)} int`,true)}
 {dim(x(-leftAllowance)-45,bandTop,x(-leftAllowance)-45,y(g.externalProjectionMM),`${mm(g.externalProjectionMM)} ext`,true)}
 </svg>
 {onMoveVent&&g.layout.unplacedVents?.length>0&&<p role="status">Vent positions to confirm. No clear opening found on {g.layout.unplacedVents.map(item=>`${item.label} (${item.count})`).join(', ')}.</p>}
 </>;
}
export default function DoubleEdwardianDesign(){
 const location=useLocation();
 const [inputs,setInputs]=useState(()=>{if(location.state?.fresh)return {...doubleEdwardianDefaults};try{return {...doubleEdwardianDefaults,...JSON.parse(localStorage.getItem(KEY)||'{}')};}catch{return {...doubleEdwardianDefaults};}});
 useEffect(()=>{localStorage.setItem(KEY,JSON.stringify(inputs));},[inputs]);
 const [editing,setEditing]=useState(false),[ventFacet,setVentFacet]=useState('');
 const [materials,setMaterials]=useState(getMaterials),[customers,setCustomers]=useState([]);
 useEffect(()=>{let alive=true;getCustomers().then(rows=>{if(alive)setCustomers(Array.isArray(rows)?rows:[]);}).catch(()=>{});const refresh=()=>setMaterials(getMaterials());window.addEventListener('materials_updated',refresh);return()=>{alive=false;window.removeEventListener('materials_updated',refresh);};},[]);
 if(!isAdminUser())return <main style={{padding:20}}><Link to="/quote">Home</Link><p>This geometry preview is available to admin.</p></main>;
 const g=buildDoubleEdwardianGeometry(inputs);
 const selections=inputs.doubleEdwardianVentQuantities??{},ventSelection=selections[ventFacet]??{};
 const moveVent=(id,centre)=>setInputs(old=>{
  const current=buildDoubleEdwardianGeometry(old);
  const vent=current.layout?.ventOpenings?.find(item=>item.id===id);
  if(!vent||centre==null||![vent.previousCentre,vent.nextCentre].includes(centre))return old;
  const positions={...old.memberPositionsMM};
  delete positions[vent.facetId];
  const centres=Object.fromEntries(current.layout.ventOpenings.map(item=>[item.id,item.id===id?centre:item.centre]));
  const next={...old,doubleEdwardianVentCentres:centres,memberPositionsMM:positions,summaryPricingState:undefined};
  const checked=buildDoubleEdwardianGeometry(next);
  return checked.valid&&checked.layout.ventOpenings.some(item=>item.id===id&&item.centre===centre)?next:old;
 });
 const layoutReady=g.valid&&Boolean(g.layout?.hangers);
 const quoted=Boolean(inputs.quoteDisplayed)&&layoutReady;
 const defaultTileColour=product=>tileColoursFor(product)[0];
 const quoteInputs={...inputs,tileColour:inputs.tileColour||defaultTileColour(inputs.tileProductId),fasciaColour:inputs.fasciaColour||(inputs.plasticsColour==='foiled'?'Foiled (unspecified)':'White'),gutterColour:inputs.gutterColour||'Black'};
 const patch=values=>setInputs(old=>({...old,...values}));
 const inputStyle={display:'block',width:'100%',height:34,padding:'5px 8px',border:'1px solid #d1d5db',borderRadius:8,boxSizing:'border-box'};
 const field=(label,key,type='number')=><label>{label}<input aria-label={label} style={inputStyle} type={type} min={type==='number'?0:undefined} step={type==='number'?'any':undefined} value={inputs[key]??''} onChange={e=>patch({[key]:e.target.value,...(['widthMM','projMM','pitchDeg','soffitMM','leftRidgeSetbackMM','rightRidgeSetbackMM','shortRidgeLengthMM'].includes(key)?{memberPositionsMM:undefined,doubleEdwardianVentCentres:undefined,summaryPricingState:undefined,...(['widthMM','projMM'].includes(key)?{leftRidgeSetbackMM:undefined,rightRidgeSetbackMM:undefined,ridgeMode:undefined,shortRidgeLengthMM:undefined}:{})}:key==='deliveryPostcode'?{deliveryDistanceMiles:undefined,deliveryDistancePostcode:undefined}:{})})}/></label>;
 const select=(label,key,options,onSelect=value=>patch({[key]:value}))=><label>{label}<select style={inputStyle} value={inputs[key]||(key==='fasciaColour'&&inputs.plasticsColour==='foiled'?'Foiled (unspecified)':options[0][0])} onChange={e=>onSelect(e.target.value)}>{options.map(([value,text])=><option key={value} value={value}>{text}</option>)}</select></label>;
 const colourOptions=names=>names.map(name=>[name,name]);
 const tileColours=tileColoursFor(inputs.tileProductId,inputs.tileColour);
 return <><DoubleEdwardianNavigation showScope={false}/><main className="de-design" style={{maxWidth:1100,margin:'auto',padding:16,fontFamily:'Inter,system-ui,Arial',fontSize:13}}>
 <h1 style={{fontSize:24}}>Timberlite Double Hipped Edwardian</h1>
 <p>Enter your sizes and options below. We’ll show a plan preview and your price. Frame thickness defaults to 70 mm; please confirm this when ordering.</p>
 <section style={card}>
 {quoted&&<button type="button" className="de-edit" aria-expanded={editing} aria-controls="de-quote-fields" onClick={()=>setEditing(value=>!value)}>Edit {editing?'▴':'▾'}</button>}
 <div id="de-quote-fields" hidden={quoted&&!editing}><div className="de-design-grid">
 {field('Width (internal, mm)','widthMM')}{field('Projection (internal, mm)','projMM')}
 {select('Tile system','tileProductId',Object.entries(doubleEdwardianTileLabels),value=>patch({tileProductId:value,tileColour:defaultTileColour(value),summaryPricingState:undefined}))}
 {select('Tile colour','tileColour',colourOptions(tileColours))}
 {select('Fascia / soffit colour','fasciaColour',colourOptions(['White','Rosewood','Black','Anthracite','Light Oak','Cream','Foiled (unspecified)']),value=>patch({fasciaColour:value,plasticsColour:value==='White'?'white':'foiled'}))}
 {field('Soffit — open sides (mm)','soffitMM')}
 {select('Gutter profile','gutterProfile',[['square','Square'],['ogee','Ogee'],['round','Round']],value=>patch({gutterProfile:value,summaryPricingState:undefined}))}
 {select('Gutter colour','gutterColour',colourOptions(['Black','White','Anthracite','Brown']))}
 {field('Pitch (degrees)','pitchDeg')}
 {Number(inputs.widthMM)>0&&Number(inputs.widthMM)===Number(inputs.projMM)&&<>
  <label>Ridge layout<select aria-label="Ridge layout" style={inputStyle} value={inputs.ridgeMode??'automatic'} onChange={e=>patch({
   ridgeMode:e.target.value,shortRidgeLengthMM:inputs.shortRidgeLengthMM||200,memberPositionsMM:undefined,doubleEdwardianVentCentres:undefined,summaryPricingState:undefined,
  })}><option value="automatic">Automatic (point apex)</option><option value="short-front-to-rear">Short ridge, front to rear</option></select></label>
  {inputs.ridgeMode==='short-front-to-rear'&&field('Ridge length (mm)','shortRidgeLengthMM')}
 </>}
 {Number(inputs.widthMM)>Number(inputs.projMM)&&<>
  {field('Left ridge point from left frame (mm)','leftRidgeSetbackMM')}
  {field('Right ridge point from right frame (mm)','rightRidgeSetbackMM')}
 </>}
 <fieldset className="de-outlets"><legend>Valley outlets required</legend>
 {['left','right'].map(side=><label key={side}><input type="checkbox" checked={['both',side].includes(inputs.valleyOutlets||'both')} onChange={e=>{
  const other=side==='left'?'right':'left';
  const keepOther=['both',other].includes(inputs.valleyOutlets||'both');
  patch({valleyOutlets:e.target.checked?(keepOther?'both':side):(keepOther?other:'none')});
 }}/> {side==='left'?'Left':'Right'}</label>)}
 </fieldset>
 </div>
 {Number(inputs.widthMM)>Number(inputs.projMM)&&<small>Leave the ridge point setbacks blank for equal pitches. Changing a setback moves the locked boss truss and resets manual member and vent positions.{g.valid&&` Side pitches: ${g.facetPitches.left.toFixed(2)}° left, ${g.facetPitches.right.toFixed(2)}° right.`}</small>}
 {g.valid&&g.shortRidge&&<p><small>Rear pitch {g.facetPitches.rear.toFixed(1)}°. Check ridge-end connections and covering details before manufacture.</small></p>}
 {inputs.tileProductId==='metrotileShingle'&&<div style={{marginTop:12}}>
 <label>Metrotile supplier carriage (£, ex VAT)
 <input aria-label="Metrotile supplier carriage (£, ex VAT)" style={{...inputStyle,maxWidth:220}} type="number" min="0" step="0.01"
 value={inputs.metrotileCarriageGBP??DEFAULT_METROTILE_CARRIAGE_GBP} onChange={e=>patch({metrotileCarriageGBP:e.target.value})}/>
 </label>
 <small>Default £{DEFAULT_METROTILE_CARRIAGE_GBP}. Enter this roof’s share for a combined order, or clear the field to use the default.</small>
 </div>}
 <fieldset style={{margin:'14px 0 0',minWidth:0,border:'1px solid #d1d5db',borderRadius:8,padding:12,background:'#f8fafc'}}>
  <legend>Roof vents</legend>
  <label style={{display:'block',marginBottom:10}}><input type="checkbox" checked={inputs.doubleEdwardianPairedFrontVents===true} onChange={e=>{
   const memberPositionsMM={...inputs.memberPositionsMM};
   delete memberPositionsMM.front;
   delete memberPositionsMM.rear;
   patch({doubleEdwardianPairedFrontVents:e.target.checked,memberPositionsMM,doubleEdwardianVentCentres:undefined,summaryPricingState:undefined});
  }}/> Place front vents between paired trusses</label>
  <label style={{display:'block',maxWidth:280}}>Facet
   <select style={inputStyle} value={ventFacet} onChange={e=>setVentFacet(e.target.value)}>
    <option value="">Select a facet</option>
    {doubleEdwardianVentFacets.map(f=><option key={f.id} value={f.id}>{f.label}</option>)}
   </select>
  </label>
  {ventFacet&&<div style={{marginTop:10}}>
   <RoofVentOptions key={ventFacet} legend={doubleEdwardianVentFacets.find(f=>f.id===ventFacet).label}
    quantities={ventSelection} pricing={{count:Object.values(ventSelection).reduce((sum,n)=>sum+Number(n),0)}}
    showPrice={false} inputStyle={inputStyle} buttonStyle={{padding:'8px 14px',border:'1px solid #0284c7',borderRadius:8,background:'#0284c7',color:'#fff',fontWeight:600}}
    onChange={quantities=>setInputs(old=>{
     const next={...old.doubleEdwardianVentQuantities};
     if(Object.keys(quantities).length)next[ventFacet]=quantities;
     else delete next[ventFacet];
     return {...old,doubleEdwardianVentQuantities:next,summaryPricingState:undefined};
    })}/>
  </div>}
 </fieldset>
 <div className="de-customer-row"><label>Customer<CustomerPicker customers={customers} value={inputs.selectedCustomerId||'retail'} onChange={e=>patch({selectedCustomerId:e.target.value})}/></label>
 {field('Customer reference','customerReference','text')}
 {field('Delivery postcode','deliveryPostcode','text')}</div>
 {layoutReady&&<DoubleEdwardianValleyReview controlsOnly geometry={g} inputs={inputs} onChange={patch}/>}</div>
 <DoubleEdwardianActions inputs={quoteInputs} materials={materials} customers={customers} onChange={patch} onQuoteView={()=>setEditing(false)} onResetView={()=>{setEditing(false);setVentFacet('');}}/></section>
 <style>{`.de-design-grid{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:10px}.de-design-grid label{min-width:0}.de-customer-row{display:grid;grid-template-columns:1.5fr 1fr 1fr;align-items:end;gap:10px;margin-top:12px}.de-customer-row>label{min-width:0}.de-outlets{min-width:0;margin:0;padding:3px 7px;border:1px solid #d1d5db;border-radius:8px}.de-outlets label{display:inline-flex;align-items:center;margin-right:6px}@media(max-width:760px){.de-design-grid{grid-template-columns:repeat(2,minmax(0,1fr))}}@media(max-width:520px){.de-customer-row{grid-template-columns:1fr}}.de-edit{width:100%;background:#0f766e;border:1px solid #0f766e;border-radius:10px;color:white;padding:10px 14px;font-weight:600;cursor:pointer}.de-edit[aria-expanded=true]{margin-bottom:14px}`}</style>
 <FrameThicknessEditor admin value={inputs.frameThicknessMM??70} onApply={value=>setInputs(v=>({...v,frameThicknessMM:value}))}/><DoubleEdwardianMemberEditor inputs={inputs} geometry={g} onChange={positions=>setInputs(v=>({...v,memberPositionsMM:positions,summaryPricingState:undefined}))}/>
 {!quoted&&layoutReady&&(g.layout.ventOpenings.length>0||g.layout.unplacedVents.length>0)&&
  <section style={card}><strong>Plan preview</strong><DoubleEdwardianPlan geometry={g} valleyFinish={inputs.valleyFinish} onMoveVent={moveVent}/></section>}
 {quoted?<section style={card}><strong>Plan preview</strong><DoubleEdwardianPlan geometry={g} valleyFinish={inputs.valleyFinish} onMoveVent={moveVent}/><p><strong>Internal:</strong> {g.widthMM} × {g.projectionMM} mm · <strong>External:</strong> {g.externalWidthMM} × {g.externalProjectionMM} mm<br/><strong>Pitch:</strong> {g.pitchDeg}° · <strong>Tile:</strong> {doubleEdwardianTileLabels[quoteInputs.tileProductId||'britmetShingle']} — {quoteInputs.tileColour}<br/><strong>Fascia/Soffit:</strong> {quoteInputs.fasciaColour} · <strong>Gutter:</strong> {inputs.gutterProfile||'square'} / {quoteInputs.gutterColour}</p>
 {g.layout.warnings.map(note=><p key={note} role="alert" style={{color:'#b45309'}}>{note}</p>)}

 </section>:inputs.quoteDisplayed?<p role="status">{g.error||(g.valid?'The member layout has not loaded. Replace all files from the latest update, then restart the app.':'Enter valid roof dimensions.')}</p>:null}{quoted&&<DoubleEdwardianPricing inputs={quoteInputs} materials={materials} customers={customers} onChange={patch}/>}</main></>;
}
