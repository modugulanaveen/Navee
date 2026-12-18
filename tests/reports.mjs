import test from "node:test";
import assert from "node:assert/strict";
import JSZip from "jszip";
import { people, forecast, seedData } from "../src/data.mjs";
import { reportRows } from "../src/output.mjs";
import { createWorkbook } from "../src/workbook.mjs";

const projections = people.map((e) => forecast(e, seedData, {}));
const rows = projections.map((p) => p.list.find((r) => r.m === "2026-12"));
const locks = { "2026-12": { rows } };

test("All six Excel report layouts have the correct columns and totals", () => {
  const expectedColumns = [16, 10, 10, 9, 9, 6];
  for (let i = 0; i < expectedColumns.length; i++) {
    const report = reportRows(i, rows, locks, projections);
    assert.equal(report.columns.length, expectedColumns[i]);
    assert.equal(report.rows.length, i === 2 ? 5 : 4);
    for (const line of report.rows) assert.equal(line.length, report.columns.length);
    if ([0, 1, 5].includes(i))
      assert.equal(report.rows.reduce((t, line) => t + line.at(-1), 0), 259917);
  }
});

test("Excel keeps leading zeros and text, freezes headers and filters all rows", async () => {
  const file = await createWorkbook("Sample", "2026-12",
    ["Account", "Name", "Pay"], [["00102", "=Example & <name>", 18250]]);
  const zip = await JSZip.loadAsync(await file.arrayBuffer());
  const sheet = await zip.file("xl/worksheets/sheet1.xml").async("string");
  assert.match(sheet, /state="frozen"/);
  assert.match(sheet, /autoFilter ref="A2:C3"/);
  assert.match(sheet, /00102/);
  assert.match(sheet, /=Example &amp; &lt;name&gt;/);
  assert.doesNotMatch(sheet, /<f>/);
  assert.match(sheet, /<v>18250<\/v>/);
});
