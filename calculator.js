'use strict';

const PANELS = Object.freeze({
  run: Object.freeze({name: 'Run 600', width: 600, height: 600, pack: 6}),
  fold: Object.freeze({name: 'Fold 300', width: 300, height: 600, pack: 8}),
  sheet: Object.freeze({name: 'Sheet 1200', width: 1200, height: 600, pack: 4})
});

function estimate({ type, width, height, reserve, rotate }) {
  const panel = Object.hasOwn(PANELS, type) ? PANELS[type] : null;
  if (!panel || ![width,height].every(number =>
    Number.isSafeInteger(number) && number >= 200 && number <= 30000)
    || ![0,5,10,15].includes(reserve) || typeof rotate !== 'boolean') {
    throw new RangeError('Choose a panel and enter whole millimetres from 200 to 30,000.');
  }
  const pitchX = rotate ? panel.height : panel.width;
  const pitchY = rotate ? panel.width : panel.height;
  const columns = Math.ceil(width / pitchX);
  const rows = Math.ceil(height / pitchY);
  const coverage = columns * rows;
  const spare = Math.ceil(coverage * reserve / 100);
  const order = coverage + spare;
  const cartons = Math.ceil(order / panel.pack);
  return Object.freeze({
    panel: panel.name, pitchX, pitchY, columns, rows, coverage, spare, order,
    cartons, supply: cartons * panel.pack, perCarton: panel.pack,
    trimWidth: columns * pitchX - width, trimHeight: rows * pitchY - height,
    width, height, reserve, area: (width * height / 1000000).toFixed(2), rotate
  });
}

function briefText(r, ref) {
  const reference = String(ref || '').replace(/[\r\n]+/g,' ').trim().slice(0,60) || 'Not supplied';
  return [
    'DOVREL FORM / INDICATIVE PANEL BRIEF', '',
    `Project reference: ${reference}`,
    `Wall: ${r.width} × ${r.height} mm (${r.area} m²)`,
    `Panel: ${r.panel}, ${r.pitchX} × ${r.pitchY} mm in chosen orientation`,
    `Placement: ${r.columns} columns × ${r.rows} rows`,
    `Base layout: ${r.coverage} panels`,
    `Reserve (${r.reserve}% rounded up): ${r.spare} panels`,
    `Indicative requirement: ${r.order} panels`,
    `Illustrative pack: ${r.cartons} cartons × ${r.perCarton} = ${r.supply} supplied panels`,
    `Perimeter excess to review: ${r.trimWidth} mm horizontal; ${r.trimHeight} mm vertical`, '',
    'Assumptions: one uninterrupted rectangular wall, full modules counted, no reuse of cut-offs, no joint clearance or openings deducted.',
    'For a real order, confirm measurements, appropriate product specification, cutting, finish, fixings and pack quantities with the supplier.',
    'Fictional concept. This is not a quote, acoustic assessment, or order and it has not been submitted.', ''
  ].join('\n');
}

if (typeof module !== 'undefined' && module.exports) module.exports = { estimate, briefText, PANELS };

if (typeof document !== 'undefined') {
  document.documentElement.classList.add('js');
  const menu = document.querySelector('[data-menu]');
  const nav = document.querySelector('#site-nav');
  if (menu && nav) {
    const setMenu = (open) => {
      nav.classList.toggle('open', open);
      menu.setAttribute('aria-expanded', String(open));
      menu.textContent = open ? 'Close' : 'Menu';
    };
    menu.addEventListener('click', () => setMenu(menu.getAttribute('aria-expanded') !== 'true'));
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && menu.getAttribute('aria-expanded') === 'true') {
        setMenu(false);
        menu.focus();
      }
    });
  }

  const form = document.querySelector('[data-calculator]');
  if (form) {
    const resultBox = document.querySelector('[data-results]');
    const stale = document.querySelector('[data-stale]');
    const heading = resultBox.querySelector('h2');
    const download = resultBox.querySelector('[data-download]');
    const error = form.querySelector('[data-error]');
    const type = new URLSearchParams(window.location.search).get('panel');
    if (type && Object.hasOwn(PANELS, type)) form.elements.panel.value = type;
    let result = null;
    let report = '';
    const output = (key,s) => { resultBox.querySelector(`[data-value="${key}"]`).textContent = s; };
    const show = (focus) => {
      const data = new FormData(form);
      try {
        result = estimate({
          type: String(data.get('panel')), width: Number(data.get('width')),
          height: Number(data.get('height')), reserve: Number(data.get('reserve')),
          rotate: data.get('rotation') === 'rotate'
        });
      } catch (e) {
        result = null;
        resultBox.hidden = true;
        stale.hidden = false;
        download.disabled = true;
        error.textContent = e.message;
        return;
      }
      report = briefText(result, data.get('reference'));
      stale.hidden = true;
      resultBox.hidden = false;
      download.disabled = false;
      error.textContent = '';
      for (const key of ['coverage','order','cartons']) output(key,result[key]);
      output('detail', `${result.panel} · ${result.pitchX} × ${result.pitchY} mm · ${result.area} m²`);
      output('math', `${result.columns} columns × ${result.rows} rows. Reserve: ${result.spare} panels. ${result.cartons} cartons at ${result.perCarton} panels each mean ${result.supply} supplied panels.`);
      output('trim', `If trimming is possible, check the ${result.trimWidth} mm horizontal and ${result.trimHeight} mm vertical excess. No openings or joint clearances are deducted here.`);
      output('drawing', `Schematic layout: ${result.columns} columns by ${result.rows} rows. Large grids are simplified in this picture.`);
      const stepX = 310 / Math.min(result.columns,24);
      const stepY = 128 / Math.min(result.rows,16);
      const grid = resultBox.querySelector('#panel-grid');
      grid.setAttribute('width',stepX); grid.setAttribute('height',stepY);
      grid.querySelector('path').setAttribute('d',`M ${stepX} 0 H 0 V ${stepY}`);
      if(focus)heading.focus();
    };
    form.addEventListener('submit',(event)=>{ event.preventDefault(); show(true); });
    form.addEventListener('input',(event)=>{
      if(event.target.name === 'reference') {
        if (result) report = briefText(result, form.elements.reference.value);
        return;
      }
      if(result){result = null; report = ''; resultBox.hidden = true; stale.hidden = false; download.disabled = true;}
    });
    download.addEventListener('click',()=>{
      if(!result || !report)return;
      const blob = new Blob([report], {type:'text/plain;charset=utf-8'});
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href=url; a.download='dovrel-panel-brief.txt';
      document.body.append(a); a.click(); a.remove();
      setTimeout(()=>URL.revokeObjectURL(url),1000);
    });
    show(false);
  }
}
