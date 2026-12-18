// Each report has one worksheet. Reuse JSZip from the payslip downloads to
// package a small Excel workbook without any server or file-system access.
import JSZip from "jszip";

const mime = "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";
const spreadsheet = "http://schemas.openxmlformats.org/spreadsheetml/2006/main";
const office = "http://schemas.openxmlformats.org/officeDocument/2006/relationships";
const packages = "http://schemas.openxmlformats.org/package/2006";
const prolog = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>';

function escapeText(value) {
  return String(value ?? "")
    .replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\ufffe\uffff]/g, "")
    .replace(/_x([0-9a-f]{4})_/gi, "_x005F_x$1_")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

function column(n) {
  let result = "";
  for (; n > 0; n = Math.floor((n - 1) / 26))
    result = String.fromCharCode(65 + ((n - 1) % 26)) + result;
  return result;
}

function row(index, data, style = 0) {
  const cells = data.map((value, i) => {
    const attr = 'r="' + column(i + 1) + index + '" s="' + style + '"';
    if (Number.isFinite(value)) return '<c ' + attr + '><v>' + value + '</v></c>';
    // Keep identifiers and user-entered text literal, including leading zeros.
    return '<c ' + attr + ' t="inlineStr"><is><t xml:space="preserve">' +
      escapeText(value) + '</t></is></c>';
  });
  return '<row r="' + index + '"' + (style ? ' ht="29" customHeight="1"' : '') +
    '>' + cells.join("") + '</row>';
}

const styles = `<styleSheet xmlns="${spreadsheet}">
  <fonts count="3">
    <font><sz val="11"/><name val="Calibri"/></font>
    <font><b/><sz val="14"/><color rgb="FFFFFFFF"/><name val="Calibri"/></font>
    <font><b/><sz val="11"/><color rgb="FF124137"/><name val="Calibri"/></font>
  </fonts>
  <fills count="4">
    <fill><patternFill patternType="none"/></fill>
    <fill><patternFill patternType="gray125"/></fill>
    <fill><patternFill patternType="solid"><fgColor rgb="FF064B42"/></patternFill></fill>
    <fill><patternFill patternType="solid"><fgColor rgb="FFDCF3EB"/></patternFill></fill>
  </fills>
  <borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders>
  <cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>
  <cellXfs count="3">
    <xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/>
    <xf numFmtId="0" fontId="1" fillId="2" borderId="0" xfId="0" applyFont="1" applyFill="1" applyAlignment="1">
      <alignment horizontal="left" vertical="center" indent="1"/>
    </xf>
    <xf numFmtId="0" fontId="2" fillId="3" borderId="0" xfId="0" applyFont="1" applyFill="1" applyAlignment="1">
      <alignment horizontal="left" vertical="center" indent="1"/>
    </xf>
  </cellXfs>
  <cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles>
</styleSheet>`;

export async function createWorkbook(title, period, columns, rows) {
  const zip = new JSZip();
  const file = (path, content) => zip.file(path, prolog + content, { createFolders: false });
  const last = column(columns.length);
  const banner = "VetanDesk   /   " + title + "   /   " + period + "   /   SAMPLE ONLY";
  const widths = columns.map((name, i) => {
    let width = Math.max(16, name.length + 6);
    for (const values of rows) width = Math.max(width, String(values[i] ?? "").length + 3);
    return `<col min="${i + 1}" max="${i + 1}" width="${Math.min(255, width)}" customWidth="1"/>`;
  });

  file("[Content_Types].xml", `<Types xmlns="${packages}/content-types">
    <Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>
    <Default Extension="xml" ContentType="application/xml"/>
    <Override PartName="/xl/workbook.xml" ContentType="${mime}.main+xml"/>
    <Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>
    <Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>
  </Types>`);
  file("_rels/.rels", `<Relationships xmlns="${packages}/relationships">
    <Relationship Id="rId1" Type="${office}/officeDocument" Target="xl/workbook.xml"/>
  </Relationships>`);
  file("xl/workbook.xml", `<workbook xmlns="${spreadsheet}" xmlns:r="${office}">
    <sheets><sheet name="${escapeText(title)}" sheetId="1" r:id="rId1"/></sheets>
  </workbook>`);
  file("xl/_rels/workbook.xml.rels", `<Relationships xmlns="${packages}/relationships">
    <Relationship Id="rId1" Type="${office}/worksheet" Target="worksheets/sheet1.xml"/>
    <Relationship Id="rId2" Type="${office}/styles" Target="styles.xml"/>
  </Relationships>`);
  file("xl/styles.xml", styles);
  file("xl/worksheets/sheet1.xml", `<worksheet xmlns="${spreadsheet}">
    <dimension ref="A1:${last}${rows.length + 2}"/>
    <sheetViews><sheetView workbookViewId="0">
      <pane ySplit="2" topLeftCell="A3" activePane="bottomLeft" state="frozen"/>
      <selection pane="bottomLeft" activeCell="A3" sqref="A3"/>
    </sheetView></sheetViews>
    <cols>${widths.join("")}</cols>
    <sheetData>
      ${row(1, [banner], 1)}
      ${row(2, columns, 2)}
      ${rows.map((data, i) => row(i + 3, data)).join("")}
    </sheetData>
    <autoFilter ref="A2:${last}${rows.length + 2}"/>
    <mergeCells count="1"><mergeCell ref="A1:${last}1"/></mergeCells>
  </worksheet>`);
  return zip.generateAsync({ type: "blob", compression: "DEFLATE", mimeType: mime });
}
