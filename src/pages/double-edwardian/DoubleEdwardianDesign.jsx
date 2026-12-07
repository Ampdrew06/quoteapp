import {nextDoubleEdwardianGlassCentre} from '../../lib/Manufacturing/doubleEdwardianGlassPreview';
import {roofVentOptions} from '../../lib/glazingOptions';
import {readActiveDesignRecord} from '../../lib/activeDesignRecord';
import {ownsTradeQuote} from '../../lib/myQuotes';
import {fixedGlassOptions} from '../../lib/fixedGlazingOptions';
import {doubleEdwardianGlassLayoutKey,doubleEdwardianGlazingSelections} from '../../lib/Manufacturing/doubleEdwardianGlazingOption';
import {buildDoubleEdwardianMaterialsModel} from '../../lib/Calculations/doubleEdwardianMaterialsModel';
import {doubleEdwardianBayNumbers} from '../../lib/Manufacturing/doubleEdwardianBayNumbers';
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
import {getCurrentCustomer,getCustomers} from '../../lib/customers';
import DoubleEdwardianMemberEditor from './DoubleEdwardianMemberEditor';
import React,{useState,useEffect} from 'react';
import {Link,useLocation} from 'react-router-dom';
import {isAdminUser,isTradeUser} from '../../lib/userRole';
import {buildDoubleEdwardianGeometry,doubleEdwardianDefaults} from '../../lib/geometry/doubleEdwardianGeometry';
const KEY='doubleEdwardianGeometryDraft';
const mm=n=>Number(n.toFixed(1));
const card={border:'1px solid #e5e7eb',borderRadius:12,padding:12,marginTop:16,background:'#fff'};
export function DoubleEdwardianPlan({geometry:g,valleyFinish,onMoveVent,separateOutlineStrokes=false,manufacture=false,ringBeamSchedule,glassPreviewOutline,glassOutlines=glassPreviewOutline?[glassPreviewOutline]:[],glassMoves=[],onMoveGlass,valleyLabel,baySelectionGeometry,onSelectBay,selectedBay}){
 if(!g?.valid||!g.layout?.hangers)return null;
 const bayNumbers=manufacture?doubleEdwardianBayNumbers(g.layout.groups):{};
 const selectionNumbers=onSelectBay?doubleEdwardianBayNumbers(baySelectionGeometry.layout.groups):null;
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
 const arrowId=onSelectBay?"double-ed-arrow-picker":"double-ed-arrow";
 const dim=(x1,y1,x2,y2,text,vertical=false,ticks=false)=><g stroke="#334155" strokeWidth="0.7"><line x1={x1} y1={y1} x2={x2} y2={y2} markerStart={`url(#${arrowId})`} markerEnd={`url(#${arrowId})`}/>{ticks&&[x1,x2].map((tip,index)=><line key={index} x1={tip} x2={tip} y1={y1-5} y2={y1+5}/>) }<text stroke="none" fill="#111827" textAnchor="middle" fontSize="12" x={vertical?0:(x1+x2)/2} y={vertical?0:y1-8} transform={vertical?`translate(${x1-10} ${(y1+y2)/2}) rotate(-90)`:undefined}>{text}</text></g>;
 const coords=points=>points.map(p=>`${x(p.xMM)},${y(p.yMM)}`).join(' ');
 return <><svg viewBox={`0 0 ${width} ${diagramHeight}`} role={onSelectBay?"group":"img"} aria-label="Double Hipped Edwardian plan, valley plate at rear" style={{display:'block',width:'100%',height:'auto',fontFamily:'Inter,system-ui,Arial'}}><defs><marker id={arrowId} viewBox="0 0 10 10" refX="9" refY="5" markerWidth="10" markerHeight="10" markerUnits="userSpaceOnUse" orient="auto-start-reverse"><path d="M1 1 L9 5 L1 9 Z" fill="#fff" stroke="#334155" strokeLinejoin="round"/></marker></defs>
 <text x={width/2} y="23" textAnchor="middle" fontSize="13" fontWeight="600">Rear / valley side</text>
 <QuotationOutline editable={separateOutlineStrokes} x={x(-leftAllowance)} y={y(0)} width={externalWidth*s} height={g.externalProjectionMM*s} fill="#f8fafc" stroke="#94a3b8"/>
 <QuotationOutline editable={separateOutlineStrokes} x={x(0)} y={y(0)} width={g.widthMM*s} height={g.projectionMM*s} fill="none" stroke="#111827" strokeWidth="2"/>
 <QuotationOutline editable={separateOutlineStrokes} x={left} y={bandTop} width={externalWidth*s} height={20} fill="none" stroke="#111827"/>
 <text x={width/2} y={bandTop+10} dominantBaseline="central" textAnchor="middle" fontSize="11">{valleyLabel??(valleyFinish==='epdm'?'EPDM Rubber/OSB Valley':'OSB Valley')}</text>
 {glassOutlines.map((outline,index)=><polygon key={index} aria-label="Fixed glazing" points={outline.map(p=>`${x(Math.max(0,Math.min(g.widthMM,p.x)))},${y(Math.max(0,Math.min(g.projectionMM,p.y)))}`).join(' ')}
  fill="#c9dff6" stroke="#2563eb" strokeWidth="1.2"/>)}
 {g.layout.members.map(r=><g key={r.id}>{line(r.start,r.end,r.kind==='Hip'?'#111827':g.layout.groups.find(f=>f.id===r.facet)?.ventSupportCentresMM?.some(p=>Math.abs(p-r.positionMM)<0.01)?'#0f766e':'#2563eb',r.kind==='Hip'?2:1.3)}<text x={x((r.start.x+r.end.x)/2)+5} y={y((r.start.y+r.end.y)/2)-5} fontSize="10" fill={r.kind==='Hip'?'#111827':'#2563eb'}>{r.id}</text></g>)}{line(...g.ridge)}{g.layout.ridge&&<text x={x((g.ridge[0].x+g.ridge[1].x)/2)+8} y={y((g.ridge[0].y+g.ridge[1].y)/2)-8} fontSize="10" fill="#111827">{g.layout.ridge.id}</text>}
 {g.layout.groups.map(f=>{
  if(!manufacture)return f.centresMM.map((t,index)=>{const a=f.point(t),left=f.id==='left',right=f.id==='right',rear=f.id==='rear';return <text key={f.id+t} x={x(a.x)+(left?-(10+index%2*18):right?10+index%2*18:0)} y={y(a.y)+(rear?-(25+index%2*12):f.id==='front'?16+index%2*12:3)} textAnchor={left?'end':right?'start':'middle'} fontSize="9" fill="#334155">{mm(t)}</text>;});
  const isSide=f.id==='left'||f.id==='right',isLeft=f.id==='left',isRear=f.id==='rear';
  const perimeter=[0,...f.centresMM,f.length];
  const label=(position,value,outside,key,bay)=>{
   const a=f.point(position);
   const cx=isSide?(outside?(isLeft?left-9:left+externalWidth*s+9):x(a.x)+(isLeft?15:-15)):x(a.x);
   const cy=isSide?y(a.y):(outside?(isRear?bandTop-9:footprintBottom+15):y(a.y)+(isRear?17:-14));
   return <text key={key} x={cx} y={cy} textAnchor="middle" dominantBaseline="central" transform={isSide?`rotate(-90 ${cx} ${cy})`:undefined} fontSize={outside?11:9} fontWeight={outside?700:400} fill="#111827">{bay?<><tspan x={cx} dy="-4" fontWeight="700">{bay}</tspan><tspan x={cx} dy="9">{mm(value)}</tspan></>:mm(value)}</text>;
  };
  const beamIndex=['left','front','right'].indexOf(f.id);
  const beamRef=isRear?g.layout.valleyPlate?.id:g.layout.ringbeams?.[beamIndex]?.id;
  const beamX=isSide?(isLeft?(left+x(0))/2:(x(g.widthMM)+left+externalWidth*s)/2):x(g.widthMM/2);
  const beamY=isSide?y(g.projectionMM/2):isRear?bandTop+10:footprintBottom-8;
  return <g key={f.id} aria-label={f.name+' centres and bays'}>
   {beamRef&&<text x={isRear?left+8:beamX} y={beamY} dominantBaseline="central"
    textAnchor={isRear?'start':'middle'} fontSize="11" fontWeight="700" fill="#111827"
    transform={isSide?`rotate(-90 ${beamX} ${beamY})`:undefined}>{beamRef}</text>}
   {f.centresMM.map(t=>label(t,t,true,'centre-'+t))}
   {perimeter.slice(1).map((t,i)=>label((t+perimeter[i])/2,t-perimeter[i],false,'gap-'+i,`B${bayNumbers[f.id][i]}`))}
  </g>;
 })}
 {onSelectBay&&baySelectionGeometry.layout.groups.flatMap(facet=>{
  const numbers=selectionNumbers[facet.id];
  const bounds=[0,...facet.centresMM,facet.length];
  return numbers.map((bay,index)=>{
   const centre=facet.point((bounds[index]+bounds[index+1])/2);
   const cx=x(centre.x)+(facet.id==='left'?15:facet.id==='right'?-15:0);
   const cy=y(centre.y)+(facet.id==='rear'?19:facet.id==='front'?-16:0);
   const selected=String(bay)===selectedBay;
   return <g key={bay} role="button" tabIndex={0} aria-label={`Select bay B${bay} · ${facet.name}`}
    aria-pressed={selected} style={{cursor:'pointer'}} onClick={()=>onSelectBay(String(bay))}
    onKeyDown={event=>{if(event.key==='Enter'||event.key===' '){event.preventDefault();onSelectBay(String(bay));}}}>
    <rect x={cx-13} y={cy-9} width={26} height={18} rx={4} fill={selected?'#1d4ed8':'#fff'} stroke="#93b4d8"/>
    <text x={cx} y={cy} textAnchor="middle" dominantBaseline="central" fontSize="10" fontWeight="700"
     fill={selected?'#fff':'#1e3a8a'}>{`B${bay}`}</text>
   </g>;
  });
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
 {onMoveGlass&&glassMoves.map(({unit,targets})=>{
  const side=unit.facetId==='left'||unit.facetId==='right';
  const centre=unit.outline.reduce((sum,point)=>({
   x:sum.x+point.x/unit.outline.length,y:sum.y+point.y/unit.outline.length,
  }),{x:0,y:0});
  const cx=x(Math.max(0,Math.min(g.widthMM,centre.x)));
  const cy=y(Math.max(0,Math.min(g.projectionMM,centre.y)));
  return <g key={unit.sourceBay}>{targets.map((target,index)=>{
   const offset=index===0?-17:17;
   const direction=side?(index===0?'up':'down'):(index===0?'left':'right');
   return <foreignObject key={direction} x={cx-14+(side?0:offset)} y={cy-14+(side?offset:0)} width="28" height="28">
    <button type="button" className="de-glass-arrow" disabled={target==null}
     aria-label={`Move fixed unit in B${unit.bayNumber} ${direction}`}
     onClick={()=>onMoveGlass(unit.sourceBay,target)}>{side?(index===0?'↑':'↓'):(index===0?'‹':'›')}</button>
   </foreignObject>;
  })}</g>;
 })}
 {dim(x(0),55,x(g.widthMM),55,`${mm(g.widthMM)} int`)}{dim(x(-leftAllowance),dimensionBottom,x(g.widthMM+rightAllowance),dimensionBottom,`${ringBeamSchedule ? Math.round(externalWidth) : mm(externalWidth)} ext`,false,manufacture)}
 {dim(x(g.widthMM+rightAllowance)+80,bandTop,x(g.widthMM+rightAllowance)+80,y(g.projectionMM),`${mm(g.projectionMM)} int`,true)}
 {dim(x(-leftAllowance)-45,bandTop,x(-leftAllowance)-45,y(g.externalProjectionMM),`${mm(g.externalProjectionMM)} ext`,true)}
 </svg>
 {onMoveVent&&g.layout.unplacedVents?.length>0&&<p role="status">Vent positions to confirm. No clear opening found on {g.layout.unplacedVents.map(item=>`${item.label} (${item.count})`).join(', ')}.</p>}
 </>;
}
export default function DoubleEdwardianDesign(){
 const location=useLocation();
 const admin=isAdminUser();
 const tradeCustomer=isTradeUser()?getCurrentCustomer():null;
 const activeRecord=tradeCustomer&&readActiveDesignRecord('double-edwardian');
 const [inputs,setInputs]=useState(()=>{
  const defaults={...doubleEdwardianDefaults,...(tradeCustomer?{selectedCustomerId:tradeCustomer.id}:{})};
  if(location.state?.fresh)return defaults;
  try{
   const draft=JSON.parse(localStorage.getItem(KEY)||'{}');
   if(admin||(tradeCustomer&&((!activeRecord&&draft.doubleEdwardianTradeDraftOwner===tradeCustomer.id)||ownsTradeQuote(activeRecord,tradeCustomer)))){
    return {...defaults,...draft,...(tradeCustomer?{selectedCustomerId:tradeCustomer.id}:{})};
   }
  }catch{}
  return defaults;
 });
 useEffect(()=>{if(admin||tradeCustomer)localStorage.setItem(KEY,JSON.stringify({...inputs,doubleEdwardianTradeDraftOwner:tradeCustomer?.id}));},[inputs,admin,tradeCustomer?.id]);
 const [glassMoveError,setGlassMoveError]=useState('');
 const [glazingOptionsOpen,setGlazingOptionsOpen]=useState(false);
 const [glassOpen,setGlassOpen]=useState(false),[glassError,setGlassError]=useState('');
 const [editingGlass,setEditingGlass]=useState(null);
 const [ventCode,setVentCode]=useState('');
 const [preferredGlass,setPreferredGlass]=useState('glazing_fixed_ambi_neutral_12');
 const [editing,setEditing]=useState(false),[ventFacet,setVentFacet]=useState('');
 const [materials,setMaterials]=useState(getMaterials),[customers,setCustomers]=useState([]);
 useEffect(()=>{let alive=true;if(admin)getCustomers().then(rows=>{if(alive)setCustomers(Array.isArray(rows)?rows:[]);}).catch(()=>{});const refresh=()=>setMaterials(getMaterials());window.addEventListener('materials_updated',refresh);return()=>{alive=false;window.removeEventListener('materials_updated',refresh);};},[admin]);
 if(!admin&&!tradeCustomer?.id)return <main style={{padding:20}}><Link to="/quote">Home</Link><p>Sign in to a trade account to open this roof.</p></main>;
 const baseGeometry=buildDoubleEdwardianGeometry(inputs);
 const model=baseGeometry.valid?buildDoubleEdwardianMaterialsModel({inputs,materials}):null;
 const units=model?.audits?.fixedGlazingUnits??[];
 const g=units.length?model.audits.geometry:baseGeometry;
 const layoutKey=model?.audits?doubleEdwardianGlassLayoutKey(baseGeometry):null;
 const savedGlass=doubleEdwardianGlazingSelections(inputs.doubleEdwardianFixedGlazing);
 const selectionNumbers=layoutKey?doubleEdwardianBayNumbers(baseGeometry.layout.groups):{};
 const closePicker=()=>{setGlassOpen(false);setEditingGlass(null);setGlassError('');};
 const saveGlass=next=>{
  setGlassMoveError('');
  patch({doubleEdwardianFixedGlazing:next.length?next:undefined,summaryPricingState:undefined});
 };
 const removeGlass=bay=>{
  saveGlass(savedGlass.filter(selection=>String(selection.bayNumber)!==String(bay)));
  closePicker();
 };
 const selectGlass=bayNumber=>{
  if(!bayNumber)return;
  const selection={bayNumber,glassKey:preferredGlass,layoutKey};
  const next=editingGlass===null?[...savedGlass,selection]:
   savedGlass.map(item=>String(item.bayNumber)===editingGlass?selection:item);
  const candidate=buildDoubleEdwardianMaterialsModel({inputs:{...inputs,doubleEdwardianFixedGlazing:next,summaryPricingState:undefined},materials});
  if(candidate.audits?.fixedGlazingUnits.length!==next.length){
   setGlassError(candidate.fixedPricing?.error??candidate.errors.join(' '));
   return;
  }
  saveGlass(next);
  closePicker();
 };
 const glassMoves=units.map(unit=>{
  const facet=g.layout.groups.find(group=>group.id===unit.facetId);
  return {unit,targets:[-1,1].map(direction=>nextDoubleEdwardianGlassCentre(unit,facet,direction))};
 });
 const moveGlass=(sourceBay,target)=>{
  if(target==null)return;
  const next=savedGlass.map(item=>Number(item.bayNumber)===sourceBay?{...item,centreMM:target}:item);
  const candidate=buildDoubleEdwardianMaterialsModel({
   inputs:{...inputs,doubleEdwardianFixedGlazing:next,summaryPricingState:undefined},materials,
  });
  const moved=candidate.audits?.fixedGlazingUnits??[];
  const keepsOtherUnits=units.every(unit=>unit.sourceBay===sourceBay||moved.some(other=>
   other.sourceBay===unit.sourceBay&&other.facetId===unit.facetId&&
   Math.abs(other.leftSupportMM-unit.leftSupportMM)<0.01&&Math.abs(other.rightSupportMM-unit.rightSupportMM)<0.01));
  if(moved.length!==units.length||!keepsOtherUnits){
   setGlassMoveError(candidate.fixedPricing?.error||'This move would disturb another fixed unit.');
   return;
  }
  saveGlass(next);
 };
 const openPicker=selection=>{
  setEditingGlass(selection?String(selection.bayNumber):null);
  if(selection)setPreferredGlass(selection.glassKey);
  setGlassOpen(true);
  setGlassError('');
 };
 const selections=inputs.doubleEdwardianVentQuantities??{},ventSelection=selections[ventFacet]??{};
 const ventCount=Number(ventSelection[ventCode]||0);
 const changeTradeVent=delta=>setInputs(old=>{
  const next={...old.doubleEdwardianVentQuantities};
  const quantities={...next[ventFacet]};
  const count=Number(quantities[ventCode]||0)+delta;
  if(count>0)quantities[ventCode]=count;
  else delete quantities[ventCode];
  if(Object.keys(quantities).length)next[ventFacet]=quantities;
  else delete next[ventFacet];
  return {...old,doubleEdwardianVentQuantities:next,summaryPricingState:undefined};
 });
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
 const choosingBay=Boolean(layoutKey&&glazingOptionsOpen&&glassOpen&&(!quoted||editing));
 const glassPlanControls=choosingBay?{}:{glassMoves,onMoveGlass:moveGlass};
 const bayControls=choosingBay?{baySelectionGeometry:baseGeometry,selectedBay:editingGlass,onSelectBay:selectGlass}:{};
 const defaultTileColour=product=>tileColoursFor(product)[0];
 const quoteCustomers=admin?customers:[tradeCustomer];
 const quoteInputs={...inputs,...(tradeCustomer?{selectedCustomerId:tradeCustomer.id}:{}),tileColour:inputs.tileColour||defaultTileColour(inputs.tileProductId),fasciaColour:inputs.fasciaColour||(inputs.plasticsColour==='foiled'?'Foiled (unspecified)':'White'),gutterColour:inputs.gutterColour||'Black'};
 const patch=values=>setInputs(old=>({...old,...values}));
 const inputStyle={display:'block',width:'100%',height:34,padding:'5px 8px',border:'1px solid #d1d5db',borderRadius:8,boxSizing:'border-box',font:'inherit',color:'#111827',background:'#fff'};
 const field=(label,key,type='number')=><label>{label}<input aria-label={label} style={inputStyle} type={type} min={type==='number'?0:undefined} step={type==='number'?'any':undefined} value={inputs[key]??''} onChange={e=>patch({[key]:e.target.value,...(['widthMM','projMM','pitchDeg','soffitMM','leftRidgeSetbackMM','rightRidgeSetbackMM','shortRidgeLengthMM'].includes(key)?{memberPositionsMM:undefined,doubleEdwardianVentCentres:undefined,summaryPricingState:undefined,...(['widthMM','projMM'].includes(key)?{leftRidgeSetbackMM:undefined,rightRidgeSetbackMM:undefined,ridgeMode:undefined,shortRidgeLengthMM:undefined}:{})}:key==='deliveryPostcode'?{deliveryDistanceMiles:undefined,deliveryDistancePostcode:undefined}:{})})}/></label>;
 const select=(label,key,options,onSelect=value=>patch({[key]:value}))=><label>{label}<select style={inputStyle} value={inputs[key]||(key==='fasciaColour'&&inputs.plasticsColour==='foiled'?'Foiled (unspecified)':options[0][0])} onChange={e=>onSelect(e.target.value)}>{options.map(([value,text])=><option key={value} value={value}>{text}</option>)}</select></label>;
 const colourOptions=names=>names.map(name=>[name,name]);
 const tileColours=tileColoursFor(inputs.tileProductId,inputs.tileColour);
 return <><DoubleEdwardianNavigation showScope={false}/><main className={admin?'de-design':'de-design de-design-trade'} style={{maxWidth:1100,margin:'auto',padding:16,fontFamily:'Inter,system-ui,Arial',fontSize:14}}>
 <h1 style={{fontSize:24}}>Timberlite Double Hipped Edwardian</h1>
 <p>Enter your sizes and options below. We’ll show a plan preview and your price. Frame thickness defaults to 70 mm; please confirm this when ordering.</p>
 <section style={card}>
 {quoted&&<button type="button" className="de-edit" aria-expanded={editing} aria-controls="de-quote-fields" onClick={()=>setEditing(value=>!value)}>Edit {editing?'▴':'▾'}</button>}
 <div id="de-quote-fields" hidden={quoted&&!editing}><div className="de-design-grid">
 {field('Width (internal, mm)','widthMM')}{field('Projection (internal, mm)','projMM')}
 {select('Tile system','tileProductId',Object.entries(doubleEdwardianTileLabels),value=>patch({tileProductId:value,tileColour:defaultTileColour(value),summaryPricingState:undefined}))}
 {select('Tile colour','tileColour',colourOptions(tileColours))}
 {select('Fascia / Soffit colour','fasciaColour',colourOptions(['White','Rosewood','Black','Anthracite','Light Oak','Cream','Foiled (unspecified)']),value=>patch({fasciaColour:value,plasticsColour:value==='White'?'white':'foiled'}))}
 {field('Soffit — open sides (mm)','soffitMM')}
 {select('Gutter profile','gutterProfile',[['square','Square'],['ogee','Ogee'],['round','Round']],value=>patch({gutterProfile:value,summaryPricingState:undefined}))}
 {select('Gutter colour','gutterColour',colourOptions(['Black','White','Anthracite','Brown']))}
 {field('Pitch (degrees)','pitchDeg')}
 <fieldset className="de-outlets"><legend>Valley outlets required</legend>
 {['left','right'].map(side=><label key={side}><input type="checkbox" checked={['both',side].includes(inputs.valleyOutlets||'both')} onChange={e=>{
  const other=side==='left'?'right':'left';
  const keepOther=['both',other].includes(inputs.valleyOutlets||'both');
  patch({valleyOutlets:e.target.checked?(keepOther?'both':side):(keepOther?other:'none')});
 }}/> {side==='left'?'Left':'Right'}</label>)}
 </fieldset>
 </div>
 {admin&&inputs.tileProductId==='metrotileShingle'&&<div style={{marginTop:12}}>
 <label>Metrotile supplier carriage (£, ex VAT)
 <input aria-label="Metrotile supplier carriage (£, ex VAT)" style={{...inputStyle,maxWidth:220}} type="number" min="0" step="0.01"
 value={inputs.metrotileCarriageGBP??DEFAULT_METROTILE_CARRIAGE_GBP} onChange={e=>patch({metrotileCarriageGBP:e.target.value})}/>
 </label>
 <small>Default £{DEFAULT_METROTILE_CARRIAGE_GBP}. Enter this roof’s share for a combined order, or clear the field to use the default.</small>
 </div>}
 {admin&&Number(inputs.widthMM)>0&&Number(inputs.widthMM)>=Number(inputs.projMM)&&<details className="de-option-panel de-ridge-panel">
  <summary>Ridge settings</summary>
  <div className="de-design-grid">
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
  </div>
 {Number(inputs.widthMM)>Number(inputs.projMM)&&<small>Leave the ridge point setbacks blank for equal pitches. Changing a setback moves the locked boss truss and resets manual member and vent positions.{g.valid&&` Side pitches: ${g.facetPitches.left.toFixed(2)}° left, ${g.facetPitches.right.toFixed(2)}° right.`}</small>}
 {g.valid&&g.shortRidge&&<p><small>Rear pitch {g.facetPitches.rear.toFixed(1)}°. Check ridge-end connections and covering details before manufacture.</small></p>}
 </details>}
 <DoubleEdwardianValleyReview controlsOnly inputs={inputs} onChange={patch}/>
 <div className="de-glazing-options">
  <button type="button" className="de-glazing-toggle" aria-expanded={glazingOptionsOpen}
   aria-controls="de-glazing-controls" onClick={()=>{
    if(glazingOptionsOpen)closePicker();
    setGlazingOptionsOpen(!glazingOptionsOpen);
   }}>
   <span aria-hidden="true">{glazingOptionsOpen?'▾':'▸'}</span> Glazing Options
  </button>
  <div id="de-glazing-controls" hidden={!glazingOptionsOpen}>
 <div className="de-option-grid">
 <section className="de-option-panel" aria-labelledby="de-fixed-glazing">
  <h2 id="de-fixed-glazing">Fixed glazing</h2>
  <label className="de-option-field">Size and finish
   <select style={inputStyle} value={preferredGlass} onChange={event=>setPreferredGlass(event.target.value)}>
    {fixedGlassOptions.map(option=><option key={option.key} value={option.key}>600 mm · {option.label}</option>)}
   </select>
  </label>
  <div className="de-option-actions">
   <button type="button" className="de-primary" disabled={!layoutKey}
    aria-expanded={choosingBay&&editingGlass===null} onClick={()=>openPicker(null)}>Add unit</button>
  </div>
  {!layoutKey&&<p>Enter roof dimensions to add a unit.</p>}
  {!!savedGlass.length&&<ul>
   {savedGlass.map(selection=>{
    const unit=units.find(item=>item.sourceBay===Number(selection.bayNumber));
    const label=unit?.glass.label??fixedGlassOptions.find(option=>option.key===selection.glassKey)?.label;
    return <li key={selection.bayNumber}>
     B{unit?.bayNumber??selection.bayNumber} · {label}{unit&&unit.bayNumber!==unit.sourceBay&&choosingBay?` (B${unit.sourceBay} on the bay picker)`:''}{' '}
     <button type="button" className="de-secondary" disabled={!layoutKey}
      onClick={()=>openPicker(selection)}>Change bay</button>{' '}
     <button type="button" className="de-secondary" onClick={()=>removeGlass(selection.bayNumber)}>Remove unit</button>
    </li>;
   })}
  </ul>}
  {choosingBay&&<DoubleEdwardianPlan {...bayControls} geometry={baseGeometry} valleyFinish={inputs.valleyFinish}
   glassOutlines={units.map(unit=>unit.outline)}/>}
  {choosingBay&&<label className="de-option-field">Choose a bay here or on the plan
   <select style={inputStyle} value={editingGlass??''} onChange={event=>selectGlass(event.target.value)}>
    <option value="">Select a bay</option>
    {baseGeometry.layout.groups.flatMap(facet=>selectionNumbers[facet.id]
     .map(bay=><option key={bay} value={bay}>B{bay} · {facet.name}</option>))}
   </select>
  </label>}
  {(glassError||model?.fixedPricing?.error)&&<p role="status">{glassError||model.fixedPricing.error}</p>}
 </section>
 <section className="de-option-panel" aria-labelledby="de-roof-vents">
  <h2 id="de-roof-vents">Roof vents</h2>
  {admin&&<label style={{display:'block',marginBottom:10}}><input type="checkbox" checked={inputs.doubleEdwardianPairedFrontVents===true} onChange={e=>{
   const memberPositionsMM={...inputs.memberPositionsMM};
   delete memberPositionsMM.front;
   delete memberPositionsMM.rear;
   patch({doubleEdwardianPairedFrontVents:e.target.checked,memberPositionsMM,doubleEdwardianVentCentres:undefined,summaryPricingState:undefined});
  }}/> Place front vents between paired trusses</label>}
  <label className="de-option-field">Facet
   <select style={inputStyle} value={ventFacet} onChange={e=>{setVentFacet(e.target.value);setVentCode('');}}>
    <option value="">Select a facet</option>
    {doubleEdwardianVentFacets.map(f=><option key={f.id} value={f.id}>{f.label}</option>)}
   </select>
  </label>
  {!admin&&<>
   <label className="de-option-field" style={{marginTop:8}}>Size and finish
    <select style={inputStyle} value={ventCode} onChange={event=>setVentCode(event.target.value)}>
     <option value="">Select a roof vent</option>
     {roofVentOptions.filter(option=>!option.legacy||ventSelection[option.code]>0).map(option=>
      <option key={option.code} value={option.code}>{roofVentLabel(option)}</option>)}
    </select>
   </label>
   <div className="de-option-actions">
    <button type="button" className="de-primary" disabled={!layoutReady||!ventFacet||!ventCode} onClick={()=>changeTradeVent(1)}>Add vent</button>
    <button type="button" className="de-secondary" disabled={!ventCount} onClick={()=>changeTradeVent(-1)}>Remove vent</button>
   </div>
   {ventCount>0&&<p>{ventCount} {ventCount===1?'vent':'vents'} of this size and finish on this facet</p>}
  </>}
  {admin&&ventFacet&&<div style={{marginTop:10}}>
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
 </section>
 </div>
  </div>
 </div>
 <div className="de-customer-row">
 {field(admin?'Delivery postcode':'Delivery postcode (required)','deliveryPostcode','text')}
 {field('Customer reference','customerReference','text')}
 {admin&&<label>Customer<CustomerPicker style={{display:'block',width:'100%'}} customers={customers} value={inputs.selectedCustomerId||'retail'} onChange={e=>patch({selectedCustomerId:e.target.value})}/></label>}
 </div>
 </div>
 <DoubleEdwardianActions inputs={quoteInputs} materials={materials} customers={quoteCustomers} onChange={patch} onQuoteView={()=>{setEditing(false);setGlazingOptionsOpen(false);closePicker();}} onResetView={()=>{setEditing(false);setVentFacet('');setVentCode('');setGlazingOptionsOpen(false);setGlassMoveError('');closePicker();}}/></section>
 <style>{`
 .de-design-grid,.de-customer-row,.de-option-grid,.de-option-fields{display:grid;gap:10px 12px}
 .de-design-grid{grid-template-columns:repeat(5,minmax(0,1fr));align-items:end}
 .de-design-grid label,.de-customer-row label,.de-option-fields label{min-width:0}
 .de-design-grid label>input:not([type=checkbox]),.de-design-grid label>select,.de-customer-row label>input,.de-customer-row label>span,.de-option-fields select,.de-option-field select{margin-top:4px}
 .de-valley-controls{margin-top:14px;padding:10px 12px;border:1px solid #d1d5db;border-radius:8px}
 .de-valley-controls select{display:block;width:100%;min-height:34px;margin-top:4px;padding:5px 8px;border:1px solid #d1d5db;border-radius:8px;background:#fff;color:#111827;font:inherit}
 .de-glazing-options{margin-top:14px;border:1px solid #d1d5db;border-radius:8px}
 .de-glazing-toggle{display:block;width:100%;padding:9px 12px;text-align:left;font:inherit;font-weight:600;color:#334155;background:#fff;border:0;border-radius:8px;cursor:pointer}
 .de-glazing-toggle span{margin-right:5px}
 .de-glazing-options .de-option-grid{margin:0;padding:0 10px 10px}
 .de-option-grid{grid-template-columns:repeat(2,minmax(0,1fr));margin-top:14px}
 .de-option-panel,.de-outlets{min-width:0;margin:0;border:1px solid #d1d5db;border-radius:8px;background:#fff}
 .de-option-panel{padding:10px 12px}
 .de-option-panel h2,.de-option-panel summary{font-size:14px;font-weight:600;margin:0 0 8px}
 .de-option-panel summary{cursor:pointer}
 .de-option-panel:not([open]) summary{margin-bottom:0}
 .de-option-panel p{margin:8px 0;color:#475569}
 .de-option-fields{grid-template-columns:repeat(2,minmax(0,1fr));margin-top:10px}
 .de-option-field{display:block}
 .de-secondary{padding:6px 10px;border:1px solid #cbd5e1;border-radius:6px;background:#fff;color:#334155;font:inherit;cursor:pointer}
 .de-glass-arrow{width:100%;height:100%;padding:0;border:1px solid #0284c7;border-radius:5px;background:#0284c7;color:white;font:700 18px/1 system-ui;cursor:pointer}
 .de-glass-arrow:disabled{border-color:#cbd5e1;background:#e2e8f0;color:#64748b;cursor:default}
 .de-option-actions{display:flex;flex-wrap:wrap;gap:8px;margin:8px 0}
 .de-primary{padding:8px 12px;border:1px solid #0284c7;border-radius:8px;background:#0284c7;color:white;font:inherit;font-weight:600;cursor:pointer}
 .de-option-actions button:disabled{opacity:.45;cursor:default}
 .de-customer-row{grid-template-columns:1fr 1fr 1.35fr;align-items:end;margin-top:14px}
 .de-design-trade .de-customer-row{grid-template-columns:repeat(2,minmax(0,1fr))}
 .de-ridge-panel{margin-top:14px}
 .de-ridge-panel .de-design-grid{margin:10px 0 8px}
 .de-outlets{padding:0 8px;min-height:34px;box-sizing:border-box}
 .de-outlets label{display:inline-flex;align-items:center;margin-right:8px}
 .de-edit{width:100%;background:#0f766e;border:1px solid #0f766e;border-radius:10px;color:white;padding:10px 14px;font-weight:600;cursor:pointer}
 .de-edit[aria-expanded=true]{margin-bottom:14px}
 @media(max-width:760px){.de-design-grid{grid-template-columns:repeat(2,minmax(0,1fr))}.de-option-fields{grid-template-columns:1fr}}
 @media(max-width:520px){.de-customer-row,.de-design-trade .de-customer-row,.de-option-grid{grid-template-columns:1fr}}
 `}</style>
 {admin&&<><FrameThicknessEditor admin value={inputs.frameThicknessMM??70} onApply={value=>setInputs(v=>({...v,frameThicknessMM:value}))}/><DoubleEdwardianMemberEditor inputs={inputs} geometry={baseGeometry} onChange={positions=>setInputs(v=>({...v,memberPositionsMM:positions,summaryPricingState:undefined}))}/></>}
 {!quoted&&layoutReady&&(choosingBay||units.length||g.layout.ventOpenings.length>0||g.layout.unplacedVents.length>0)&&
  <section style={card}><strong>Plan preview</strong><DoubleEdwardianPlan {...glassPlanControls} geometry={g} valleyFinish={inputs.valleyFinish} onMoveVent={moveVent} ringBeamSchedule={units.length?model.audits.ring:undefined} glassOutlines={units.map(unit=>unit.outline)}/>{glassMoveError&&!!units.length&&<p role="status">{glassMoveError}</p>}</section>}
 {quoted?<section style={card}><strong>Plan preview</strong><DoubleEdwardianPlan {...glassPlanControls} geometry={g} valleyFinish={inputs.valleyFinish} onMoveVent={moveVent} ringBeamSchedule={units.length?model.audits.ring:undefined} glassOutlines={units.map(unit=>unit.outline)}/>{glassMoveError&&!!units.length&&<p role="status">{glassMoveError}</p>}<p><strong>Internal:</strong> {g.widthMM} × {g.projectionMM} mm · <strong>External:</strong> {g.externalWidthMM} × {g.externalProjectionMM} mm<br/><strong>Pitch:</strong> {g.pitchDeg}° · <strong>Tile:</strong> {doubleEdwardianTileLabels[quoteInputs.tileProductId||'britmetShingle']} — {quoteInputs.tileColour}<br/><strong>Fascia/Soffit:</strong> {quoteInputs.fasciaColour} · <strong>Gutter:</strong> {inputs.gutterProfile||'square'} / {quoteInputs.gutterColour}</p>
 {!!units.length&&<p><strong>Fixed glazing:</strong> {units.map(unit=>`B${unit.bayNumber} · 600 mm · ${unit.glass.label}`).join(", ")}
 {model.fixedPricing?.net!=null&&` · £${model.fixedPricing.net.toFixed(2)} ex VAT`}</p>}
 {admin&&g.layout.warnings.map(note=><p key={note} role="alert" style={{color:'#b45309'}}>{note}</p>)}

 </section>:inputs.quoteDisplayed?<p role="status">{g.error||(g.valid?'The member layout has not loaded. Replace all files from the latest update, then restart the app.':'Enter valid roof dimensions.')}</p>:null}{quoted&&<DoubleEdwardianPricing inputs={quoteInputs} materials={materials} customers={quoteCustomers} onChange={patch}/>}</main></>;
}
