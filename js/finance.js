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

if (typeof module !== 'undefined') module.exports = { CATEGORIAS, delMes, resumen, consejos, cuotaMeta };
