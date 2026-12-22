import {automaticSupportCentres} from './automaticSupportSpacing';
import {VICTORIAN_MAX_SPACING_MM} from './victorianSupportRules';

const epsilon = 1e-6;
const cross = (a,b) => a.x*b.y-a.y*b.x;
const minus = (a,b) => ({x:a.x-b.x,y:a.y-b.y});
const along = (a,b,distance) => ({x:a.x+b.x*distance,y:a.y+b.y*distance});

function frontMember(facet, positionMM) {
  const [a,b,...upper] = facet.vertices;
  const edge = minus(b,a), length = Math.hypot(edge.x,edge.y);
  const foot = along(a,edge,positionMM/length);
  const normal = {x:-edge.y/length,y:edge.x/length};
  const boundary = [b,...upper,a];
  const hits = boundary.slice(1).flatMap((end,index)=>{
    const start=boundary[index], side=minus(end,start), delta=minus(start,foot);
    const determinant=cross(normal,side);
    if (Math.abs(determinant)<epsilon) return [];
    const run=cross(delta,side)/determinant, fraction=cross(delta,normal)/determinant;
    return run>epsilon&&fraction>=-epsilon&&fraction<=1+epsilon?[run]:[];
  });
  if (!hits.length) return null;
  const run=Math.min(...hits), tip=along(foot,normal,run);
  const meetsBoss=upper.some(point=>Math.hypot(point.x-tip.x,point.y-tip.y)<epsilon);
  return {facet:facet.name,positionMM,start:foot,end:tip,pitchDeg:facet.pitchDeg,
    kind:meetsBoss?'Boss rafter':'Jack rafter',support:meetsBoss?'Ridge-end boss':'Hip'};
}

export function buildHippedBackVictorianMembers(base, facets) {
  const depth=base.ridge[0].y, projection=base.projectionMM;
  const names={rear:'Rear / valley',left:'Left side',right:'Right side'};
  const rear=base.layout.members.filter(member=>member.facet==='rear'||
    ((member.facet==='left'||member.facet==='right')&&member.positionMM<=depth+epsilon));
  const members=rear.map(member=>({...member,facet:names[member.facet],pitchDeg:base.pitchDeg,
    support:member.rearSupport??(member.kind==='Jack rafter'?'Rear hip':'Ridge-end boss')}));
  const pairedRear=members.filter(member=>member.facet===names.rear&&member.kind==='Rafter / truss leg');
  const front=facets.find(facet=>facet.name==='Centre front');
  for (const member of pairedRear) {
    members.push({facet:front.name,positionMM:front.vertices[0].x-member.start.x,pitchDeg:front.pitchDeg,
      start:{x:member.start.x,y:projection},end:member.end,kind:'Rafter / truss leg',support:'Ridge'});
  }
  for (const facet of facets.slice(1)) {
    const [a,b]=facet.vertices, length=Math.hypot(a.x-b.x,a.y-b.y);
    let stations;
    if (facet===front) {
      const shoulder=depth-facet.vertices[1].x;
      const left=automaticSupportCentres({endMM:shoulder,clearanceMM:72}).slice(1,-1);
      stations=[...left,...left.map(station=>length-station)];
    } else if (facet.name.endsWith('chamfer')) {
      stations=length/2<=VICTORIAN_MAX_SPACING_MM?[length/2]:
        automaticSupportCentres({endMM:length,clearanceMM:72}).slice(1,-1);
    } else {
      const frontSideRun=length-depth;
      const sideStations=automaticSupportCentres({endMM:frontSideRun,clearanceMM:72}).slice(1,-1);
      stations=facet.name==='Left side'?sideStations.map(station=>frontSideRun-station):
        sideStations.map(station=>depth+station);
    }
    for (const station of stations) {
      const member=frontMember(facet,station);
      if (member) members.push(member);
    }
  }
  return members.map((member,index)=>{
    const planRun=Math.hypot(member.end.x-member.start.x,member.end.y-member.start.y);
    return {...member,id:`R${index+1}`,planRunMM:planRun,
      slopeMM:planRun/Math.cos(member.pitchDeg*Math.PI/180)};
  });
}

// Keep calculation IDs stable for saved drafts and connection checks.
export function hippedBackVictorianMemberRefs(members) {
  const sequence = [
    'H1', ['Left side', 'y', 1],
    'H6', ['Left chamfer', 'x', 1],
    'H5', ['Centre front', 'x', 1],
    'H4', ['Right chamfer', 'x', 1],
    'H3', ['Right side', 'y', -1],
    'H2', ['Rear / valley', 'x', -1],
  ].flatMap(entry => {
    if (typeof entry === 'string') return entry;
    const [facet, axis, direction] = entry;
    return members.filter(member => member.facet === facet)
      .sort((a, b) => direction * (a.start[axis] - b.start[axis]))
      .map(member => member.id);
  });
  const timber = ['valleyPlate', 'RB5', 'RB4', 'RB3', 'RB2', 'RB1'];
  return Object.fromEntries([...sequence, ...timber].map((id, index) => [id, `R${index + 1}`]));
}
