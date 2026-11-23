import {includeVictorianVentPricing,recordVictorianVents} from './victorianVentQuotation';
import {combinationVentFacets,combinationVentLabels} from '../geometry/combinationVentFacets';
import {buildGableQuotation,buildGableQuoteRecord} from './gableQuotation';
import {buildEdwardianSummaryMaterialsModel} from './edwardianSummaryMaterialsModel';
import {buildVictorianSummaryMaterialsModel} from './victorianSummaryMaterialsModel';
import {buildCombinationMaterialsModel,combinationReferenceInputs} from './combinationMaterialsModel';
export function buildCombinationSummaryMaterialsModel(args={}){
 const {inputs={},materials={}}=args;
 const base=buildCombinationMaterialsModel({inputs,materials});
 if(!base.valid)return {...base,materialsCostForPricing:0};
 const family=base.comparisonStyle;
 const model=family==='edwardian'?buildEdwardianSummaryMaterialsModel({...args,inputs:combinationReferenceInputs(inputs,family,base.geometry)}):family==='victorian'?buildVictorianSummaryMaterialsModel({...args,inputs:combinationReferenceInputs(inputs,family,base.geometry)}):buildVictorianSummaryMaterialsModel({...args,geometryBuilder:()=>base.geometry});
 return {...model,weightComplete:model.weightComplete??(model.missingWeights?.length===0),notes:[...(model.notes||[]),...(base.geometry?.variablePitchPricingValidated?['Survey-adjusted quotation: quantities use actual facet pitches and aligned eaves. Nominal corner fittings require adaptation review. Manufacture cut release remains pending; no fabrication surcharge has been invented.']:[]),'Half/half quotations use the Victorian labour baseline initially. Side choices, manual rafters and Summary supply adjustments are retained with the quotation.'],comparisonStyle:family,combinationGeometry:base.geometry};
}
export function buildCombinationQuotation(args={}){
 const q=buildGableQuotation({...args,roofFamily:'combination',modelBuilder:buildCombinationSummaryMaterialsModel});
 if(q.valid&&args.inputs?.tileProductId==='metrotileShingle')return {...q,ready:false,model:{...q.model,pricingReady:false,supplyReviews:[...q.model.supplyReviews,'This tile system is not offered on the half/half roof. Choose Britmet, LiteSlate or Tapco for a mixed roof.']}};
 const geometry=q.model.combinationGeometry;
 if(!q.valid||!geometry||!args.inputs?.combinationVentQuantities)return q;
 const selections=args.inputs.combinationVentQuantities;
 const facets=combinationVentFacets(geometry).map(f=>({...f,id:f.key}));
 const priced=includeVictorianVentPricing(q,args.inputs,args.materials,{selections,facets});
 if(priced.valid)return priced;
 return {...priced,errors:priced.errors.map(error=>{
  const key=Object.keys(selections).find(id=>error.startsWith(id+' is unavailable'));
  return key?`${combinationVentLabels[key]??key} is unavailable. Remove its vents before quoting.`:error;
 })};
}
export function buildCombinationQuoteRecord(args){
 const record=buildGableQuoteRecord({...args,family:'combination'});
 record.inputs_json={...record.inputs_json,quoteDisplayed:true};
 const book=args.inputs.combinationBookDetails;
 if(book){record.requested_delivery_date=book.requested_delivery_date||null;record.order_notes=book.order_notes||'';record.delivery_address_json=book.delivery_address_json||{};}
 // A new quotation never inherits a job number from a copied book draft.
 record.pricing_json.weights_provisional=!args.quotation.model.weightComplete;
 return recordVictorianVents(record,args.inputs,args.quotation.ventPricing,'combinationVentQuantities');
}
export const isCombinationQuote=record=>String(record?.inputs_json?.roofStyle||record?.roof_style||'').toLowerCase()==='combination';
