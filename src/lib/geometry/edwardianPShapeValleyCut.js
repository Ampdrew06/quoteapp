import {calculateJackHipSetback} from './hipPerimeterIntersection';

// Intersect both top edges with the near, vertical face of the valley timber.
export function buildValleyCutPreview({member, valley, valleyWidthMM, rafterWidthMM, wallplateThicknessMM = 63, startHip, outerLeg}) {
 const dx = member.end.xMM - member.start.xMM;
 const dy = member.end.yMM - member.start.yMM;
 const dz = member.end.zMM - member.start.zMM;
 const run = Math.hypot(dx, dy);
 const vx = valley.end.xMM - valley.start.xMM;
 const vy = valley.end.yMM - valley.start.yMM;
 const valleyRun = Math.hypot(vx, vy);
 if (!(run > 0 && valleyRun > 0 && valleyWidthMM > 0 && rafterWidthMM > 0) ||
     ![valleyWidthMM, rafterWidthMM].every(Number.isFinite)) return null;

 const ux = dx / run, uy = dy / run;
 const nx = -vy / valleyRun, ny = vx / valleyRun;
 const approach = nx * ux + ny * uy;
 if (Math.abs(approach) < 1e-9) return null;
 // Plan coordinates increase down the page. Left is up when facing right.
 const across = nx * uy - ny * ux;
 const face = -Math.sign(approach) * valleyWidthMM / 2;
 const lengthFactor = Math.hypot(run, dz) / run;
 // The standard lean-to top cut starts at the roof-facing wallplate face.
 // Only wallplate-start members run square to the rear wall from y = 0.
 let datumPlanMM = member.startConnection === 'wallplate' ? wallplateThicknessMM : 0;
 if (startHip) {
  // Match the square jack end used by the existing hip connection.
  const setback = calculateJackHipSetback({
   hipWidthRunMM: Math.abs(startHip.end.xMM - startHip.start.xMM),
   hipProjectionRunMM: Math.abs(startHip.end.yMM - startHip.start.yMM),
   facet: member.startConnection === 'tail-hip' ? 'front' : 'side',
   hipTimberWidthMM: 47, jackTimberWidthMM: rafterWidthMM,
  });
  if (!setback.valid) return null;
  datumPlanMM = setback.hipCentrelineSetbackMM;
 }
 if (!Number.isFinite(datumPlanMM) || datumPlanMM < 0) return null;
 const leftMM = (run - datumPlanMM + (face - across * rafterWidthMM / 2) / approach) * lengthFactor;
 const rightMM = (run - datumPlanMM + (face + across * rafterWidthMM / 2) / approach) * lengthFactor;
 if (Math.min(leftMM, rightMM) <= 0) return null;

 return {leftMM, rightMM, datumPlanMM, outerLegMM: outerLeg?.centrelineLengthMM, plumbAngleDeg: Math.atan2(Math.abs(dz), run) * 180 / Math.PI};
}
