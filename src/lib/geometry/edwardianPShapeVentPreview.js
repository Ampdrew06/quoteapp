import { automaticSupportCentres } from './automaticSupportSpacing';
import { ventRafterThicknessMM } from './ventRafterSpacing';

export const pShapeVentFacets = [
  { id: 'edwardian-outer-side', label: 'Edwardian outer side', group: 'Edwardian outer slope' },
  { id: 'edwardian-front', label: 'Edwardian front', group: 'Edwardian front' },
  { id: 'edwardian-valley-side', label: 'Edwardian valley side', group: 'Edwardian valley slope' },
  { id: 'tail-front', label: 'Lean-to front', group: 'Lean-to tail' },
  { id: 'tail-end', label: 'Hipped tail end', group: 'Tail end hip' },
];

export const valleyGlazingNotice = 'This rafter bay meets a valley. Please contact the Timberlite office to discuss glazing in this position.';

function fixedGlassOutline(outline, across, along, low, high, inset) {
  const stations=[low,...new Set(outline.map(point=>point[across])
    .filter(station=>station>low&&station<high)),high].sort((a,b)=>a-b);
  const spans=stations.map(station=>{
    const intersections=outline.flatMap((start,index)=>{
      const end=outline[(index+1)%outline.length];
      const width=end[across]-start[across];
      if (!width) return [];
      const fraction=(station-start[across])/width;
      return fraction>=0&&fraction<=1?[start[along]+fraction*(end[along]-start[along])]:[];
    });
    return {station,low:Math.min(...intersections)+inset,high:Math.max(...intersections)-inset};
  });
  if (spans.some(span=>!(span.high>span.low))) return undefined;
  return [
    ...spans.map(span=>({[across]:span.station,[along]:span.low})),
    ...spans.reverse().map(span=>({[across]:span.station,[along]:span.high})),
  ];
}

export function pShapeGlazingBays(roof, facetId, unit, occupied = [], includeValley = false) {
  const face = pShapeVentFacets.find(facet => facet.id === facetId);
  if (!roof.valid || !unit || !face) return [];
  const facet = roof.facets.find(item => item.id === facetId);
  if (!facet) return [];

  const across = ['edwardian-front','tail-front'].includes(facetId) ? 'xMM' : 'yMM';
  const along = across === 'xMM' ? 'yMM' : 'xMM';
  const thickness = ventRafterThicknessMM;
  const clearance = thickness + 10;
  const length = unit.heightMM * Math.cos(facet.pitchDeg * Math.PI / 180);
  const members = roof.framing.members.filter(member => member.group === face.group&&!['side-wall-datum','side-boss-datum'].includes(member.id))
    .sort((a, b) => a.start[across] - b.start[across]);
  const middle = (members[0]?.start[across] + members.at(-1)?.start[across]) / 2;
  const bays = members.slice(1).flatMap((right, index) => {
    const left = members[index];
    const low = left.start[across], high = right.start[across];
    const bayId = [left.id, right.id].sort().join('/');
    if (occupied.includes(bayId)) return [];
    const meetsValley = [left,right].some(member=>member.connection==='valley-screwed');
    if (meetsValley && !includeValley) return [];
    const start = Math.max(Math.min(left.start[along], left.end[along]), Math.min(right.start[along], right.end[along]));
    const end = Math.min(Math.max(left.start[along], left.end[along]), Math.max(right.start[along], right.end[along]));
    const available = end - start - clearance;
    const depthMM = unit.kind === 'fixed' ? available : length;
    if (!meetsValley && !(high-low+1e-7 >= unit.widthMM+clearance && depthMM > 0 && depthMM <= available)) return [];
    const centre = (low + high) / 2;
    const depth = (start + end) / 2;
    if (meetsValley) return [{bayId,centre,meetsValley,markerPoint:{[across]:centre,[along]:depth}}];
    const halfWidth = unit.widthMM / 2;
    const halfLength = depthMM / 2;
    const maxOffsetMM = Math.max(0,(high - low - unit.widthMM - clearance) / 2);
    const offsetMM = Math.max(-maxOffsetMM, Math.min(maxOffsetMM, unit.offsetMM ?? 0));
    const corners = [[-halfWidth, -halfLength], [halfWidth, -halfLength],
      [halfWidth, halfLength], [-halfWidth, halfLength]]
      .map(([width, run]) => ({ [across]: centre + offsetMM + width, [along]: depth + run }));
    const shaped=unit.kind==='fixed'&&halfWidth>0&&[left,right].some(member=>
      [member.connection,member.startConnection].some(connection=>connection?.endsWith('-hip')));
    const displayCorners=shaped?fixedGlassOutline(facet.outline,across,along,
      centre+offsetMM-halfWidth,centre+offsetMM+halfWidth,clearance/2):undefined;
    return [{ bayId, corners, displayCorners, centre, offsetMM, moveAxis: across }];
  });
  return bays.sort((a, b) => Math.abs(a.centre - middle) - Math.abs(b.centre - middle));
}

export function numberedPShapeGlazingBays(roof) {
  // Follow the visible eaves from the top-left corner, anticlockwise.
  const rightTail = [
    ['edwardian-outer-side', 1], ['edwardian-front', 1],
    ['edwardian-valley-side', -1], ['tail-front', 1], ['tail-end', -1],
  ];
  const leftTail = [
    ['tail-end', 1], ['tail-front', 1], ['edwardian-valley-side', 1],
    ['edwardian-front', 1], ['edwardian-outer-side', -1],
  ];
  return (roof.tailSide === 'left' ? leftTail : rightTail)
    .flatMap(([facetId, direction]) => pShapeGlazingBays(roof, facetId, {kind:'fixed',widthMM:0}, [], true)
      .sort((a,b) => direction * (a.centre-b.centre))
      .map(bay => ({...bay,facetId,key:`${facetId}/${bay.bayId}`,
        faceLabel:pShapeVentFacets.find(face=>face.id===facetId).label})))
    .map((bay,index)=>({...bay,label:`B${index+1}`}));
}

export function previewEdwardianPShapeVent(roof, facetId, vent) {
  if (!roof.valid || !vent || !facetId) return {};
  return pShapeGlazingBays(roof, facetId, vent)[0] ??
    { message: 'This vent does not fit between the current rafters on this face.' };
}

const pairedGroups = ['Edwardian outer slope', 'Edwardian valley slope'];

function supportMembers(roof, unit) {
  const ids = unit.bayId.split('/');
  const members = roof.framing.members;
  const supports = members.filter(member => ids.includes(member.id));
  const stations = new Set(supports.filter(member=>pairedGroups.includes(member.group)&&
    member.trussStationMM!=null&&member.trussStationMM!==roof.framing.terminalMM)
    .map(member => member.trussStationMM));
  return members.filter(member => ids.includes(member.id) ||
    (pairedGroups.includes(member.group) && stations.has(member.trussStationMM)));
}

export function pShapeGlazingPlacement(baseRoof, roof, glazing, unit, buildRoof) {
  if (unit.bayId.split('/').some(id=>id.startsWith('side-extra-')||id==='side-wall-glazing-opposite')) return null;
  if (glazing.some(other=>other.facetId===unit.facetId&&
      other.bayId.split('/').some(id=>unit.bayId.split('/').includes(id)))) return null;

  if (unit.kind==='fixed'&&unit.facetId==='edwardian-outer-side') {
    const supports=baseRoof.framing.members.filter(member=>member.group==='Edwardian outer slope'&&
      unit.bayId.split('/').includes(member.id)).sort((a,b)=>a.start.yMM-b.start.yMM);
    if (supports.length!==2) return null;
    const [near,far]=supports;
    const openingPitch=unit.widthMM+ventRafterThicknessMM+10;
    const nearY=near.start.yMM,farY=far.start.yMM;
    if (nearY===baseRoof.framing.rearDatumMM) {
      const nearTarget=200-(ventRafterThicknessMM+10)/2;
      unit={...unit,stationOffsetMM:0,sideSetout:{
        [near.id]:nearTarget-nearY,[far.id]:nearTarget+openingPitch-farY}};
    } else if (farY===baseRoof.framing.terminalMM&&farY-nearY<openingPitch) {
      unit={...unit,stationOffsetMM:0,sideSetout:{[near.id]:farY-openingPitch-nearY,[far.id]:0}};
    }
  }
  if (!unit.sideSetout) return pShapeGlazingBays(roof,unit.facetId,unit).some(bay=>bay.bayId===unit.bayId)?unit:null;
  const offsets=pShapeGlazingStationOffsets(baseRoof,[...glazing,unit]);
  if (!offsets) return null;
  const moved=buildRoof(offsets);
  return moved.valid&&[...glazing,unit].every(item=>pShapeGlazingBays(moved,item.facetId,item)
    .some(bay=>bay.bayId===item.bayId))?unit:null;
}

export function pShapeGlazingStationOffsets(roof, glazing) {
  if (!roof.valid || !glazing.some(unit=>unit.stationOffsetMM||unit.sideSetout)) return {};
  const {members,rearDatumMM}=roof.framing;
  const stationKey=member=>pairedGroups.includes(member.group)&&member.trussStationMM!=null&&
    member.trussStationMM!==roof.framing.terminalMM?`truss/${member.trussStationMM}`:member.id;
  const bounds=new Map(members.map(member=>[stationKey(member),[-Infinity,Infinity]]));
  const pin=(member,value)=>{
    const range=bounds.get(stationKey(member));
    range[0]=Math.max(range[0],value);
    range[1]=Math.min(range[1],value);
  };
  const movingSupportIds=new Set(glazing.filter(unit=>unit.stationOffsetMM)
    .flatMap(unit=>supportMembers(roof,unit).map(member=>member.id)));
  const adjustableWall=glazing.some(unit=>unit.sideSetout?.R1!=null);
  const bossMoves=members.some(member=>member.group==='Edwardian outer slope'&&
    member.start.yMM===roof.framing.terminalMM&&movingSupportIds.has(member.id));
  for (const member of members) {
    if ((pairedGroups.includes(member.group)&&member.start.yMM===roof.framing.terminalMM&&
          !(bossMoves&&member.group==='Edwardian outer slope')) ||
        (!adjustableWall&&member.group==='Edwardian outer slope'&&member.start.yMM===rearDatumMM) ||
        (member.connection==='front-boss'&&!movingSupportIds.has(member.id))) pin(member,0);
  }
  for (const unit of glazing) {
    for (const member of supportMembers(roof,unit)) {
      const sideSupport=unit.sideSetout&&members.find(item=>item.group==='Edwardian outer slope'&&
        item.start.yMM===member.start.yMM&&Object.hasOwn(unit.sideSetout,item.id));
      pin(member,(unit.stationOffsetMM??0)+(sideSupport?unit.sideSetout[sideSupport.id]:0));
    }
  }

  const reflowFront=glazing.some(unit=>unit.facetId==='edwardian-front'&&unit.stationOffsetMM);
  const gaps=pShapeVentFacets.flatMap(face=>{
    if (reflowFront&&face.id==='edwardian-front') return [];
    const axis=['edwardian-front','tail-front'].includes(face.id)?'xMM':'yMM';
    const group=members.filter(member=>member.group===face.group)
      .sort((a,b)=>a.start[axis]-b.start[axis]);
    return group.slice(1).map((right,index)=>{
      const left=group[index];
      const gap=right.start[axis]-left.start[axis];
      return {left:bounds.get(stationKey(left)),right:bounds.get(stationKey(right)),
        min:Math.min(ventRafterThicknessMM,gap)-gap,max:Math.max(750,gap)-gap};
    });
  });

  // Propagate each fixed glazing position through adjoining rafter gaps.
  // Unpinned stations take the closest feasible offset to their original position.
  for (let pass=0;pass<bounds.size;pass++) {
    let changed=false;
    for (const {left,right,min,max} of gaps) {
      const nextLeft=[Math.max(left[0],right[0]-max),Math.min(left[1],right[1]-min)];
      const nextRight=[Math.max(right[0],left[0]+min),Math.min(right[1],left[1]+max)];
      if (nextLeft[0]>nextLeft[1] || nextRight[0]>nextRight[1]) return null;
      if (nextLeft[0]!==left[0] || nextLeft[1]!==left[1] ||
          nextRight[0]!==right[0] || nextRight[1]!==right[1]) changed=true;
      [left[0],left[1]]=nextLeft;
      [right[0],right[1]]=nextRight;
    }
    if (!changed) break;
  }

  const offsets={};
  for (const member of members) {
    const [min,max]=bounds.get(stationKey(member));
    if (min>max) return null;
    const offset=Math.max(min,Math.min(max,0));
    if (offset) offsets[member.id]=offset;
  }
  if (bossMoves) offsets['side-boss-datum']=1;
  const wallUnit=glazing.find(unit=>unit.sideSetout?.R1!=null);
  const hipUnit=glazing.find(unit=>unit.facetId==='edwardian-outer-side'&&unit.stationOffsetMM&&
    supportMembers(roof,unit).some(member=>member.group==='Edwardian outer slope'&&member.start.yMM>roof.framing.terminalMM));
  const side=members.filter(member=>member.group==='Edwardian outer slope').sort((a,b)=>a.start.yMM-b.start.yMM);
  const setOutRun=(start,end,free,tag)=>{
    const centres=automaticSupportCentres({startMM:start,endMM:end,spacingMM:roof.framing.spacingMM}).slice(1,-1);
    free.forEach((member,index)=>{
      for (const leg of members.filter(item=>stationKey(item)===stationKey(member))) {
        if (centres[index]==null) offsets[`side-omit-${leg.id}`]=1;
        else offsets[leg.id]=centres[index]-member.start.yMM;
      }
    });
    centres.slice(free.length).forEach((station,index)=>{offsets[`side-extra-${tag}-${index}`]=station;});
  };
  const reflowSide=(unit,start,end,tag)=>{
    const selected=supportMembers(roof,unit).filter(member=>member.group==='Edwardian outer slope');
    const opening=selected.map(member=>member.start.yMM+(offsets[member.id]??0)).sort((a,b)=>a-b);
    const anchors=[start,...opening,...side.filter(member=>{
      const [min,max]=bounds.get(stationKey(member));
      return min===max&&!selected.includes(member);
    }).map(member=>member.start.yMM+(offsets[member.id]??0)).filter(y=>y>start&&y<end),end].sort((a,b)=>a-b);
    const free=side.filter(member=>{
      const [min,max]=bounds.get(stationKey(member));
      return min!==max&&member.start.yMM>start&&member.start.yMM<end;
    });
    let remaining=free;
    for(let index=1;index<anchors.length;index++){
      const low=anchors[index-1],high=anchors[index];
      const inRun=remaining.filter(member=>member.start.yMM<high);
      remaining=remaining.filter(member=>member.start.yMM>=high);
      if(low===opening[0]&&high===opening[1]) {
        for(const member of inRun)for(const leg of members.filter(item=>stationKey(item)===stationKey(member))) offsets[`side-omit-${leg.id}`]=1;
      } else setOutRun(low,high,inRun,`${tag}-${index}`);
    }
  };
  if (wallUnit?.stationOffsetMM) reflowSide(wallUnit,rearDatumMM,roof.framing.terminalMM,'rear');
  if (hipUnit) {
    if (!wallUnit&&!glazing.some(unit=>unit!==hipUnit&&supportMembers(roof,unit).some(member=>
      member.group==='Edwardian outer slope'&&member.start.yMM<roof.framing.terminalMM))) {
      for(const member of members.filter(item=>pairedGroups.includes(item.group)&&item.start.yMM<roof.framing.terminalMM)) delete offsets[member.id];
    }
    reflowSide(hipUnit,roof.framing.terminalMM,roof.projectionMM,'hip');
  }
  for (const facetId of ['edwardian-front','tail-front']) {
    if (!glazing.some(unit=>unit.facetId===facetId&&unit.stationOffsetMM)) continue;
    const face=pShapeVentFacets.find(item=>item.id===facetId);
    const front=members.filter(member=>member.group===face.group)
      .sort((a,b)=>a.start.xMM-b.start.xMM);
    const eaves=roof.facets.find(facet=>facet.id===facetId).outline.map(point=>point.xMM);
    const anchors=[{index:-1,x:Math.min(...eaves)}];
    front.forEach((member,index)=>{
      const [min,max]=bounds.get(stationKey(member));
      if (min===max) anchors.push({index,x:member.start.xMM+min});
    });
    anchors.push({index:front.length,x:Math.max(...eaves)});
    for (let index=1;index<anchors.length;index++) {
      const left=anchors[index-1],right=anchors[index];
      const originalGaps=right.index-left.index;
      const span=right.x-left.x;
      const gapCount=facetId==='tail-front'?Math.max(originalGaps,Math.ceil(span/750)):
        originalGaps===1&&left.index>=0&&right.index<front.length?1:
        Math.ceil(span/(roof.framing.spacingMM||665));
      const spacing=(right.x-left.x)/gapCount;
      if (spacing<ventRafterThicknessMM || spacing>750) return null;
      for (let station=left.index+1;station<right.index;station++) {
        const member=front[station];
        if (station-left.index>=gapCount) {
          offsets[`front-omit-${member.id}`]=1;
          continue;
        }
        const offset=left.x+(station-left.index)*spacing-member.start.xMM;
        if (Math.abs(offset)>1e-7) offsets[member.id]=offset;
        else delete offsets[member.id];
      }
      for (let extra=originalGaps;extra<gapCount;extra++) {
        offsets[`${facetId==='tail-front'?'tail':'front'}-extra-${index}-${extra}`]=left.x+extra*spacing;
      }
    }
  }
  return offsets;
}

export function pShapeGlazingMove(roof, glazing, unit, direction, buildRoof) {
  if (!roof.valid) return null;
  const currentOffset=unit.stationOffsetMM??0;
  let stationOffsetMM=currentOffset+direction*50;
  if (unit.facetId==='edwardian-outer-side') {
    const sideSupports=supportMembers(roof,unit).filter(member=>member.group==='Edwardian outer slope');
    const boss=sideSupports.find(member=>member.start.yMM===roof.framing.terminalMM);
    const other=sideSupports.find(member=>member!==boss);
    if (boss&&other&&stationOffsetMM*Math.sign(other.start.yMM-boss.start.yMM)<0) return null;
  }
  if (unit.facetId==='edwardian-front') {
    const bay=pShapeGlazingBays(roof,unit.facetId,unit).find(item=>item.bayId===unit.bayId);
    if (!bay) return null;
    const centreOffset=roof.ridge.end.xMM-bay.centre;
    if ((centreOffset-currentOffset)*direction>0 && (centreOffset-stationOffsetMM)*direction<=0) {
      stationOffsetMM=centreOffset;
    }
  }
  if (unit.facetId==='tail-front' && unit.kind==='fixed') {
    const bay=pShapeGlazingBays(roof,unit.facetId,{...unit,offsetMM:0}).find(item=>item.bayId===unit.bayId);
    if (!bay) return null;
    const outward=roof.tailSide==='left'?-1:1;
    const internalFace=outward===1?roof.widthMM:0;
    const limit=internalFace-outward*(200+unit.widthMM/2)-bay.centre;
    if ((stationOffsetMM-limit)*outward>0) {
      if ((currentOffset-limit)*outward>=-1e-7) return null;
      stationOffsetMM=limit;
    }
  }
  const next = glazing.map(item => item === unit ? {...item,stationOffsetMM,offsetMM:0} : item);
  const offsets=pShapeGlazingStationOffsets(roof,next);
  if (!offsets) return null;
  const moved = buildRoof(offsets);
  if (!moved.valid || moved.framing.members.length < roof.framing.members.length-Object.keys(offsets).filter(id=>/^(front|side)-omit-/.test(id)).length) return null;

  const glazingSupportIds=new Set(next.flatMap(item=>supportMembers(roof,item).map(member=>member.id)));
  const before = new Map(roof.framing.members.map(member => [member.id,member]));
  for (const member of moved.framing.members) {
    const original = before.get(member.id);
    const addedJack=!original&&((['side-wall-datum','side-boss-datum','side-wall-glazing-opposite'].includes(member.id)||member.id.startsWith('side-extra-'))||(member.group==='Lean-to tail'&&member.id.startsWith('tail-extra-'))||
      (member.group==='Edwardian front'&&member.id.startsWith('front-extra-')));
    const replacedBoss=original?.group==='Edwardian front'&&original.connection==='front-boss'&&
      member.connection==='front-hip'&&Boolean(offsets[member.id]);
    const reflowedTailJack=original?.group==='Lean-to tail'&&!glazingSupportIds.has(member.id)&&
      [original.connection,member.connection].every(connection=>['wallplate','valley-screwed'].includes(connection));
    const sideChange=original&&pairedGroups.includes(member.group)&&
      ((member.group==='Edwardian outer slope'&&original.start.yMM===roof.framing.terminalMM)||
       (member.group==='Edwardian valley slope'&&member.trussStationMM!=null&&original.trussStationMM!=null));
    if (!addedJack&&(!original || member.group !== original.group || (member.connection !== original.connection&&!replacedBoss&&!reflowedTailJack&&!sideChange) ||
        (member.startConnection !== original.startConnection&&!sideChange))) return null;
    if (![member.start,member.end].every(point =>
      point.xMM>=0 && point.xMM<=roof.widthMM && point.yMM>=0 && point.yMM<=roof.projectionMM &&
      point.zMM>=0 && point.zMM<=roof.riseMM+1e-7) || member.centrelineLengthMM<=0) return null;
  }

  for (const face of pShapeVentFacets) {
    if (pairedGroups.includes(face.group)&&Object.keys(offsets).some(id=>id.startsWith('side-extra-')||id.startsWith('side-omit-'))) continue;
    if (['tail-front','edwardian-front'].includes(face.id)&&next.some(item=>item.facetId===face.id&&item.stationOffsetMM)) continue;
    const axis = ['edwardian-front','tail-front'].includes(face.id) ? 'xMM' : 'yMM';
    const group = roof.framing.members.filter(member => member.group===face.group)
      .sort((a,b)=>a.start[axis]-b.start[axis]);
    const updated = new Map(moved.framing.members.map(member=>[member.id,member.start[axis]]));
    for (let index=1;index<group.length;index++) {
      if (![group[index],group[index-1]].some(member=>offsets[member.id])) continue;
      const gap = updated.get(group[index].id)-updated.get(group[index-1].id);
      const previousGap = group[index].start[axis]-group[index-1].start[axis];
      if (gap<Math.min(ventRafterThicknessMM,previousGap)-1e-7 || gap>Math.max(750,previousGap)+1e-7) return null;
    }
  }
  return next.every(item=>pShapeGlazingBays(moved,item.facetId,item).some(bay=>
    bay.bayId===item.bayId && (item.kind!=='fixed'||item.facetId!=='edwardian-outer-side'||
      Math.min(...bay.corners.map(point=>point.yMM))>=200-1e-7))) ? next : null;
}
