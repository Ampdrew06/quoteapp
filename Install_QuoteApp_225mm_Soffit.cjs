const fs = require("node:fs");
const { spawnSync } = require("node:child_process");

const target = "src/lib/materials.js";
const hunks = [
  [
    "  },\n\n  soffit_board_widths_mm: [100, 150, 175, 200],\n  soffit_price_per_length_white_mm: {\n    100: 8.89, 150: 11.47, 175: 13.59, 200: 13.59,             // TODO: confirm\n  },\n  soffit_price_per_length_foiled_mm: {\n    100: 18.81, 150: 26.29, 175: 27.19, 200: 29.22,            // TODO: confirm\n  },\n",
    "  },\n\n  soffit_board_widths_mm: [100, 150, 175, 200, 225],\n  soffit_price_per_length_white_mm: {\n    100: 8.89, 150: 11.47, 175: 13.59, 200: 13.59, 225: 21.06, // TODO: confirm\n  },\n  soffit_price_per_length_foiled_mm: {\n    100: 18.81, 150: 26.29, 175: 27.19, 200: 29.22, 225: 45.38, // TODO: confirm\n  },\n"
  ],
  [
    "  }\n}\nexport function getMaterials() {\n  // ✅ Ensure materials_v1 exists (seed defaults if user cleared localStorage)",
    "  }\n}\nfunction with225MMSoffitStock(materials) {\n  const widths = materials.soffit_board_widths_mm ?? defaultMaterials.soffit_board_widths_mm;\n  materials.soffit_board_widths_mm = [...new Set([...widths.map(Number), 225])].sort((a, b) => a - b);\n  for (const key of [\"soffit_price_per_length_white_mm\", \"soffit_price_per_length_foiled_mm\"]) {\n    materials[key] = { 225: defaultMaterials[key][225], ...materials[key] };\n  }\n  return materials;\n}\n\nexport function getMaterials() {\n  // ✅ Ensure materials_v1 exists (seed defaults if user cleared localStorage)"
  ],
  [
    "  piece_len_mm: 2500, effective_cover_mm: 2450,\n  weight_kg_each: 0.45, weight_kg_per_piece: 0.45 } };\nreturn out;\n\n  } catch (e) {",
    "  piece_len_mm: 2500, effective_cover_mm: 2450,\n  weight_kg_each: 0.45, weight_kg_per_piece: 0.45 } };\nreturn with225MMSoffitStock(out);\n\n  } catch (e) {"
  ],
  [
    "  piece_len_mm: 2500, effective_cover_mm: 2450,\n  weight_kg_each: 0.45, weight_kg_per_piece: 0.45 } };\nreturn out;\n\n  }",
    "  piece_len_mm: 2500, effective_cover_mm: 2450,\n  weight_kg_each: 0.45, weight_kg_per_piece: 0.45 } };\nreturn with225MMSoffitStock(out);\n\n  }"
  ]
];

try {
  const original = fs.readFileSync(target, "utf8");
  const newline = original.includes("\r\n") ? "\r\n" : "\n";
  let updated = original.replace(/\r\n/g, "\n");
  if (hunks.every(([, replacement]) => updated.includes(replacement))) {
    console.log("The 225 mm soffit update is already installed.");
  } else {
    for (const [expected, replacement] of hunks) {
      if (!updated.includes(expected)) {
        throw new Error("This version of materials.js differs from the patch. No changes were made.");
      }
      updated = updated.replace(expected, () => replacement);
    }
    const check = spawnSync(process.execPath, ["--input-type=module", "--check"], { input: updated, encoding: "utf8" });
    if (check.status !== 0) throw new Error(check.stderr || "Syntax check failed. No changes were made.");
    const backup = target.replace(/\.js$/, ".before-225mm.bak");
    fs.copyFileSync(target, backup, fs.constants.COPYFILE_EXCL);
    fs.writeFileSync(target, updated.replace(/\n/g, newline));
    console.log("Installed the 225 mm soffit update. Backup saved to " + backup);
  }
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
