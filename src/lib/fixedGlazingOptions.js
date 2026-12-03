export const fixedGlassOptions = [
  { key: "glazing_fixed_ambi_blue_12", label: "Ambi-Blue 1.2", cost: 64.90 },
  { key: "glazing_fixed_ambi_blue_10", label: "Ambi-Blue 1.0", cost: 70.30 },
  { key: "glazing_fixed_ambi_neutral_12", label: "Ambi-Neutral 1.2", cost: 64.89 },
  { key: "glazing_fixed_ambi_neutral_10", label: "Ambi-Neutral 1.0", cost: 70.30 },
  { key: "glazing_fixed_ambi_sun_shade_12", label: "Ambi-Blue Sun Shade 1.2", cost: 75.71 },
  { key: "glazing_fixed_ambi_sun_shade_10", label: "Ambi-Blue Sun Shade 1.0", cost: 81.11 },
  { key: "glazing_fixed_ambi_bronze_12", label: "Ambi-Bronze 1.2", cost: 64.89 },
  { key: "glazing_fixed_ambi_ultra_grey_10", label: "Ambi Ultra Grey 1.0", cost: 81.11 },
  { key: "glazing_fixed_ambi_ultra_grey_12", label: "Ambi Ultra Grey 1.2", cost: 75.71 },
  { key: "glazing_fixed_ambi_clear_10", label: "Ambi Clear 1.0", cost: 70.30 },
];

export const fixedGlazingRates = [
  ...fixedGlassOptions.map(option => ({ ...option, unit: "m²" })),
  { key: "glazing_fixed_blackout_strip", label: "Blackout strip (provisional)", unit: "strip", cost: 52.50 },
  { key: "glazing_fixed_pane_step", label: "Stepped pane charge", unit: "stepped unit", cost: 25 },
  { key: "glazing_fixed_energy_surcharge", label: "Energy surcharge", unit: "m²", cost: 3.20 },
];

export const fixedGlazingMarginKey = "glazing_fixed_margin_pct";

export const fixedGlazingFittings = {
  foamTape: { key: "glazing_fixed_foam_tape_price", label: "Glazing foam tape", unit: "10 m roll", stockLengthMM: 10000 },
  flashing: { key: "glazing_fixed_flashing_price", label: "Glass flashing", unit: "2.5 m length", stockLengthMM: 2500, weightKey: "glazing_fixed_flashing_weight_kg" },
  plate: { key: "glazing_fixed_plate_price", label: "Glass plate (600 mm unit)", unit: "plate", weightKey: "glazing_fixed_plate_weight_kg" },
  cap: { key: "glazing_fixed_cap_price", label: "17 mm mill-finish cap", unit: "6.1 m length", stockLengthMM: 6100, orderQuantity: 6, cost: 27.02 },
  pressurePlate: { key: "glazing_fixed_pressure_plate_price", label: "Pressure plate / gasket", unit: "6.1 m length", stockLengthMM: 6100, orderQuantity: 6, cost: 47.13 },
  angleBead: { key: "glazing_fixed_angle_bead_price", label: "15 mm aluminium angle bead", unit: "5 m length", stockLengthMM: 5000, orderQuantity: 8, cost: 30 },
  fabrication: { key: "glazing_fixed_cap_fabrication_price", label: "Cap cutting and riveting", unit: "batch of 6 lengths", batchQuantity: 6, cost: 159 },
  coating: { key: "glazing_fixed_cap_coating_price", label: "Cap powder coating", unit: "batch of 5 lengths", batchQuantity: 5, cost: 70 },
};
