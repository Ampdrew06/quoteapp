import {calculateRoofTiling,widthAtFacetPosition} from './facetTilingCalc';

const radians=degrees=>degrees*Math.PI/180;

function developFacet(id,label,points,pitchDeg,axis,direction,topEdgeType='none'){
 const across=axis==='x'?'y':'x';
 const low=Math.min(...points.map(point=>point[axis]*direction));
 const left=Math.min(...points.map(point=>point[across]));
 const cos=Math.cos(radians(pitchDeg));
 const outline=points.map(point=>({
  xMM:point[across]-left,
  yMM:(point[axis]*direction-low)/cos,
 }));
 const heightMM=Math.max(...outline.map(point=>point.yMM));
 const facet={id,label,pitchDeg,outline,heightMM,topEdgeType};
 return {...facet,baseWidthMM:widthAtFacetPosition(facet,0),topWidthMM:widthAtFacetPosition(facet,heightMM)};
}

export function developEdwardianPShapeFacets({roof,inputs,tailRun}){
 const width=roof.edwardianWidthMM,projection=roof.projectionMM;
 const tailWidth=roof.tailWidthMM,tailProjection=roof.tailProjectionMM;
 const mainPitch=roof.edwardianPitchDeg,tailPitch=roof.tailPitchDeg;
 const mainRun=tailRun*Math.tan(radians(tailPitch))/Math.tan(radians(mainPitch));
 if(!Number.isFinite(mainRun)||mainRun<0)return {valid:false,errors:['Check the eaves extension and roof pitches.']};
 const endPitch=roof.tailHipPitchDeg??mainPitch;
 const endRun=roof.independentTailHip?tailRun*Math.tan(radians(tailPitch))/Math.tan(radians(endPitch)):mainRun;
 const half=width/2,totalWidth=width+tailWidth;
 const p=(x,y)=>({x,y});
 // Width calculations are independent of handedness. Use right-tail
 // coordinates for both orientations to keep the same course set-out.
 const boss=p(half,0),ridge=p(half,projection-half);
 const rearOuter=p(-mainRun,0);
 const outerFront=p(-mainRun,projection+mainRun);
 const returnFront=p(width+mainRun,projection+mainRun);
 const valleyFoot=p(width+mainRun,tailProjection+tailRun);
 const endAllowance=roof.openTailAllowanceMM??0;
 const tailFront=p(totalWidth+(inputs.tailHip?endRun:endAllowance),tailProjection+tailRun);
 const tailHead=p(totalWidth+(inputs.tailHip?-roof.tailHipRunMM:endAllowance),0);
 const slate=['liteSlate','tapcoSlate'].includes(inputs.tileProductId);
 const ridgeEdge=slate?'gableRidgeWithoutExtraCourse':'ridge';
 const facets=[
  developFacet('outer','Edwardian outer side',[rearOuter,outerFront,ridge,boss],mainPitch,'x',1,ridgeEdge),
  developFacet('front','Edwardian front',[outerFront,returnFront,ridge],mainPitch,'y',-1),
  developFacet('return','Edwardian valley side',[boss,ridge,returnFront,valleyFoot],mainPitch,'x',-1,ridgeEdge),
  developFacet('tail','Lean-to tail',[boss,valleyFoot,tailFront,tailHead],tailPitch,'y',-1,'wall'),
 ];
 if(inputs.tailHip)facets.push(developFacet('end','Tail end hip',[
  tailHead,tailFront,p(totalWidth+endRun,0),
 ],endPitch,'x',-1));
 return {valid:true,facets,tailRun,mainRun,endRun};
}

export function buildEdwardianPShapeTiling({roof,inputs}){
 const developed=developEdwardianPShapeFacets({roof,inputs,tailRun:Number(roof.eaves?.tail.base??inputs.tailEavesExtensionMM)+50});
 if(!developed.valid)return developed;
 const result=calculateRoofTiling({facets:developed.facets,product:inputs.tileProductId});
 const warnings=result.warnings.map(note=>note.includes('round up once per facet')
  ? 'Steel-shingle orders round the whole-roof raw tile total up once, then add the roof allowance.'
  : note);
 return {...result,warnings,valid:result.errors.length===0,tailRun:developed.tailRun,mainRun:developed.mainRun,endRun:developed.endRun};
}
