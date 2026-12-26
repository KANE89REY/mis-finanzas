const test = require('node:test');
const assert = require('node:assert');
const { delMes, resumen, cuotaMeta } = require('../js/finance.js');

test('resumen separa gastos y ahorro', () => {
  const r = resumen([{ type: 'ingreso', amount: 1000 }, { type: 'gasto', category: 'Vivienda', amount: 400 }, { type: 'gasto', category: 'Ahorro', amount: 200 }]);
  assert.deepStrictEqual([r.gastos, r.ahorro, r.balance, r.tasaAhorro], [400, 200, 400, 0.6]);
});
test('recurrentes ajustan el día al fin de mes', () => {
  assert.strictEqual(delMes([{ date: '2027-01-31', recurring: true }], '2027-02')[0].date, '2027-02-28');
});
test('cuota mensual de una meta', () => {
  assert.strictEqual(cuotaMeta({ target: 1200, saved: 0, date: '2027-12-01' }, new Date(2026, 11, 1)), 100);
});

test('consejos avisa del dinero sin asignar', () => {
  const { consejos } = require('../js/finance.js');
  const r = resumen([{ type: 'ingreso', amount: 1000 }, { type: 'gasto', category: 'Ocio', amount: 100 }]);
  assert.match(consejos(r)[0], /sin asignar/);
});

test('campos de valor: agrupa miles y conserva el número real', () => {
  const { fmtNum, numVal } = require('../js/finance.js');
  assert.strictEqual(fmtNum('2000000'), '2.000.000');
  assert.strictEqual(fmtNum('1500,505'), '1.500,50');
  assert.strictEqual(numVal('2.000.000'), 2000000);
  assert.strictEqual(numVal('1.500,5'), 1500.5);
});

test('saldo de cuenta suma movimientos y mensuales', () => {
  const { saldoCuenta } = require('../js/finance.js');
  const movs = [{ acct: 'a', type: 'ingreso', amount: 500, date: '2026-12-01' }, { acct: 'a', type: 'gasto', amount: 100, date: '2026-10-05', recurring: true }, { acct: 'b', type: 'gasto', amount: 9, date: '2026-12-01' }];
  assert.strictEqual(saldoCuenta({ id: 'a', saldo: 1000 }, movs, '2026-12-17'), 1200);
});
test('plan de deuda', () => {
  const { planDeuda } = require('../js/finance.js');
  assert.deepStrictEqual(planDeuda({ saldo: 1000000, tasa: 0, cuota: 100000 }), { meses: 10, intereses: 0 });
  assert.strictEqual(planDeuda({ saldo: 1000000, tasa: 30, cuota: 1000 }), null);
});

test('transferencias mueven saldo entre cuentas', () => {
  const { saldoCuenta } = require('../js/finance.js');
  const tr = [{ from: 'a', to: 'b', amount: 300, date: '2026-12-10' }, { from: 'a', to: 'b', amount: 999, date: '2027-01-01' }];
  assert.strictEqual(saldoCuenta({ id: 'a', saldo: 1000 }, [], '2026-12-17', tr), 700);
  assert.strictEqual(saldoCuenta({ id: 'b', saldo: 0 }, [], '2026-12-17', tr), 300);
});
test('pulso diario reparte lo disponible entre los días restantes', () => {
  const { pulso, diasRestantes } = require('../js/finance.js');
  assert.strictEqual(diasRestantes('2026-12-17'), 15);
  const p = pulso({ balance: 1500 }, [{ type: 'gasto', date: '2026-12-17', category: 'Ocio', amount: 50 }], '2026-12-17', '2026-12');
  assert.deepStrictEqual([p.porDia, p.gastoHoy], [100, 50]);
  assert.strictEqual(pulso({ balance: 1 }, [], '2026-12-17', '2026-11'), null);
});
