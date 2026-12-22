import {buildHippedBackVictorianMembers,hippedBackVictorianMemberRefs} from './hippedBackVictorianMembers';
import {buildDoubleEdwardianGeometry} from './doubleEdwardianGeometry';

export function buildHippedBackVictorianGeometry(inputs) {
  const fail = error => ({valid: false, error});
  const width = Number(inputs.widthMM);
  const projection = Number(inputs.projMM);
  let chamfer = inputs.chamferMM === '' || inputs.chamferMM == null
    ? projection / 3 : Number(inputs.chamferMM);

  if (!Number.isFinite(width) || !Number.isFinite(projection) || projection <= 0 || width <= projection) {
    return fail('Enter an internal width greater than the internal projection for a ridge parallel to the house.');
  }
  const hasFrontWidth=inputs.frontFacetWidthMM!=null&&String(inputs.frontFacetWidthMM).trim()!=='';
  const frontMM=hasFrontWidth?Number(inputs.frontFacetWidthMM):width-2*chamfer;
  if(!(frontMM>0&&frontMM<width)){
    return fail('The straight front facet width must be positive and smaller than the overall width.');
  }
  const frontInset=(width-frontMM)/2;
  if(hasFrontWidth&&inputs.frontWidthStandardCorners)chamfer=frontInset;
  if(!Number.isFinite(chamfer)||chamfer<=0||chamfer>=projection/2){
    return fail('The front width and chamfer must leave positive side facets ahead of the ridge. Contact the office for assistance.');
  }
  if(frontInset>=projection/2)return fail('The front width must leave the ends of the straight facet outside the ridge bosses.');
  const bearing=Math.atan2(chamfer,frontInset)*180/Math.PI;
  const sideCornerDeg=90+bearing;
  const frontCornerDeg=180-bearing;
  const base = buildDoubleEdwardianGeometry({...inputs, soffitMM: inputs.soffitMM ?? 150});
  if (!base.valid) return fail(base.error);
  const [rearLeft, rearRight] = base.corners;
  const [leftBoss, rightBoss] = base.ridge;
  const rightSide = {x: width, y: projection - chamfer};
  const rightFront = {x: width - frontInset, y: projection};
  const leftFront = {x: frontInset, y: projection};
  const leftSide = {x: 0, y: projection - chamfer};
  const diagonalMM=Math.hypot(frontInset,chamfer);
  const chamferRun=(chamfer*(projection/2)+frontInset*(projection/2-chamfer))/diagonalMM;
  const chamferPitchDeg = Math.atan2(base.riseMM, chamferRun) * 180 / Math.PI;
  const facet = (name, pitchDeg, vertices) => ({name, pitchDeg, vertices});
  const facets = [
      facet('Rear / valley', base.pitchDeg, base.facets[0].vertices),
      facet('Right side', base.pitchDeg, [rearRight, rightSide, rightBoss]),
      facet('Right chamfer', chamferPitchDeg, [rightSide, rightFront, rightBoss]),
      facet('Centre front', base.pitchDeg, [rightFront, leftFront, leftBoss, rightBoss]),
      facet('Left chamfer', chamferPitchDeg, [leftFront, leftSide, leftBoss]),
      facet('Left side', base.pitchDeg, [leftSide, rearLeft, leftBoss]),
  ];
  const members=buildHippedBackVictorianMembers(base,facets);
  return {
    valid: true, widthMM: width, projectionMM: projection, chamferMM: chamfer,
    frontMM,diagonalMM,chamferPitchDeg,sideCornerDeg,frontCornerDeg,
    ridge: base.ridge, ridgeLengthMM: base.ridgeLengthMM, riseMM: base.riseMM,
    plateThicknessMM: base.plateThicknessMM, soffitMM: base.soffitMM, frameMM: base.frameMM,
    outline: [rearLeft, rearRight, rightSide, rightFront, leftFront, leftSide],
    hips: [[rearLeft, leftBoss], [rearRight, rightBoss], [rightSide, rightBoss],
      [rightFront, rightBoss], [leftFront, leftBoss], [leftSide, leftBoss]],
    rearRafterLayout:base.layout.groups.find(group=>group.id==='rear'),
    facets,members,memberRefs:hippedBackVictorianMemberRefs(members),
  };
}
