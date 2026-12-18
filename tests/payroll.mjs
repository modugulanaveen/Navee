import { test } from "node:test";
import assert from "node:assert/strict";
import {
  people,
  seedData,
  defaultRules,
  structure,
  monthBase,
  forecast,
  totals,
  sum,
  earnings,
  deductions,
  months,
  getDays,
  itemTaxable,
} from "../src/data.mjs";
const dec = "2026-12",
  jan = "2027-01";
const all = people.map((e) => forecast(e, seedData, {}));
const rows = all.map((f) => f.list.find((r) => r.m === dec));
test("Monthly components and exact annual totals in the worksheet", () => {
  const s = structure(280000, 20000);
  assert.deepEqual(
    s.pieces.map((a) => a[1]),
    [140004, 99996, 11200],
  );
  assert.equal(s.net, 220000);
  assert.equal(s.employer, 28800);
  assert.equal(structure(280000, 18500).net, 224320);
  assert.equal(structure(1320000, 20000).annualTax.total, 9360);
});
test("Four December payslips with two unpaid days and five adjustments", () => {
  assert.deepEqual(
    rows.map((r) => r.net),
    [18333, 29400, 40962, 171222],
  );
  assert.equal(totals(rows).net, 259917);
  assert.equal(rows[2].shortPay, 3032);
  assert.equal(all[1].list.find((r) => r.m === jan).reimb, 0);
  for (const row of rows)
    assert.equal(
      sum(earnings(row), (i) => i[1]) -
        sum(deductions(row), (i) => i[1]),
      row.net,
    );
});
test("Per-item TDS treatment controls taxable reimbursements", () => {
  const employee = people[3],
    input = (taxable) => ({
      [dec]: {
        [employee.key]: {
          items: [
            {
              id: "travel",
              type: "Reimbursement",
              name: "Taxable travel",
              value: 100000,
              taxable,
            },
          ],
        },
      },
    }),
    included = forecast(employee, input(true), {}),
    excluded = forecast(employee, input(false), {}),
    includedRow = included.list.find((r) => r.m === dec),
    excludedRow = excluded.list.find((r) => r.m === dec);

  assert.equal(itemTaxable({ type: "Reimbursement" }), false);
  assert.equal(itemTaxable({ type: "Bonus" }), true);
  assert.equal(includedRow.gross, excludedRow.gross);
  assert.equal(includedRow.tdsGross - excludedRow.tdsGross, 100000);
  assert.equal(included.projected - excluded.projected, 100000);
  assert.ok(included.bill.total > excluded.bill.total);
  assert.ok(
    earnings(includedRow).some(
      ([name, value]) => name === "Reimbursement · Taxable travel" && value === 100000,
    ),
  );
});
test("Mid-year joiner, prior TDS and rounding in March", () => {
  const f = all[3];
  assert.equal(f.due, 207716);
  assert.equal(f.list[0].paid, 6);
  assert.equal(f.list[0].net, 32284);
  assert.deepEqual(
    f.list.map((x) => x.tds),
    [4516, ...Array(8).fill(22578), 22576],
  );
  assert.equal(f.unallocated, 0);
});
test("January salary increase preserves the locked December payslip", () => {
  const employee = {
    ...people[1],
    name: "Test",
    raises: [{ from: jan, ctc: 420000 }],
  };
  const result = forecast(employee, seedData, { [dec]: { rows } }).list;
  const old = result.find((x) => x.m === dec),
    next = result.find((x) => x.m === jan);
  assert.equal(old.net, 29400);
  assert.equal(old.e.name, "Ravi Kumar");
  assert.equal(next.ctc, 420000);
});
test("One correction preserves the original and increases the total by ₹600", () => {
  const r = rows[1];
  const base = monthBase(
    r.e,
    dec,
    {
      items: r.items.map((it) =>
        it.type === "Reimbursement" ? { ...it, value: 1450 } : it,
      ),
    },
    defaultRules,
  );
  const changed = forecast(
    r.e,
    seedData,
    { [dec]: { rows } },
    defaultRules,
    base,
  ).list.find((x) => x.m === dec);
  assert.equal(changed.net, 30000);
  assert.equal(r.net, 29400);
  assert.equal(totals(rows.map((x) => (x === r ? changed : x))).net, 260517);
});
test("Across typical CTCs, all parts reconcile and no earnings are negative", () => {
  for (let n = 60000; n <= 4000000; n += 2417) {
    const s = structure(n, 20000);
    assert.equal(s.gross + s.employer, n);
    assert.equal(
      sum(s.pieces, (x) => x[1]),
      s.gross,
    );
    assert.ok(s.pieces.every((x) => x[1] >= 0));
  }
});
test("All changes are held in React state", async () => {
  const { readFileSync, readdirSync } = await import("node:fs");
  for (const f of readdirSync("src"))
    assert.doesNotMatch(
      readFileSync("src/" + f, "utf8"),
      /localStorage|sessionStorage|indexedDB|document\.cookie/,
    );
});
