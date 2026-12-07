export const dryValleyKit = Object.freeze({
 label:'Dry Valley',
 priceKey:'metrotile_dry_valley_price_each',
 defaultPriceGBP:43.75,
 stockLengthMM:3000,
 overlapMM:100,
 includes:['Tray','Central cap','Kit fixings'],
});

export function buildDryValleyTakeoff({externalValleyLengthMM,materials={}}={}){
 if(externalValleyLengthMM==null||externalValleyLengthMM==='')return null;
 const lengthMM=Number(externalValleyLengthMM);
 if(!Number.isFinite(lengthMM)||lengthMM<=0)return {error:'Enter a positive sloping valley length to the external foot.'};
 const {stockLengthMM,overlapMM,priceKey,defaultPriceGBP,label}=dryValleyKit;
 const kitCount=Math.max(1,Math.ceil((lengthMM-overlapMM)/(stockLengthMM-overlapMM)));
 const rawPrice=materials[priceKey];
 const costPerKitGBP=rawPrice==null||rawPrice===''?defaultPriceGBP:Number(rawPrice);
 if(!Number.isFinite(costPerKitGBP)||costPerKitGBP<0)return {error:'Enter a valid Dry Valley cost in Materials.'};
 return {installedLengthMM:lengthMM,osb:{stripCount:2,stripWidthMM:100,lengthPerStripMM:lengthMM,
  installedAreaM2:2*100*lengthMM/1e6},
  kit:{label,quantity:kitCount,stockLengthMM,overlapMM,includes:dryValleyKit.includes,
   availableCoverageMM:kitCount*stockLengthMM-(kitCount-1)*overlapMM,
   costPerKitGBP,costGBP:Math.round(kitCount*costPerKitGBP*100)/100}};
}
