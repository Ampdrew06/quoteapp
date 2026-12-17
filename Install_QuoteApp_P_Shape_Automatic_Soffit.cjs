const fs = require("node:fs");
const { spawnSync } = require("node:child_process");

const oldRule = [
  "const edwardianSoffitControls=soffitMode==='custom';",
  " const requestedSoffit=Number(edwardianSoffitControls?soffitMM??soffitDepthMM:soffitDepthMM??150);",
];
const newRule = [
  "const edwardianSoffitControls=soffitMode==='automatic'||soffitMode==='custom';",
  " const requestedSoffit=Number(soffitMode==='automatic'?150:soffitMode==='custom'?soffitMM??soffitDepthMM:soffitDepthMM??150);",
];
const edits = [
  ["src/lib/geometry/edwardianPShapeGeometry.js", oldRule, newRule],
  ["src/pages/edwardian-p/EdwardianPShapeDesign.jsx",
    ["Automatic — 150 mm lean-to front"], ["Automatic — 150 mm main side"]],
  ["src/pages/victorian-p/VictorianPShapeDesign.jsx",
    ["Automatic · 150 mm lean-to front"], ["Automatic · 150 mm main side"]],
];

try {
  const changes = [];
  for (const [file, beforeLines, afterLines] of edits) {
    const source = fs.readFileSync(file, "utf8");
    const newline = source.includes("\r\n") ? "\r\n" : "\n";
    const before = beforeLines.join(newline);
    const after = afterLines.join(newline);
    if (source.includes(after)) continue;
    if (source.split(before).length !== 2) {
      throw new Error(`Could not match the expected code in ${file}. No source files were changed.`);
    }
    const updated = source.replace(before, () => after);
    if (file.endsWith(".js")) {
      const check = spawnSync(process.execPath, ["--input-type=module", "--check"], { input: updated, encoding: "utf8" });
      if (check.status !== 0) throw new Error(check.stderr || "Syntax check failed.");
    }
    changes.push({ file, updated });
  }
  for (const { file } of changes) {
    fs.copyFileSync(file, file + ".before-automatic-soffit.bak", fs.constants.COPYFILE_EXCL);
  }
  for (const { file, updated } of changes) fs.writeFileSync(file, updated);
  console.log(changes.length ? "Installed 150 mm main-side Automatic soffit for both P-Shape styles." : "The P-Shape Automatic soffit update is already installed.");
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
