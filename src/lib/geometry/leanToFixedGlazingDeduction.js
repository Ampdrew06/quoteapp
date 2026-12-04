import { computeLeanToManufactureGeometry } from '../leanToManufactureGeometry';
import { buildLeanToFixedGlazing } from './leanToFixedGlazing';

export function getLeanToFixedGlazingDeduction(inputs, materials, vents) {
  const style = inputs.roofStyle ?? inputs.roof_style ?? 'leanTo';
  if (style !== 'leanTo' || !(inputs.leanToFixedGlazing?.bay || inputs.leanToFixedGlazing?.quantity)) return null;

  const geometry = computeLeanToManufactureGeometry({
    internalProjectionMM: Number(inputs.internalProjectionMM ?? inputs.projMM),
    pitchDeg: Number(inputs.pitchDeg ?? inputs.pitch_deg ?? 15),
    soffitDepthMM: Number(inputs.soffit_mm ?? inputs.eavesOverhangMM ?? inputs.soffitDepthMM ?? 150),
    frameThicknessMM: Number(materials.side_frame_thickness_mm ?? 70),
  });
  const { openings } = buildLeanToFixedGlazing({ inputs, materials, geometry, vents });
  if (!openings?.length) return null;

  const internalSlopeMM = geometry.internalRafterLengthMM;
  return {
    openings,
    widthMM: openings.reduce((total, opening) => total + opening.widthMM, 0),
    internalAreaM2: openings.reduce((total, opening) => total + opening.widthMM * internalSlopeMM / 1e6, 0),
  };
}
