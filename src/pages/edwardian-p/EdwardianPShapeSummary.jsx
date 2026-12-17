import React,{useState} from 'react';
import {NavLink} from 'react-router-dom';
import {SummaryElementSection,SummaryPricingOverview} from '../../components/SummaryTemplate';
import {getLabourPricingConfig,getMarkupPricingConfig,getDeliveryPricingConfig,saveLabourPricingConfig,saveMarkupPricingConfig,saveDeliveryPricingConfig} from '../../lib/pricing';
import {buildEdwardianPShapeQuoteMaterials} from '../../lib/Calculations/edwardianPShapeQuoteMaterials';
import {buildPShapePerimeter} from '../../lib/Calculations/edwardianPShapePerimeter';
import {buildEdwardianPShapeInternal} from '../../lib/Calculations/edwardianPShapeInternal';
import {TILE_PRODUCTS} from '../../lib/Calculations/tileProductConfig';
import {getBetaEstimate,readEstimateDraft,resolvePShapeDelivery,writeEstimateDraft} from './EdwardianPShapeBetaEstimate';

import {pShapeMaterialDisplay} from './pShapeMaterialDisplay';

const titles={timber:'Timber Elements',tiles:'Tile Elements',plastics:'Plastics Elements',
 metal:'Metal Elements',gutters:'Guttering Elements',misc:'Miscellaneous'};
const stockUnits=/^(each|pieces|tiles|boxes|kit|rolls|cans|tub|(?:[\d.]+ ?m|\d+ mm) (?:rolls?|lengths?|strips))$/i;
const isSupplied=value=>value!==''&&value!=null&&Number.isFinite(Number(value))&&Number(value)>=0;

export function pShapeSummarySections({automatic,perimeter,internal,estimate,roof,product,materials={},inputs={}}){
 const sections=Object.fromEntries(Object.keys(titles).map(key=>[key,[]]));
 const add=(key,line)=>{
  const display=pShapeMaterialDisplay(line,{materials,perimeter,inputs,internal,covering:automatic.covering});
  sections[key].push({...line,key:line.label,units:line.unit,
   orderQty:display.orderQty??(stockUnits.test(line.unit??'')?line.qty:undefined),
   weightKg:display.weightKg,weightText:display.weightKg==null?'—':`${display.weightKg.toFixed(2)} kg`,
   priceMissing:line.cost==null});
 };
 const row=(label,qty,unit,cost,orderQty)=>({label,qty,unit,cost,orderQty});
 if(estimate)add('timber',row('Steico 220 I-joists · includes configured waste in cost',estimate.timberM,'m',estimate.timberCost));
 if(perimeter.valid)for(const line of perimeter.lines){
  const key=/^(Ringbeam|Wallplate)/.test(line.label)?'timber':
   /^(g_|dp_)/.test(line.key??'')||/gutter corner/i.test(line.label)?'gutters':
   /polytop/i.test(line.label)?'misc':'plastics';
  add(key,line);
 }
 if(automatic.covering.valid)for(const line of automatic.covering.lines){
  const key=/laths|OSB/i.test(line.label)?'timber':/spar hook/i.test(line.label)?'metal':
   /fixings|membrane|foam tape/i.test(line.label)?'misc':'tiles';
  add(key,line.label==='Field tiles'?{...line,label:`${product} field tiles`,orderQty:line.qty}:line);
 }
 const kit=roof.materialsTakeoff.dryValley;
 add('tiles',row('Dry Valley kits',kit.quantity,`${kit.stockLengthMM/1000} m kits`,kit.costGBP,kit.quantity));
 for(const line of automatic.installationLines){
  const key=/barge|dry verge|touch-up/i.test(line.label)?'tiles':
   /starter|watercourse|hangers|hooks|brackets|terminals|braces/i.test(line.label)&&!/rivets/i.test(line.label)?'metal':'misc';
  add(key,line);
 }
 if(internal.valid){
  add('timber',row('Internal fixing laths',internal.laths.totalM,'m',internal.laths.cost));
  add('misc',row('50 mm PIR · cradles and ringbeam',internal.pir50.areaM2,'m²',internal.pir50.cost,internal.pir50.sheets));
  add('misc',row('100 mm PIR · between members',internal.pir100.areaM2,'m²',internal.pir100.cost,internal.pir100.sheets));
  add('misc',row('SuperQuilt',internal.ceilingM2,'m²',internal.quilt.cost,
   [internal.quilt.rolls12&&`${internal.quilt.rolls12} × 12 m²`,internal.quilt.rolls15&&`${internal.quilt.rolls15} × 15 m²`].filter(Boolean).join(' + ')));
 }
 return sections;
}

export default function EdwardianPShapeSummary({roof,inputs,materials,signature,loadedFields,customer,customerReady}){
 const [fields,setFields]=useState(()=>readEstimateDraft(signature,loadedFields));
 const [labourConfig,setLabourConfig]=useState(getLabourPricingConfig);
 const [markupConfig,setMarkupConfig]=useState(getMarkupPricingConfig);
 const [deliveryConfig,setDeliveryConfig]=useState(getDeliveryPricingConfig);
 const updateFields=(key,value)=>{
  const next={...fields,[key]:value};
  writeEstimateDraft(signature,next);
  setFields(next);
 };
 const delivery=resolvePShapeDelivery(fields,deliveryConfig,inputs.deliveryPostcode,customer);
 const automatic=buildEdwardianPShapeQuoteMaterials({roof,inputs,materials});
 const perimeter=buildPShapePerimeter({...inputs,roof,materials,colour:inputs.fasciaColour,profile:inputs.gutterProfile});
 const internal=buildEdwardianPShapeInternal({roof,inputs,materials});
 const estimate=getBetaEstimate({roof,materials,labourConfig,markup:markupConfig.profitPct,
  remainingMaterials:isSupplied(fields.remainingMaterials)?fields.remainingMaterials:0,delivery:delivery.deliveryCost,tailHipDays:fields.tailHipDays,labourDaysOverride:fields.labourDaysOverride,
  automaticMaterialsCost:automatic.total,discount:Number(customer?.discountPct??customer?.discount_pct??0)});
 const product=TILE_PRODUCTS[inputs.tileProductId].label;
 const sections=pShapeSummarySections({automatic,perimeter,internal,estimate,roof,product,materials,inputs});
 const allowance=isSupplied(fields.remainingMaterials)?Number(fields.remainingMaterials):0;
 const materialsCost=automatic.total+(estimate.timberCost??0)+estimate.dryValleyCost+allowance;
 const price=customerReady&&automatic.manual.length===0?estimate.price:null;
 return <div className="p-regular-summary">
  <h1>Summary — Cost &amp; Weight Breakdown</h1>
  <p>{customer?.name||(customerReady?'Retail':'Customer loading')} · {inputs.customerReference||'No reference'} · Edwardian P-Shape</p>
  <p>Overall {roof.widthMM} × {roof.projectionMM} mm · Tail {roof.tailWidthMM} × {roof.tailProjectionMM} mm · {inputs.tailHip?'Hipped tail':inputs.tailAgainstWall?'Tail against a wall':'Open-ended tail'} · {product} · {inputs.tileColour}</p>
  <p className="p-help">Weights use installed quantities where known. Order quantities for timber, ply and laths are stock allowances. Blank weights are pending.</p>
  {Object.entries(sections).map(([key,rows])=><SummaryElementSection key={key} title={titles[key]} rows={rows}
   totals={{cost:rows.reduce((sum,line)=>sum+(line.cost??0),0),weight:rows.some(line=>line.weightKg!=null)?rows.reduce((sum,line)=>sum+(line.weightKg??0),0):null}} readOnly showAddItem={false}/>)}
  <SummaryPricingOverview showWeightDetails={false} baseCost={materialsCost} materialsCost={materialsCost}
   labour={estimate.labour} delivery={delivery} labourConfig={labourConfig} markupConfig={markupConfig}
   deliveryConfig={deliveryConfig} overrideDays={fields.labourDaysOverride??''}
   onLabourConfig={patch=>{const next={...labourConfig,...patch};saveLabourPricingConfig(next);setLabourConfig(next);}}
   onMarkupConfig={patch=>{const next={...markupConfig,...patch};saveMarkupPricingConfig(next);setMarkupConfig(next);}}
   onDeliveryConfig={patch=>{const next={...deliveryConfig,...patch};saveDeliveryPricingConfig(next);setDeliveryConfig(next);}}
   onOverride={value=>updateFields('labourDaysOverride',value)}
   deliveryFields={<p className="sfo-muted">{delivery.deliveryCost==null
    ?'Calculate delivery from the postcode using Quote on Design/Options.'
    :inputs.deliveryPostcode?.trim()
     ?`Delivery uses the route to ${inputs.deliveryPostcode}.`
     :delivery.oneWayMiles>0
      ?`Delivery uses the customer's saved return distance of ${delivery.returnMiles} miles.`
      :'Delivery uses the standard zero-mile calculation.' }</p>}
   pricing={price??{}} sellingPriceReady={Boolean(price)}
   sellingPriceMessage="Use Quote on Design/Options and check any missing Materials rates.">
   {automatic.manual.length>0&&<p role="status">Configure the missing quantities or Materials rates: {automatic.manual.join(', ')}.</p>}
   {estimate.timberCost===null&&<p role="status">Timber cost is unavailable. Check valley geometry and the I-joist rate.</p>}
  </SummaryPricingOverview>
  {allowance>0&&<p>Additional materials allowance included in the total · £{allowance.toFixed(2)}</p>}
  {delivery.deliveryCost==null&&<p>Delivery distance is pending.</p>}
  {internal.valid&&<p>Plasterboard reference · {internal.plasterboardSheets} sheets</p>}
  <p className="p-book-controls"><NavLink to="/quote/edwardian-p">Open Design/Options</NavLink></p>
 </div>;
}
