import React from 'react';

const money = value => `£${Number(value).toFixed(2)}`;

export default function GlazingElements({pricing, customerSupplies, onChange}) {
 if (!pricing?.count) return null;
 return <section style={{marginBottom:16}}>
  <h2 style={{fontSize:18,margin:'8px 0'}}>Glazing Elements</h2>
  <label><input type="checkbox" checked={customerSupplies===true} onChange={event=>onChange(event.target.checked)}/> Customer supplies vents and accessories</label>
  {pricing.openingNote&&<p>{pricing.openingNote} Vent framing is included.</p>}
  {pricing.error&&<p role="status">{pricing.error}</p>}
  {pricing.rows?.length>0&&<table aria-label="Glazing Elements" style={{width:'100%',fontSize:13}}>
   <thead><tr><th scope="col">Item</th><th scope="col">Qty</th><th scope="col">Unit cost</th><th scope="col">Cost ex VAT</th></tr></thead>
   <tbody>{pricing.rows.map(row=><tr key={row.key}><td>{row.label}</td><td>{row.quantity}</td><td>{money(row.unitCost)}</td><td>{money(row.cost)}</td></tr>)}</tbody>
   <tfoot>
    <tr><th scope="row" colSpan={3}>Glazing materials cost</th><td>{money(pricing.cost)}</td></tr>
    <tr><th scope="row" colSpan={3}>Added to selling price ({pricing.margin}% gross margin)</th><td>{money(pricing.net)}</td></tr>
   </tfoot>
  </table>}
 </section>;
}
