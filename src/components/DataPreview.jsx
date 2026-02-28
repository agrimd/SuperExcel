import { useState } from 'react';

/**
 * Shows a preview of the raw sheet data and lets the user confirm or reconfigure
 * which column is the patient name and which are vitals.
 */
export default function DataPreview({ sheetNames, sheets, parsedResult, onConfirm, onBack }) {
  const [activeSheet, setActiveSheet] = useState(sheetNames[0]);
  const [nameColIdx, setNameColIdx] = useState(null);
  const [vitalColIdxs, setVitalColIdxs] = useState(null);
  const [headerRowIdx, setHeaderRowIdx] = useState(null);
  const [mode, setMode] = useState('auto'); // 'auto' | 'manual'

  const rawRows = sheets[activeSheet] || [];
  const previewRows = rawRows.slice(0, 12);
  const maxCols = previewRows.reduce((m, r) => Math.max(m, r.length), 0);

  const handleUseAutoResult = () => {
    onConfirm({ parsedResult, sheet: activeSheet });
  };

  const handleManualConfirm = () => {
    if (nameColIdx === null || !vitalColIdxs || vitalColIdxs.length === 0 || headerRowIdx === null) {
      alert('Please select the header row, patient name column, and at least one vital column.');
      return;
    }
    onConfirm({ sheet: activeSheet, manual: { nameColIdx, vitalColIdxs, headerRowIdx } });
  };

  const toggleVitalCol = (idx) => {
    if (idx === nameColIdx) return;
    setVitalColIdxs((prev) => {
      if (!prev) return [idx];
      return prev.includes(idx) ? prev.filter((i) => i !== idx) : [...prev, idx];
    });
  };

  const autoDetectedOk = parsedResult && parsedResult.patients.length > 0 && parsedResult.vitals.length > 0;

  return (
    <div className="preview-wrapper">
      <div className="preview-header">
        <button className="btn-ghost" onClick={onBack}>&#8592; Back</button>
        <h2>Data Preview</h2>
        {sheetNames.length > 1 && (
          <div className="sheet-tabs">
            {sheetNames.map((s) => (
              <button
                key={s}
                className={`sheet-tab ${activeSheet === s ? 'active' : ''}`}
                onClick={() => setActiveSheet(s)}
              >
                {s}
              </button>
            ))}
          </div>
        )}
      </div>

      <div className="preview-table-wrap">
        <table className="preview-table">
          <tbody>
            {previewRows.map((row, ri) => (
              <tr key={ri} className={mode === 'manual' && ri === headerRowIdx ? 'header-row-selected' : ''}>
                {Array.from({ length: maxCols }).map((_, ci) => (
                  <td
                    key={ci}
                    className={
                      mode === 'manual'
                        ? ci === nameColIdx
                          ? 'col-name'
                          : vitalColIdxs?.includes(ci)
                          ? 'col-vital'
                          : ''
                        : ''
                    }
                  >
                    {String(row[ci] ?? '')}
                  </td>
                ))}
              </tr>
            ))}
            {rawRows.length > 12 && (
              <tr>
                <td colSpan={maxCols} className="more-rows">
                  ... {rawRows.length - 12} more rows
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      <div className="parse-mode-toggle">
        <button
          className={`mode-btn ${mode === 'auto' ? 'active' : ''}`}
          onClick={() => setMode('auto')}
        >
          Auto-detected layout
        </button>
        <button
          className={`mode-btn ${mode === 'manual' ? 'active' : ''}`}
          onClick={() => setMode('manual')}
        >
          Configure manually
        </button>
      </div>

      {mode === 'auto' && (
        <div className="auto-result">
          {autoDetectedOk ? (
            <>
              <div className="auto-stats">
                <span className="stat-chip"><strong>{parsedResult.patients.length}</strong> patients detected</span>
                <span className="stat-chip"><strong>{parsedResult.vitals.length}</strong> vitals detected</span>
                <span className="stat-chip format-chip">{parsedResult.format === 'wide' ? 'Wide / table format' : 'Stacked / block format'}</span>
              </div>
              <div className="detected-info">
                <p><strong>Patients:</strong> {parsedResult.patients.slice(0, 8).join(', ')}{parsedResult.patients.length > 8 ? ` +${parsedResult.patients.length - 8} more` : ''}</p>
                <p><strong>Vitals:</strong> {parsedResult.vitals.join(', ')}</p>
              </div>
              <button className="btn-primary" onClick={handleUseAutoResult}>
                Use this layout &amp; continue
              </button>
            </>
          ) : (
            <p className="warn-text">
              Could not auto-detect a valid layout. Please use the manual configuration tab.
            </p>
          )}
        </div>
      )}

      {mode === 'manual' && (
        <div className="manual-config">
          <p className="config-instructions">
            Click on a row to set as the <strong>header row</strong>, then click column headers to assign roles.
          </p>

          <div className="manual-table-wrap">
            <table className="preview-table manual-table">
              <tbody>
                {previewRows.map((row, ri) => (
                  <tr
                    key={ri}
                    className={ri === headerRowIdx ? 'header-row-selected' : ''}
                    onClick={() => setHeaderRowIdx(ri)}
                  >
                    <td className="row-num-cell" onClick={(e) => { e.stopPropagation(); setHeaderRowIdx(ri); }}>
                      {ri === headerRowIdx ? '✓' : ri + 1}
                    </td>
                    {Array.from({ length: maxCols }).map((_, ci) => (
                      <td
                        key={ci}
                        className={
                          ci === nameColIdx ? 'col-name' : vitalColIdxs?.includes(ci) ? 'col-vital' : ''
                        }
                        onClick={(e) => {
                          e.stopPropagation();
                          if (ri !== headerRowIdx) return;
                          if (ci === nameColIdx) {
                            setNameColIdx(null);
                          } else if (vitalColIdxs?.includes(ci)) {
                            toggleVitalCol(ci);
                          } else if (nameColIdx === null) {
                            setNameColIdx(ci);
                          } else {
                            toggleVitalCol(ci);
                          }
                        }}
                      >
                        {String(row[ci] ?? '')}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="legend">
            <span className="legend-item name-legend">Patient name column</span>
            <span className="legend-item vital-legend">Vital column</span>
          </div>
          <p className="config-note">
            First, click a row number to set it as the header row. Then click cells in that row: first click sets the <em>patient name</em> column, subsequent clicks toggle <em>vital</em> columns.
          </p>

          <button className="btn-primary" onClick={handleManualConfirm}>
            Use this configuration
          </button>
        </div>
      )}
    </div>
  );
}
