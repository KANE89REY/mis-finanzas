const KEY = 'misfinanzas.v1';
const $ = s => document.querySelector(s);
const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const vacio = { movs: [], metas: [], limites: {}, cuentas: [], deudas: [], transf: [], moneda: 'COP' };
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

const mesLabel = m => new Date(+m.slice(0, 4), +m.slice(5) - 1, 1).toLocaleDateString('es', { month: 'short' });
const desplazar = (mes, n) => { const d = new Date(+mes.slice(0, 4), +mes.slice(5) - 1 + n, 1); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}`; };

function pintar() {
  const mes = $('#mes').value, movs = delMes(db.movs, mes), r = resumen(movs), q = $('#buscar').value.toLowerCase();
  const pct = v => r.ingresos ? v / r.ingresos * 100 : 0;
  $('#moneda').value = db.moneda;
  $('#balance').textContent = money(r.balance);
  $('#kIng').textContent = money(r.ingresos); $('#kGas').textContent = money(r.gastos); $('#kAho').textContent = money(r.ahorro);
  $('#regla').innerHTML = [['necesidad', 'c1'], ['deseo', 'c2'], ['ahorro', 'c3']].map(([k, c]) => `<i class="${c}" style="width:${Math.min(100, pct(r[k]))}%"></i>`).join('');
  $('#leyenda').innerHTML = [['necesidad', 'c1', 'Necesidades'], ['deseo', 'c2', 'Gustos'], ['ahorro', 'c3', 'Ahorro']].map(([k, c, n]) => `<span><i class="${c}"></i>${n} ${pct(r[k]).toFixed(0)} %</span>`).join('');
  $('#consejos').innerHTML = consejos(r, money).map(c => `<li>${c}</li>`).join('');
  const cats = Object.entries(r.porCategoria).sort((a, b) => b[1] - a[1]).slice(0, 6), top = cats.length ? cats[0][1] : 1;
  $('#cats').innerHTML = cats.map(([c, v]) => `<li><span>${esc(c)}</span><b>${money(v)}</b><span class="barra"><i style="width:${v / top * 100}%"></i></span></li>`).join('') || '<li class="vacio">Aún no hay gastos este mes.</li>';
  const ms = [-5, -4, -3, -2, -1, 0].map(n => desplazar(mes, n)).map(m => ({ m, ...resumen(delMes(db.movs, m)) }));
  const mx = Math.max(1, ...ms.map(x => Math.max(x.ingresos, x.gastos)));
  $('#meses').innerHTML = ms.map(x => `<div class="col"><div class="par"><i class="in" style="height:${x.ingresos / mx * 100}%"></i><i class="out" style="height:${x.gastos / mx * 100}%"></i></div><small>${mesLabel(x.m)}</small></div>`).join('');
  $('#lista').innerHTML = movs.filter(t => `${t.category} ${t.note}`.toLowerCase().includes(q))
    .sort((a, b) => b.date.localeCompare(a.date))
    .map(t => `<li class="mov"><span class="dot ${t.type}">${t.type === 'ingreso' ? '↓' : '↑'}</span><div><b>${esc(t.category)}</b><small>${t.date.slice(8)}/${t.date.slice(5, 7)} ${esc(t.note)}${t.recurring ? ' · mensual' : ''}</small></div><strong class="${t.type}">${t.type === 'ingreso' ? '+' : '−'}${money(t.amount)}</strong><div class="acc"><button data-edit="${esc(t.id)}">Editar</button><button data-del="${esc(t.id)}">Eliminar</button></div></li>`).join('') || '<li class="vacio">Sin movimientos este mes. Agrega el primero.</li>';
  const grupos = [['necesidad', 'Necesidades'], ['deseo', 'Gustos'], ['ahorro', 'Ahorro e inversión']];
  $('#limites').innerHTML = grupos.map(([k, n]) => `<h3>${n}</h3>` + CATEGORIAS[k].map(c => {
    const g = r.porCategoria[c] || 0, l = db.limites[c] || 0, pasa = l && g > l;
    return `<div class="lim"><div><b>${c}</b><small class="${pasa ? 'gasto' : ''}">${money(g)}${l ? ` / ${money(l)}` : ''}</small></div><input class="num" inputmode="decimal" autocomplete="off" data-lim="${c}" value="${l ? mostrar(l) : ''}" placeholder="Límite" aria-label="Límite de ${c}"><span class="barra ${pasa ? 'mal' : ''}"><i style="width:${l ? Math.min(100, g / l * 100) : 0}%"></i></span></div>`;
  }).join('')).join('');
  $('#listaMetas').innerHTML = db.metas.map((m, i) => `<li class="meta"><b>${esc(m.name)}</b><span>${money(m.saved)} de ${money(m.target)}</span><span class="barra"><i style="width:${Math.min(100, m.saved / m.target * 100)}%"></i></span><small>Aparta ${money(cuotaMeta(m, hoy))} al mes hasta ${esc(m.date)}</small><div><button data-abonar="${i}">Abonar</button><button data-borrar="${i}">Eliminar</button></div></li>`).join('') || '<li class="vacio">Aún no tienes metas.</li>';
  renderCD();
  renderExtra();
}

function descargar(nombre, texto, tipo) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([texto], { type: tipo }));
  a.download = nombre; a.click(); URL.revokeObjectURL(a.href);
}

fm.type.onchange = opciones;
$('#fMov').onsubmit = e => {
  e.preventDefault();
  const t = { id: fm.id.value || String(Date.now()), type: fm.type.value, amount: numVal(fm.amount.value), category: fm.category.value, acct: fm.acct.value, date: fm.date.value, note: fm.note.value.trim(), recurring: fm.recurring.checked };
  if (!(t.amount > 0)) return alert('Escribe un valor mayor que cero.');
  const i = db.movs.findIndex(x => x.id === t.id);
  if (i < 0) db.movs.push(t); else db.movs[i] = { ...db.movs[i], ...t };
  $('#mes').value = t.date.slice(0, 7);
  e.target.reset(); fm.id.value = ''; fm.date.value = hoyISO; opciones(); guardar();
};
$('#fMeta').onsubmit = e => {
  e.preventDefault();
  const f = e.target.elements;
  if (!(numVal(f.target.value) > 0)) return alert('Escribe un objetivo mayor que cero.');
  db.metas.push({ name: f.namedItem('name').value, target: numVal(f.target.value), date: f.date.value, saved: 0 });
  e.target.reset(); guardar();
};
document.onclick = e => {
  const btn = e.target.closest('[data-v]') || e.target, d = btn.dataset;
  if (d.v) document.querySelectorAll('main>section').forEach(s => s.hidden = s.id !== d.v),
    document.querySelectorAll('nav button').forEach(b => b.classList.toggle('on', b === btn));
  if (d.edit) {
    const t = db.movs.find(x => x.id === d.edit);
    fm.type.value = t.type; opciones();
    for (const k of ['id', 'amount', 'category', 'date', 'note']) fm[k].value = t[k];
    fm.amount.value = mostrar(t.amount); fm.acct.value = t.acct || '';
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
$('#limites').onchange = e => { db.limites[e.target.dataset.lim] = numVal(e.target.value); guardar(); };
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
document.addEventListener('click', e => {
  const d = e.target.dataset;
  if (d.mes) { $('#mes').value = desplazar($('#mes').value, +d.mes); pintar(); }
  if (d.edit) $('#nuevo').open = true;
  if (e.target.closest('[data-v]')) window.scrollTo(0, 0);
});
document.addEventListener('input', e => {
  const el = e.target;
  if (!el.classList.contains('num')) return;
  const resto = el.value.slice(el.selectionStart).replace(/[^\d,]/g, '').length;
  el.value = fmtNum(el.value);
  let pos = el.value.length, n = 0;
  while (pos > 0 && n < resto) if (/[\d,]/.test(el.value[--pos])) n++;
  el.setSelectionRange(pos, pos);
});
function renderCD() {
  const v = fm.acct.value;
  fm.acct.innerHTML = '<option value="">Sin cuenta</option>' + db.cuentas.map(c => `<option value="${esc(c.id)}">${esc(c.name)}</option>`).join('');
  fm.acct.value = v;
  const sc = c => saldoCuenta(c, db.movs, hoyISO, db.transf);
  $('#totalCuentas').textContent = money(db.cuentas.reduce((t, c) => t + sc(c), 0));
  $('#listaCuentas').innerHTML = db.cuentas.map((c, i) => `<li class="meta"><b>${esc(c.name)}</b><span>${money(sc(c))}</span><div><button data-ctaborrar="${i}">Eliminar</button></div></li>`).join('') || '<li class="vacio">Agrega tu primera cuenta.</li>';
  const ds = db.deudas, cara = ds.filter(d => d.saldo > 0).sort((a, b) => b.tasa - a.tasa)[0];
  $('#resumenDeudas').textContent = ds.length ? `Debes ${money(ds.reduce((t, d) => t + d.saldo, 0))} en total.${cara ? ` Si te sobra dinero, abona primero a "${cara.name}" (tasa más alta).` : ''}` : 'Registra tus deudas para ver en cuánto tiempo terminas y cuánto pagas de intereses.';
  $('#listaDeudas').innerHTML = ds.map((d, i) => { const p = planDeuda(d); return `<li class="meta"><b>${esc(d.name)}</b><span>Debes ${money(d.saldo)} · cuota ${money(d.cuota)} · ${d.tasa} % E.A.</span><small>${d.saldo <= 0 ? 'Deuda pagada.' : p ? `Terminas en ${p.meses} meses y pagas unos ${money(p.intereses)} de intereses.` : 'La cuota no cubre los intereses: la deuda crece.'}</small><div><button data-pagar="${i}">Registrar pago de cuota</button><button data-deudaborrar="${i}">Eliminar</button></div></li>`; }).join('') || '<li class="vacio">Sin deudas registradas.</li>';
}
document.addEventListener('click', e => {
  const d = e.target.dataset;
  if (d.ctaborrar && confirm('¿Eliminar esta cuenta? Sus movimientos se conservan sin cuenta.')) { const c = db.cuentas.splice(d.ctaborrar, 1)[0]; db.movs.forEach(t => { if (t.acct === c.id) t.acct = ''; });
    db.transf = db.transf.filter(x => x.from !== c.id && x.to !== c.id); guardar(); }
  if (d.deudaborrar && confirm('¿Eliminar esta deuda?')) { db.deudas.splice(d.deudaborrar, 1); guardar(); }
  if (d.pagar) { const x = db.deudas[d.pagar]; x.saldo = Math.max(0, x.saldo * (1 + tasaMensual(x)) - x.cuota); guardar(); }
});
$('#fCuenta').onsubmit = e => {
  e.preventDefault();
  const f = e.target.elements;
  db.cuentas.push({ id: String(Date.now()), name: f.namedItem('name').value.trim(), saldo: numVal(f.saldo.value) });
  e.target.reset(); guardar();
};
$('#fDeuda').onsubmit = e => {
  e.preventDefault();
  const f = e.target.elements, d = { name: f.namedItem('name').value.trim(), saldo: numVal(f.saldo.value), tasa: numVal(f.tasa.value), cuota: numVal(f.cuota.value) };
  if (!(d.saldo > 0 && d.cuota > 0)) return alert('Escribe el saldo y la cuota.');
  db.deudas.push(d); e.target.reset(); guardar();
};
// PIN: se guarda aparte (no entra en la copia de seguridad) y solo evita miradas casuales
const PK = KEY + '.pin';
const hash = async p => [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode('mf:' + p)))].map(b => b.toString(16).padStart(2, '0')).join('');
function bloquear() { if (localStorage.getItem(PK)) { $('#lock').hidden = false; $('#pinIn').value = ''; $('#pinErr').textContent = ''; $('#pinIn').focus(); } }
function pinUI() { const on = !!localStorage.getItem(PK); $('#pinSet').textContent = on ? 'Cambiar PIN' : 'Crear PIN'; $('#pinQuit').hidden = !on; }
$('#pinOk').onclick = async () => { if (await hash($('#pinIn').value) === localStorage.getItem(PK)) $('#lock').hidden = true; else $('#pinErr').textContent = 'PIN incorrecto'; };
$('#pinIn').onkeydown = e => { if (e.key === 'Enter') $('#pinOk').click(); };
$('#pinSet').onclick = async () => {
  const p = prompt('Nuevo PIN (4 a 6 números):');
  if (p === null) return;
  if (!/^\d{4,6}$/.test(p)) return alert('El PIN debe tener de 4 a 6 números.');
  localStorage.setItem(PK, await hash(p)); pinUI();
};
$('#pinQuit').onclick = () => { if (confirm('¿Quitar el PIN?')) { localStorage.removeItem(PK); pinUI(); } };
document.addEventListener('visibilitychange', () => { if (document.hidden) bloquear(); });
function renderExtra() {
  const ft = $('#fTrans').elements, opts = db.cuentas.map(c => `<option value="${esc(c.id)}">${esc(c.name)}</option>`).join('');
  for (const k of ['from', 'to']) { const v = ft[k].value; ft[k].innerHTML = opts; ft[k].value = v; }
  if (!ft.from.value) ft.from.selectedIndex = 0;
  if (!ft.to.value || ft.to.value === ft.from.value) ft.to.selectedIndex = db.cuentas.length > 1 && ft.from.selectedIndex === 0 ? 1 : 0;
  $('#transNota').textContent = db.cuentas.length < 2 ? 'Crea al menos dos cuentas para mover dinero entre ellas.' : 'Mueve dinero entre tus cuentas sin que cuente como gasto.';
  const nom = id => (db.cuentas.find(c => c.id === id) || {}).name || '—';
  $('#listaTrans').innerHTML = [...db.transf].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 5).map(x => `<li class="meta"><b>${esc(nom(x.from))} → ${esc(nom(x.to))}</b><span>${money(x.amount)}</span><small>${x.date}</small><div><button data-transborrar="${esc(x.id)}">Eliminar</button></div></li>`).join('');
  const mes = $('#mes').value, movs = delMes(db.movs, mes), r = resumen(movs), p = pulso(r, movs, hoyISO, mes), el = $('#pulso');
  el.hidden = !p || !r.ingresos;
  if (!el.hidden) el.innerHTML = `<small>Pulso diario</small>` + (r.balance > 0
    ? `<b>Puedes gastar ${money(p.porDia)} al día</b><span class="mute">Durante los ${p.dias} días que quedan del mes. Hoy llevas ${money(p.gastoHoy)}.</span>`
    : `<b>Este mes ya no te queda disponible</b><span class="mute">Hoy llevas ${money(p.gastoHoy)}.</span>`);
}
const ATAJOS = [['🚕', 'Taxi', 'Transporte'], ['☕', 'Café', 'Restaurantes'], ['🛒', 'Mercado', 'Mercado'], ['🍽️', 'Restaurante', 'Restaurantes'], ['🎬', 'Cine', 'Ocio'], ['🚌', 'Bus', 'Transporte']];
$('#atajos').innerHTML = ATAJOS.map(([i, n], k) => `<button type="button" data-atajo="${k}">${i} ${n}</button>`).join('');
$('#fTrans').elements.date.value = hoyISO;
document.addEventListener('click', e => {
  const d = e.target.dataset;
  if (d.atajo) { const [, n, c] = ATAJOS[d.atajo]; $('#nuevo').open = true; fm.id.value = ''; fm.type.value = 'gasto'; opciones(); fm.category.value = c; fm.note.value = n; fm.amount.focus(); }
  if (d.transborrar && confirm('¿Eliminar esta transferencia?')) { db.transf = db.transf.filter(x => x.id !== d.transborrar); guardar(); }
});
$('#fTrans').onsubmit = e => {
  e.preventDefault();
  const f = e.target.elements, t = { id: String(Date.now()), from: f.from.value, to: f.to.value, amount: numVal(f.amount.value), date: f.date.value };
  if (!t.from || !t.to || t.from === t.to) return alert('Elige dos cuentas distintas.');
  if (!(t.amount > 0)) return alert('Escribe un valor mayor que cero.');
  db.transf.push(t); e.target.reset(); f.date.value = hoyISO; guardar();
};
pinUI(); bloquear();
opciones(); pintar();
