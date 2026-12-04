import {valleySurfaces} from './doubleEdwardianValleyOrder';
import {addRoofVentPricing} from './roofVentPricing';
import {includeVictorianVentPricing,recordVictorianVents} from './victorianVentQuotation';
import {doubleEdwardianVentFacets} from '../geometry/doubleEdwardianVentLayout';
import {buildGableQuotation,buildGableQuoteRecord} from './gableQuotation';
import {britmetBenchmarkInputs} from './roofLabourPricing';
import {buildDoubleEdwardianMaterialsModel} from './doubleEdwardianMaterialsModel';
function valleyQuoteError(inputs={}){
 if(inputs.valleyFinish!=='epdm'&&inputs.valleyFinish!=='grp'){
  return 'Choose a rear valley covering before quoting.';
 }
 if(inputs.valleyFinish==='epdm'&&!Object.hasOwn(valleySurfaces,inputs.valleySurface)){
  return 'Select what the rear valley meets so the EPDM materials can be priced.';
 }
 return '';
}
function roundDoubleEdwardianTotals(pricing){
 const netPence=Math.round(Number(pricing.net.toFixed(2))*100);
 const vatPence=Math.round(netPence*pricing.vatRate);
 return {...pricing,net:netPence/100,vat:vatPence/100,gross:(netPence+vatPence)/100};
}
export function buildDoubleEdwardianQuotation(args={}){
 const options={...args,roofFamily:'double-edwardian',modelBuilder:buildDoubleEdwardianMaterialsModel};
 const base=buildGableQuotation(options);
 const quoteBlockReason=valleyQuoteError(args.inputs);
 const q=quoteBlockReason?{...base,ready:false,quoteBlockReason}:base;
 // Keep the selected slate material review accessible while its steel pricing
 // benchmark is incomplete. Never turn a partial benchmark into a selling price.
 if(!q.valid&&q.model?.valid){
  const benchmark=buildGableQuotation({...options,inputs:britmetBenchmarkInputs(args.inputs||{})});
  return {...benchmark,...q,valid:true,ready:false,labour:benchmark.labour,delivery:benchmark.delivery,model:{...q.model,supplyReviews:[...q.model.supplyReviews,...q.errors]}};
 }
 const selections=args.inputs?.doubleEdwardianVentQuantities;
 if(!q.valid)return q;
 const fixedPricing=q.model.fixedPricing;
 const priced=fixedPricing?.net!=null?{...q,pricing:addRoofVentPricing(q.pricing,fixedPricing)}:q;
 const facets=doubleEdwardianVentFacets.map(f=>({...f,pitchDeg:q.model.audits.geometry.facetPitches[f.id]}));
 const quotation=selections?includeVictorianVentPricing(priced,args.inputs,args.materials,{selections,facets}):priced;
 if(!quotation.valid)return quotation;
 return {...quotation,pricing:roundDoubleEdwardianTotals(quotation.pricing)};
}

export function buildDoubleEdwardianQuoteRecord(args){
 const error=valleyQuoteError(args.inputs);
 if(error)throw new Error(error);
 const record=buildGableQuoteRecord({...args,family:'double-edwardian'});
 record.inputs_json={...record.inputs_json,quoteDisplayed:true};
 const rows=Object.values(args.quotation.model.sections).flatMap(section=>section.lines).filter(row=>row.qty>0&&!row.excluded);
 const hasValleyBoards=rows.some(row=>row.key==='double_valley_osb');
 const hasRubber=rows.some(row=>row.key.startsWith('double_valley_epdm_'));
 record.pricing_json={...record.pricing_json,provisional:true,scope:hasValleyBoards||hasRubber?'roof-package-with-valley-materials':'roof-package-only',manufacture_ready:false,waterproofed_valley_included:false,valley_osb_included:hasValleyBoards,valley_epdm_included:hasRubber,weights_provisional:!args.quotation.model.weightComplete};
 const saved=recordVictorianVents(record,args.inputs,args.quotation.ventPricing,'doubleEdwardianVentQuantities');
 const fixed=args.quotation.model.fixedPricing;
 if(fixed?.net!=null){
  saved.pricing_json.fixedGlazing=fixed;
  saved.pricing_json.materialSections={...saved.pricing_json.materialSections,fixedGlazing:fixed.cost};
 }
 return saved;
}
export const isDoubleEdwardianQuote=record=>String(record?.inputs_json?.roofStyle||record?.roof_style||'')==='double-edwardian';
