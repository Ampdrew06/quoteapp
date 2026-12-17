import {computePricing} from '../pricing';
import {computeRoofLabour} from './roofLabourPricing';
import {addRoofVentPricing} from './roofVentPricing';

const penny=value=>Math.round((value+Number.EPSILON)*100)/100;

export function calculateVictorianPShapeSellingPrice({
 roof,review,materials,materialSubtotal,deliveryCost,discountPct,labourConfig,profitPct,overrideDays,
}){
 const fixed=review.fixedPricing??{};
 const vent=review.ventPricing??{};
 if(fixed.error||vent.error)return null;
 const glazingCost=(fixed.cost??0)+(vent.cost??0);
 const roofMaterials=penny(materialSubtotal-glazingCost);
 if([materialSubtotal,deliveryCost,discountPct,profitPct,roofMaterials].some(value=>
  !Number.isFinite(value)||value<0)||discountPct>=100)return null;
 const areaMM2=roof.facets.reduce((sum,facet)=>sum+facet.planAreaMM2,0);
 const labour=computeRoofLabour({widthMM:areaMM2/1000,projectionMM:1000,
  roofStyle:'victorian-p',config:labourConfig,overrideDays});
 if(!Number.isFinite(labour.labourCost)||labour.labourCost<0)return null;
 const base=computePricing(roofMaterials,{...materials,profit_pct:profitPct},{
  labourCost:labour.labourCost,deliveryCost,discountPct,
 });
 const price=addRoofVentPricing(addRoofVentPricing(base,fixed),vent);
 if(!Number.isFinite(price.net)||!Number.isFinite(price.vatRate))return null;
 const net=penny(price.net),vat=penny(net*price.vatRate);
 return {...price,net,vat,gross:penny(net+vat),labourDays:labour.days,materialSubtotal,glazingCost};
}
