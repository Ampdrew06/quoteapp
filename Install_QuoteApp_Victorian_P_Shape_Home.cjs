const fs = require('node:fs');
const path = require('node:path');

const homePath = path.join(__dirname, 'src', 'pages', 'QuoteWizard.js');
const oldAction = "/* Victorian P-Shape preview tile */ admin&&r.id==='victorian-p'?navigate('/quote/victorian-p'):";
const previewBadge = "{admin&&r.id==='victorian-p'&&<span className=\"th-coming-badge\">Preview</span>}";
const newAction = "admin&&r.id==='victorian-p'?startVictorianPShape():";
const imports = "import { victorianPShapeDraftKey, victorianPShapeQuoteKey } from './victorian-p/victorianPShapeQuoteRecord';\n";
const handler = `const startVictorianPShape = () => {
  clearActiveDesignRecord();
  sessionStorage.removeItem(victorianPShapeDraftKey);
  sessionStorage.removeItem(victorianPShapeDraftKey + 'Glazing');
  sessionStorage.removeItem(victorianPShapeQuoteKey);
  navigate('/quote/victorian-p', { state: { fresh: true } });
};
\n`;

try {
  const home = fs.readFileSync(homePath, 'utf8');
  if (home.includes(newAction) && home.includes(imports) && !home.includes(previewBadge)) {
    console.log('The Victorian P-Shape Home update is already installed.');
  } else {
    if (!home.includes(oldAction) || !home.includes(previewBadge) || !home.includes('import {clearActiveDesignRecord}')) {
      throw new Error('The Victorian P-Shape Home tile differs from the expected source. No files were changed.');
    }
    const navigateDeclaration = /\bconst\s+navigate\s*=\s*useNavigate\(\)[^;]*;/;
    if (!navigateDeclaration.test(home)) {
      throw new Error('Could not locate the Home navigation declaration. No files were changed.');
    }
    const updated = imports + home.replace(navigateDeclaration, match => match + '\n' + handler)
      .replace(oldAction, newAction)
      .replace(previewBadge, '');
    fs.writeFileSync(homePath, updated);
    console.log('Victorian P-Shape now opens a blank design from Home. Preview badge removed.');
  }
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
