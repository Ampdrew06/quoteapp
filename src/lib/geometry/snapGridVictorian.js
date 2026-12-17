import {resolveVictorianFacetGeometry} from './victorianFacetGeometry';

function fitProjection(lengths, targetWidth, targetProjection) {
  const [leftSide, leftDiagonal, front, rightDiagonal, rightSide] = lengths;
  const low = Math.max(leftSide, rightSide) + 1;
  const high = Math.min(leftSide + leftDiagonal, rightSide + rightDiagonal) - 0.001;
  if (high <= low) return null;
  const candidate = projection => {
    const leftDepth = projection - leftSide;
    const rightDepth = projection - rightSide;
    const leftRun = Math.sqrt(leftDiagonal ** 2 - leftDepth ** 2);
    const rightRun = Math.sqrt(rightDiagonal ** 2 - rightDepth ** 2);
    const width = leftRun + front + rightRun;
    const score = (targetWidth ? (width - targetWidth) ** 2 : 0) +
      (targetProjection ? (projection - targetProjection) ** 2 : 0);
    return {width, projection, leftRun, rightRun, leftDepth, rightDepth, score};
  };
  // Bracket the best fit before refining, since width is nonlinear in projection.
  const steps = 256;
  const step = (high - low) / steps;
  let best = candidate(low);
  for (let index = 1; index <= steps; index += 1) {
    const sample = candidate(low + index * step);
    if (sample.score < best.score) best = sample;
  }
  let start = Math.max(low, best.projection - step);
  let end = Math.min(high, best.projection + step);
  for (let index = 0; index < 50; index += 1) {
    const left = candidate((2 * start + end) / 3);
    const right = candidate((start + 2 * end) / 3);
    if (left.score <= right.score) end = right.projection;
    else start = left.projection;
  }
  const refined = candidate((start + end) / 2);
  return refined.score < best.score ? refined : best;
}

export function resolveSnapGridVictorian(values, survey = {}) {
  const lengths = values.map(Number);
  if (lengths.length !== 5 || lengths.some(length => !Number.isFinite(length) || length <= 0)) {
    return {error: 'Enter all five measured internal facet lengths.'};
  }
  const targets = [survey.width, survey.projection].map(value => value == null || value === '' ? null : Number(value));
  if (targets.some(value => value !== null && (!Number.isFinite(value) || value <= 0))) {
    return {error: 'Enter positive overall survey dimensions or leave them blank.'};
  }
  const [targetWidth, targetProjection] = targets;
  const [leftSideMM, leftChamferMM, frontMM, rightChamferMM, rightSideMM] = lengths;
  let leftRun = leftChamferMM / Math.SQRT2;
  let rightRun = rightChamferMM / Math.SQRT2;
  let leftDepth = leftRun;
  let rightDepth = rightRun;
  if (targetWidth || targetProjection) {
    const fit = fitProjection(lengths, targetWidth, targetProjection);
    if (!fit) return {error: 'The facet lengths cannot form this footprint with square rear corners. A further survey is required.'};
    ({leftRun, rightRun, leftDepth, rightDepth} = fit);
  }
  const leftProjection = leftSideMM + leftDepth;
  const rightProjection = rightSideMM + rightDepth;
  const mismatch = Math.abs(leftProjection - rightProjection);
  if (mismatch > 0.01) {
    return {error: `The rear corners miss by ${mismatch.toFixed(1)} mm with 45° diagonals. Enter a surveyed width or projection to fit the angles.`};
  }
  const widthMM = leftRun + frontMM + rightRun;
  const projMM = (leftProjection + rightProjection) / 2;
  const victorianFacetGeometry = {
    mode: 'survey', leftSideMM, leftChamferMM, frontMM, rightChamferMM, rightSideMM,
    parameters: [leftRun, leftDepth, rightRun, rightDepth], toleranceMM: 0.01,
  };
  const fitted = resolveVictorianFacetGeometry({widthMM, projectionMM: projMM, specification: victorianFacetGeometry});
  if (!fitted.valid || fitted.outsideTolerance) {
    return {error: fitted.errors?.join(' ') || 'These lengths are outside the supported Victorian geometry. A further survey is required.'};
  }
  const comparison = [
    {label: 'Internal width', requested: targetWidth, calculated: widthMM},
    {label: 'Internal projection', requested: targetProjection, calculated: projMM},
  ].filter(row => row.requested !== null).map(row => ({...row, difference: row.calculated - row.requested}));
  return {
    widthMM, projMM,
    points: [[0, 0], ...fitted.corners.map(({xMM, yMM}) => [xMM, yMM]), [widthMM, 0]],
    comparison,
    surveyRequired: comparison.some(row => Math.abs(row.difference) > 0.5),
    victorianFacetGeometry,
    dimensionsFromFacetLengths: true,
  };
}
