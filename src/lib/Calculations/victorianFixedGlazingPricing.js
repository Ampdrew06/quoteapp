import {priceGableFixedGlazing} from './gableFixedGlazingPricing';
import {readFixedGlazingPrice} from './manualFixedGlazing';
import {addRoofVentPricing} from './roofVentPricing';
import {fixedGlazingCustomerNote} from '../geometry/leanToFixedGlazing';

export function includeVictorianFixedGlazing(quotation,inputs,materials){
 if(!quotation.valid)return quotation;
 const fixedPricing=priceGableFixedGlazing(quotation.model.audits.geometry.fixedGlazing,materials,inputs?.plasticsColour);
 if(fixedPricing&&readFixedGlazingPrice(inputs?.manualFixedGlazingNet))return {...quotation,valid:false,ready:false,errors:['Clear the manual fixed glazing charge before quoting fitted units.']};
 if(fixedPricing?.error)return {...quotation,valid:false,ready:false,errors:[fixedPricing.error]};
 return fixedPricing?{...quotation,fixedPricing,pricing:addRoofVentPricing(quotation.pricing,fixedPricing)}:quotation;
}

export function recordVictorianFixedGlazing(record,quotation){
 const fixed=quotation.fixedPricing;
 if(fixed){
  record.pricing_json.fixedGlazing=fixed;
  record.pricing_json.fixedGlazingNote=quotation.model.audits.geometry.fixedGlazing.openings.map(fixedGlazingCustomerNote).join(' ');
  record.pricing_json.materialSections={...record.pricing_json.materialSections,glazing:(quotation.ventPricing?.cost??0)+fixed.cost};
 }
 return record;
}
