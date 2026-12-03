import {isAdminUser} from '../lib/userRole';
import {readFixedGlazingPrice,fixedGlazingPriceKey} from '../lib/Calculations/manualFixedGlazing';
import React from 'react';

const money = value => `£${Number(value).toFixed(2)}`;

export default function GlazingElements({pricing, customerSupplies, onChange, materials, fixedGlazingNet, onFixedGlazingChange, fixedPricing}) {
 const allowFixed=!!onFixedGlazingChange&&isAdminUser();
 const selected=readFixedGlazingPrice(fixedGlazingNet);
 const configured=readFixedGlazingPrice(materials?.[fixedGlazingPriceKey]);
 if (!pricing?.count&&!allowFixed&&!selected&&!fixedPricing?.rows&&!fixedPricing?.error) return null;
 return <section style={{marginBottom:16}}>
  <h2 style={{fontSize:18,margin:'8px 0'}}>Glazing Elements</h2>
  {allowFixed&&<div><label>Manual fixed-glazing override {' '}
   <select value={selected?'included':'none'} onChange={event=>onFixedGlazingChange(event.target.value==='included'?configured:undefined)}>
    <option value="none">None</option>
    <option value="included" disabled={!configured&&!selected}>Manual material allowance</option>
   </select></label>
   {!configured&&!selected&&<p>Enter a fixed glazed unit material cost in Materials → Glazing Options.</p>}
  </div>}
  {selected>0&&<p>Fixed glazed unit · {money(selected)} ex VAT included in materials cost.</p>}
  {fixedPricing?.error && <p role="status">{fixedPricing.error}</p>}
  {!!fixedPricing?.rows?.length && <table aria-label="Fixed glazing costs" style={{width:'100%',fontSize:13}}>
   <thead><tr><th>Fixed glazing</th><th>Qty</th><th>Unit cost</th><th>Cost ex VAT</th></tr></thead>
   <tbody>{fixedPricing.rows.map(row=><tr key={row.key}>
    <td>{row.label}</td><td>{Number(row.quantity.toFixed(4))}</td>
    <td>{Number.isFinite(row.unitCost) ? money(row.unitCost) : 'Rate required'}</td>
    <td>{Number.isFinite(row.cost) ? money(row.cost) : '—'}</td>
   </tr>)}</tbody>
   {!fixedPricing.error && <tfoot>
    <tr><th scope="row" colSpan={3}>Fixed glazing materials cost</th><td>{money(fixedPricing.cost)}</td></tr>
    <tr><th scope="row" colSpan={3}>Added to selling price ({fixedPricing.margin}% gross margin)</th><td>{money(fixedPricing.net)}</td></tr>
   </tfoot>}
  </table>}
  {!!pricing?.count&&<label><input type="checkbox" checked={customerSupplies===true} onChange={event=>onChange(event.target.checked)}/> Customer supplies vents and accessories</label>}
  {pricing?.openingNote&&<p>{pricing.openingNote} Vent framing is included.</p>}
  {pricing?.error&&<p role="status">{pricing.error}</p>}
  {pricing?.rows?.length>0&&<table aria-label="Glazing Elements" style={{width:'100%',fontSize:13}}>
   <thead><tr><th scope="col">Item</th><th scope="col">Qty</th><th scope="col">Unit cost</th><th scope="col">Cost ex VAT</th></tr></thead>
   <tbody>{pricing.rows.map(row=><tr key={row.key}><td>{row.label}</td><td>{row.quantity}</td><td>{money(row.unitCost)}</td><td>{money(row.cost)}</td></tr>)}</tbody>
   <tfoot>
    <tr><th scope="row" colSpan={3}>Glazing materials cost</th><td>{money(pricing.cost)}</td></tr>
    <tr><th scope="row" colSpan={3}>Added to selling price ({pricing.margin}% gross margin)</th><td>{money(pricing.net)}</td></tr>
   </tfoot>
  </table>}
 </section>;
}
