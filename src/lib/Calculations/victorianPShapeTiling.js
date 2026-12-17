import {victorianPShapeOffsetOutline} from '../Manufacturing/victorianPShapeWorkshop';
import {calculateRoofTiling,calculateOpeningTileDeduction,lathOpeningDeductionAtY,normalizeRoofOpenings,widthAtFacetPosition} from './facetTilingCalc';
import {getTileProduct} from './tileProductConfig';

const rad=Math.PI/180;
const round=value=>Math.round(value*1e6)/1e6;
const samePoint=(a,b)=>Math.hypot(a.xMM-b.xMM,a.yMM-b.yMM)<0.01;
const rates={
 britmetShingle:'tile_britmet_price_each',metrotileShingle:'tile_metrotile_price_each',
 liteSlate:'liteslate_tile_price_each',tapcoSlate:'tapco_tile_price_each',
};

export function developVictorianPShapeFacet(roof,facet,outer,openings,slate){
 const [a,b]=facet.eave;
 const dx=b.xMM-a.xMM,dy=b.yMM-a.yMM,length=Math.hypot(dx,dy);
 const along=p=>((p.xMM-a.xMM)*dx+(p.yMM-a.yMM)*dy)/length;
 const perpendicular=p=>((p.xMM-a.xMM)*dy-(p.yMM-a.yMM)*dx)/length;
 const sign=Math.sign(facet.outline.reduce((sum,p)=>sum+perpendicular(p),0));
 const external=facet.outline.map(point=>{
  const index=roof.outline.findIndex(p=>samePoint(p,point));
  return index>=0?outer[index]:point;
 });
 const inward=p=>perpendicular(p)*sign;
 const low=Math.min(...external.map(inward));
 const left=Math.min(...external.map(along));
 const develop=p=>({xMM:along(p)-left,yMM:(inward(p)-low)/Math.cos(facet.pitchDeg*rad)});
 const outline=external.map(develop);
 const heightMM=Math.max(...outline.map(p=>p.yMM));
 const topEdgeType=facet.id==='tail-front'?'wall':facet.id==='victorian-outer-side'||facet.id==='victorian-valley-side'
  ?slate?'gableRidgeWithoutExtraCourse':'ridge':'none';
 const result={id:facet.id,label:facet.label,pitchDeg:facet.pitchDeg,outline,heightMM,topEdgeType};
 return {...result,baseWidthMM:widthAtFacetPosition(result,0),topWidthMM:widthAtFacetPosition(result,heightMM),
  openings:openings.filter(opening=>opening.bay.facet.id===facet.id)
   .map(opening=>({id:opening.bay.key,type:opening.kind,outline:opening.corners.map(develop)}))};
}

export function deductVictorianPShapeLathOpenings(facet,openings,row){
 // Translate the opening polygons to the actual left edge at this course.
 // Victorian chamfers and the valley make that edge move as the course rises.
 const y=row.yMM;
 const hits=facet.outline.flatMap((a,i)=>{
  const b=facet.outline[(i+1)%facet.outline.length];
  if(Math.abs(b.yMM-a.yMM)<1e-7)return Math.abs(y-a.yMM)<1e-6?[a.xMM,b.xMM]:[];
  const t=(y-a.yMM)/(b.yMM-a.yMM);
  return t>=-1e-7&&t<=1+1e-7?[a.xMM+t*(b.xMM-a.xMM)]:[];
 });
 const left=Math.min(...hits);
 const translated=openings.map(opening=>({...opening,outline:opening.outline.map(p=>({...p,xMM:p.xMM-left}))}));
 const deductionMM=Number.isFinite(left)?lathOpeningDeductionAtY(translated,y,row.widthMM):0;
 return {...row,grossWidthMM:row.widthMM,deductionMM,widthMM:Math.max(0,row.widthMM-deductionMM)};
}

function materialCost(rate,qty){
 if(rate==null||String(rate).trim()===''||!Number.isFinite(Number(rate))||Number(rate)<0)return null;
 return Math.round(Number(rate)*qty*100)/100;
}

export function buildVictorianPShapeTiling({roof,openings,productId,materials={}}){
 const product=getTileProduct(productId);
 if(!product)return {valid:false,errors:['Choose a valid tile system.']};
 // Match the Edwardian P-Shape covering datum. All eaves extensions are
 // taken to the same vertical drop so the outside hip and valley seams meet.
 const drop=(roof.eavesBaseMM.tail+50)*Math.tan(roof.tailPitchDeg*rad);
 const outside=victorianPShapeOffsetOutline(roof,roof.facets.map(f=>drop/Math.tan(f.pitchDeg*rad)));
 if(outside.some(point=>!point||![point.xMM,point.yMM].every(Number.isFinite))){
  return {valid:false,errors:['Check the outside covering perimeter.']};
 }
 const slate=product.strategy==='slatePitchTable';
 const developed=roof.facets.map(facet=>developVictorianPShapeFacet(roof,facet,outside,openings,slate));
 const solid=calculateRoofTiling({facets:developed.map(({openings,...facet})=>facet),product});
 if(solid.errors.length)return {valid:false,errors:solid.errors};
 const facets=solid.facets.map((row,index)=>{
  const facet=developed[index],apertures=normalizeRoofOpenings(facet.openings);
  const openingAreaM2=apertures.reduce((sum,opening)=>sum+opening.areaM2,0);
  const deduction=calculateOpeningTileDeduction({openings:apertures,product,pitchDeg:facet.pitchDeg});
  const laths=row.lathRows.map(lath=>deductVictorianPShapeLathOpenings(facet,apertures,lath));
  return {id:facet.id,label:facet.label,pitchDeg:facet.pitchDeg,outline:facet.outline,heightMM:facet.heightMM,
   grossM2:row.grossFacetAreaM2,openingAreaM2,netM2:Math.max(0,row.grossFacetAreaM2-openingAreaM2),
   courses:row.courses,laths,grossTiles:row.tileQuantityRaw,tileDeduction:deduction,
   netTiles:Math.max(0,row.tileQuantityRaw-deduction),
   grossLathMM:row.lathLengthMM,netLathMM:laths.reduce((sum,lath)=>sum+lath.widthMM,0)};
 });
 const sum=key=>facets.reduce((total,facet)=>total+facet[key],0);
 const netTiles=round(sum('netTiles'));
 const tilesOrdered=Math.ceil(netTiles)+solid.orderAllowanceTiles;
 const lathM=sum('netLathMM')/1000;
 return {valid:true,facets,outside,dropMM:drop,netTiles,tilesOrdered,orderAllowance:solid.orderAllowanceTiles,
  solidTilesOrdered:solid.tileQuantityOrdered,grossM2:sum('grossM2'),openingM2:sum('openingAreaM2'),
  netM2:sum('netM2'),lathM,solidLathM:solid.lathLengthMM/1000,
  tileCost:materialCost(materials[rates[product.id]]??materials[product.id]?.price_each,tilesOrdered),
  lathCost:materialCost(materials.lath25x50?.price_per_m,lathM)};
}
