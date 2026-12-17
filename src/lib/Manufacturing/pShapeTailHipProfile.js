import {calculateHippedLeanToGeometry} from '../geometry/hippedLeanToGeometry';

export function buildPShapeTailHipProfile({
  tailWidthMM, tailProjectionMM, tailPitchDeg, sidePitchDeg, tailSide, soffitDepthMM, materials,
}) {
  const tail = calculateHippedLeanToGeometry({
    widthMM: tailWidthMM,
    projectionMM: tailProjectionMM,
    pitchDeg: tailPitchDeg,
    soffitDepthMM,
    hippedSides: tailSide,
    requestedLeftSidePitchDeg: sidePitchDeg,
    requestedRightSidePitchDeg: sidePitchDeg,
    materials,
  });
  return tailSide === 'left' ? tail.leftHipManufactureV2 : tail.rightHipManufactureV2;
}
