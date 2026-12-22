import {victorianPShapeOffsetOutline} from '../Manufacturing/victorianPShapeWorkshop';
import {calculateRoofTiling,widthAtFacetPosition} from './facetTilingCalc';
import {getTileProduct} from './tileProductConfig';
import {orderSteelHipRidgeRuns} from './steelHipRidgeOrder';

const radians=degrees=>degrees*Math.PI/180;

function clipToLowerPlane(points,difference){
  return points.flatMap((start,index)=>{
    const end=points[(index+1)%points.length];
    const a=difference(start),b=difference(end);
    const inside=a<=1e-7,nextInside=b<=1e-7;
    if(inside===nextInside)return inside?[start]:[];
    const fraction=a/(a-b);
    const hit={xMM:start.xMM+fraction*(end.xMM-start.xMM),yMM:start.yMM+fraction*(end.yMM-start.yMM)};
    return inside?[start,hit]:[hit];
  });
}

export function developHippedBackVictorianSurface(geometry,{mainEaveExtensionMM=0,flatHeightMM=null}={}){

  const outline=geometry.outline.map(({x,y})=>({xMM:x,yMM:y}));
  const planes=geometry.facets.map((facet,index)=>{
    const a=outline[index],b=outline[(index+1)%outline.length];
    const dx=b.xMM-a.xMM,dy=b.yMM-a.yMM,run=Math.hypot(dx,dy);
    const inward=p=>(dx*(p.yMM-a.yMM)-dy*(p.xMM-a.xMM))/run;
    const along=p=>(dx*(p.xMM-a.xMM)+dy*(p.yMM-a.yMM))/run;
    return {facet,inward,along,z:p=>inward(p)*Math.tan(radians(facet.pitchDeg))};
  });
  const dropMM=mainEaveExtensionMM*Math.tan(radians(geometry.facets[0].pitchDeg));
  // Keep the house-facing boundary at the valley datum. All open eaves
  // end at a common vertical drop so the Victorian hip planes still meet.
  const outside=victorianPShapeOffsetOutline({outline},planes.map(({facet},index)=>
    index===0?0:dropMM/Math.tan(radians(facet.pitchDeg))));
  if(outside.some(point=>!point||!Number.isFinite(point.xMM)||!Number.isFinite(point.yMM))){
    return null;
  }
  const facets=planes.map((plane,index)=>{
    let points=planes.filter(other=>other!==plane).reduce((polygon,other)=>
      clipToLowerPlane(polygon,point=>plane.z(point)-other.z(point)),outside);
    if(flatHeightMM!==null)points=clipToLowerPlane(points,point=>plane.z(point)-flatHeightMM);
    const minimum=Math.min(...points.map(plane.inward));
    const origin=Math.min(...points.map(plane.along));
    const {facet}=plane,cos=Math.cos(radians(facet.pitchDeg));
    const outline=points.map(point=>({xMM:plane.along(point)-origin,yMM:(plane.inward(point)-minimum)/cos}));
    const heightMM=Math.max(...outline.map(point=>point.yMM));
    const row={id:`facet-${index+1}`,label:facet.name,pitchDeg:facet.pitchDeg,outline,heightMM,
      topEdgeType:index===0||index===3?'ridge':'none',omitLowestCourse:index===0};
    return {...row,planOutline:points,baseWidthMM:widthAtFacetPosition(row,0),topWidthMM:widthAtFacetPosition(row,heightMM)};
  });
  if(facets.some(facet=>facet.outline.length<3||!(facet.heightMM>0)))return null;
  const flat=flatHeightMM===null?[]:planes.reduce((polygon,plane)=>
    clipToLowerPlane(polygon,point=>flatHeightMM-plane.z(point)),outside);
  return {facets,flat,outside,dropMM};
}

export function buildHippedBackVictorianTilingReview(geometry,mainPlyWidthMM,tileProductId='britmetShingle'){
  const fail=error=>({valid:false,errors:[error]});
  if(!Number.isFinite(mainPlyWidthMM)||mainPlyWidthMM<=0)return fail('Resolve the main ringbeam base before setting out the tiles.');
  const surface=developHippedBackVictorianSurface(geometry,{mainEaveExtensionMM:mainPlyWidthMM+50});
  if(!surface)return fail('One or more external tiling facets could not be set out.');
  const {facets,outside,dropMM}=surface;
  const product=getTileProduct(tileProductId);
  const tiling=calculateRoofTiling({facets,product});
  if(tiling.errors.length)return {valid:false,errors:tiling.errors};
  const edgeRuns=[
    {id:'Ridge',lengthMM:geometry.ridgeLengthMM},
    ...geometry.hips.map(([corner,boss],index)=>{
      const end=index<2?{xMM:corner.x,yMM:corner.y}:outside[index];
      return {id:`H${index+1}`,lengthMM:Math.hypot(end.xMM-boss.x,end.yMM-boss.y,
        geometry.riseMM+(index<2?0:dropMM))};
    }),
  ];
  const steel=product.family==='steelShingle';
  const edges=steel?orderSteelHipRidgeRuns(edgeRuns):edgeRuns;
  return {valid:true,facets,tiling,edges,outside,dropMM,product,steel};
}
