import React, { useState } from "react";
import { Download, FileDown, ChevronRight, FileText } from "lucide-react";
import {
  useApp,
  Header,
  Button,
  Month,
  SearchBox,
  Person,
  matches,
  Empty,
  Notice,
  Who,
  Pair,
} from "./ui";
import { amount, label, money, earnings, deductions } from "./data.mjs";
import { identity, privateDetails, makePDF, save } from "./output.mjs";
import { words } from "./words.mjs";
export function Payslips() {
  const { month, rows, id, select, tell, company } = useApp();
  const [query, setQ] = useState(""),
    [busy, set] = useState(false);
  const r = rows.find((x) => x.e.key === (id ?? 2)) || rows[0],
    list = rows.filter((x) => matches(x.e, query));
  const fileName = (row) =>
    "Sample-" +
    row.e.id.replace(/[^a-zA-Z0-9_-]/g, "_") +
    "-" +
    month +
    "-v" +
    (row.version || 1) +
    ".pdf";
  async function download(all) {
    set(true);
    try {
      if (all) {
        const { default: Zip } = await import("jszip"),
          zip = new Zip();
        for (const row of rows)
          zip.file(
            row.e.key + "-" + fileName(row),
            await makePDF(row, company),
          );
        save(
          await zip.generateAsync({ type: "blob" }),
          "Sample-payslips-" + month + ".zip",
        );
      } else save(await makePDF(r, company), fileName(r));
      tell("Sample download ready");
    } catch {
      tell("Unable to create the sample file. Please try again.");
    } finally {
      set(false);
    }
  }
  return (
    <>
      <Header title="Payslips" subtitle="Review a sample before downloading.">
        <Month />
        <Button
          icon={Download}
          onClick={() => download(true)}
          disabled={busy || !rows.length || rows.some((r) => r.net < 0)}
        >
          Download all
        </Button>
      </Header>
      {r ? (
        <div className="slipgrid">
          <div className="card pad stack sliplist">
            <h2>Employees</h2>
            <SearchBox value={query} onChange={setQ} />
            <div className="picker">
              {list.map((x) => (
                <button
                  key={x.e.key}
                  className={r.e.key === x.e.key ? "active" : ""}
                  onClick={() => select(x.e.key)}
                >
                  <Person e={x.e} />
                  <ChevronRight size={16} />
                </button>
              ))}
              {!list.length && <Empty>No matches</Empty>}
            </div>
            <Who rows={rows} id={r.e.key} onChange={select} />
            <Button
              primary
              icon={FileDown}
              onClick={() => download(false)}
              disabled={busy || r.net < 0}
            >
              {busy ? "Preparing…" : "Download PDF"}
            </Button>
          </div>
          <section className="card slip">
            <div className="sliphead">
              <img
                src={company.logo || "/CompanyLogo.png"}
                alt={company.name + " logo"}
              />
              <div>
                <h2>{company.name}</h2>
                <small>{company.address}</small>
              </div>
              <div>
                <small>SAMPLE PAYSLIP</small>
                <strong>{label(month)}</strong>
              </div>
            </div>
            <div className="slipmeta">
              <div>
                {identity(r).map(([k, v]) => (
                  <Pair key={k} name={k} value={v} />
                ))}
              </div>
              <div className="netbox">
                <div>
                  <small>Total net pay</small>
                  <b>{amount(r.net)}</b>
                </div>
                <Pair name="Paid days" value={r.paid + " of " + r.days} />
                <Pair name="LOP days" value={String(r.lop)} />
              </div>
            </div>
            <div className="identity">
              {privateDetails(r).map(([k, v]) => (
                <Pair key={k} name={k} value={v || "—"} />
              ))}
            </div>
            <div className="income">
              {[earnings(r), deductions(r)].map((group, j) => (
                <div className="income-column" key={j}>
                  <h3>
                    {j ? "Deductions" : "Earnings"}
                    <span>Amount</span>
                  </h3>
                  <div>
                    {group.map(([k, v], i) => (
                      <Pair key={i} name={k} value={amount(v)} />
                    ))}
                  </div>
                </div>
              ))}
              <div className="income-totals">
                <Pair
                  hi
                  name="Gross earnings + reimbursements"
                  value={amount(r.gross + r.reimb)}
                />
                <Pair
                  hi
                  name="Total deductions"
                  value={amount(r.deductions)}
                />
              </div>
            </div>
            <div className="slip-total">
              <div>
                <strong>TOTAL NET PAYABLE</strong>
                <small>
                  Gross earnings − total deductions
                  {r.reimb ? " + reimbursements" : ""}
                </small>
              </div>
              <b>{amount(r.net)}</b>
            </div>
            <div className="inwords">
              <strong>Amount in words: </strong>
              {r.net >= 0
                ? "Indian Rupees " + words(r.net) + " Only"
                : "Review negative net pay before downloading."}
            </div>
            <div className="slip-footer">
              -- This is a system-generated document. --
            </div>
          </section>
        </div>
      ) : (
        <Empty />
      )}
    </>
  );
}
