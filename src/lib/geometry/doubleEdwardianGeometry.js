import {buildDoubleEdwardianMembers} from './doubleEdwardianMembers';
import {computeLeanToManufactureGeometry} from '../leanToManufactureGeometry';
export const doubleEdwardianDefaults={widthMM:'',projMM:'',pitchDeg:25,soffitMM:150,frameThicknessMM:70};
const minimumInternalDimensionMM=1000;
// Plan datums: y=0 is the house-facing edge of the valley plate.
// The plate occupies the first 63mm (existing Lean-To specification) within IP.
export function buildDoubleEdwardianGeometry(inputs={}){
 const frame=Number(inputs.frameThicknessMM??70);
 const w=Number(inputs.widthMM),p=Number(inputs.projMM),pitch=Number(inputs.pitchDeg),soffit=Number(inputs.soffitMM);
 if(!(w>0&&p>0&&pitch>0&&pitch<75&&soffit>=0)||!(frame>0)||![w,p,pitch,soffit,frame].every(Number.isFinite))return {valid:false,error:'Enter positive width and projection, a pitch between 0° and 75°, and a non-negative soffit.'};
 if(Math.min(w,p)<minimumInternalDimensionMM)return {valid:false,error:`Internal width and projection must each be at least ${minimumInternalDimensionMM} mm.`};
 const lean=computeLeanToManufactureGeometry({internalProjectionMM:p,pitchDeg:pitch,soffitDepthMM:soffit,frameThicknessMM:frame});
 const plate=lean.wallplateThicknessMM;
 if(Math.min(w,p)<=plate*2)return {valid:false,error:'Dimensions are too small for the valley plate and roof.'};
 const point=(x,y)=>({x,y}),d=Math.min(w,p)/2;
 const shortRidge=inputs.ridgeMode==='short-front-to-rear';
 const shortLength=Number(inputs.shortRidgeLengthMM);
 if(shortRidge&&(w!==p||!Number.isFinite(shortLength)||shortLength<115||shortLength>d-plate))
  return {valid:false,error:'A short front-to-rear ridge requires a square roof and a ridge length from 115 mm up to half the projection less the valley plate.'};
 const horizontal=!shortRidge&&w>=p;
 const leftRun=Number(inputs.leftRidgeSetbackMM||d),rightRun=Number(inputs.rightRidgeSetbackMM||d);
 const adjusted=!shortRidge&&(leftRun!==d||rightRun!==d);
 if(adjusted&&(!(w>p)||!(leftRun>=plate&&rightRun>=plate&&leftRun+rightRun<w-66)))
  return {valid:false,error:'Ridge point setbacks must fit a front-to-rear truss layout and leave more than 66 mm between ridge points.'};
 const riseMM=d*Math.tan(pitch*Math.PI/180);
 const sidePitch=run=>Math.atan2(riseMM,run)*180/Math.PI;
 const facetPitches={left:shortRidge?pitch:sidePitch(leftRun),right:shortRidge?pitch:sidePitch(rightRun),front:pitch,rear:shortRidge?sidePitch(d-shortLength):pitch};
 if(Object.values(facetPitches).some(value=>value>=75))return {valid:false,error:'Ridge dimensions must keep facet pitches below 75°.'};
 const a=shortRidge?point(d,d-shortLength):point(leftRun,d),b=horizontal?point(w-rightRun,d):point(d,p-d);
 const ridgeLengthMM=horizontal?b.x-a.x:b.y-a.y;
 const corners=[point(0,0),point(w,0),point(w,p),point(0,p)];
 const ridgeForCorner=horizontal?[a,b,b,a]:[a,a,b,b];
 const facets=[{name:'Rear / valley',lengthMM:w,vertices:[corners[0],corners[1],horizontal?b:a,a]},{name:'Right',lengthMM:p,vertices:[corners[1],corners[2],b,horizontal?b:a]},{name:'Front',lengthMM:w,vertices:[corners[2],corners[3],horizontal?a:b,b]},{name:'Left',lengthMM:p,vertices:[corners[3],corners[0],a,horizontal?a:b]}];
 const extension=frame+soffit;
 const geometry={valid:true,frameMM:frame,widthMM:w,projectionMM:p,pitchDeg:pitch,soffitMM:soffit,plateThicknessMM:plate,externalWidthMM:w+2*extension,externalProjectionMM:p+extension,extensionMM:extension,ridge:[a,b],ridgeLengthMM,ridgeOrientation:ridgeLengthMM===0?'Point apex':horizontal?'Parallel to front / rear':'Parallel to sides',riseMM,facetPitches,ridgeParallelToFront:horizontal,shortRidge,adjustedRidge:adjusted,corners,hips:corners.map((c,i)=>[c,ridgeForCorner[i]]),facets};
 const layout=buildDoubleEdwardianMembers(geometry,inputs.memberPositionsMM||{},inputs.doubleEdwardianVentQuantities,inputs.doubleEdwardianVentCentres,inputs.doubleEdwardianPairedFrontVents===true);
 return {...geometry,layout,valid:layout.valid,error:layout.errors.join(' ')};
}
