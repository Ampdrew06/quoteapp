export const sectionTitles={
 timber:'Timber Elements',tiles:'Tile Elements',plastics:'Plastics Elements',metal:'Metal Elements',
 gutters:'Guttering Elements',glazing:'Glazing Elements',misc:'Miscellaneous',
};

export function buildVictorianPShapeSummaryRows({review,tiling,perimeter,covering,installation,timber}){
 const sections=Object.fromEntries(Object.keys(sectionTitles).map(key=>[key,[]]));
 const add=(section,line,options={})=>{
  const {qty,cost,key,label,unit,basis}=line;
  sections[section].push({key,label,qty,units:unit,cost,weightKg:line.weightKg,weightText:line.weightKg==null?'—':`${line.weightKg.toFixed(2)} kg`,priceMissing:cost==null,
   qtyBasis:basis,...options});
 };
 for(const row of timber?.rows??[]){
  add('timber',row,{orderQty:row.orderQty,orderBasis:row.orderBasis,pick:false});
 }
 if(tiling?.valid){
  add('tiles',{key:'field-tiles',label:'External field tiles',qty:tiling.netTiles,unit:'tiles',cost:tiling.tileCost},
   {orderQty:tiling.tilesOrdered,pickQty:tiling.tilesOrdered});
  add('timber',{key:'field-laths',label:'External field laths',qty:tiling.lathM,unit:'m',cost:tiling.lathCost},{pickSection:'laths'});
 }
 const kit=review.dryValley?.kit;
 if(kit)add('tiles',{key:'dry-valley',label:kit.label,qty:kit.quantity,unit:'kits',cost:kit.costGBP},{orderQty:kit.quantity});
 for(const row of covering?.valid?covering.lines:[]){
  const section=row.key==='support'?'timber':row.key==='tile-fixings'?'misc':'tiles';
  add(section,row,row.key==='support'?{pickSection:'laths'}:{orderQty:row.qty});
 }
 for(const row of perimeter?.valid?perimeter.lines:[]){
  const section=/^(g_|dp_|gutter-)/.test(row.key)?'gutters':row.key==='polytop_pins'?'misc':'plastics';
  add(section,row,{orderQty:row.unit.startsWith('m ' )||row.unit==='m'?undefined:row.qty,pick:row.key!=='fascia-venting'});
 }
 const factory=/^(pir50|valley-osb|hanger|jack-hooks|jack-brackets|boss|spar-hooks|glue|factory-screws|rivets|drywall|factory_staples_32mm)$/;
 for(const row of installation?.valid?[...installation.internal,...installation.hardware]:[]){
  const section=row.key==='internal-lath'||row.key==='valley-osb'?'timber':
   /^(starter|watercourse|hanger|jack-hooks|jack-brackets|boss|spar-hooks|ringbeam_corner_brace)$/.test(row.key)?'metal':
   /^(verge|touch-up)$/.test(row.key)?'tiles':'misc';
  add(section,row,{orderQty:row.unit==='m'||row.unit==='m charged'||row.unit==='consumed'?undefined:row.qty,
   pick:!factory.test(row.key),pickSection:row.key==='internal-lath'?'laths':undefined,
   ...(row.key==='starter'?{pickText:row.basis}:{} )});
 }
 for(const row of review.fixedPricing?.rows??[]){
  const glass=row.label.endsWith(' glass (m²)');
  const area=glass||row.label.endsWith('(m²)')||row.key==='glazing_fixed_energy_surcharge';
  add('glazing',{...row,qty:row.quantity,unit:area?'m²':'each',cost:Number.isFinite(row.cost)?row.cost:null},{pick:false});
 }
 for(const unit of review.glazing.filter(item=>item.kind==='fixed')){
  if(!review.fixedPricing?.rows){
   add('glazing',{key:unit.bay,label:`${unit.bay} · ${unit.label} glass only`,qty:unit.areaM2,unit:'m²',cost:unit.glassCost},
    {pick:false});
  }
 }
 for(const row of review.ventPricing.rows??[]){
  add('glazing',{...row,qty:row.quantity,unit:'each'},{orderQty:row.quantity,pick:!row.label.includes('carriage')});
 }
 return sections;
}

export function buildVictorianPShapeChecklist({roof,review,sections}){
 const item=(label,qty,units='each')=>({key:label,item:label,qty,units});
 const picks={assemblies:[
  item('Ring beams',roof.facets.length),item('Hips',roof.hips.length),
  item('Valley · confirm workshop detail',1),item('Rafter and truss members · see Manufacture',review.framing.length),
 ]};
 for(const row of review.ventNoggins??[]){
  picks.assemblies.push(item(`${row.bay} · loose roof vent noggins with 9 mm faceplates`,row.quantity));
 }
 for(const [section,rows] of Object.entries(sections))for(const row of rows){
  if(row.pick===false||row.qty===0)continue;
  const key=row.pickSection??section,qty=row.pickQty??row.orderQty??row.qty;
  const bucket=picks[key]??=[];
  bucket.push({...item(row.label,qty??0,row.pickUnit??row.units),
   displayQty:row.pickText??(qty==null?'Confirm qty':undefined)});
 }
 for(const unit of review.glazing.filter(item=>item.kind==='fixed')){
  (picks.glazing??=[]).push({...item(`${unit.bay} · ${unit.label}`,1,'unit'),
   displayQty:review.fixedPricing?.error?'Confirm fixed glazing supplies':undefined});
 }
 if(review.ventPricing.error){
  for(const unit of review.glazing.filter(item=>item.kind==='vent')){
   (picks.glazing??=[]).push({...item(`${unit.bay} · ${unit.label}`,1),displayQty:'Confirm vent supplies'});
  }
 }
 return {sections:picks,despatchOnly:true};
}
