import React, { useEffect, useState, useMemo } from "react";
import { createRoot } from "react-dom/client";
import {
  Building2,
  Search,
  Menu,
  Ellipsis,
  RotateCcw,
  ChevronRight,
  WalletCards,
  UsersRound,
  CalendarDays,
  CalendarCheck2,
  SlidersHorizontal,
  CircleCheck,
  Clock3,
  FileDown,
  UserRoundPlus,
  Eye,
  LockKeyhole,
  Check,
  Info,
  X,
  Coins,
  ReceiptText,
  CalendarRange,
  Command,
  FileText,
} from "lucide-react";
import {
  AppContext,
  useApp,
  nav,
  Person,
  Header,
  Button,
  Month,
  SearchBox,
  Dialog,
  Notice,
  Empty,
  Metrics,
  Days,
  matches,
  Waves,
  Pill,
  Pair,
  Choice,
} from "./ui";
import {
  people,
  seedData,
  defaultRules,
  defaultCompany,
  months,
  label,
  dt,
  money,
  getDays,
  payDate,
  sum,
  totals,
  forecast,
  reason,
} from "./data.mjs";
import { Employees, Editor, Raise, Calculator, Settings, Tax } from "./people";
import { Adjustments, Correction, Reports, History } from "./actions";
import { Payslips } from "./payslips";
import "@fontsource-variable/inter";
import "./style.css";
const titles = [
  "Payroll overview",
  "Salary calculator",
  "Employees",
  "Attendance",
  "Monthly adjustments",
  "Review payroll",
  "Tax & TDS",
  "Payslips",
  "Reports",
  "Settings",
];
function App() {
  const [view, setView] = useState(0),
    [month, setMonth] = useState("2026-12"),
    [staff, setStaff] = useState(people),
    [inputs, setInputs] = useState(seedData),
    [locks, setLocks] = useState({}),
    [rules, setRules] = useState(defaultRules),
    [company, setCompany] = useState(defaultCompany);
  const [modal, show] = useState(null),
    [id, select] = useState(null),
    [toast, tell] = useState(""),
    [menu, setMenu] = useState(false);
  const go = (p, who = null) => {
    show(null);
    setView(p);
    select(who);
    setMenu(false);
    window.scrollTo(0, 0);
  };
  const changeMonth = (m) => {
    setMonth(m);
    show(null);
  };
  const close = () => show(null);
  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => tell(""), 3200);
    return () => clearTimeout(t);
  }, [toast]);
  useEffect(() => {
    document.title = titles[view] + " · VetanDesk";
  }, [view]);
  useEffect(() => {
    function key(e) {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        if (!modal) {
          show({ kind: "search" });
          setMenu(false);
        }
      }
      if (e.key === "Escape") setMenu(false);
    }
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, [modal]);
  const projections = useMemo(
    () => staff.map((e) => forecast(e, inputs, locks, rules)),
    [staff, inputs, locks, rules],
  );
  const lock = locks[month];
  const byMonth = useMemo(
    () =>
      Object.fromEntries(
        months.map((m) => [
          m,
          locks[m]?.rows ||
            projections.flatMap((p) => p.list.filter((row) => row.m === m)),
        ]),
      ),
    [projections, locks],
  );
  const rows = byMonth[month],
    total = totals(rows);
  function setEntry(key, patch, m = month) {
    if (locks[m]) return;
    setInputs((old) => ({
      ...old,
      [m]: { ...old[m], [key]: { ...old[m]?.[key], ...patch } },
    }));
  }
  function confirm(title, body, action, yes) {
    show({ kind: "confirm", title, body, action, yes });
  }
  function finish() {
    if (!rows.length || lock) return;
    if (rows.some(reason))
      return tell("Review flagged salaries before locking.");
    confirm(
      "Finalise " + label(month) + "?",
      <>
        <Pair name="Employees" value={String(rows.length)} />
        <Pair name="Net payable" value={total.net} hi />
        <Notice>
          Lock these payslips for this session. You can reopen one employee for
          a correction. Refreshing the page restores the original sample.
        </Notice>
      </>,
      () => {
        setLocks((old) => ({
          ...old,
          [month]: {
            rows: structuredClone(rows),
            paid: false,
            history: [],
            rules: { ...rules },
          },
        }));
        tell("Payroll locked for " + label(month));
      },
      "Finalise & lock",
    );
  }
  function markPaid() {
    confirm(
      "Mark as paid?",
      <>
        <Pair name="Net pay" value={total.net} hi />
        <Notice>
          This changes the demo status only. No money moves. Later adjustments
          go into an open month.
        </Notice>
      </>,
      () => {
        setLocks({ ...locks, [month]: { ...lock, paid: true } });
        tell("Marked paid in the preview");
      },
      "Mark as paid",
    );
  }
  function reset() {
    confirm(
      "Reset this preview?",
      <p>
        Restore the four sample employees and clear all your changes in this
        tab.
      </p>,
      () => {
        setStaff(people);
        setRules(defaultRules);
        setCompany(defaultCompany);
        setInputs(seedData);
        setLocks({});
        setMonth("2026-12");
        go(0);
        tell("Sample data restored");
      },
      "Reset preview",
    );
  }
  const ctx = {
    view,
    month,
    changeMonth,
    staff,
    setStaff,
    inputs,
    setInputs,
    locks,
    setLocks,
    lock,
    rules,
    setRules,
    company,
    setCompany,
    go,
    id,
    select,
    show,
    close,
    tell,
    reset,
    byMonth,
    rows,
    total,
    projections,
    setEntry,
    finish,
    markPaid,
    confirm,
  };
  const Page = [
    Overview,
    Calculator,
    Employees,
    Attendance,
    Adjustments,
    Payroll,
    Tax,
    Payslips,
    Reports,
    Settings,
  ][view];
  const body = {
    search: Finder,
    editor: Editor,
    raise: Raise,
    correction: Correction,
    history: History,
    confirm: Confirm,
    about: About,
  };
  const Modal = body[modal?.kind];
  return (
    <AppContext.Provider value={ctx}>
      <div className={"shell" + (menu ? " menuopen" : "")}>
        {menu && (
          <button
            className="shade"
            aria-label="Close navigation"
            onClick={() => setMenu(false)}
          />
        )}
        <aside>
          <div className="brandrow">
            <button className="brand" onClick={() => go(0)}>
              <img src="/mark.svg" alt="" />
              VetanDesk
            </button>
            <button
              className="iconbtn mobile"
              aria-label="Close navigation"
              onClick={() => setMenu(false)}
            >
              <X size={20} />
            </button>
          </div>
          <nav>
            {nav.map(([caption, Icon], i) => (
              <React.Fragment key={i}>
                {[0, 3, 7].includes(i) && (
                  <div className="groupname">
                    {i === 0 ? "Workspace" : i === 3 ? "Payroll" : "Documents"}
                  </div>
                )}
                <button
                  aria-current={view === i ? "page" : undefined}
                  onClick={() => go(i)}
                >
                  <Icon />
                  {caption}
                </button>
              </React.Fragment>
            ))}
          </nav>
          <div className="sidebottom">
            <div className="sample">
              <div>
                <span className="tinycircle" />
                Preview mode
              </div>
              <small>Changes reset on refresh</small>
              <button className="text" onClick={reset}>
                <RotateCcw />
                Reset sample data
              </button>
            </div>
          </div>
        </aside>
        <div className="stage">
          <header>
            <div className="topline">
              <button
                className="iconbtn mobile"
                aria-label="Menu"
                onClick={() => setMenu(true)}
              >
                <Menu size={22} />
              </button>
              <button className="company" onClick={() => go(9)}>
                <span className="companyicon">
                  <Building2 size={18} />
                </span>
                <span>{company.name}</span>
              </button>
              <span className="fy">FY 2026–27</span>
              <div className="spacer" />
              <button
                className="find"
                onClick={() => show({ kind: "search" })}
                aria-label="Search pages and employees"
              >
                <Search size={17} />
                <span>Search</span>
                <kbd>Ctrl K</kbd>
              </button>
              <button
                className="profile"
                aria-label="About the preview"
                onClick={() => show({ kind: "about" })}
              >
                NM
              </button>
            </div>
          </header>
          <main key={view}>
            <div className="mobilepreview">
              <span>VetanDesk</span>
              <button onClick={() => show({ kind: "about" })}>
                Preview · resets on refresh <Info size={13} />
              </button>
            </div>
            <Page />
          </main>
        </div>
        <div className="mobilebar">
          {[0, 1, 2, 5, 10].map((n) => {
            const [name, Icon] = nav[n] || ["More", Ellipsis];
            return (
              <button
                className={
                  n === view || (n === 10 && ![0, 1, 2, 5].includes(view))
                    ? "on"
                    : ""
                }
                key={n}
                onClick={() => (n === 10 ? setMenu(true) : go(n))}
              >
                <Icon size={21} />
                {name}
              </button>
            );
          })}
        </div>
        {Modal && <Modal data={modal} key={modal.kind} />}
        {toast && (
          <div role="status" className="toaster" onClick={() => tell("")}>
            {toast}
          </div>
        )}
      </div>
    </AppContext.Provider>
  );
}
function Confirm({ data }) {
  let { close } = useApp();
  return (
    <Dialog title={data.title} close={close}>
      <div className="stack">
        {data.body}
        <div className="foot">
          <Button onClick={close}>Cancel</Button>
          <Button
            primary
            onClick={() => {
              close();
              data.action();
            }}
          >
            {data.yes}
          </Button>
        </div>
      </div>
    </Dialog>
  );
}
function About() {
  const { close, reset } = useApp();
  return (
    <Dialog title="VetanDesk preview" close={close}>
      <div className="stack">
        <Notice>
          Try the workflow with fictional data only. All edits stay in this tab
          until refresh. No employee database is connected.
        </Notice>
        <p>
          The figures follow the supplied workbook examples for FY 2026–27.
          Review applicable PF, ESI, wage and tax rules before real payroll.
        </p>
        <div className="foot">
          <Button onClick={reset} icon={RotateCcw}>
            Reset sample data
          </Button>
          <Button primary onClick={close}>
            Got it
          </Button>
        </div>
      </div>
    </Dialog>
  );
}
function Finder() {
  const { go, close, staff } = useApp();
  const [q, set] = useState("");
  const list = nav
    .map(([title, Icon], i) => ({ title, Icon, i }))
    .filter((v) => v.title.toLowerCase().includes(q.toLowerCase()));
  const em = staff.filter((e) => matches(e, q));
  return (
    <Dialog title="Search workspace" close={close}>
      <SearchBox
        value={q}
        onChange={set}
        placeholder="Type an employee or page name"
      />
      <div className="finder">
        {em.map((e) => (
          <button key={e.key} onClick={() => go(2, e.key)}>
            <Person e={e} />
            <ChevronRight size={16} />
          </button>
        ))}
        {list.map(({ title, i, Icon }) => (
          <button key={title} onClick={() => go(i)}>
            <Icon size={17} />
            {title}
          </button>
        ))}
        {!list.length && !em.length && <Empty>No matches</Empty>}
      </div>
    </Dialog>
  );
}
function Status() {
  let { lock } = useApp();
  return (
    <Pill type={lock?.paid ? "" : lock ? "blue" : "amber"}>
      {lock?.paid ? "Paid" : lock ? "Locked" : "Draft"}
    </Pill>
  );
}
function Overview() {
  const { rows, total, lock, month, go, show } = useApp();
  const extra = sum(rows, (r) => r.items.length);
  const tasks = [
    ["Employee records", rows.length + " active", 2],
    ["Attendance", total.lop + " LOP days", 3],
    ["Adjustments", extra + " entries", 4],
    ["Payroll review", lock ? (lock.paid ? "Paid" : "Locked") : "Up next", 5],
  ];
  return (
    <>
      <Header
        title="Payroll overview"
        subtitle={label(month) + "  ·  " + rows.length + " employees"}
      >
        <Month />
        <Button primary icon={WalletCards} onClick={() => go(5)}>
          {lock ? "View payroll" : "Review payroll"}
        </Button>
      </Header>
      <div className="overviewgrid">
        <section className="card mainmoney">
          <div className="hero">
            <Waves />
            <div className="maindata">
              <div className="herolabel">
                <WalletCards size={19} />
                Net payroll <Status />
              </div>
              <div className="figure">{money(total.net)}</div>
              <div className="paydate">
                <CalendarDays size={15} /> Pay date{" "}
                <strong>{dt(payDate(month))}</strong>
              </div>
            </div>
          </div>
          <div className="stats">
            {[
              ["Gross salary", total.gross],
              ["Deductions", total.deductions],
              ["Reimbursements", total.reimb],
            ].map(([t, n]) => (
              <div key={t}>
                <span>{t}</span>
                <strong>{money(n)}</strong>
              </div>
            ))}
          </div>
        </section>
        <section className="card steps">
          <div className="sectionline">
            <h2>Payroll checklist</h2>
            <Pill>{lock ? "4" : "3"} of 4</Pill>
          </div>
          <div className="checklist">
            {tasks.map(([t, v, p], i) => (
              <button key={t} onClick={() => go(p)}>
                <span className={i === 3 && !lock ? "todo" : "done"}>
                  {i === 3 && !lock ? (
                    <span />
                  ) : (
                    <Check size={14} strokeWidth={2.5} />
                  )}
                </span>
                <b>{t}</b>
                <span className="taskstatus">{v}</span>
                <ChevronRight size={15} />
              </button>
            ))}
          </div>
        </section>
      </div>
      <PayrollTable home />
    </>
  );
}
function PayrollTable({ home = false }) {
  const { rows, go, show, lock, month } = useApp();
  const [q, set] = useState("");
  const visible = rows.filter((r) => matches(r.e, q));
  return (
    <section className="card records">
      <div className="sectionline tabletools">
        <h2>
          {home ? "Employee pay" : label(month)}{" "}
          <span className="count">{rows.length}</span>
        </h2>
        <div className="actions">
          <SearchBox value={q} onChange={set} />
          {home ? (
            <Button
              icon={UserRoundPlus}
              onClick={() => show({ kind: "editor" })}
            >
              Add employee
            </Button>
          ) : (
            <Status />
          )}
        </div>
      </div>
      <div className="tablewrap">
        <table className="rt">
          <thead>
            <tr>
              <th>Employee</th>
              <th>Paid days</th>
              <th>Gross salary</th>
              <th>Deductions</th>
              <th>Reimbursed</th>
              <th>Net pay</th>
              <th className="endcell"></th>
            </tr>
          </thead>
          <tbody>
            {visible.map((r) => (
              <tr
                key={r.e.key}
                onClick={() => go(7, r.e.key)}
                className="clickrow"
              >
                <td>
                  <Person e={r.e} caption={r.e.id + " · " + r.e.dept} />
                  {reason(r) && <small className="error">{reason(r)}</small>}
                </td>
                <td data-label="Paid days">
                  {r.paid} <span className="muted">/ {r.days}</span>
                </td>
                <td data-label="Gross salary">{money(r.gross)}</td>
                <td data-label="Deductions">{money(r.deductions)}</td>
                <td data-label="Reimbursed">
                  {r.reimb ? money(r.reimb) : "—"}
                </td>
                <td data-label="Net pay" className="net">
                  {money(r.net)}
                </td>
                <td className="endcell">
                  <button
                    className={!home && lock ? "text" : "iconbtn"}
                    aria-label={
                      (!home && lock
                        ? "Correct salary for "
                        : "View payslip for ") + r.e.name
                    }
                    onClick={(ev) => {
                      ev.stopPropagation();
                      if (!home && lock) show({ kind: "correction", row: r });
                      else go(7, r.e.key);
                    }}
                  >
                    {!home && lock ? (
                      lock.paid ? (
                        "Adjust"
                      ) : (
                        "Reopen"
                      )
                    ) : (
                      <ChevronRight size={17} />
                    )}
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {!visible.length && (
        <Empty>
          {q
            ? "No employees match this search."
            : "No employees for this month."}
        </Empty>
      )}
    </section>
  );
}
function Payroll() {
  const { rows, total, lock, month, go, show, finish, markPaid } = useApp();
  return (
    <>
      <Header
        title="Review payroll"
        subtitle={"Pay date " + dt(payDate(month))}
      >
        <Month />
        {!lock ? (
          <Button
            primary
            icon={LockKeyhole}
            disabled={!rows.length || rows.some(reason)}
            onClick={finish}
          >
            Finalise & lock
          </Button>
        ) : lock.paid ? (
          <Button primary onClick={() => go(7)}>
            View payslips
          </Button>
        ) : (
          <Button primary onClick={markPaid}>
            Mark as paid
          </Button>
        )}
      </Header>
      <Metrics
        items={[
          ["Gross salary", total.gross, Coins],
          ["Deductions", total.deductions, ReceiptText],
          ["Reimbursements", total.reimb, WalletCards],
          ["Net payable", total.net, WalletCards],
        ]}
      />
      <div className="rowtools">
        <Notice warn={rows.some(reason)}>
          {lock
            ? lock.paid
              ? "Paid in this demo. Use Adjust to settle a difference in a later month."
              : "Locked. Use Reopen on one employee to review a correction before payment."
            : "Review all amounts. Draft changes apply immediately and reset on refresh."}
        </Notice>
        <div className="actions">
          {lock ? (
            <Button onClick={() => show({ kind: "history" })}>History</Button>
          ) : (
            <Button onClick={() => go(4)}>Edit adjustments</Button>
          )}
          <Button onClick={() => go(8)} icon={FileDown}>
            Reports
          </Button>
        </div>
      </div>
      <PayrollTable />
    </>
  );
}
function Attendance() {
  const { rows, total, lock, month, go, setEntry } = useApp();
  return (
    <>
      <Header
        title="Attendance"
        subtitle="Joining dates are included. Enter only unpaid leave."
      >
        <Month />
        <Button primary onClick={() => go(5)}>
          Review payroll
        </Button>
      </Header>
      <Metrics
        items={[
          ["Calendar days", String(getDays(month)), CalendarDays],
          ["LOP days", String(total.lop), Clock3],
          ["Total paid days", String(total.paid), CalendarCheck2],
        ]}
      />
      {lock && (
        <Notice>Open Payroll to make a correction to a locked month.</Notice>
      )}
      <section className="card records">
        <div className="sectionline tabletools">
          <h2>Loss of pay</h2>
          <small>Half days supported</small>
        </div>
        <table className="rt">
          <thead>
            <tr>
              <th>Employee</th>
              <th>Eligible days</th>
              <th>LOP days</th>
              <th>Paid days</th>
              <th>Gross reduction</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.e.key}>
                <td>
                  <Person e={r.e} />
                </td>
                <td data-label="Eligible days">{r.eligible}</td>
                <td data-label="LOP days">
                  <Days
                    row={r}
                    disabled={!!lock}
                    onChange={(lop) => setEntry(r.e.key, { lop })}
                  />
                </td>
                <td data-label="Paid days">{r.paid}</td>
                <td data-label="Gross reduction">{money(r.shortPay)}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {!rows.length && <Empty />}
      </section>
    </>
  );
}
createRoot(document.getElementById("root")).render(<App />);
