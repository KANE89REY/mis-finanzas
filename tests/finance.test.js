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
