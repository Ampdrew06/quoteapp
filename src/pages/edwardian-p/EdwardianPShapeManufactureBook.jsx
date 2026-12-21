import EdwardianPShapeRingBeams from './EdwardianPShapeRingBeams';
import EdwardianPShapeRafterDiagrams from './EdwardianPShapeRafterDiagrams';
import EdwardianPShapeHipCuts from './EdwardianPShapeHipCuts';
import EdwardianPShapeManufactureCAD from './EdwardianPShapeManufactureCAD';
import React from 'react';
import PShapeManufactureBookFront from '../../components/PShapeManufactureBookFront';
import ManufacturePlanPage from '../../components/ManufacturePlanPage';
import {readActiveDesignRecord} from '../../lib/activeDesignRecord';
import {buildPShapePerimeter} from '../../lib/Calculations/edwardianPShapePerimeter';
import EdwardianPShapeWallplate from './EdwardianPShapeWallplate';
import {TILE_PRODUCTS} from '../../lib/Calculations/tileProductConfig';

const mm=value=>Number.isFinite(value)?`${Number(value.toFixed(1))} mm`:'—';
const angle=value=>`${value.toFixed(1)}°`;
const draftKey='edwardianPShapeBookDetails';

function linkedRecord(inputs,removedRafterIds){
 const record=readActiveDesignRecord('edwardian-p');
 const saved=record?.inputs_json;
 const keys=['overallWidthMM','overallProjectionMM','tailWidthMM','tailProjectionMM','tailHip','tailAgainstWall','tailEndOverhangMM','tailSide','pitchDeg','tailPitchOverrideDeg','tailHipPitchOverrideDeg',
  'maxFinishedHeightMM','soffitMode','soffitMM','tileProductId','tileColour','fasciaColour','gutterProfile','gutterColour',
  'customerReference','selectedCustomerId','deliveryPostcode'];
 return saved&&keys.every(key=>String(inputs[key]??(key==='tailAgainstWall'?false:''))===String(saved[key]??(key==='tailAgainstWall'?false:'')))&&
  JSON.stringify([...removedRafterIds].sort())===JSON.stringify([...(saved.removedRafterIds??[])].sort())?record:null;
}

function BookTable({head,rows}){
 return <div className="p-table-scroll"><table>
  <thead><tr>{head.map(title=><th key={title} scope="col">{title}</th>)}</tr></thead>
  <tbody>{rows.map(([label,...values])=><tr key={label}><th scope="row">{label}</th>
   {values.map((value,index)=><td key={index}>{value}</td>)}</tr>)}</tbody>
 </table></div>;
}

function Sheet({title,identity,children}){
 return <section className="p-manufacture-sheet"><header><h2>{title}</h2><p>{identity}</p></header>{children}</section>;
}

export default function EdwardianPShapeManufactureBook({roof,inputs,materials,customer,removedRafterIds,valley,checklist}){
 const record=linkedRecord(inputs,removedRafterIds);
 const perimeter=buildPShapePerimeter({...inputs,roof,materials,colour:inputs.fasciaColour,profile:inputs.gutterProfile});
 const left=roof.tailSide==='left';
 const pitch=angle(roof.edwardianPitchDeg);
 const tailPitch=angle(roof.tailPitchDeg);
 const frame=mm(Number(materials.side_frame_thickness_mm??70));
 const soffit=roof.eaves?`Lean-to front ${mm(roof.eaves.tail.soffit)} · other eaves ${mm(roof.eaves.main.soffit)}`:mm(inputs.soffitDepthMM);
 const tileType=TILE_PRODUCTS[inputs.tileProductId].label;
 const spec={customerName:customer?.name??record?.customer_name??(inputs.selectedCustomerId==='retail'?'Retail':'—'),
  reference:inputs.customerReference,style:`Edwardian P-Shape · ${left?'LH':'RH'} ${inputs.tailHip?'hipped':inputs.tailAgainstWall?'wall-abutting':'open'} tail`,
  pitch:`${pitch} main · ${tailPitch} tail front`,frame,tileType,tileColour:inputs.tileColour,
  fasciaColour:inputs.fasciaColour,soffit,gutters:[inputs.gutterColour,inputs.gutterProfile].filter(Boolean).join(' '),
  downpipes:'Round',boxGutters:'Dry Valley'};
 const identity=[spec.style,spec.reference,record?.job_number?`Job ${record.job_number}`:record?.quote_number?`Quote ${record.quote_number}`:'Draft'].filter(Boolean).join(' · ');
 const runs=perimeter.valid?perimeter.runs:[];
 const fascia=Object.fromEntries((perimeter.fasciaRows??[]).map(row=>[row.edgeId,row]));
 return <div className="p-manufacture-book">
  <PShapeManufactureBookFront family="edwardian-p" draftKey={draftKey} key={record?.id??'draft'} spec={spec} record={record} postcode={inputs.deliveryPostcode}/>
  <ManufacturePlanPage details={{customer:spec.customerName,reference:spec.reference,roof:spec.style,frame,
   tiles:[tileType,inputs.tileColour].filter(Boolean).join(' — '),fascia:spec.fasciaColour,gutter:spec.gutters,weight:'See Summary · review pending',
   ringbeamPerimeter:runs.length?mm(runs.reduce((sum,run)=>sum+run.outside,0)):undefined}}
   facets={runs.map(run=>({label:run.id==='return'?'Edwardian valley side':run.label,pitch:angle(run.pitch),support:frame+' frame',soffit:mm(run.soffit)}))}
   notes={`Overall ${mm(roof.widthMM)} × ${mm(roof.projectionMM)} · Tail ${mm(roof.tailWidthMM)} × ${mm(roof.tailProjectionMM)} · Return ${mm(roof.returnMM)}. Rafter references follow the member schedule. Modelled dimensions and pitches pending factory verification.`}>
   <EdwardianPShapeManufactureCAD roof={roof} inputs={inputs} runs={runs}/>
  </ManufacturePlanPage>
  <Sheet title="Wallplate" identity={identity}>
   <EdwardianPShapeWallplate roof={roof} soffitMM={roof.eaves?.tail.soffit ?? inputs.soffitDepthMM} materials={materials}/>
  </Sheet>
  <Sheet title="Hips" identity={identity}>
   <EdwardianPShapeHipCuts roof={roof} inputs={inputs} materials={materials}/>
  </Sheet>
  <Sheet title="Trusses, rafters and jacks" identity={identity}>
   <EdwardianPShapeRafterDiagrams roof={roof} inputs={inputs} materials={materials}/>
  </Sheet>
  <Sheet title="Ring-beams" identity={identity}>
   {perimeter.valid?<><EdwardianPShapeRingBeams roof={roof} runs={runs} materials={materials}/>
    <h3>Ring-beam material allowances</h3>
    <BookTable head={['Layer or component','Allowance','Unit']} rows={perimeter.lines.filter(line=>line.label.startsWith('Ringbeam')).map(line=>[
     line.label,Number(line.qty.toFixed(3)),line.unit,
    ])}/></>:
    <p role="status">{perimeter.errors.join(' ')}</p>}
  </Sheet>
  <Sheet title="Valley assembly and fit check" identity={identity}>
   <p><strong>Provisional workshop dimensions.</strong> Confirm the valley seat and fit the marked members before cutting production timber.</p>
   {valley}
  </Sheet>
  <Sheet title="Fascia and soffit preparation" identity={identity}>
   <BookTable head={['Run','External run','Fascia cut height','Reveal liner stock','Finished soffit']} rows={runs.map(run=>[
    run.label,mm(run.outside),mm(fascia[run.id]?.finishedFasciaHeightMM),mm(fascia[run.id]?.fasciaWidthMM),mm(run.soffit),
   ])}/>
  </Sheet>
  <Sheet title="Roof checklist · Idiot List" identity={identity}>
   {checklist}
  </Sheet>
  <style>{`
   .p-manufacture-book .p-manufacture-sheet,.p-manufacture-book .p-manufacture-front{box-sizing:border-box;width:194mm;max-width:100%;margin:18px auto}
   .p-manufacture-book>.mpp-page{padding:0;border:0;border-radius:0}
   .p-manufacture-book .p-manufacture-sheet{font:13px/1.35 Arial,sans-serif;border-radius:0}
   .p-manufacture-sheet>header{border-bottom:1px solid #94a3b8;margin-bottom:12px}
   .p-manufacture-sheet>header h2{margin:0}.p-manufacture-sheet>header p{margin:4px 0 8px;color:#475569}
   .p-manufacture-sheet svg{display:block;width:100%;max-height:64mm}
   .p-book-ring-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px;margin-top:12px}
   .p-book-ring-grid figure{margin:0;padding:8px;border:1px solid #e2e8f0;break-inside:avoid}
   .p-book-ring-grid figcaption{font-weight:700}
   .p-manufacture-sheet .wallplate-ply-card{border:1px solid #cbd5e1;border-radius:6px;padding:6px;margin-top:7px;break-inside:avoid}
   .p-manufacture-sheet .wallplate-ply-card h3{font-size:12px;margin:0 0 3px}
   .p-manufacture-sheet .wallplate-ply-card svg{max-height:40mm}
   @page timberlite-p-shape-book{size:A4 portrait;margin:9mm 8mm}
   @media print{
    .p-manufacture-book{page:timberlite-p-shape-book}
    .p-manufacture-book .p-manufacture-front{margin:0 auto;break-after:page}
    .p-manufacture-book .p-manufacture-sheet{margin:0 auto;break-before:page}
    .p-manufacture-book .p-manufacture-sheet>header,.p-manufacture-book h3{break-after:avoid}
    .p-manufacture-book .p-manufacture-sheet input[type=checkbox]{appearance:auto}
   }`}</style>
 </div>;
}
