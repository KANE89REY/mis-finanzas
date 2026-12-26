// Lógica financiera pura (sin DOM), probada en tests/
const CATEGORIAS = {
  ingreso: ['Salario', 'Negocio', 'Freelance', 'Inversiones', 'Otros ingresos'],
  necesidad: ['Vivienda', 'Mercado', 'Servicios', 'Transporte', 'Salud', 'Educación', 'Deudas'],
  deseo: ['Restaurantes', 'Ocio', 'Ropa', 'Suscripciones', 'Viajes', 'Otros gastos'],
  ahorro: ['Ahorro', 'Inversión'],
};
const pad = n => String(n).padStart(2, '0');

function delMes(movs, mes) {
  const [y, m] = mes.split('-').map(Number);
  const ultimo = new Date(y, m, 0).getDate();
  return movs.filter(t => t.recurring
      ? t.date.slice(0, 7) <= mes && (!t.end || mes <= t.end)
      : t.date.startsWith(mes))
    .map(t => ({ ...t, date: `${mes}-${pad(Math.min(+t.date.slice(8), ultimo))}` }));
}

function resumen(movs) {
  const r = { ingresos: 0, gastos: 0, necesidad: 0, deseo: 0, ahorro: 0, porCategoria: {} };
  for (const t of movs) {
    if (t.type === 'ingreso') { r.ingresos += t.amount; continue; }
    const grupo = ['necesidad', 'ahorro'].find(g => CATEGORIAS[g].includes(t.category)) || 'deseo';
    r[grupo] += t.amount;
    if (grupo !== 'ahorro') r.gastos += t.amount;
    r.porCategoria[t.category] = (r.porCategoria[t.category] || 0) + t.amount;
  }
  r.balance = r.ingresos - r.gastos - r.ahorro;
  r.tasaAhorro = r.ingresos ? (r.ingresos - r.gastos) / r.ingresos : 0;
  return r;
}

function consejos(r, fmt = String) {
  if (!r.ingresos) return ['Registra tus ingresos para ver el análisis del mes.'];
  const c = [];
  if (r.balance < 0) c.push('Estás gastando más de lo que ingresas.');
  if (r.necesidad > r.ingresos * 0.5) c.push('Tus necesidades superan el 50 % del ingreso.');
  if (r.deseo > r.ingresos * 0.3) c.push('Tus gustos superan el 30 % del ingreso.');
  if (r.ahorro < r.ingresos * 0.2) c.push(r.balance > 0
    ? `Tienes ${fmt(r.balance)} sin asignar: apártalos como ahorro o inversión para llegar al 20 %.`
    : 'Intenta ahorrar al menos el 20 % de tu ingreso.');
  return c.length ? c : ['Vas bien: cumples la regla 50/30/20.'];
}

function cuotaMeta(meta, hoy) {
  const [y, m] = meta.date.split('-').map(Number);
  const meses = Math.max(1, (y - hoy.getFullYear()) * 12 + m - 1 - hoy.getMonth());
  return Math.max(0, meta.target - meta.saved) / meses;
}

// Campos de valor: "2.000.000" en pantalla, 2000000 guardado (la coma es el decimal)
const fmtNum = txt => {
  const [ent, dec] = String(txt).replace(/[^\d,]/g, '').split(',');
  const g = ent.replace(/^0+(?=\d)/, '').replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  return dec === undefined ? g : `${g},${dec.slice(0, 2)}`;
};
const numVal = txt => parseFloat(String(txt).replace(/\./g, '').replace(',', '.')) || 0;
const mostrar = n => fmtNum(String(n).replace('.', ','));

// Cuentas: saldo inicial + movimientos asignados hasta hoy (los mensuales cuentan cada mes)
function ocurrencias(t, hoy) {
  const m = hoy.slice(0, 7), ini = t.date.slice(0, 7);
  if (!t.recurring) return t.date <= hoy ? 1 : 0;
  const fin = t.end && t.end < m ? t.end : m;
  return ini > fin ? 0 : (+fin.slice(0, 4) - +ini.slice(0, 4)) * 12 + +fin.slice(5) - +ini.slice(5) + 1;
}
const saldoCuenta = (c, movs, hoy, transf = []) => transf.filter(x => x.date <= hoy)
  .reduce((s, x) => s + (x.to === c.id ? x.amount : 0) - (x.from === c.id ? x.amount : 0), 0) + movs.filter(t => t.acct === c.id)
  .reduce((s, t) => s + (t.type === 'ingreso' ? 1 : -1) * t.amount * ocurrencias(t, hoy), c.saldo);

// Deudas: tasa anual efectiva (%) -> meses para terminar e intereses aproximados
const tasaMensual = d => Math.pow(1 + d.tasa / 100, 1 / 12) - 1;
function planDeuda(d) {
  const r = tasaMensual(d);
  if (d.saldo <= 0) return { meses: 0, intereses: 0 };
  if (!(d.cuota > 0)) return null;
  if (r === 0) return { meses: Math.ceil(d.saldo / d.cuota), intereses: 0 };
  if (d.cuota <= r * d.saldo) return null;
  const n = Math.ceil(-Math.log(1 - r * d.saldo / d.cuota) / Math.log(1 + r));
  return { meses: n, intereses: Math.max(0, n * d.cuota - d.saldo) };
}

// Pulso diario: lo disponible del mes repartido entre los días que quedan
const diasRestantes = hoy => { const [y, m, d] = hoy.split('-').map(Number); return new Date(y, m, 0).getDate() - d + 1; };
function pulso(r, movs, hoy, mes) {
  if (hoy.slice(0, 7) !== mes) return null;
  const gastoHoy = movs.filter(t => t.type === 'gasto' && t.date === hoy && !CATEGORIAS.ahorro.includes(t.category)).reduce((s, t) => s + t.amount, 0);
  return { porDia: Math.max(0, r.balance) / diasRestantes(hoy), dias: diasRestantes(hoy), gastoHoy };
}

if (typeof module !== 'undefined') module.exports = { pulso, diasRestantes, ocurrencias, saldoCuenta, planDeuda, fmtNum, numVal, mostrar, CATEGORIAS, delMes, resumen, consejos, cuotaMeta };
