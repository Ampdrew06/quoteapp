import { computeLeanToManufactureGeometry } from '../leanToManufactureGeometry';
import { buildLeanToFixedGlazing } from './leanToFixedGlazing';

export function getLeanToFixedGlazingDeduction(inputs, materials, vents) {
  const style = inputs.roofStyle ?? inputs.roof_style ?? 'leanTo';
  if (style !== 'leanTo' || !inputs.leanToFixedGlazing?.bay) return null;

  const geometry = computeLeanToManufactureGeometry({
    internalProjectionMM: Number(inputs.internalProjectionMM ?? inputs.projMM),
    pitchDeg: Number(inputs.pitchDeg ?? inputs.pitch_deg ?? 15),
    soffitDepthMM: Number(inputs.soffit_mm ?? inputs.eavesOverhangMM ?? inputs.soffitDepthMM ?? 150),
    frameThicknessMM: Number(materials.side_frame_thickness_mm ?? 70),
  });
  const { opening } = buildLeanToFixedGlazing({ inputs, materials, geometry, vents });
  if (!opening) return null;

  const internalSlopeMM = geometry.internalRafterLengthMM;
  return {
    xMM: opening.xMM,
    widthMM: opening.widthMM,
    internalAreaM2: opening.widthMM * internalSlopeMM / 1e6,
  };
}
