export function getEdwardianPShapeRingbeamClearLengthM(roof,tailHip){
 const ringEaves=[0,1,2,3,...(tailHip?[4]:[])].map(i=>({start:roof.outline[i],end:roof.outline[i+1]}));
 const slotWidthM=0.048;
 const seats=[...roof.framing.members,...roof.hips,roof.valley].flatMap(member=>[member.start,member.end]);
 return ringEaves.reduce((total,{start,end})=>{
  const dx=end.xMM-start.xMM,dy=end.yMM-start.yMM,run=Math.hypot(dx,dy);
  const positions=seats.flatMap(point=>{
   const x=point.xMM-start.xMM,y=point.yMM-start.yMM;
   const along=(x*dx+y*dy)/run;
   return Math.abs(x*dy-y*dx)/run<1e-6&&along>=-1e-6&&along<=run+1e-6?[along/1000]:[];
  }).sort((a,b)=>a-b);
  let covered=0,last=0;
  for(const station of positions){
   const lo=Math.max(0,station-slotWidthM/2),hi=Math.min(run/1000,station+slotWidthM/2);
   covered+=Math.max(0,hi-Math.max(last,lo));
   last=Math.max(last,hi);
  }
  return total+run/1000-covered;
 },0);
}
