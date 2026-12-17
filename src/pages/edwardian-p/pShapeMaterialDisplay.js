import {coveringWeightRates} from '../../lib/Calculations/installedCoveringWeights';
import {getFixedProductWeightKg} from '../../lib/utils/weights';

const rate=value=>value!=null&&Number.isFinite(Number(value))&&Number(value)>0?Number(value):null;
const stockCount=(qty,stock)=>rate(stock)&&Number.isFinite(qty)?Math.ceil(qty/stock-1e-9):undefined;
const prefixes={britmetShingle:'britmet',metrotileShingle:'metrotile',liteSlate:'liteslate',tapcoSlate:'tapco'};

export function pShapeMaterialDisplay(line,{materials:m,perimeter,inputs,internal,covering}){
 const {label,qty}=line;
 const prefix=prefixes[inputs.tileProductId];
 const steel=prefix==='britmet'||prefix==='metrotile';
 let used=qty,kg=null,orderQty=line.orderQty;
 const sheet=cfg=>stockCount(qty,Number(cfg?.sheet_width_m)*Number(cfg?.sheet_len_m??cfg?.sheet_length_m));
 if(label.startsWith('Steico')){
  kg=m.steico?.weight_kg_per_m;
  const waste=Number(m.steico?.waste_percent??0);
  orderQty=Number.isFinite(qty)?stockCount(qty*(1+waste/100),m.steico?.stock_len_m):undefined;
 }else if(label.includes('PSE')){
  kg=m.pse30x90?.weight_kg_per_m;
  orderQty=stockCount(qty,m.pse30x90?.stock_len_m);
 }else if(label.includes('9 mm ply')){
  kg=m.ply9mm?.weight_kg_per_m2;
  orderQty=sheet(m.ply9mm);
 }else if(label.includes('18 mm ply')){
  kg=m.ply18mm?.weight_kg_per_m2;
  orderQty=sheet(m.ply18mm);
 }else if(label.includes('OSB strips')){
  kg=m.osb18mm?.weight_kg_per_m2??m.osb18_weight_kg_per_m2;
 }else if(/laths/i.test(label)){
  kg=m.lath25x50?.weight_kg_per_m??m.chamferLath?.weight_kg_per_m;
  orderQty=stockCount(qty,m.lath_stock_length_m??m.lath25x50?.stock_len_m??4.8);
 }else if(label.endsWith('field tiles')){
  kg=m[`tile_${prefix}_weight_kg`]??m[`${prefix}_tile_weight_kg_each`]??m[inputs.tileProductId]?.weight_kg_per_tile;
  used=covering.fieldTiles?.installedQty;
 }else if(label==='Hip tiles'||label==='Ridge tiles'){
  kg=steel?getFixedProductWeightKg('hip_ridge'):m[`${prefix}_ridge_tile_weight_kg`];
  used=covering.edges.filter(edge=>edge.kind===(label==='Hip tiles'?'hip':'ridge'))
   .reduce((sum,edge)=>sum+(edge.allocationTiles??edge.tileQty??0),0);
 }else if(label.includes('hip end caps')){
  kg=steel?getFixedProductWeightKg('hip_end_cap_90'):m[`${prefix}_hip_end_cap_weight_kg_each`];
 }else if(label.startsWith('50 mm PIR')){
  kg=m.pir50?.weight_kg_per_m2;
 }else if(label.startsWith('100 mm PIR')){
  kg=m.pir100_weight_kg_per_m2??m.pir100?.weight_kg_per_m2;
 }else if(label==='SuperQuilt'){
  kg=coveringWeightRates(m).superQuiltKgPerM2;
  used=internal.ceilingM2;
 }else if(label==='Breather membrane'){
  kg=coveringWeightRates(m).membraneKgPerM2;
  used=covering.facetAreaM2;
 }else if(label.startsWith('Tile starter')){
  const stock=Number(m.eaves_guard_piece_cover_mm??m.eavesGuard?.effective_cover_mm??3000)/1000;
  orderQty=stockCount(qty,stock);
  const perPiece=rate(m.tile_starter_weight_kg_each??m.metal?.tile_starter?.weight_kg_each??m.eaves_guard_weight_kg);
  kg=perPiece&&stock>0?perPiece/stock:null;
 }else if(label.includes('spar hook')||label.startsWith('Spar hooks')){
  kg=getFixedProductWeightKg('spar_hook');
 }else if(label.startsWith('Jack rafter hooks')){
  kg=getFixedProductWeightKg('jack_rafter_hooks');
 }else if(label.startsWith('Jack rafter brackets')){
  kg=getFixedProductWeightKg('jack_rafter_brackets');
 }else if(label.startsWith('Boss / rafter terminal')){
  kg=getFixedProductWeightKg('boss_rafter_terminal');
 }else if(label.startsWith('Joist hangers')){
  kg=m.joist_hanger_weight_kg_each??m.metal?.joist_hanger?.weight_kg_each;
 }else if(label==='Gutter lengths'){
  kg=m[`gutter_${inputs.gutterProfile||'square'}_weight_kg_per_m`];
  used=perimeter.runs.reduce((sum,run)=>sum+run.outside,0)/1000;
 }
 return {orderQty,weightKg:rate(kg)&&Number.isFinite(used)?used*Number(kg):null};
}
