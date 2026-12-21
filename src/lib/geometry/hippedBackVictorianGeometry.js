import {buildHippedBackVictorianMembers} from './hippedBackVictorianMembers';
import {buildDoubleEdwardianGeometry} from './doubleEdwardianGeometry';

export function buildHippedBackVictorianGeometry(inputs) {
  const fail = error => ({valid: false, error});
  const width = Number(inputs.widthMM);
  const projection = Number(inputs.projMM);
  const chamfer = inputs.chamferMM === '' || inputs.chamferMM == null
    ? projection / 3 : Number(inputs.chamferMM);

  if (!Number.isFinite(width) || !Number.isFinite(projection) || projection <= 0 || width <= projection) {
    return fail('Enter an internal width greater than the internal projection for a ridge parallel to the house.');
  }
  if (!Number.isFinite(chamfer) || chamfer <= 0 || chamfer >= projection / 2) {
    return fail('Enter a positive chamfer setback smaller than half the projection.');
  }
  const base = buildDoubleEdwardianGeometry({...inputs, soffitMM: inputs.soffitMM ?? 150});
  if (!base.valid) return fail(base.error);
  const [rearLeft, rearRight] = base.corners;
  const [leftBoss, rightBoss] = base.ridge;
  const rightSide = {x: width, y: projection - chamfer};
  const rightFront = {x: width - chamfer, y: projection};
  const leftFront = {x: chamfer, y: projection};
  const leftSide = {x: 0, y: projection - chamfer};
  const chamferRun = (projection - chamfer) / Math.SQRT2;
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
  return {
    valid: true, widthMM: width, projectionMM: projection, chamferMM: chamfer,
    frontMM: width - 2 * chamfer, diagonalMM: chamfer * Math.SQRT2, chamferPitchDeg,
    ridge: base.ridge, ridgeLengthMM: base.ridgeLengthMM, riseMM: base.riseMM,
    plateThicknessMM: base.plateThicknessMM, soffitMM: base.soffitMM, frameMM: base.frameMM,
    outline: [rearLeft, rearRight, rightSide, rightFront, leftFront, leftSide],
    hips: [[rearLeft, leftBoss], [rearRight, rightBoss], [rightSide, rightBoss],
      [rightFront, rightBoss], [leftFront, leftBoss], [leftSide, leftBoss]],
    facets, members: buildHippedBackVictorianMembers(base, facets),
  };
}
