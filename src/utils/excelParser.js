import * as XLSX from 'xlsx';

/**
 * Parses an Excel file and returns raw sheet data.
 * Supports both .xlsx and .xls formats.
 */
export function parseExcelFile(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const data = new Uint8Array(e.target.result);
        const workbook = XLSX.read(data, { type: 'array' });
        const sheets = {};
        workbook.SheetNames.forEach((name) => {
          const ws = workbook.Sheets[name];
          // header:1 gives array-of-arrays
          sheets[name] = XLSX.utils.sheet_to_json(ws, { header: 1, defval: '' });
        });
        resolve({ sheetNames: workbook.SheetNames, sheets });
      } catch (err) {
        reject(err);
      }
    };
    reader.onerror = reject;
    reader.readAsArrayBuffer(file);
  });
}

/**
 * Converts raw sheet rows (array-of-arrays) to a structured dataset.
 *
 * Two supported formats:
 *
 * WIDE FORMAT (standard table):
 *   Row 0 = headers: [Name, Vital1, Vital2, ...]
 *   Row 1+ = data:   [PatientName, val1, val2, ...]
 *
 * STACKED FORMAT (patient block):
 *   PatientName (single cell row)
 *   VitalName   value   value ...
 *   VitalName   value   value ...
 *   (blank line)
 *   NextPatientName
 *   ...
 *
 * Returns { patients, vitals, data }
 *   patients: string[]
 *   vitals:   string[]
 *   data:     { [patient]: { [vital]: number[] } }
 */
export function detectAndParseFormat(rows) {
  if (!rows || rows.length === 0) return null;

  // Heuristic: if first non-empty row has >=3 non-empty cells it's likely wide format
  const firstDataRow = rows.find((r) => r.some((c) => c !== ''));
  if (!firstDataRow) return null;

  const nonEmpty = firstDataRow.filter((c) => String(c).trim() !== '');
  if (nonEmpty.length >= 3) {
    return parseWideFormat(rows);
  }
  return parseStackedFormat(rows);
}

function parseWideFormat(rows) {
  // First non-empty row = headers
  const headerRowIdx = rows.findIndex((r) => r.some((c) => c !== ''));
  if (headerRowIdx === -1) return null;

  const headers = rows[headerRowIdx].map((h) => String(h).trim());
  const nameCol = 0; // assume first column is patient name
  const vitalCols = headers
    .map((h, i) => ({ header: h, idx: i }))
    .filter(({ idx }) => idx !== nameCol && headers[idx] !== '');

  const vitals = vitalCols.map((v) => v.header);
  const patients = [];
  const dataMap = {};

  for (let r = headerRowIdx + 1; r < rows.length; r++) {
    const row = rows[r];
    const patientName = String(row[nameCol] || '').trim();
    if (!patientName) continue;

    if (!patients.includes(patientName)) patients.push(patientName);
    if (!dataMap[patientName]) dataMap[patientName] = {};

    vitalCols.forEach(({ header, idx }) => {
      const raw = row[idx];
      const val = parseFloat(String(raw).replace(/[^0-9.\-]/g, ''));
      if (!isNaN(val)) {
        if (!dataMap[patientName][header]) dataMap[patientName][header] = [];
        dataMap[patientName][header].push(val);
      }
    });
  }

  return { patients, vitals, data: dataMap, format: 'wide' };
}

function parseStackedFormat(rows) {
  const patients = [];
  const vitalsSet = new Set();
  const dataMap = {};
  let currentPatient = null;

  for (let r = 0; r < rows.length; r++) {
    const row = rows[r];
    const nonEmpty = row.filter((c) => String(c).trim() !== '');

    if (nonEmpty.length === 0) {
      // blank separator
      currentPatient = null;
      continue;
    }

    if (nonEmpty.length === 1) {
      // Patient name row
      currentPatient = String(nonEmpty[0]).trim();
      if (!patients.includes(currentPatient)) patients.push(currentPatient);
      if (!dataMap[currentPatient]) dataMap[currentPatient] = {};
      continue;
    }

    // Vital row
    if (currentPatient) {
      const vitalName = String(row[0]).trim();
      if (!vitalName) continue;
      vitalsSet.add(vitalName);

      const values = row
        .slice(1)
        .map((c) => parseFloat(String(c).replace(/[^0-9.\-]/g, '')))
        .filter((v) => !isNaN(v));

      if (!dataMap[currentPatient][vitalName]) dataMap[currentPatient][vitalName] = [];
      dataMap[currentPatient][vitalName].push(...values);
    }
  }

  return { patients, vitals: [...vitalsSet], data: dataMap, format: 'stacked' };
}

/**
 * Re-parses a raw sheet with explicit user column configuration.
 * nameColIdx: index of the patient name column
 * vitalColIdxs: array of column indices to treat as vitals
 * headerRowIdx: row index to read headers from
 */
export function parseWithConfig(rows, nameColIdx, vitalColIdxs, headerRowIdx) {
  if (!rows || rows.length === 0) return null;

  const headerRow = rows[headerRowIdx] || [];
  const vitals = vitalColIdxs.map((i) => String(headerRow[i] || `Column ${i + 1}`).trim());
  const patients = [];
  const dataMap = {};

  for (let r = headerRowIdx + 1; r < rows.length; r++) {
    const row = rows[r];
    const patientName = String(row[nameColIdx] || '').trim();
    if (!patientName) continue;

    if (!patients.includes(patientName)) patients.push(patientName);
    if (!dataMap[patientName]) dataMap[patientName] = {};

    vitalColIdxs.forEach((colIdx, vi) => {
      const vitalName = vitals[vi];
      const raw = row[colIdx];
      const val = parseFloat(String(raw).replace(/[^0-9.\-]/g, ''));
      if (!isNaN(val)) {
        if (!dataMap[patientName][vitalName]) dataMap[patientName][vitalName] = [];
        dataMap[patientName][vitalName].push(val);
      }
    });
  }

  return { patients, vitals, data: dataMap, format: 'wide' };
}
