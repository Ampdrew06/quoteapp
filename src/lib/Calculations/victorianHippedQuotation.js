import {resolveVictorianHippedFinishes} from '../victorianHippedFinishes';
import {priceVictorianHippedFixedGlazing} from './victorianHippedFixedGlazingPricing';
import {fixedGlazingCustomerNote} from '../geometry/leanToFixedGlazing';
import {buildGableQuotation,buildGableQuoteRecord} from './gableQuotation';
import {buildVictorianHippedSummaryMaterialsModel} from './victorianHippedSummaryMaterialsModel';
import {addRoofVentPricing,calculateRoofVentPricing} from './roofVentPricing';

export function victorianVentFacetLabel(id) {
 const location = {F1:'Left side',F2:'Left chamfer',F3:'Front',F4:'Right chamfer',F5:'Right side'}[id];
 return location ? `${location} (Facet ${id.slice(1)})` : id;
}

export function buildVictorianHippedQuotation(args) {
 const quotation = buildGableQuotation({
  ...args, roofFamily:'victorian-hipped', modelBuilder:buildVictorianHippedSummaryMaterialsModel,
 });
 if (!quotation.valid) return quotation;

 const selected = args.inputs?.victorianHippedVentQuantities ?? {};
 const facets = quotation.model.audits.geometry.facets;
 const quantities = {};
 const specifications = [];
 const errors = [];
 for (const [id, selection] of Object.entries(selected)) {
  const facet = facets.find(item => item.id === id);
  const pitch = facet ? Math.round(facet.pitchDeg * 1e8) / 1e8 : 15;
  const result = calculateRoofVentPricing(selection, args.materials, pitch, args.inputs.customerSuppliesVents);
  if (!result.count) continue;
  const label = victorianVentFacetLabel(id);
  specifications.push(`${label} — ${result.specification}`);
  if (!facet) errors.push(`${label} is unavailable. Remove its vents before quoting.`);
  else if (result.error) errors.push(`${label}: ${result.error}`);
  for (const [code, count] of Object.entries(selection)) {
   const quantity = Number(count);
   if (Number.isSafeInteger(quantity) && quantity > 0) quantities[code] = (quantities[code] ?? 0) + quantity;
  }
 }
 const ventPricing = calculateRoofVentPricing(quantities, args.materials, 15, args.inputs.customerSuppliesVents);
 ventPricing.specification = specifications.join('; ');
 const glass=quotation.model.audits.geometry.rafterLayout.glass;
 const fixedPricing=priceVictorianHippedFixedGlazing(glass,args.materials??{},args.inputs?.fasciaColour);
 if(fixedPricing?.error)errors.push(fixedPricing.error);
 if(quotation.model.audits.geometry.rafterLayout.unplacedVents?.length)errors.push('Some roof vents do not fit the selected facets.');
 if (errors.length || ventPricing.error) {
  return {...quotation, valid:false, ready:false, ventPricing, fixedPricing, errors:errors.length ? errors : [ventPricing.error]};
 }
 return {...quotation, ventPricing, fixedPricing,
  pricing:addRoofVentPricing(addRoofVentPricing(quotation.pricing,ventPricing),fixedPricing??{})};
}

// Store design data, not rendered CAD: existing quotes use future book layouts.
export function buildVictorianHippedQuoteRecord(args){
 const record=buildGableQuoteRecord({...args,family:'victorian-hipped'});
 record.inputs_json=JSON.parse(JSON.stringify({...record.inputs_json,...resolveVictorianHippedFinishes(args.inputs),designFormVersion:args.inputs.designFormVersion??224,quoteDisplayed:true}));
 const vents = args.quotation.ventPricing;
 if (vents?.count) {
  record.inputs_json.roofWindowVents = vents.count;
  record.inputs_json.ventSpec = vents.specification;
  record.pricing_json.roofVents = vents;
  record.pricing_json.materialSections = {...record.pricing_json.materialSections, glazing:vents.cost};
 } else {
  delete record.inputs_json.roofWindowVents;
  delete record.inputs_json.ventSpec;
 }
 const fixed=args.quotation.fixedPricing;
 if(fixed){
  record.pricing_json.fixedGlazing=fixed;
  record.pricing_json.fixedGlazingNote=args.quotation.model.audits.geometry.rafterLayout.glass.openings.map(fixedGlazingCustomerNote).join(' ');
  record.pricing_json.materialSections={...record.pricing_json.materialSections,glazing:(vents?.cost??0)+fixed.cost};
 }
 record.materials_snapshot_json=JSON.parse(JSON.stringify(args.materials));
 record.pricing_json.summary.installedWeightKg=args.quotation.model.knownSuppliedWeightKg+(args.quotation.model.audits.misc.plasterboard?.weightKg||0);
 record.pricing_json.weights_provisional=!args.quotation.model.weightComplete;
 return record;
}
export const isVictorianHippedQuote=record=>String(record?.inputs_json?.roofStyle||record?.roof_style||'').toLowerCase()==='victorian-hipped';
