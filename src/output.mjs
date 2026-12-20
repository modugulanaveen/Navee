import {
  money,
  amount,
  label,
  dt,
  payDate,
  earnings,
  deductions,
  sum,
  totals,
  defaultCompany,
} from "./data.mjs";
import { words } from "./words.mjs";
export function save(blob, name) {
  const url = URL.createObjectURL(blob),
    a = document.createElement("a");
  a.href = url;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 15000);
}
export function reportRows(kind, list, locks, forecast) {
  let h = [],
    lines = [];
  const key = (r) => [
    r.m,
    r.e.id,
    r.e.name,
    locks[r.m]?.paid ? "Paid" : locks[r.m] ? "Locked" : "Draft",
  ];
  const start = ["Month", "Employee ID", "Name", "Status"];
  const groups = Array.from(new Set(list.map((r) => r.e.key))).map((k) =>
    list.filter((r) => r.e.key === k),
  );
  if (kind === 0) {
    h = [
      ...start,
      "Paid days",
      "LOP",
      "Annual CTC",
      "Regular gross",
      "Extra earnings",
      "Gross",
      "PF",
      "PT",
      "TDS",
      "Other deductions",
      "Reimbursements",
      "Net pay",
    ];
    lines = list.map((r) => [
      ...key(r),
      r.paid,
      r.lop,
      r.ctc,
      r.base,
      r.gross - r.base,
      r.gross,
      r.pf,
      r.pt,
      r.tds,
      r.other,
      r.reimb,
      r.net,
    ]);
  }
  if (kind === 1) {
    h = [
      "Employee ID",
      "Name",
      "Months",
      "Gross",
      "PF",
      "PT",
      "TDS",
      "Other",
      "Reimbursements",
      "Net pay",
    ];
    lines = groups.map((g) => {
      const t = totals(g);
      return [
        g[0].e.id,
        g[0].e.name,
        g.length,
        t.gross,
        t.pf,
        t.pt,
        t.tds,
        t.other,
        t.reimb,
        t.net,
      ];
    });
  }
  if (kind === 2) {
    h = [
      ...start,
      "Type",
      "Description",
      "Hours",
      "Rate",
      "Amount",
      "Prior period",
    ];
    lines = list.flatMap((r) =>
      r.items.map((item) => [
        ...key(r),
        item.type,
        item.name,
        item.hours ?? "",
        item.rate ?? "",
        item.value,
        item.origin || "",
      ]),
    );
  }
  if (kind === 3) {
    h = [...start, "PF number", "UAN", "Employee PF", "Employer PF", "PT"];
    lines = list.map((r) => [...key(r), r.e.member, r.e.uan, r.pf, r.pf, r.pt]);
  }
  if (kind === 4) {
    h = [
      "Employee ID",
      "Name",
      "Previous salary",
      "Prior TDS",
      "Selected TDS",
      "FY projection",
      "FY employer TDS due",
      "All locked TDS",
      "Remaining",
    ];
    lines = groups.map((g) => {
      const e = g.at(-1).e,
        f = forecast.find((v) => v.list.some((r) => r.e.key === e.key));
      return [
        e.id,
        e.name,
        e.prev,
        e.prior,
        totals(g).tds,
        f.projected,
        f.due,
        f.captured,
        f.remaining,
      ];
    });
  }
  if (kind === 5) {
    h = [...start, "Account number", "Net pay"];
    lines = list.map((r) => [...key(r), r.e.bank, r.net]);
  }
  return { columns: h, rows: lines };
}

export async function exportXlsx(kind, title, list, locks, forecast, period) {
  const { createWorkbook } = await import("./workbook.mjs");
  const { columns, rows } = reportRows(kind, list, locks, forecast);
  const blob = await createWorkbook(title, period, columns, rows);
  save(blob, "VetanDesk-" + title.replaceAll(" ", "-") + "-" + period + ".xlsx");
}

export function identity({ e, m }) {
  return [
    ["Employee name", e.name],
    ["Designation", e.role],
    ["Employee ID", e.id],
    ["Department", e.dept],
    ["Date of joining", dt(e.join)],
    ["Pay period", label(m)],
    ["Pay date", dt(payDate(m))],
  ];
}
export const privateDetails = ({ e }) => [
  ["Bank account number", e.bank],
  ["UAN", e.uan],
  ["PF number", e.member],
  ["PAN", e.pan],
];
const assets = {};
async function fetchAsset(name) {
  if (!assets[name]) {
    let res = await fetch("/" + name);
    if (!res.ok) throw Error("asset");
    let bin = new Uint8Array(await res.arrayBuffer()),
      text = "";
    for (let i = 0; i < bin.length; i += 8192)
      text += String.fromCharCode(...bin.subarray(i, i + 8192));
    assets[name] = btoa(text);
  }
  return assets[name];
}
export async function makePDF(row, company = defaultCompany) {
  const [{ jsPDF }, reg, bold] = await Promise.all([
    import("jspdf"),
    fetchAsset("NotoSans-Regular.ttf"),
    fetchAsset("NotoSans-Bold.ttf"),
  ]);
  const logo =
    company.logo ||
    "data:image/png;base64," + (await fetchAsset("CompanyLogo.png"));
  const pdf = new jsPDF({
    unit: "pt",
    format: "a4",
    compress: true,
    putOnlyUsedFonts: true,
  });
  for (const [style, data] of [
    ["normal", reg],
    ["bold", bold],
  ]) {
    const file = "NotoSans-" + style + ".ttf";
    pdf.addFileToVFS(file, data);
    pdf.addFont(file, "Noto", style);
  }
  const ink = "#172A3C",
    muted = "#46596B",
    green = "#00664D",
    line = "#D9E2E7",
    cardLine = "#C7D1D8",
    mint = "#DFF6ED";
  const text = (
    x,
    y,
    v,
    z = 10,
    strong = false,
    color = ink,
    width = 500,
    right = false,
    center = false,
  ) => {
    pdf.setFont("Noto", strong ? "bold" : "normal");
    pdf.setFontSize(z);
    pdf.setTextColor(color);
    const str = String(v || "—"),
      len = pdf.getTextWidth(str);
    if (len > width) pdf.setFontSize(Math.max(6, (z * width) / len));
    pdf.text(
      pdf.getTextWidth(str) > width
        ? pdf.splitTextToSize(str, width - 10)[0] + "…"
        : str,
      x,
      y,
      { align: center ? "center" : right ? "right" : "left" },
    );
  };
  const rule = (x, y, x2, y2 = y) => {
    pdf.setDrawColor(line);
    pdf.line(x, y, x2, y2);
  };
  const box = (x, y, w, h, c) => {
    pdf.setFillColor(c);
    pdf.roundedRect(x, y, w, h, 5, 5, "F");
  };
  const logoFormat = logo.startsWith("data:image/jpeg") ? "JPEG" : "PNG",
    logoSize = pdf.getImageProperties(logo),
    logoScale = Math.min(60 / logoSize.width, 22 / logoSize.height),
    logoWidth = logoSize.width * logoScale,
    logoHeight = logoSize.height * logoScale;
  pdf.addImage(
    logo,
    logoFormat,
    32 + (60 - logoWidth) / 2,
    42 + (22 - logoHeight) / 2,
    logoWidth,
    logoHeight,
  );
  text(106, 47, company.name, 15, true, ink, 320);
  const addressLines = pdf.splitTextToSize(company.address, 320);
  addressLines.slice(0, 2).forEach((line, i) =>
    text(
      106,
      64 + i * 12,
      line + (i === 1 && addressLines.length > 2 ? "..." : ""),
      9,
      false,
      muted,
      320,
    ),
  );
  text(564, 48, "SAMPLE PAYSLIP", 8, true, muted, 125, true);
  text(564, 69, label(row.m), 12, true, ink, 125, true);
  rule(32, 97, 564);
  text(32, 123, "EMPLOYEE SUMMARY", 9, true, muted);
  identity(row).forEach(([k, v], i) => {
    text(32, 149 + 21 * i, k, 10, false, muted);
    text(151, 149 + 21 * i, v, 10.5, i === 0, ink, 196);
  });
  box(366, 129, 197, 72, mint);
  text(384, 156, "Total net pay", 10, true, green);
  text(384, 181, amount(row.net), 19, true, ink, 162);
  [
    ["Paid days", row.paid + " of " + row.days],
    ["Loss of pay days", String(row.lop)],
  ].forEach(([k, v], i) => {
    text(380, 225 + i * 25, k, 10, false, muted);
    text(548, 225 + i * 25, v, 10, true, ink, 60, true);
  });
  rule(32, 289, 564);
  privateDetails(row).forEach(([k, v], i) => {
    const x = i % 2 ? 366 : 32,
      y = i < 2 ? 310 : 332;
    text(x, y, k, 9.7, false, muted);
    text(x + (i % 2 ? 50 : 119), y, v, 9.7, true, ink, i % 2 ? 144 : 203);
  });
  const b = earnings(row),
    d = deductions(row);
  const display = (arr) =>
    arr.length <= 9
      ? arr
      : [
          ...arr.slice(0, 8),
          [
            "Other items (" + (arr.length - 8) + ")",
            sum(arr.slice(8), (x) => x[1]),
          ],
        ];
  const n = Math.max(display(b).length, display(d).length, 4),
    step = Math.min(31, 195 / n),
    bottom = 387 + n * step + 10;
  pdf.setFillColor("#F5F6F8");
  pdf.roundedRect(33, bottom + 1, 530, 34, 5, 5, "F");
  [b, d].forEach((arr, j) => {
    let x = 43 + j * 266;
    text(x, 372, j ? "DEDUCTIONS" : "EARNINGS", 10, true);
    text(x + 244, 372, "AMOUNT", 10, true, ink, 90, true);
    pdf.setDrawColor(line);
    pdf.setLineWidth(0.75);
    pdf.setLineDashPattern([1.5, 2], 0);
    pdf.line(x, 383, x + 250, 383);
    pdf.setLineDashPattern([], 0);
    display(arr).forEach(([k, v], i) => {
      text(x, 386 + step * (i + 0.7), k, 10, false, muted, 147);
      text(x + 244, 386 + step * (i + 0.7), amount(v), 10, true, ink, 93, true);
    });
  });
  text(43, bottom + 23, "Gross earnings + reimbursements", 10, true, ink, 180);
  text(287, bottom + 23, amount(row.gross + row.reimb), 10, true, ink, 100, true);
  text(309, bottom + 23, "Total deductions", 10, true, ink, 147);
  text(553, bottom + 23, amount(row.deductions), 10, true, ink, 100, true);
  pdf.setDrawColor(line);
  pdf.setLineWidth(0.8);
  pdf.roundedRect(32, 352, 532, bottom + 36 - 352, 8, 8, "S");
  const netY = bottom + 56;
  pdf.setFillColor("#FFFFFF");
  pdf.roundedRect(32, netY, 532, 54, 8, 8, "F");
  pdf.setFillColor("#F0F7F3");
  pdf.rect(484, netY + 1, 79, 52, "F");
  pdf.setDrawColor(cardLine);
  pdf.setLineWidth(1.1);
  pdf.roundedRect(32, netY, 532, 54, 8, 8, "S");
  text(45, netY + 21, "TOTAL NET PAYABLE", 11, true, ink);
  text(
    45,
    netY + 40,
    "Gross earnings - total deductions" +
      (row.reimb ? " + reimbursements" : ""),
    9.4,
    false,
    muted,
  );
  text(550, netY + 33, amount(row.net), 15, true, ink, 170, true);
  text(
    563,
    netY + 84,
    "Amount in words: Indian Rupees " + words(row.net) + " Only",
    9.6,
    false,
    muted,
    438,
    true,
  );
  rule(32, 769, 564);
  text(
    298,
    790,
    "-- This is a system-generated document. --",
    9,
    false,
    muted,
    532,
    false,
    true,
  );
  return pdf.output("blob");
}
