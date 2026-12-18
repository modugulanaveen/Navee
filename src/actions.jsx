import React, { useState } from "react";
import {
  Pencil,
  Plus,
  Trash2,
  FileDown,
  ReceiptText,
  WalletCards,
  Download,
  FileSpreadsheet,
  Check,
  LockKeyhole,
  Clock3,
} from "lucide-react";
import {
  useApp,
  Person,
  Button,
  Header,
  Month,
  Who,
  Notice,
  Empty,
  Num,
  Choice,
  Field,
  Pair,
  Dialog,
  Pill,
  Days,
  Metrics,
} from "./ui";
import {
  label,
  months,
  money,
  totals,
  forecast,
  monthBase,
  reason,
  active,
  sum,
  itemTaxable,
} from "./data.mjs";
import { exportXlsx } from "./output.mjs";
function Items({ list, change }) {
  const [item, edit] = useState(null);
  function save(ev) {
    ev.preventDefault();
    const value =
      item.type === "Overtime"
        ? Math.round(item.hours * item.rate)
        : item.value;
    if (!item.name.trim() || value < 1) return;
    const obj = { ...item, value, name: item.name.trim() };
    if (item.type !== "Overtime") {
      delete obj.rate;
      delete obj.hours;
    }
    change(
      item.id
        ? list.map((n) => (n.id === item.id ? obj : n))
        : [...list, { ...obj, id: crypto.randomUUID() }],
    );
    edit(null);
  }
  return (
    <div className="stack items">
      <div className="sectionline">
        <h2>One-time items</h2>
        {change && !item && (
          <Button
            icon={Plus}
            onClick={() =>
              edit({
                type: "Bonus",
                value: "",
                name: "",
                rate: 250,
                hours: 1,
                taxable: true,
              })
            }
          >
            Add item
          </Button>
        )}
      </div>
      {list.map((n) => (
        <div className="itemline" key={n.id}>
          <div>
            <b>{n.name}</b>
            <small>
              {n.type === "Overtime"
                ? n.hours + " h × " + money(n.rate)
                : n.type}
              {n.type !== "Deduction" &&
                " · " +
                  (itemTaxable(n) ? "Included in TDS" : "Excluded from TDS")}
            </small>
          </div>
          <strong className={n.type === "Deduction" ? "error" : "positive"}>
            {money(n.type === "Deduction" ? -n.value : n.value)}
          </strong>
          {change && (
            <>
              <button
                className="iconbtn"
                aria-label={"Edit " + n.name}
                onClick={() => edit({ ...n })}
              >
                <Pencil size={15} />
              </button>
              <button
                className="iconbtn"
                aria-label={"Remove " + n.name}
                onClick={() => {
                  change(list.filter((x) => x.id !== n.id));
                  edit(null);
                }}
              >
                <Trash2 size={16} />
              </button>
            </>
          )}
        </div>
      ))}
      {!list.length && !item && <Empty>No one-time items this month</Empty>}
      {item && (
        <form className="subform stack" onSubmit={save}>
          <div className="formgrid">
            <Choice
              title="Item type"
              value={item.type}
              onChange={(type) =>
                edit({
                  ...item,
                  type,
                  rate: item.rate || 250,
                  hours: item.hours || 1,
                  taxable: type !== "Reimbursement" && type !== "Deduction",
                })
              }
            >
              {[
                "Overtime",
                "Allowance",
                "Bonus",
                "Deduction",
                "Reimbursement",
              ].map((a) => (
                <option key={a}>{a}</option>
              ))}
            </Choice>
            <Field
              required
              title="Payslip label"
              maxLength={32}
              placeholder="Enter item name"
              value={item.name}
              onChange={(e) => edit({ ...item, name: e.target.value })}
            />
            {item.type === "Overtime" ? (
              <>
                <Num
                  title="Hours"
                  min={0.5}
                  step={0.5}
                  max={744}
                  required
                  value={item.hours}
                  onChange={(hours) => edit({ ...item, hours })}
                />
                <Num
                  title="Hourly rate (₹)"
                  required
                  min={1}
                  value={item.rate}
                  onChange={(rate) => edit({ ...item, rate })}
                />
              </>
            ) : (
              <Num
                title="Amount (₹)"
                required
                value={item.value}
                min={1}
                onChange={(value) => edit({ ...item, value })}
              />
            )}
            {item.type !== "Deduction" && (
              <>
                <Choice
                  title="Include in TDS?"
                  value={String(itemTaxable(item))}
                  onChange={(value) =>
                    edit({ ...item, taxable: value === "true" })
                  }
                >
                  <option value="true">Yes</option>
                  <option value="false">No</option>
                </Choice>
                <small>
                  Items set to Yes are included in taxable earnings for TDS.
                  Reimbursements default to No.
                </small>
              </>
            )}
          </div>
          <div className="foot">
            <Button onClick={() => edit(null)}>Cancel</Button>
            <Button primary type="submit" disabled={!item.name.trim()}>
              Apply item
            </Button>
          </div>
        </form>
      )}
    </div>
  );
}
function Breakdown({ row: r }) {
  return (
    <section className="card pad">
      <h2>Salary summary</h2>
      <Pair name="Regular gross" value={r.base} />
      <Pair name="Additional earnings" value={r.gross - r.base} />
      <Pair name="Gross salary" value={r.gross} hi />
      <Pair name="Employee PF and PT" value={-r.pf - r.pt} />
      <Pair name="Tax deducted" value={-r.tds} />
      <Pair name="Other deductions" value={-r.other} />
      <Pair name="Reimbursements" value={r.reimb} />
      <Pair name="Net pay" value={r.net} hi />
    </section>
  );
}
export function Adjustments() {
  const { id, select, rows, lock, go, setEntry, show, month } = useApp();
  const r = rows.find((r) => r.e.key === (id ?? 2)) || rows[0];
  return (
    <>
      <Header
        title="Monthly adjustments"
        subtitle="One employee, one month. Annual CTC stays the same."
      >
        <Month />
        <Button primary onClick={() => go(5)}>
          Review payroll
        </Button>
      </Header>
      {r ? (
        <div className="two reverse">
          <div className="card pad stack">
            <Who rows={rows} id={r.e.key} onChange={select} />
            {lock && (
              <Button onClick={() => show({ kind: "correction", row: r })}>
                {lock.paid ? "Settle a difference" : "Reopen for adjustment"}
              </Button>
            )}
            <Items
              list={r.items}
              change={lock ? null : (items) => setEntry(r.e.key, { items })}
              key={r.e.key + month}
            />
            <small>
              Reimbursements appear in the payslip earnings table, but stay
              separate from gross earnings and are excluded from TDS unless
              included for that item.
            </small>
          </div>
          <div className="stack">
            <Breakdown row={r} />
            <Button icon={ReceiptText} onClick={() => go(7, r.e.key)}>
              Preview payslip
            </Button>
          </div>
        </div>
      ) : (
        <Empty />
      )}
    </>
  );
}
export function Correction({ data: { row } }) {
  const {
    staff,
    month,
    locks,
    lock,
    setLocks,
    inputs,
    setEntry,
    close,
    go,
    tell,
    byMonth,
    changeMonth,
  } = useApp();
  const [items, setItems] = useState(row.items),
    [lop, setLop] = useState(row.lop),
    [why, setWhy] = useState(""),
    [value, setValue] = useState(""),
    [type, setType] = useState("Reimbursement"),
    [taxable, setTaxable] = useState(false);
  const later = months.filter(
    (m) =>
      m > month && !locks[m] && byMonth[m].some((r) => r.e.key === row.e.key),
  );
  const [target, setTarget] = useState(later[0]);
  const base = monthBase(row.e, month, { items, lop }, lock.rules);
  const next = forecast(row.e, inputs, locks, lock.rules, base).list.find(
    (x) => x.m === month,
  );
  const nochange =
    lop === row.lop && JSON.stringify(items) === JSON.stringify(row.items);
  const duplicate =
    target &&
    inputs[target]?.[row.e.key]?.items?.some(
      (x) =>
        x.origin === month &&
        x.name === why.trim() &&
        x.value === value &&
        x.type === type,
    );
  function commit() {
    if (!why.trim()) return;
    if (lock.paid) {
      if (!target || !(value > 0) || !Number.isInteger(value) || duplicate)
        return;
      const data = inputs[target]?.[row.e.key]?.items || [];
      setEntry(
        row.e.key,
        {
          items: [
            ...data,
            {
              name: why.trim(),
              type,
              value,
              taxable,
              origin: month,
              id: crypto.randomUUID(),
            },
          ],
        },
        target,
      );
      changeMonth(target);
      go(4, row.e.key);
      tell("One-time adjustment added to " + label(target));
      return;
    }
    const version = (row.version || 1) + 1;
    const updated = { ...next, version };
    const history = [
      ...lock.history,
      { before: row, after: updated, why: why.trim() },
    ];
    setLocks({
      ...locks,
      [month]: {
        ...lock,
        rows: lock.rows.map((a) => (a.e.key === row.e.key ? updated : a)),
        history,
      },
    });
    close();
    tell("Locked revision " + version + " for " + row.e.name);
  }
  return (
    <Dialog
      title={lock.paid ? "Adjust a paid salary" : "Reopen for adjustment"}
      close={close}
      wide={!lock.paid}
    >
      <div className="stack">
        <Person e={row.e} caption={row.e.id + " · " + label(month)} />
        {lock.paid ? (
          <>
            <Notice>
              Keep the original paid amount of {money(row.net)}. Settle the
              difference once in a later open month.
            </Notice>
            {target ? (
              <>
                <Month
                  title="Settlement month"
                  value={target}
                  choices={later}
                  onChange={setTarget}
                />
                <Choice
                  title="Type"
                  value={type}
                  onChange={(nextType) => {
                    setType(nextType);
                    setTaxable(
                      nextType !== "Reimbursement" &&
                        nextType !== "Deduction",
                    );
                  }}
                >
                  {["Reimbursement", "Allowance", "Deduction"].map((x) => (
                    <option key={x}>{x}</option>
                  ))}
                </Choice>
                {type !== "Deduction" && (
                  <Choice
                    title="Include in TDS?"
                    value={String(taxable)}
                    onChange={(nextValue) => setTaxable(nextValue === "true")}
                  >
                    <option value="true">Yes</option>
                    <option value="false">No</option>
                  </Choice>
                )}
                <Num
                  min={1}
                  title="Difference (₹)"
                  value={value}
                  onChange={setValue}
                />
              </>
            ) : (
              <Notice warn>
                No later open salary for this employee in FY 2026–27.
              </Notice>
            )}
          </>
        ) : (
          <>
            <div className="sectionline">
              <b>LOP days</b>
              <Days row={next} onChange={setLop} />
            </div>
            <Items list={items} change={setItems} />
            <Pair name="Original net pay" value={row.net} />
            <Pair name="Revised net pay" value={next.net} hi />
            <Pair name="Difference" value={next.net - row.net} />
            {reason(next) && <Notice warn>{reason(next)}</Notice>}
          </>
        )}
        <Field
          title={
            lock.paid ? "Reason and payslip label" : "Reason for correction"
          }
          required
          maxLength={lock.paid ? 32 : 80}
          value={why}
          onChange={(e) => setWhy(e.target.value)}
        />
        {duplicate && <Notice warn>This adjustment already exists.</Notice>}
        <div className="foot">
          <Button onClick={close}>Cancel</Button>
          <Button
            onClick={commit}
            primary
            icon={lock.paid ? Plus : LockKeyhole}
            disabled={
              !why.trim() ||
              (lock.paid
                ? !target ||
                  !(value > 0) ||
                  !Number.isInteger(value) ||
                  duplicate
                : nochange || !!reason(next))
            }
          >
            {lock.paid ? "Add adjustment" : "Confirm & lock revision"}
          </Button>
        </div>
      </div>
    </Dialog>
  );
}
export function History() {
  const { lock, close, month } = useApp();
  return (
    <Dialog title={"History · " + label(month)} close={close}>
      <div className="stack">
        {!lock.history.length && <Empty>Original payroll · No revisions</Empty>}
        {lock.history.map(({ before, after, why }, i) => (
          <div key={i} className="subform">
            <Person
              e={before.e}
              caption={"Version " + after.version + " · " + why}
            />
            <Pair name="Previous net" value={before.net} />
            <Pair name="Revised net" value={after.net} />
          </div>
        ))}
      </div>
    </Dialog>
  );
}
const reportTypes = [
  "Salary register",
  "Employee totals",
  "Monthly adjustments",
  "PF and professional tax",
  "TDS reconciliation",
  "Bank payments",
];
const reportDetails = [
  "Paid days, earnings, deductions and net pay",
  "Gross pay and deductions by employee",
  "Overtime, allowances, bonuses and recoveries",
  "Employer and employee PF, plus professional tax",
  "Prior employer TDS and this year’s payroll",
  "Sample account details and amounts for review",
];
export function Reports() {
  const { byMonth, locks, month, projections, tell } = useApp();
  const [annual, setAnnual] = useState(false),
    [busy, set] = useState(false);
  const selected = annual ? months.filter((m) => locks[m]) : [month],
    list = selected.flatMap((m) => byMonth[m]),
    t = totals(list);
  async function download(i) {
    set(true);
    try {
      await exportXlsx(
        i,
        reportTypes[i],
        list,
        locks,
        projections,
        annual ? "FY-2026-27" : month,
      );
      tell("Excel report ready");
    } catch (e) {
      tell("Unable to create report. Try again.");
    } finally {
      set(false);
    }
  }
  return (
    <>
      <Header title="Reports" subtitle="Excel exports for review">
        {!annual && <Month />}
        <div className="tabs">
          <button
            className={!annual ? "active" : ""}
            onClick={() => setAnnual(false)}
          >
            Monthly
          </button>
          <button
            className={annual ? "active" : ""}
            onClick={() => setAnnual(true)}
          >
            Financial year
          </button>
        </div>
      </Header>
      <Metrics
        items={[
          ["Gross salary", t.gross],
          ["Deductions", t.deductions],
          ["Net payable", t.net],
        ]}
      />
      <Notice>
        {annual
          ? selected.length
            ? selected.length +
              (selected.length === 1 ? " locked month" : " locked months") +
              " included for FY 2026–27."
            : "Finalise at least one month to preview the yearly export."
          : locks[month]
            ? "Exporting the latest locked version."
            : "This month is a draft. Excel reports are marked as samples."}
      </Notice>
      <section className="card pad">
        {reportTypes.map((title, i) => (
          <div className="reportline" key={title}>
            <span className="reporticon">
              <FileSpreadsheet size={19} />
            </span>
            <div>
              <b>{title}</b>
              <small>{reportDetails[i]}</small>
            </div>
            <Button
              disabled={busy || !list.length}
              icon={Download}
              onClick={() => download(i)}
            >
              Excel
            </Button>
          </div>
        ))}
      </section>
    </>
  );
}
