// A browser-only design preview. All identities, account numbers and transactions are examples.
export const defaultRules = {
  target: 20000,
  roles: [{ title: "Product Lead", target: 18500 }],
  basic: 50,
  hra: 50,
  ceiling: 25000,
  rate: 12,
  standard: 75000,
};
export const defaultCompany = {
  name: "DestinMe Private Limited",
  address: "KPHB, Hyderabad, Telangana 500072",
  logo: null,
};
export const months = Array.from({ length: 12 }, (_, i) =>
  new Date(Date.UTC(2026, i + 3, 1)).toISOString().slice(0, 7),
);
export const label = (day, short = false) =>
  new Date(day + "-01T12:00:00Z").toLocaleString("en-IN", {
    month: short ? "short" : "long",
    year: "numeric",
    timeZone: "UTC",
  });
export const dt = (s) =>
  s
    ? new Date(s + "T12:00:00Z").toLocaleDateString("en-IN", {
        day: "2-digit",
        month: "short",
        year: "numeric",
        timeZone: "UTC",
      })
    : "—";
export const money = (n) =>
  (n < 0 ? "−" : "") + "₹" + Math.abs(Math.round(n)).toLocaleString("en-IN");
export const amount = (n) => money(n) + ".00";
export const getDays = (m) =>
  new Date(Date.UTC(+m.slice(0, 4), +m.slice(5), 0)).getUTCDate();
export const payDate = (m) =>
  new Date(Date.UTC(+m.slice(0, 4), +m.slice(5), 3)).toISOString().slice(0, 10);
export const sum = (list, fn = (x) => x) => list.reduce((a, x) => a + fn(x), 0);
const { min, max, round, floor } = Math;
export const people = [
  ["Ananya Rao", "Accounts Associate", "Finance", "2026-04-01", 280000, 20000],
  [
    "Ravi Kumar",
    "Operations Executive",
    "Operations",
    "2026-07-01",
    360000,
    20000,
  ],
  ["Neha Iyer", "Sales Executive", "Sales", "2026-05-04", 600000, 20000],
  ["Kiran Shah", "Product Lead", "Product", "2026-06-25", 2400000, 18500],
].map(([name, role, dept, join, ctc, target], j) => ({
  key: j + 1,
  id: "DM-" + (101 + j),
  name,
  role,
  dept,
  join,
  ctc,
  target,
  pf: true,
  exit: "",
  prev: j === 3 ? 316400 : 0,
  prior: j === 3 ? 14272 : 0,
  raises: [],
  bank: "0000462708010" + (j + 1),
  uan: "00008125010" + (j + 1),
  member: "TS/HYD/0000000/000/000010" + (j + 1),
  pan: "•••••010" + (j + 1) + "•",
}));
export const seedItems = [
  ["Overtime", "Overtime", 1000, 4, 250],
  ["Allowance", "Night shift allowance", 750],
  ["Bonus", "Performance bonus", 3000],
  ["Deduction", "Advance recovery", 1200],
  ["Reimbursement", "Client travel", 850],
].map(([type, name, value, hours, rate], i) => ({
  type,
  name,
  value,
  hours,
  rate,
  id: "itm" + i,
}));
export const seedData = {
  "2026-12": { 2: { items: seedItems }, 3: { lop: 2 } },
};
export function tax(gross, r = defaultRules) {
  const taxable = max(round(gross) - r.standard, 0);
  const before = round(
    sum(
      [4, 8, 12, 16, 20, 24],
      (step) => max(taxable - step * 100000, 0) * 0.05,
    ),
  );
  const after = taxable <= 1200000 ? 0 : min(before, taxable - 1200000);
  const cess = round(after * 0.04);
  return {
    taxable,
    before,
    after,
    cess,
    total: after + cess,
    relief: before - after,
  };
}
const prof = (g) => (g <= 15000 ? 0 : g <= 20000 ? 150 : 200);
export function structure(ctc, target, r = defaultRules, pf = true) {
  ctc = max(0, round(+ctc || 0));
  target = max(0, +target || 0);
  const rate = pf ? r.rate / 100 : 0;
  const planned = round((ctc * r.basic) / 1200) * 12,
    core = max(target * 12, planned);
  const cap = 12 * r.ceiling,
    full = ctc - min(core, cap) * rate >= core + 12;
  const base = full
    ? ctc - min(core, cap) * rate
    : max(ctc / (1 + rate), ctc - cap * rate);
  const employer = round(min(full ? core : base, cap) * rate);
  const gross = ctc - employer;
  const basic = min(planned, gross);
  let da = min(max(0, target * 12 - basic), gross - basic);
  let hra = 0,
    fixed = 0;
  if (da > 0 && !full && gross - basic - da < 12000) {
    da = min(gross - basic, round((gross - basic) / 24) * 12);
    fixed = gross - basic - da;
  }
  if (!da && basic >= target * 12) {
    const proposed = floor(
      min(
        (basic * r.hra) / 100,
        (base - basic) * 0.6,
        (base - min(base, min(cap, core)) * rate) / 2,
      ),
    );
    if (proposed >= 12000 && base - basic - proposed >= 12000) hra = proposed;
  }
  const special = gross - basic - da - hra - fixed;
  const pieces = [
    ["Basic salary", basic],
    ["Dearness allowance", da],
    ["House rent allowance", hra],
    ["Fixed allowance", fixed],
    ["Special allowance", special],
  ].filter((x) => x[1] > 0);
  const pt = prof(gross / 12) * 12,
    annualTax = tax(gross, r);
  const net = gross - employer - pt - annualTax.total;
  return {
    ctc,
    pieces,
    gross,
    pt,
    employer,
    net,
    annualTax,
    pfBase: (basic + da + fixed) / 12,
    rate,
    shortfall: max(0, target - (basic + da + fixed) / 12),
  };
}
export const active = (e, m) =>
  e.join.slice(0, 7) <= m && (!e.exit || m <= e.exit.slice(0, 7));
export const currentCTC = (e, m) =>
  [...e.raises]
    .filter((h) => h.from <= m)
    .sort((a, b) => a.from.localeCompare(b.from))
    .at(-1)?.ctc ?? e.ctc;
export const itemTotal = (items, section) =>
  sum(
    items.filter((i) =>
      section === "earned"
        ? !["Deduction", "Reimbursement"].includes(i.type)
        : i.type === section,
    ),
    (i) => i.value,
  );
export const itemTaxable = (item) =>
  item.type !== "Deduction" &&
  (typeof item.taxable === "boolean"
    ? item.taxable
    : item.type !== "Reimbursement");
export function monthBase(e, m, data, r) {
  const days = getDays(m),
    start = e.join.startsWith(m) ? +e.join.slice(8) : 1,
    end = e.exit?.startsWith(m) ? +e.exit.slice(8) : days;
  const eligible = max(0, end - start + 1);
  const { lop = 0, items = [] } = data ?? {};
  const paid = max(0, eligible - lop),
    fraction = paid / days;
  const ctc = currentCTC(e, m);
  const s = structure(ctc, e.target, r, e.pf);
  const base = round((s.gross * fraction) / 12);
  const parts = s.pieces.map(([name, n]) => [name, round((n * fraction) / 12)]);
  if (parts.length)
    parts[parts.length - 1][1] += base - sum(parts, (x) => x[1]);
  const gross = base + itemTotal(items, "earned");
  const tdsGross = base + sum(items.filter(itemTaxable), (i) => i.value);
  const pt = prof(gross),
    pf = round(min(s.pfBase * fraction, r.ceiling) * s.rate);
  const other = itemTotal(items, "Deduction"),
    reimb = itemTotal(items, "Reimbursement");
  return {
    e,
    m,
    ctc,
    days,
    eligible,
    lop,
    items,
    paid,
    base,
    parts,
    gross,
    tdsGross,
    pt,
    pf,
    other,
    reimb,
    shortfall: s.shortfall,
    shortPay: round((s.gross * eligible) / days / 12) - base,
  };
}
export function forecast(
  e,
  inputs,
  locks,
  r = defaultRules,
  replacement = null,
) {
  const list = months.flatMap((m) => {
    if (replacement?.m === m) return [{ ...replacement, fixed: false }];
    if (locks[m]) {
      const closed = locks[m].rows.find((a) => a.e.key === e.key);
      return closed ? [{ ...closed, fixed: true }] : [];
    }
    return active(e, m) ? [monthBase(e, m, inputs[m]?.[e.key], r)] : [];
  });
  const taxableGross = (row) => row.tdsGross ?? row.gross;
  const projected = sum(list, taxableGross),
    combined = projected + e.prev;
  const bill = tax(combined, r);
  const due = max(0, bill.total - e.prior),
    captured = sum(list, (x) => (x.fixed ? x.tds : 0)),
    remaining = max(0, due - captured);
  const open = list.filter((x) => !x.fixed && taxableGross(x) > 0),
    pool = sum(open, taxableGross);
  let left = remaining;
  list.forEach((row) => {
    if (row.fixed) return;
    row.tds =
      pool && taxableGross(row)
        ? min(
            left,
            row === open.at(-1)
              ? left
              : round((remaining * taxableGross(row)) / pool),
          )
        : 0;
    left -= row.tds;
    row.deductions = row.pf + row.pt + row.other + row.tds;
    row.net = row.gross + row.reimb - row.deductions;
  });
  return {
    list,
    bill,
    projected,
    combined,
    due,
    captured,
    remaining,
    unallocated: due - sum(list, (x) => x.tds),
  };
}
export const totals = (rows) =>
  Object.fromEntries(
    [
      "gross",
      "pf",
      "pt",
      "tds",
      "deductions",
      "net",
      "reimb",
      "paid",
      "lop",
      "other",
    ].map((k) => [k, sum(rows, (r) => r[k])]),
  );
export const earnings = (row) =>
  row.parts.concat(
    row.items
      .filter((x) => x.type !== "Deduction")
      .map((i) => [
        i.type === "Reimbursement" ? "Reimbursement · " + i.name : i.name,
        i.value,
      ]),
  );
export const deductions = (row) =>
  [
    ["Employee PF", row.pf],
    ["Professional tax", row.pt],
    ["Income tax / TDS", row.tds],
    ...row.items
      .filter((i) => i.type === "Deduction")
      .map((i) => [i.name, i.value]),
  ].filter((v) => v[1]);
export const reason = (row) =>
  row.lop > row.eligible
    ? "LOP exceeds eligible days"
    : row.shortfall
      ? "Wages below selected target"
      : row.net < 0
        ? "Negative net pay"
        : "";
