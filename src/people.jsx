import React, { useState, useEffect } from "react";
import {
  Pencil,
  UserRoundPlus,
  RotateCcw,
  TrendingUp,
  CalendarDays,
  FileText,
  Check,
  LockKeyhole,
  Save,
  Search,
  ChevronRight,
  Calculator as Calc,
  SlidersHorizontal,
} from "lucide-react";
import {
  useApp,
  Button,
  Pair,
  Header,
  Person,
  Empty,
  SearchBox,
  Dialog,
  Choice,
  Field,
  Num,
  Notice,
  Who,
  Month,
  Check as Switch,
  Pill,
  matches,
  normalized,
  Waves,
} from "./ui";
import {
  months,
  label,
  dt,
  money,
  currentCTC,
  active,
  structure,
  defaultRules,
  forecast,
  monthBase,
} from "./data.mjs";
export function Employees() {
  const { staff, month, show, go, id, select, locks, company } = useApp();
  const [q, setQ] = useState(""),
    [dept, setDept] = useState("");
  const list = staff.filter(
    (e) => matches(e, q) && (!dept || e.dept === dept) && (!id || id === e.key),
  );
  return (
    <>
      <Header
        title="Employees"
        subtitle={staff.length + " people in " + company.name}
      >
        <Month />
        <Button
          primary
          icon={UserRoundPlus}
          onClick={() => show({ kind: "editor" })}
        >
          Add employee
        </Button>
      </Header>
      <section className="card records">
        <div className="sectionline tabletools">
          <SearchBox
            value={q}
            onChange={(v) => {
              setQ(v);
              select(null);
            }}
            placeholder="Search name or ID"
          />
          <div className="actions">
            {id && <Button onClick={() => select(null)}>All employees</Button>}
            <Choice label="Department" value={dept} onChange={setDept}>
              <option value="">All departments</option>
              {[...new Set(staff.map((e) => e.dept))].map((d) => (
                <option key={d}>{d}</option>
              ))}
            </Choice>
          </div>
        </div>
        <table className="rt">
          <thead>
            <tr>
              <th>Employee</th>
              <th>Designation</th>
              <th>Joined</th>
              <th>Annual CTC</th>
              <th>Wage target</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {list.map((e) => (
              <tr key={e.key}>
                <td>
                  <Person e={e} />
                  {!active(e, month) && (
                    <small>
                      {e.join.slice(0, 7) > month ? "Joining later" : "Exited"}
                    </small>
                  )}
                </td>
                <td data-label="Designation">
                  {e.role}
                  <small>{e.dept}</small>
                </td>
                <td data-label="Joined">{dt(e.join)}</td>
                <td data-label="Annual CTC">
                  <b>{money(currentCTC(e, month))}</b>
                </td>
                <td data-label="Wage target">{money(e.target)}</td>
                <td className="editactions">
                  <button
                    className="text"
                    onClick={() => show({ kind: "editor", e })}
                  >
                    <Pencil />
                    Edit
                  </button>
                  <button
                    className="text"
                    onClick={() => show({ kind: "raise", e })}
                  >
                    <TrendingUp />
                    Revise salary
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {!list.length && <Empty>No matches</Empty>}
      </section>
      <Notice>
        Changes affect open months only. Use Revise salary for a hike. Finalised
        months keep their original details.
      </Notice>
    </>
  );
}
export function Editor({ data }) {
  const { staff, setStaff, select, close, tell, rules, inputs, locks, month } =
    useApp();
  const num = Math.max(...staff.map((e) => e.key)) + 1;
  const [e, set] = useState(
    data.e || {
      key: num,
      name: "",
      id: "DM-" + (100 + num),
      role: "",
      dept: "",
      join: month + "-01",
      exit: "",
      ctc: data.ctc || "",
      target: data.target || rules.target,
      pf: data.pf ?? true,
      prev: 0,
      prior: 0,
      member: "",
      bank: "",
      uan: "",
      pan: "",
      raises: [],
    },
  );
  const [error, err] = useState("");
  const [manualTarget, manual] = useState(!!data.e || !!data.target);
  const roleTarget = (v) =>
    rules.roles.find((x) => normalized(x.title) === normalized(v))?.target;
  const update = (k, v) => {
    if (k === "target") manual(true);
    set({
      ...e,
      [k]: v,
      ...(k === "role" && !manualTarget
        ? { target: roleTarget(v) || rules.target }
        : {}),
    });
    err("");
  };
  const field = (k, title, attrs = {}) => (
    <Field
      title={title}
      value={e[k]}
      onChange={(ev) => update(k, ev.target.value)}
      maxLength={48}
      {...attrs}
    />
  );
  const numf = (k, title, attrs = {}) => (
    <Num title={title} value={e[k]} onChange={(v) => update(k, v)} {...attrs} />
  );
  const s = structure(+e.ctc, +e.target, rules, e.pf);
  function save(ev) {
    ev.preventDefault();
    if (![e.id, e.role, e.name, e.dept].every((x) => x.trim()))
      return err("Complete all employee details.");
    if (e.exit && e.join > e.exit)
      return err("Last working day must be on or after joining.");
    if (e.raises.some((h) => h.from < e.join.slice(0, 7)))
      return err("Joining cannot be after a saved salary change.");
    for (const [k, label] of [
      ["id", "Employee ID"],
      ["member", "PF number"],
      ["uan", "UAN"],
    ])
      if (
        e[k].trim() &&
        staff.some(
          (x) => x.key !== e.key && normalized(e[k]) === normalized(x[k]),
        )
      )
        return err(label + " already exists.");
    if (
      months.some(
        (m) =>
          !locks[m] &&
          active(e, m) &&
          monthBase(e, m, inputs[m]?.[e.key], rules).eligible <
            (inputs[m]?.[e.key]?.lop || 0),
      )
    )
      return err("Review LOP days before changing these dates.");
    const updated = {
      ...e,
      id: e.id.trim(),
      name: e.name.trim(),
      prev: +e.prev,
      prior: +e.prior,
    };
    setStaff(
      data.e
        ? staff.map((x) => (x.key === e.key ? updated : x))
        : [...staff, updated],
    );
    select(null);
    close();
    tell(
      data.e
        ? "Updated open months"
        : "Added " + updated.name + " to this preview",
    );
  }
  return (
    <Dialog
      wide
      close={close}
      title={data.e ? "Edit employee" : "Add employee"}
    >
      <form onSubmit={save} className="stack">
        <Notice>Use fictional details only. Changes reset on refresh.</Notice>
        <section>
          <h3>Employee details</h3>
          <div className="formgrid">
            {field("name", "Full name", { required: true })}
            {field("id", "Employee ID", { required: true, maxLength: 20 })}
            {field("role", "Designation", { required: true, list: "roles" })}
            <datalist id="roles">
              {[
                ...new Set([
                  ...rules.roles.map((e) => e.title),
                  ...staff.map((x) => x.role),
                ]),
              ].map((n) => (
                <option value={n} key={n} />
              ))}
            </datalist>
            {field("dept", "Department", { required: true })}
            {field("join", "Joining date", {
              type: "date",
              required: true,
              max: "2027-03-31",
            })}
            {field("exit", "Last working day (optional)", {
              type: "date",
              min: e.join,
            })}
          </div>
        </section>
        <section>
          <h3>Bank and PF details</h3>
          <div className="formgrid">
            {field("bank", "Bank account number", {
              inputMode: "numeric",
              pattern: "[0-9]{4,22}",
            })}
            {field("uan", "UAN", {
              inputMode: "numeric",
              pattern: "[0-9]{12}",
              maxLength: 12,
              placeholder: "12 digits",
            })}
            {field("member", "PF number", { maxLength: 30 })}
            {field("pan", "PAN", { maxLength: 10 })}
          </div>
        </section>
        <section>
          <h3>Salary</h3>
          <div className="formgrid">
            {numf(
              "ctc",
              data.e ? "Starting annual CTC (₹)" : "Annual CTC (₹)",
              { min: 1, required: true, disabled: !!data.e },
            )}
            {numf("target", "Monthly wage target (₹)", {
              min: 1,
              required: true,
            })}
          </div>
          <small>
            {data.e ? "Use Revise salary to change CTC. " : ""}Default target{" "}
            {money(rules.target)}.{" "}
            {roleTarget(e.role)
              ? e.role + " suggestion " + money(roleTarget(e.role)) + ". "
              : ""}
            The individual target applies across payroll.
          </small>
          <Switch value={e.pf} onChange={(v) => update("pf", v)}>
            Include PF
          </Switch>
        </section>
        <section>
          <h3>Previous employer · FY 2026–27</h3>
          <div className="formgrid">
            {numf("prev", "Salary before standard deduction (₹)")}
            {numf("prior", "TDS already deducted (₹)")}
          </div>
        </section>
        {!!e.ctc && (
          <Pair hi name="Starting gross per full month" value={s.gross / 12} />
        )}
        {s.shortfall > 0 && (
          <Notice warn>CTC falls short of the selected wage target.</Notice>
        )}
        {error && (
          <p className="error" role="alert">
            {error}
          </p>
        )}
        <div className="foot">
          <Button onClick={close}>Cancel</Button>
          <Button primary type="submit" icon={Check}>
            {data.e ? "Save changes" : "Add employee"}
          </Button>
        </div>
      </form>
    </Dialog>
  );
}
export function Raise({ data: { e } }) {
  const { close, staff, setStaff, tell, locks, month, changeMonth } = useApp();
  const lastLocked = months
    .filter((m) => locks[m]?.rows.some((x) => x.e.key === e.key))
    .at(-1);
  const allowed = months.filter(
    (m) =>
      m > (lastLocked || "") &&
      active(e, m) &&
      !locks[m] &&
      !e.raises.some((h) => h.from === m) &&
      m + "-01" >= e.join,
  );
  const [from, setFrom] = useState(
    allowed.find((m) => m > month) || allowed[0] || "",
  );
  const now = currentCTC(e, from || month);
  const [ctc, setCTC] = useState(""),
    [why, setWhy] = useState("Annual review");
  function save(ev) {
    ev.preventDefault();
    setStaff(
      staff.map((x) =>
        x.key !== e.key
          ? x
          : {
              ...x,
              raises: [...x.raises, { from, ctc, why }].sort((a, b) =>
                a.from.localeCompare(b.from),
              ),
            },
      ),
    );
    changeMonth(from);
    close();
    tell("Salary revised from " + label(from));
  }
  return (
    <Dialog title="Revise salary" close={close}>
      <form className="stack" onSubmit={save}>
        <Person e={e} large />
        <section>
          <h3>Salary history</h3>
          <Pair name={dt(e.join)} value={e.ctc} />
          {e.raises.map((h) => (
            <Pair
              name={label(h.from) + " · " + h.why}
              value={h.ctc}
              key={h.from}
            />
          ))}
        </section>
        {!allowed.length ? (
          <Notice>
            No open month available for a new rate in this financial year.
          </Notice>
        ) : (
          <>
            <Month
              choices={allowed}
              title="Effective from the first day of"
              value={from}
              onChange={setFrom}
            />
            <Num
              title="New annual CTC (₹)"
              min={1}
              required
              value={ctc}
              onChange={setCTC}
            />
            <Field
              title="Reason"
              required
              maxLength={50}
              value={why}
              onChange={(e) => setWhy(e.target.value)}
            />
            {ctc > 0 && (
              <Pair hi name="Monthly CTC change" value={(ctc - now) / 12} />
            )}
            <Notice>
              Locked salaries remain unchanged. This preview supports changes
              from the first of a month.
            </Notice>
            <div className="foot">
              <Button onClick={close}>Cancel</Button>
              <Button
                primary
                type="submit"
                disabled={!why.trim() || ctc === now}
              >
                Schedule revision
              </Button>
            </div>
          </>
        )}
      </form>
    </Dialog>
  );
}
function TaxBreakdown({ bill, combined, prior = 0, rules }) {
  return (
    <>
      <Pair name="Total salary" value={combined} />
      <Pair name="Standard deduction" value={-rules.standard} />
      <Pair name="Taxable income" value={bill.taxable} hi />
      <Pair name="Tax before rebate" value={bill.before} />
      <Pair name="Rebate or marginal relief" value={-bill.relief} />
      <Pair name="Tax after relief" value={bill.after} />
      <Pair name="Health and education cess" value={bill.cess} />
      <Pair name="Annual tax" value={bill.total} hi />
      {!!prior && <Pair name="Prior TDS credit" value={-prior} />}
    </>
  );
}
export function Calculator() {
  const { rules, show } = useApp();
  const [advanced, showAdvanced] = useState(() => window.innerWidth > 930);
  const init = { ctc: 280000, ...rules, pf: true };
  const [v, set] = useState(init);
  const s = structure(+v.ctc, +v.target, v, v.pf);
  const n = (k, l, m = 100000000) => (
    <Num
      title={l}
      min={0}
      max={m}
      value={v[k]}
      onChange={(a) =>
        set({
          ...v,
          [k]: a === "" ? "" : Math.min(Math.max(0, Math.round(a)), m),
        })
      }
    />
  );
  const lines = [
    ...s.pieces,
    ["Gross salary", s.gross, 1],
    ["Employee PF", s.employer],
    ["Professional tax", s.pt],
    ["Income tax / TDS", s.annualTax.total],
    ["Net salary", s.net, 1],
    ["Employer PF", s.employer],
    ["Total CTC", s.ctc, 1],
  ];
  const valid = v.ctc > 0 && v.target > 0;
  return (
    <>
      <Header title="Salary calculator" subtitle="New regime · FY 2026–27">
        <Button icon={RotateCcw} onClick={() => set(init)}>
          Reset
        </Button>
        <Button
          primary
          icon={UserRoundPlus}
          disabled={!valid}
          onClick={() =>
            show({ kind: "editor", ctc: v.ctc, target: v.target, pf: v.pf })
          }
        >
          Add employee
        </Button>
      </Header>
      <div className="two calculator">
        <div className="stack">
          <section className="card pad stack">
            <h2>Salary inputs</h2>
            {n("ctc", "Annual CTC (₹)")}
            <Pair name="Monthly CTC" value={v.ctc / 12} />
            {n("target", "Monthly wage target (₹)")}
            <button
              className="text showoptions"
              type="button"
              onClick={() => showAdvanced(!advanced)}
              aria-expanded={advanced}
            >
              <SlidersHorizontal />
              {advanced ? "Hide salary rules" : "Show salary rules"}
            </button>
            {advanced && (
              <>
                <div className="formgrid">
                  {n("basic", "Basic / CTC (%)", 100)}
                  {n("hra", "HRA / basic (%)", 100)}
                  {n("rate", "PF per side (%)", 100)}
                  {n("ceiling", "PF ceiling (₹)")}
                </div>
                <Switch value={v.pf} onChange={(pf) => set({ ...v, pf })}>
                  Include PF
                </Switch>
                <small>
                  Basic, DA and Fixed form the PF base in this example. ESI is
                  off. Add employee carries over CTC, target and PF coverage.
                </small>
              </>
            )}
          </section>
          {s.shortfall > 0 && (
            <Notice warn>
              Below the monthly wage target by {money(s.shortfall)}. Review CTC.
            </Notice>
          )}
        </div>
        <div className="stack">
          <section className="hero compact">
            <Waves />
            <div className="maindata">
              <div className="herolabel">Monthly take-home pay</div>
              <div className="figure">{money(s.net / 12)}</div>
              <div className="paydate">
                Annual net pay <strong>{money(s.net)}</strong>
              </div>
            </div>
          </section>
          <section className="card records">
            <div className="sectionline tabletools">
              <h2>Salary breakdown</h2>
              <Pill type={s.shortfall ? "amber" : ""}>
                {s.shortfall ? "Review target" : "Target met"}
              </Pill>
            </div>
            <table className="simple">
              <thead>
                <tr>
                  <th>Component</th>
                  <th>Monthly avg.</th>
                  <th>Annual</th>
                </tr>
              </thead>
              <tbody>
                {lines.map(([k, a, strong]) => (
                  <tr key={k} className={strong ? "emph" : ""}>
                    <td>{k}</td>
                    <td>{money(a / 12)}</td>
                    <td>{money(a)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <small className="tablehint">
              Monthly amounts are rounded. Annual CTC stays exact.
            </small>
          </section>
          <section className="card pad">
            <h2>Income tax and TDS</h2>
            <TaxBreakdown bill={s.annualTax} combined={s.gross} rules={v} />
            <Pair hi name="Monthly TDS" value={s.annualTax.total / 12} />
            <small>
              Salary-only estimate. Previous employer salary is included on Tax
              & TDS. Excludes surcharge and other income.
            </small>
          </section>
        </div>
      </div>
    </>
  );
}
export function Tax() {
  const { projections, staff, id, select, rules, month, go, company } = useApp();
  const i = Math.max(
      0,
      staff.findIndex((e) => e.key === (id ?? 4)),
    ),
    e = staff[i],
    f = projections[i];
  return (
    <>
      <Header title="Tax & TDS" subtitle="New regime · FY 2026–27">
        <Who title="" staff={staff} id={e.key} onChange={select} />
      </Header>
      <div className="two">
        <section className="card pad">
          <h2>Annual projection</h2>
          <Pair name="Previous salary" value={e.prev} />
          <Pair name="Current employer gross" value={f.projected} />
          <TaxBreakdown
            bill={f.bill}
            combined={f.combined}
            prior={e.prior}
            rules={rules}
          />
          <Pair name={"TDS for " + company.name} value={f.due} hi />
          <Pair name="TDS in locked months" value={f.captured} />
          {!!f.unallocated && (
            <Notice warn>
              Review TDS difference of {money(f.unallocated)}.
            </Notice>
          )}
        </section>
        <div className="stack">
          <section className="card records">
            <div className="tabletools">
              <h2>Monthly TDS schedule</h2>
              <small>
                Joined {dt(e.join)} · Wage target {money(e.target)}
              </small>
            </div>
            <div className="tablewrap">
              <table className="simple">
                <thead>
                  <tr>
                    <th>Month</th>
                    <th>Days</th>
                    <th>Gross</th>
                    <th>TDS</th>
                    <th>Net pay</th>
                  </tr>
                </thead>
                <tbody>
                  {f.list.map((r) => (
                    <tr className={r.m === month ? "emph" : ""} key={r.m}>
                      <td>
                        {label(r.m, true).split(" ")[0]}
                        {r.fixed ? " *" : ""}
                      </td>
                      <td>{r.paid}</td>
                      <td>{money(r.gross)}</td>
                      <td>{money(r.tds)}</td>
                      <td>{money(r.net)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <small className="tablehint">
              * Locked month. Remaining TDS follows each open month’s share of
              gross pay. The last month balances rounding.
            </small>
          </section>
          <Notice>
            Workbook-based preview for regular salary income. Excludes other
            income and surcharge.
          </Notice>
        </div>
      </div>
    </>
  );
}
export function Settings() {
  const { rules, setRules, company, setCompany, tell, reset } = useApp();
  const [draft, set] = useState(rules),
    [companyDraft, setCompanyDraft] = useState(company);
  function uploadLogo(ev) {
    const file = ev.target.files && ev.target.files[0];
    ev.target.value = "";
    if (!file) return;
    if (!["image/png", "image/jpeg"].includes(file.type)) {
      tell("Choose a PNG or JPEG logo.");
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      tell("Logo must be 2 MB or smaller.");
      return;
    }
    const reader = new FileReader();
    reader.onerror = () => tell("Unable to read the selected logo.");
    reader.onload = () => {
      if (typeof reader.result !== "string") {
        tell("Unable to read the selected logo.");
        return;
      }
      setCompanyDraft((current) => ({ ...current, logo: reader.result }));
    };
    reader.readAsDataURL(file);
  }
  return (
    <>
      <Header title="Settings" subtitle={company.name} />
      <div className="two equal">
        <form
          className="card pad stack"
          onSubmit={(ev) => {
            ev.preventDefault();
            if (
              new Set(draft.roles.map((x) => normalized(x.title))).size !==
                draft.roles.length ||
              draft.roles.some((x) => !normalized(x.title))
            )
              return tell("Use a distinct name for each designation.");
            setRules(draft);
            tell("Defaults updated in this preview");
          }}
        >
          <h2>Salary rules</h2>
          <div className="formgrid">
            {[
              ["target", "Wage target (₹)"],
              ["ceiling", "PF ceiling (₹)"],
              ["basic", "Basic / CTC (%)"],
              ["hra", "HRA / basic (%)"],
              ["rate", "PF per side (%)"],
              ["standard", "Standard deduction (₹)"],
            ].map(([k, l]) => (
              <Num
                key={k}
                title={l}
                min={k === "target" ? 1 : 0}
                required
                max={l.includes("%") ? 100 : 10000000}
                value={draft[k]}
                onChange={(v) => set({ ...draft, [k]: v })}
              />
            ))}
          </div>
          <small>
            The target defaults only apply to new employees. Their saved
            individual targets and locked payroll remain unchanged.
          </small>
          <h2>Targets by designation</h2>
          {draft.roles.map((role, i) => (
            <div key={i} className="roletarget">
              <Field
                required
                title="Designation"
                value={role.title}
                maxLength={48}
                onChange={(ev) =>
                  set({
                    ...draft,
                    roles: draft.roles.map((v, j) =>
                      i === j ? { ...v, title: ev.target.value } : v,
                    ),
                  })
                }
              />
              <Num
                required
                min={1}
                title="Target (₹)"
                value={role.target}
                onChange={(target) =>
                  set({
                    ...draft,
                    roles: draft.roles.map((v, j) =>
                      i === j ? { ...v, target } : v,
                    ),
                  })
                }
              />
              <button
                type="button"
                className="text"
                onClick={() =>
                  set({
                    ...draft,
                    roles: draft.roles.filter((v, j) => i !== j),
                  })
                }
              >
                Remove
              </button>
            </div>
          ))}
          <Button
            onClick={() =>
              set({
                ...draft,
                roles: [...draft.roles, { title: "", target: draft.target }],
              })
            }
          >
            Add designation
          </Button>
          <Button primary type="submit" icon={Save}>
            Apply to preview
          </Button>
        </form>
        <div className="stack">
          <form
            className="card pad stack"
            onSubmit={(ev) => {
              ev.preventDefault();
              const next = {
                name: companyDraft.name.trim(),
                address: companyDraft.address.trim(),
                logo: companyDraft.logo,
              };
              if (!next.name || !next.address)
                return tell("Enter a company name and address.");
              setCompany(next);
              setCompanyDraft(next);
              tell("Company details updated in this preview");
            }}
          >
            <h2>Company branding</h2>
            <div className="branding-preview">
              <img
                src={companyDraft.logo || "/CompanyLogo.png"}
                alt="Company logo preview"
              />
              <div>
                <strong>{companyDraft.name || "Company name"}</strong>
                <small>{companyDraft.address || "Company address"}</small>
              </div>
            </div>
            <Field
              required
              title="Company name"
              maxLength={80}
              value={companyDraft.name}
              onChange={(ev) =>
                setCompanyDraft({ ...companyDraft, name: ev.target.value })
              }
            />
            <Field
              required
              title="Company address"
              maxLength={140}
              value={companyDraft.address}
              onChange={(ev) =>
                setCompanyDraft({ ...companyDraft, address: ev.target.value })
              }
            />
            <Field
              title="Upload logo"
              type="file"
              accept="image/png,image/jpeg"
              onChange={uploadLogo}
            />
            <small>PNG or JPEG, up to 2 MB. Changes reset on refresh.</small>
            {companyDraft.logo && (
              <Button
                onClick={() =>
                  setCompanyDraft({ ...companyDraft, logo: null })
                }
              >
                Use default logo
              </Button>
            )}
            <Button primary type="submit" icon={Save}>
              Apply company details
            </Button>
          </form>
          <section className="card pad stack">
            <h2>Preview mode</h2>
            <p>
              Try fictional examples in this tab. The app does not save employee
              data to the browser or a database. Refreshing resets your changes.
            </p>
            <Button icon={RotateCcw} onClick={reset}>
              Reset sample data
            </Button>
          </section>
          <Notice>
            Sample rules follow the workbook. ESI is off. Check wage rates, PF
            treatment, coverage and tax settings before using real payroll.
          </Notice>
        </div>
      </div>
    </>
  );
}
