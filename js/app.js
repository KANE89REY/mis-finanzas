const KEY = 'misfinanzas.v1';
const $ = s => document.querySelector(s);
const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const vacio = { movs: [], metas: [], limites: {}, moneda: 'COP' };
let db = { ...vacio };
try { db = { ...vacio, ...JSON.parse(localStorage.getItem(KEY)) }; } catch { alert('No se pudieron leer los datos guardados.'); }

const hoy = new Date();
const hoyISO = `${hoy.getFullYear()}-${pad(hoy.getMonth() + 1)}-${pad(hoy.getDate())}`;
const fm = $('#fMov').elements;
$('#mes').value = hoyISO.slice(0, 7);
fm.date.value = hoyISO;
const money = n => new Intl.NumberFormat('es-CO', { style: 'currency', currency: db.moneda, maximumFractionDigits: db.moneda === 'COP' ? 0 : 2 }).format(n);
const gastos = () => [...CATEGORIAS.necesidad, ...CATEGORIAS.deseo, ...CATEGORIAS.ahorro];
const opciones = () => fm.category.innerHTML = (fm.type.value === 'ingreso' ? CATEGORIAS.ingreso : gastos()).map(c => `<option>${c}</option>`).join('');

function guardar() {
  try { localStorage.setItem(KEY, JSON.stringify(db)); } catch { alert('No se pudo guardar. Descarga una copia.'); }
  pintar();
}

function pintar() {
  const mes = $('#mes').value, movs = delMes(db.movs, mes), r = resumen(movs), q = $('#buscar').value.toLowerCase();
  $('#moneda').value = db.moneda;
  $('#balance').textContent = money(r.balance);
  const pct = v => r.ingresos ? v / r.ingresos * 100 : 0;
  $('#regla').innerHTML = [r.necesidad, r.deseo].map(v => `<i style="width:${pct(v)}%"></i>`).join('');
  $('#detalle').textContent = `Ingresos ${money(r.ingresos)}. Gastos ${money(r.gastos)} (necesidades ${pct(r.necesidad).toFixed(0)} %, gustos ${pct(r.deseo).toFixed(0)} %). Ahorro apartado ${money(r.ahorro)}.`;
  $('#consejos').innerHTML = consejos(r).map(c => `<li>${c}</li>`).join('');
  $('#lista').innerHTML = movs.filter(t => `${t.category} ${t.note}`.toLowerCase().includes(q))
    .sort((a, b) => b.date.localeCompare(a.date))
    .map(t => `<li><b class="${t.type}">${t.type === 'ingreso' ? '+' : '−'}${money(t.amount)}</b> ${esc(t.category)}<br><small>${t.date} ${esc(t.note)}${t.recurring ? ' (mensual)' : ''}</small><br><button data-edit="${esc(t.id)}">Editar</button><button data-del="${esc(t.id)}">Eliminar</button></li>`).join('') || '<li>Sin movimientos. Agrega el primero arriba.</li>';
  $('#limites').innerHTML = gastos().map(c => {
    const g = r.porCategoria[c] || 0, l = db.limites[c] || 0;
    return `<label>${c}: ${money(g)} <input type="number" min="0" data-lim="${c}" value="${l || ''}" placeholder="Límite"><span class="barra ${l && g > l ? 'mal' : ''}"><i style="width:${l ? Math.min(100, g / l * 100) : 0}%"></i></span></label>`;
  }).join('');
  $('#listaMetas').innerHTML = db.metas.map((m, i) => `<li><b>${esc(m.name)}</b>: ${money(m.saved)} de ${money(m.target)}<span class="barra"><i style="width:${Math.min(100, m.saved / m.target * 100)}%"></i></span><small>Aparta ${money(cuotaMeta(m, hoy))} al mes hasta ${esc(m.date)}</small><br><button data-abonar="${i}">Abonar</button><button data-borrar="${i}">Eliminar</button></li>`).join('');
}

function descargar(nombre, texto, tipo) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([texto], { type: tipo }));
  a.download = nombre; a.click(); URL.revokeObjectURL(a.href);
}

fm.type.onchange = opciones;
$('#fMov').onsubmit = e => {
  e.preventDefault();
  const t = { id: fm.id.value || String(Date.now()), type: fm.type.value, amount: +fm.amount.value, category: fm.category.value, date: fm.date.value, note: fm.note.value.trim(), recurring: fm.recurring.checked };
  const i = db.movs.findIndex(x => x.id === t.id);
  if (i < 0) db.movs.push(t); else db.movs[i] = { ...db.movs[i], ...t };
  $('#mes').value = t.date.slice(0, 7);
  e.target.reset(); fm.id.value = ''; fm.date.value = hoyISO; opciones(); guardar();
};
$('#fMeta').onsubmit = e => {
  e.preventDefault();
  const f = e.target.elements;
  db.metas.push({ name: f.namedItem('name').value, target: +f.target.value, date: f.date.value, saved: 0 });
  e.target.reset(); guardar();
};
document.onclick = e => {
  const d = e.target.dataset;
  if (d.v) document.querySelectorAll('main>section').forEach(s => s.hidden = s.id !== d.v),
    document.querySelectorAll('nav button').forEach(b => b.classList.toggle('on', b === e.target));
  if (d.edit) {
    const t = db.movs.find(x => x.id === d.edit);
    fm.type.value = t.type; opciones();
    for (const k of ['id', 'amount', 'category', 'date', 'note']) fm[k].value = t[k];
    fm.recurring.checked = t.recurring; fm.amount.focus();
  }
  if (d.del && confirm('¿Eliminar este movimiento? Si es mensual, se quita desde el mes que estás viendo.')) {
    const t = db.movs.find(x => x.id === d.del), [y, m] = $('#mes').value.split('-').map(Number);
    if (t.recurring && t.date.slice(0, 7) < $('#mes').value) t.end = m === 1 ? `${y - 1}-12` : `${y}-${pad(m - 1)}`;
    else db.movs = db.movs.filter(x => x !== t);
    guardar();
  }
  if (d.abonar) { const v = Number(prompt('¿Cuánto abonas?')); if (v > 0) { db.metas[d.abonar].saved += v; guardar(); } }
  if (d.borrar && confirm('¿Eliminar esta meta?')) { db.metas.splice(d.borrar, 1); guardar(); }
};
$('#limites').onchange = e => { db.limites[e.target.dataset.lim] = +e.target.value; guardar(); };
$('#mes').onchange = () => { if (!$('#mes').value) $('#mes').value = hoyISO.slice(0, 7); pintar(); };
$('#buscar').oninput = pintar;
$('#moneda').onchange = e => { db.moneda = e.target.value; guardar(); };
$('#json').onclick = () => descargar(`finanzas-${hoyISO}.json`, JSON.stringify(db), 'application/json');
$('#csv').onclick = () => {
  const celda = v => `"${String(v).replace(/^[=+\-@]/, "'$&").replace(/"/g, '""')}"`;
  const filas = [['Fecha', 'Tipo', 'Categoría', 'Valor', 'Nota'], ...delMes(db.movs, $('#mes').value).map(t => [t.date, t.type, t.category, t.amount, t.note])];
  descargar(`movimientos-${$('#mes').value}.csv`, '\ufeff' + filas.map(f => f.map(celda).join(';')).join('\n'), 'text/csv');
};
$('#importar').onchange = async e => {
  try {
    const n = JSON.parse(await e.target.files[0].text());
    const ok = Array.isArray(n.movs) && Array.isArray(n.metas) && n.movs.every(t => typeof t.id === 'string' && Number.isFinite(t.amount) && ['ingreso', 'gasto'].includes(t.type) && /^\d{4}-\d{2}-\d{2}$/.test(t.date))
      && n.metas.every(m => Number.isFinite(m.target) && Number.isFinite(m.saved));
    if (!ok) throw new Error();
    if (confirm('Esto reemplaza tus datos actuales. ¿Continuar?')) { db = { ...vacio, ...n }; guardar(); }
  } catch { alert('El archivo no es una copia válida.'); }
  e.target.value = '';
};
if ('serviceWorker' in navigator && location.protocol.startsWith('http')) navigator.serviceWorker.register('sw.js');
opciones(); pintar();
