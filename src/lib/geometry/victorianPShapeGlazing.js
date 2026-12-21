import {ventRafterThicknessMM} from './ventRafterSpacing';

const clearance=ventRafterThicknessMM+10;
const epsilon=0.01;

function coordinates(facet){
 const [a,b]=facet.id==='victorian-valley-side'?
  [{...facet.eave[0],yMM:0},facet.eave[0]]:facet.eave;
 const dx=b.xMM-a.xMM,dy=b.yMM-a.yMM,length=Math.hypot(dx,dy);
 const ux=dx/length,uy=dy/length;
 const along=p=>(p.xMM-a.xMM)*ux+(p.yMM-a.yMM)*uy;
 const normal=p=>(p.xMM-a.xMM)*uy-(p.yMM-a.yMM)*ux;
 const sign=Math.sign(facet.outline.reduce((sum,p)=>sum+normal(p),0));
 const outline=facet.outline.map(p=>({u:along(p),v:normal(p)*sign}));
 const point=(u,v)=>({xMM:a.xMM+u*ux+v*uy*sign,yMM:a.yMM+u*uy-v*ux*sign,zMM:v*Math.tan(facet.pitchDeg*Math.PI/180)});
 return {length,outline,point,along,axis:{x:ux,y:uy}};
}

function span(outline,u){
 const hits=outline.flatMap((a,index)=>{
  const b=outline[(index+1)%outline.length];
  if(Math.abs(a.u-b.u)<epsilon)return Math.abs(u-a.u)<epsilon?[a.v,b.v]:[];
  const t=(u-a.u)/(b.u-a.u);
  return t>=0&&t<=1?[a.v+t*(b.v-a.v)]:[];
 });
 return [Math.min(...hits),Math.max(...hits)];
}

export function victorianPGlazingBays(roof){
 if(!roof?.valid)return [];
 return roof.facets.flatMap(facet=>{
  const local=coordinates(facet);
  const members=roof.framing.filter(member=>member.group===facet.group).map(member=>{
   const a=local.along(member.start),b=local.along(member.end);
   return {member,u:(a+b)/2,parallel:Math.abs(a-b)<epsilon};
  }).sort((a,b)=>a.u-b.u);
  const adjacent=members.slice(1).flatMap((right,index)=>{
   const left=members[index];
   if(!left.parallel||!right.parallel||right.u-left.u<epsilon)return [];
   return [{key:`${facet.id}/${left.member.id}/${right.member.id}`,low:left.u,high:right.u,supportIds:[left.member.id,right.member.id],
    valley:[left,right].some(row=>row.member.connection==='valley-screwed')}];
  });
  // Short Victorian front facets may have one central support. Offer a
  // centred opening with two replacement supports when the hip seats permit.
  if(facet.id.startsWith('victorian-front')&&local.length>=760&&
   !adjacent.some(bay=>bay.high-bay.low>=600+clearance)){
   adjacent.push({key:`${facet.id}/centre`,low:0,high:local.length,reframe:true});
  }
  return (facet.id==='victorian-valley-side'?[...adjacent].reverse():adjacent).map(bay=>{
   const front=facet.id.startsWith('victorian-front');
   const outer=facet.id==='victorian-outer-side';
   const side=outer||facet.id==='victorian-valley-side';
   const rear=side&&bay.high<=roof.bossTrussMM+epsilon;
   const tail=facet.id==='tail-front'&&!bay.valley;
   const region=front?[0,local.length]:rear?[31.5,roof.bossTrussMM]:side?[roof.bossTrussMM,local.length]:
    tail?[local.along(roof.factoryValley.firstTailFoot),local.length]:null;
   const layout=region&&{key:rear?'paired-trusses':`${facet.id}/${region[0]}`,low:region[0],high:region[1],
    rear,pairedFacet:rear?roof.facets.find(item=>item.id===(outer?'victorian-valley-side':'victorian-outer-side')):undefined};

   const u=(bay.low+bay.high)/2;
   const [low,high]=span(local.outline,u);
   return {...bay,layout,facet,local,point:local.point(u,(low+high)/2)};
  });
 }).map((bay,index)=>({...bay,label:`B${index+1}`}));
}

export function victorianPGlazingOpening(bay,unit){
 if(!bay||!unit||bay.valley)return null;
 const {local,facet}=bay;
 const halfWidth=unit.widthMM/2;
 const halfSupport=halfWidth+clearance/2;
 const region=bay.layout;
 const lowLimit=region?.low??bay.low,highLimit=region?.high??bay.high;
 const valleyLimit=facet.id==='victorian-valley-side'?Math.max(lowLimit,facet.eave[1].yMM):lowLimit;
 const edgeGap=region?49:0;
 const min=Math.max(valleyLimit+halfSupport+edgeGap,
  unit.kind==='fixed'&&facet.id==='victorian-outer-side'?200+halfWidth:0);
 const max=highLimit-halfSupport-edgeGap;
 const existingBay=unit.kind==='fixed'&&facet.id==='tail-front'&&bay.supportIds&&
  bay.low>=lowLimit-epsilon&&bay.high<=highLimit+epsilon&&bay.high-bay.low>=2*halfSupport-epsilon;
 const reuseSupports=existingBay&&Math.abs(unit.offsetMM??0)<epsilon;
 if(!reuseSupports&&max<min-epsilon)return null;
 const midpoint=(bay.low+bay.high)/2;
 const nominal=existingBay?midpoint:Math.max(min,Math.min(max,midpoint));
 const u=nominal+(unit.offsetMM??0);
 if(!reuseSupports&&(u<min-epsilon||u>max+epsilon))return null;
 const left=u-halfWidth,right=u+halfWidth;
 const {point,outline}=local;
 const stations=[left,...new Set(outline.map(p=>p.u).filter(p=>p>left&&p<right)),right].sort((a,b)=>a-b);
 const sections=stations.map(value=>({u:value,limits:span(outline,value)}));
 const low=Math.max(...sections.map(item=>item.limits[0]))+clearance/2;
 const high=Math.min(...sections.map(item=>item.limits[1]))-clearance/2;
 if(!(high>low))return null;
 let corners;
 if(unit.kind==='fixed'){
  corners=[...sections.map(item=>point(item.u,item.limits[0]+clearance/2)),
   ...[...sections].reverse().map(item=>point(item.u,item.limits[1]-clearance/2))];
 }else{
  const depth=unit.heightMM*Math.cos(facet.pitchDeg*Math.PI/180);
  if(!(depth>0&&depth<=high-low))return null;
  const centre=(low+high)/2;
  corners=[point(left,centre-depth/2),point(right,centre-depth/2),
   point(right,centre+depth/2),point(left,centre+depth/2)];
 }
 return {corners,band:reuseSupports?[bay.low,bay.high]:[u-halfSupport,u+halfSupport],centre:u,min,max,reuseSupports:Boolean(reuseSupports)};
}

export function victorianPGlazingFits(bay,unit,otherOpenings){
 const opening=victorianPGlazingOpening(bay,unit);
 if(!opening)return null;
 const sameRegion=item=>bay.layout?item.bay.layout?.key===bay.layout.key:item.bay.facet.id===bay.facet.id;
 if(otherOpenings.some(item=>item.bay.key===bay.key||(sameRegion(item)&&
  Math.max(opening.band[0]-item.band[1],item.band[0]-opening.band[1])<49-epsilon)))return null;
 return opening;
}

export function moveVictorianPGlazing(item,direction,openings){
 const {bay,centre,min,max}=item;
 const target=Math.max(min,Math.min(max,centre+direction*50));
 if(Math.abs(target-centre)<epsilon)return null;
 const next={...item,offsetMM:(item.offsetMM??0)+target-centre};
 return victorianPGlazingFits(bay,next,openings.filter(other=>other.bay.key!==bay.key))?next:null;
}

export function victorianPGlazingFraming(roof,openings){
 const layouts=new Map();
 for(const opening of openings){
  const {layout}=opening.bay;
  if(!layout)continue;
  const group=layouts.get(layout.key)??[];
  group.push(opening);
  layouts.set(layout.key,group);
 }
 let members=roof.framing;
 for(const group of layouts.values()){
  if(group.every(item=>item.reuseSupports))continue;
  const {bay}=group[0],{layout,local,facet}=bay;
  const anchors=[layout.low,...group.flatMap(item=>item.band).sort((a,b)=>a-b),layout.high];
  const stations=anchors.slice(1).flatMap((end,index)=>{
   const start=anchors[index];
   const locked=index%2===1;
   const count=locked?1:Math.ceil((end-start)/665);
   return Array.from({length:count},(_,step)=>start+(end-start)*(step+1)/count);
  }).slice(0,-1);
  const inside=u=>u>layout.low+epsilon&&u<layout.high-epsilon;
  const stationFor=(member,frame)=>(frame.along(member.start)+frame.along(member.end))/2;
  const existingSupports=members.filter(member=>group.some(item=>item.reuseSupports&&item.bay.supportIds.includes(member.id)));
  const existingIds=new Set(existingSupports.map(member=>member.id));
  const paired=layout.pairedFacet;
  members=members.filter(member=>{
   if(existingIds.has(member.id))return true;
   if(member.group===facet.group)return !inside(stationFor(member,local));
   if(paired&&member.group===paired.group)return !inside(member.trussStationMM);
   return true;
  });
  for(const [index,station] of stations.entries()){
   const append=(face,frame,u,connection)=>{
    const [low,high]=span(frame.outline,u);
    if(!(high>low+epsilon))return;
    members.push({id:`${layout.key}/${face.id}/${index}`,group:face.group,
     start:frame.point(u,low),end:frame.point(u,high),connection});
   };
   if(existingSupports.some(member=>Math.abs(stationFor(member,local)-station)<epsilon))continue;
   append(facet,local,station,facet.id==='victorian-valley-side'&&station<roof.tailProjectionMM?'valley-screwed':undefined);
   if(paired){
    const frame=coordinates(paired);
    append(paired,frame,frame.along(local.point(station,0)),
     paired.id==='victorian-valley-side'&&station<roof.tailProjectionMM?'valley-screwed':'ridge');
   }
  }
 }
 return members;
}
