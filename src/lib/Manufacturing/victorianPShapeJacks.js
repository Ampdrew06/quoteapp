import {calculateJackHipSetback} from '../geometry/hipPerimeterIntersection';
import {calculateJackRafterManufactureGeometry} from '../geometry/jackRafterManufactureGeometry';

const rad=Math.PI/180;
const delta=(a,b)=>({x:b.xMM-a.xMM,y:b.yMM-a.yMM});
const length=v=>Math.hypot(v.x,v.y);
const dot=(a,b)=>a.x*b.x+a.y*b.y;
const cross=(a,b)=>a.x*b.y-a.y*b.x;
const tolerance=0.025;

function station(point,line){
 const v=delta(line.start,line.end),q=delta(line.start,point),run=length(v);
 if(!(run>0)||Math.abs(cross(v,q))/run>tolerance)return null;
 const distance=dot(v,q)/run;
 if(distance<-tolerance||distance>run+tolerance)return null;
 const z=line.start.zMM+(line.end.zMM-line.start.zMM)*distance/run;
 if(Math.abs((point.zMM??0)-z)>tolerance)return null;
 return Math.max(0,Math.min(run,distance));
}

function squareJack(facet,hip,foot,head,footRunMM){
 const vector=delta(foot,head),hipVector=delta(hip.start,hip.end),plan=length(vector);
 const depth=220;
 const pitch=facet.pitchDeg*rad;
 const footHeight=depth/Math.cos(pitch)-footRunMM*Math.tan(pitch);
 const setback=calculateJackHipSetback({
  hipWidthRunMM:Math.abs(cross(vector,hipVector))/plan,
  hipProjectionRunMM:Math.abs(dot(vector,hipVector))/plan,facet:'front',
 });
 if(!setback.valid||!(footRunMM>0&&footHeight>0))return null;
 const profile=calculateJackRafterManufactureGeometry({
  facetPitchDeg:facet.pitchDeg,hipCentrelinePlanRunMM:plan,
  hipCentrelineSetbackMM:setback.hipCentrelineSetbackMM,
  horizontalFootCutMM:footRunMM,verticalFootCutMM:footHeight,timberDepthMM:depth,
 });
 if(!profile.valid)return null;
 const run=profile.topCutPlanRunMM,height=run*Math.tan(pitch);
 return {...profile,outline:[
  {xMM:0,yMM:0},{xMM:run,yMM:height},{xMM:run,yMM:height+profile.topVerticalCutMM},
  {xMM:-footRunMM,yMM:footHeight},{xMM:-footRunMM,yMM:0},
 ]};
}

export function buildVictorianPShapeJackReview(roof,members){
 const hips=roof.hips.map((line,index)=>({...line,ref:`H${index+1}`}));
 const hipRows=[],valleyRows=[],unresolved=[];
 for(const member of members){
  const facet=roof.facets.find(item=>item.group===member.group);
  if(!facet)continue;
  const ends=[member.start,member.end];
  const onValley=ends.map(point=>station(point,roof.valley));
  if(member.connection==='valley-screwed'||onValley.some(value=>value!=null)){
   const index=onValley.findIndex(value=>value!=null);
   if(index<0){
    unresolved.push({ref:member.ref,face:facet.label,reason:'Confirm the valley intersection.'});
    continue;
   }
   const head=ends[index],other=ends[1-index];
   const along=delta(other,head),valley=delta(roof.valley.start,roof.valley.end);
   const pitchDeg=Math.atan2(Math.abs(head.zMM-other.zMM),length(along))/rad;
   const valleySlopeStationMM=onValley[index]*roof.valley.lengthToInternalCornerMM/length(valley);
   const intersectionDeg=Math.atan2(Math.abs(cross(along,valley)),Math.abs(dot(along,valley)))/rad;
   valleyRows.push({ref:member.ref,face:facet.label,head,other,pitchDeg,valleySlopeStationMM,intersectionDeg,lengthMM:member.lengthMM});
   continue;
  }
  const eave={start:facet.eave[0],end:facet.eave[1]};
  const index=ends.findIndex(point=>station(point,eave)!=null);
  if(index<0)continue;
  const foot=ends[index],head=ends[1-index];
  const hip=hips.find(line=>{
   const hit=station(head,line);
   return hit!=null&&hit>tolerance&&hit<length(delta(line.start,line.end))-tolerance;
  });
  if(!hip){
   if(member.connection?.endsWith('-hip'))unresolved.push({ref:member.ref,face:facet.label,reason:'Confirm the hip or boss connection.'});
   continue;
  }
  const group=facet.id==='tail-front'?'tail':facet.id==='tail-end'?'tailEnd':'main';
  const footRun=roof.footRunMM[group];
  hipRows.push({ref:member.ref,face:facet.label,support:hip.ref,pitchDeg:facet.pitchDeg,lengthMM:member.lengthMM,
   profile:squareJack(facet,hip,foot,head,footRun)});
 }
 return {hipRows,valleyRows,unresolved};
}
