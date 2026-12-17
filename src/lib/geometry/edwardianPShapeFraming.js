import { buildDefaultFrontRafterLayout } from '../Manufacturing/rafterLayoutBuilder';
import { automaticSupportCentres } from './automaticSupportSpacing';
import { resolveLeanToRafterLayout } from './leanToRafterLayout';

// Match the standard Edwardian wall and terminal truss datums.
const rearDatumMM = 31.5;
const terminalSetbackMM = 33;
const point = (xMM, yMM, zMM = 0) => ({ xMM, yMM, zMM });

export function buildEdwardianPShapeFraming({ width, projection, tailWidth, tailProjection, riseMM, tailHipHead, orient, removedRafterIds = [], stationOffsets = {} }) {
  const half = width / 2;
  const ridgeY = projection - half;
  const totalWidth = width + tailWidth;
  const members = [];
  const nextId = () => `R${members.length + 1}`;
  const xDirection = Math.sign(orient(point(1,0)).xMM-orient(point(0,0)).xMM);
  const offset = () => stationOffsets[nextId()] ?? 0;
  const add = (group, start, end, connection, trussStationMM, startConnection, id = nextId()) => {
    members.push({
      id, group, start: orient(start), end: orient(end), connection, trussStationMM, startConnection,
      centrelineLengthMM: Math.hypot(end.xMM - start.xMM, end.yMM - start.yMM, end.zMM - start.zMM),
    });
  };

  const terminalMM = ridgeY - terminalSetbackMM;
  const rearCentres = automaticSupportCentres({ startMM: rearDatumMM, endMM: terminalMM });
  const sideCentres = automaticSupportCentres({ startMM: Math.max(0, terminalMM), endMM: projection }).slice(1, -1);

  const addOpposite=(y,id)=>{
    const oppositeRun=half-Math.max(0,y-ridgeY);
    const oppositeHead=point(width-oppositeRun,y,riseMM*oppositeRun/half);
    if (y < tailProjection) {
      const fraction=y/tailProjection;
      add('Edwardian valley slope',oppositeHead,point(half+half*fraction,y,riseMM*(1-fraction)),
        'valley-screwed',y<ridgeY?y:undefined,y<ridgeY?'truss-apex':'front-hip',id);
    } else {
      add('Edwardian valley slope',point(width,y),oppositeHead,
        y<ridgeY?'ridge':'front-hip',y<ridgeY?y:undefined,undefined,id);
    }
  };

  for (const station of [...rearCentres, ...sideCentres]) {
    let y = station + offset();
    const xLeft = half - Math.max(0, y - ridgeY);
    const ridge = point(half, y, riseMM * Math.min(1, (projection - y) / half));
    const roofJoint = y < ridgeY ? 'ridge' : 'front-hip';
    add('Edwardian outer slope', point(0, y), y < ridgeY ? ridge : point(xLeft, y, riseMM * xLeft / half),
      roofJoint, y < ridgeY ? y : undefined);
    if (station===rearDatumMM) continue;
    y=station+offset();
    addOpposite(y);
  }

  const front = buildDefaultFrontRafterLayout({
    widthMM: width, leftBossXMM: half, rightBossXMM: half, hasLeftHip: true, hasRightHip: true,
  });
  const frontRafters = [...front.leftJackRafters, ...front.centreRafters.slice(0, 1), ...front.rightJackRafters];
  const addFront = (x,role,id) => {
    const run = Math.min(x, width - x);
    add('Edwardian front', point(x, projection), point(x, projection - run, riseMM * run / half),
      role === 'boss-rafter' && Math.abs(x-half)<1e-7 ? 'front-boss' : 'front-hip',undefined,undefined,id);
  };
  for (const { centreMM, role } of frontRafters) addFront(centreMM+offset()*xDirection,role);

  // Set the tail out from its outer end, then trim each member to its facet.
  const tailCentres = resolveLeanToRafterLayout({ widthMM: totalWidth - half }).centresMM;
  const hipRun = tailHipHead ? totalWidth - tailHipHead.xMM : 0;
  const addTail = (x,id) => {
    const onValley = x < width;
    const footY = onValley ? tailProjection * (x - half) / half : tailProjection;
    const headY = tailHipHead ? Math.max(0, x - tailHipHead.xMM) * tailProjection / hipRun : 0;
    add('Lean-to tail', point(x, headY, riseMM * (1 - headY / tailProjection)),
      point(x, footY, riseMM * (1 - footY / tailProjection)),
      onValley ? 'valley-screwed' : headY > 0 ? 'tail-hip' : 'wallplate',
      undefined, headY > 0 ? 'tail-hip' : 'wallplate', id);
  };
  for (const centre of tailCentres.slice(1,-1)) addTail(totalWidth-centre+offset()*xDirection);

  if (tailHipHead) {
    const endCentres = resolveLeanToRafterLayout({ widthMM: tailProjection }).centresMM;
    for (const station of endCentres.slice(1, -1)) {
      const y = station + offset();
      const x = tailHipHead.xMM + hipRun * y / tailProjection;
      add('Tail end hip', point(totalWidth, y), point(x, y, riseMM * (1 - y / tailProjection)), 'tail-hip');
    }
  }

  for (const [id,station] of Object.entries(stationOffsets)) {
    if (id.startsWith('front-extra-')) addFront(xDirection===1?station:totalWidth-station,undefined,id);
    if (id.startsWith('side-extra-')) {
      const run=half-Math.max(0,station-ridgeY);
      add('Edwardian outer slope',point(0,station),point(run,station,riseMM*run/half),
        station<ridgeY?'ridge':'front-hip',station<ridgeY?station:undefined,undefined,id);
      if (station<ridgeY) addOpposite(station,`${id}-opposite`);
    }
    if (id.startsWith('tail-extra-')) addTail(xDirection===1?station:totalWidth-station,id);
  }

  if (stationOffsets.R1 && Math.abs(rearCentres[0]-rearDatumMM)<1e-7) {
    addOpposite(rearDatumMM+stationOffsets.R1,'side-wall-glazing-opposite');
    add('Edwardian outer slope',point(0,rearDatumMM),point(half,rearDatumMM,riseMM),
      'ridge',undefined,undefined,'side-wall-datum');
  }
  if (stationOffsets['side-boss-datum']) {
    add('Edwardian outer slope',point(0,terminalMM),point(half,terminalMM,riseMM),
      'ridge',terminalMM,undefined,'side-boss-datum');
  }
  const removedIds = new Set(removedRafterIds);
  const activeMembers = members.filter(member => !removedIds.has(member.id)&&!stationOffsets[`front-omit-${member.id}`]&&!stationOffsets[`side-omit-${member.id}`]);
  const removedMembers = members.filter(member => removedIds.has(member.id));
  const valleyMembers = activeMembers.filter(member => member.connection === 'valley-screwed');
  const valleySideStations = new Set(activeMembers.filter(member =>
    member.group === 'Edwardian valley slope' && member.connection === 'ridge').map(member => member.trussStationMM));
  const trussStationsMM = activeMembers.filter(member => member.group === 'Edwardian outer slope' &&
    valleySideStations.has(member.trussStationMM)).map(member => member.trussStationMM);
  return { members: activeMembers, removedMembers, valleyMembers, trussStationsMM, spacingMM: front.spacingMM, rearDatumMM, terminalMM };
}
