import {buildSummaryMaterialsModel,normalizeSummaryInputs} from './Calculations/summaryMaterialsModel';
import {buildDoubleEdwardianMaterialsModel} from './Calculations/doubleEdwardianMaterialsModel';
import {convertTimberStock,timberStockKind} from './scheduleTimberStock';
import {buildGableSummaryMaterialsModel} from './Calculations/gableSummaryMaterialsModel';
import {buildEdwardianSummaryMaterialsModel} from './Calculations/edwardianSummaryMaterialsModel';
import {buildVictorianSummaryMaterialsModel} from './Calculations/victorianSummaryMaterialsModel';
import {buildVictorianFiveSummaryMaterialsModel} from './Calculations/victorianFiveQuotation';
import {buildCombinationSummaryMaterialsModel} from './Calculations/combinationQuotation';
function buildHippedLeanToPurchaseModel({inputs,materials}){
 const dimensions=normalizeSummaryInputs(inputs);
 if(![dimensions.widthMM,dimensions.projMM,Number(inputs.pitchDeg ?? inputs.pitch_deg ?? 15)].every(n=>Number.isFinite(n)&&n>0))return {valid:false};
 const model=buildSummaryMaterialsModel({inputs:{...inputs,roofStyle:'hippedLeanTo'},materials});
 const geometry=model.manufactureGeometry;
 return {...model,valid:!!geometry&&geometry.valid!==false&&geometry.manualRafterLayout?.valid!==false};
}

function hippedLeanToOrderQuantity(row,model,materials){
 const orderQty=row.order_qty??row.orderQty;
 const adjustment=Number(model.quantityAdjustments?.[row.key])||0;
 const ply9=materials.ply9mm,ply18=materials.ply18mm;
 const stock={
  steico_220_total_m:[materials.steico?.stock_len_m??12,'lengths'],
  pse30x90_ringbeam:[materials.pse30x90?.stock_len_m||4.8,'lengths'],
  laths_25x50_lengths:[materials.lath_stock_length_m||4.8,'lengths'],
  ply9mm_strips_total_m2:[(ply9?.sheet_len_m??2.4)*(ply9?.sheet_width_m??1.2),'sheets'],
  ply18mm_wallplate_infill:[(ply18?.sheet_len_m??2.4)*(ply18?.sheet_width_m??1.2),'sheets'],
  tile_starter:[3,'lengths'],
 }[row.key];
 if(stock&&orderQty!=null){
  const [size,unit]=stock;
  const qty=adjustment&&size>0?Math.ceil(Number(row.qty)/size-1e-9):orderQty;
  return {qty,unit};
 }
 const unit=row.orderUnit??(row.pir50Supply?'sheets':row.units??row.unitLabel??row.unit);
 const adjustedSupply=adjustment&&!row.isAddedItem&&!row.pir50Supply&&!row.pir100SheetAllowance&&!row.orderUnit;
 return {qty:adjustedSupply?row.qty:orderQty??row.qty,unit};
}

// Explicit draft import from the saved design and its saved material settings.
// Never regenerate an existing checklist automatically or use today's prices.
export function importPurchaseDraft(job){
 const builders={gable:buildGableSummaryMaterialsModel,edwardian:buildEdwardianSummaryMaterialsModel,victorian:buildVictorianSummaryMaterialsModel,'victorian-five':buildVictorianFiveSummaryMaterialsModel,combination:buildCombinationSummaryMaterialsModel,'double-edwardian':buildDoubleEdwardianMaterialsModel};
 const inputs=job?.inputs_json||{},style=inputs.roofStyle||inputs.roof_style||job?.roof_style;
 const hippedLeanTo=style==='hippedLeanTo'||style==='hipped-lean-to';
 const builder=hippedLeanTo?buildHippedLeanToPurchaseModel:builders[style];
 if(!job?.materials_snapshot_json)return {error:'This saved roof has no material settings snapshot. Enter requirements manually.'};
 if(!builder)return {error:'Automatic draft is unavailable for this saved roof. Enter requirements manually.'};
 const model=builder({inputs,materials:job.materials_snapshot_json});
 if(!model.valid)return {error:'The saved material model cannot be resolved. Enter requirements manually.'};
 const items=[];
 for(const [section,data] of Object.entries(model.sections||{}))for(const r of data.lines||[]){
  if(r.excluded||model.supplyExclusions?.[r.key]||r.extraExcluded||r.usage==='factory'||['double_metrotile_carriage','metrotile_supplier_carriage'].includes(r.key)||r.price_unconfigured&&r.qty==null)continue;
  const label=String(r.label||r.name||'');
  const {qty,unit}=hippedLeanTo?hippedLeanToOrderQuantity(r,model,job.materials_snapshot_json):{qty:r.order_qty??r.qty,unit:r.units??r.unit};
  const group=section==='tiles'||(section==='metal'&&/\btile starter\b/i.test(label))?'Tiles':section==='timber'?(timberStockKind(label)||/joist|9mm|18mm|plywood|ply|\bOSB\b|\bPSE\b|\blaths?\b/i.test(label)?'Timber':null):section==='gutters'?'Gutters':section==='plastics'?'Plastics':section==='metal'?'Metal items':/PIR|SuperQuilt|insulation/i.test(label)?'Insulation':section==='misc'&&(r.isAddedItem||hippedLeanTo&&r.key==='alu_roll_tape')?'Miscellaneous':/foam|membrane|rubber|EPDM|deck adhesive|bond adhesive/i.test(label)?'Miscellaneous':null;
  if(!group||!(Number(qty)>0))continue;
  // Victorian summaries can combine both quilt sizes into one line. Split
  // only when the saved mix accounts for the entire order quantity.
  const quiltMix=/superquilt/i.test(label)&&String(r.basis||'').match(/^(\d+(?:\.\d+)?) ×12m² \+ (\d+(?:\.\d+)?) ×15m² rolls$/);
  if(quiltMix&&Number(quiltMix[1])+Number(quiltMix[2])===Number(qty)){
   for(const [i,size] of [12,15].entries()){
    const rolls=Number(quiltMix[i+1]);
    if(rolls>0)items.push({id:'source-'+items.length,group,description:`SuperQuilt — ${size}m² roll`,specification:'',qty:String(rolls),unit:'rolls',status:'needed'});
   }
   continue;
  }
  items.push({id:'source-'+items.length,group,description:label,specification:group==='Tiles'&&(inputs.tileColour||inputs.tileColor)?`Roof tile colour: ${inputs.tileColour||inputs.tileColor}`:'',qty:String(qty),unit:typeof unit==='string'?unit:'each',status:'needed'});
 }
 // Manufactured timber is commonly marked factory-fitted: use its raw purchase
 // allowance only where present, without duplicating the above source key.
 const timber=model.sections?.timber?.lines||[];
 for(const r of timber){if(!hippedLeanTo&&!r.excluded&&/I-joist|9mm.*ply|18mm.*ply/i.test(String(r.label))&&Number(r.order_qty??r.qty)>0&&!items.some(i=>i.description===r.label))items.push({id:'source-'+items.length,group:'Timber',description:r.label,specification:'Check stock lengths / sheet conversion',qty:String(r.order_qty??r.qty),unit:typeof r.units==='string'?r.units:'m',status:'needed'});}
 const vents=job.pricing_json?.roofVents;
 if((hippedLeanTo||style==='double-edwardian')&&inputs.customerSuppliesVents!==true&&!vents?.customerSupplies){
  for(const row of vents?.rows||[]){
   if(row.key==='glazing_vent_carriage_cost'||!(Number(row.quantity)>0))continue;
   items.push({id:'source-'+items.length,group:'Glazing',description:row.label,specification:'',qty:String(row.quantity),unit:'each',status:'needed'});
  }
 }
 if(!items.length)return {error:'No suitable purchasing lines found. Enter requirements manually.'};
 return {items:convertTimberStock(items,job.materials_snapshot_json)};
}
