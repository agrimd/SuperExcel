import { interpretCorrelation, formatPValue } from '../utils/statistics';

/**
 * Color maps r in [-1, 1] to a CSS color:
 *   -1 → red, 0 → white/light, +1 → green
 */
function rToColor(r) {
  if (isNaN(r)) return '#f5f5f5';
  const clamped = Math.max(-1, Math.min(1, r));
  if (clamped >= 0) {
    // white → green
    const t = clamped;
    const g = Math.round(46 + (200 - 46) * (1 - t));   // 200→46
    const rb = Math.round(125 + (237 - 125) * (1 - t)); // 237→125
    return `rgb(${Math.round(200 * (1 - t) + 46 * t)}, ${g}, ${Math.round(237 * (1 - t) + 125 * t)})`;
  } else {
    // white → red
    const t = -clamped;
    const r2 = Math.round(229 * t + 240 * (1 - t));
    const gb = Math.round(57 * t + 240 * (1 - t));
    return `rgb(${r2}, ${gb}, ${gb})`;
  }
}

function textColor(r) {
  if (isNaN(r)) return '#999';
  return Math.abs(r) > 0.5 ? '#fff' : '#333';
}

export default function CorrelationMatrix({ matrix, vitals, selectedPatients, compact = false }) {
  if (!matrix || vitals.length < 2) {
    return (
      <div className="matrix-empty">
        <p>Select at least 2 vitals and 2 patients to see the correlation matrix.</p>
      </div>
    );
  }

  return (
    <div className="matrix-wrapper">
      <div className="matrix-scroll">
        <table className="corr-table">
          <thead>
            <tr>
              <th className="corner-cell"></th>
              {vitals.map((v) => (
                <th key={v} className="col-header">
                  <span>{v}</span>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {vitals.map((vA) => (
              <tr key={vA}>
                <th className="row-header">{vA}</th>
                {vitals.map((vB) => {
                  const cell = matrix[vA]?.[vB];
                  const r = cell?.r ?? NaN;
                  const p = cell?.p ?? NaN;
                  const n = cell?.n ?? 0;
                  const isDiag = vA === vB;
                  const interp = interpretCorrelation(r);

                  return (
                    <td
                      key={vB}
                      className={`corr-cell ${isDiag ? 'diag-cell' : ''}`}
                      style={{
                        backgroundColor: isDiag ? '#e8f5e9' : rToColor(r),
                        color: isDiag ? '#2e7d32' : textColor(r),
                      }}
                      title={
                        isDiag
                          ? `${vA} vs ${vB} (same vital)`
                          : `r = ${isNaN(r) ? 'N/A' : r.toFixed(4)}\np = ${formatPValue(p)}\nn = ${n} readings\n${interp.label}`
                      }
                    >
                      {isDiag ? (
                        <span className="diag-label">1.00</span>
                      ) : isNaN(r) ? (
                        <span className="na-label">N/A</span>
                      ) : (
                        <div className="cell-content">
                          <span className="r-value">{r.toFixed(2)}</span>
                          {!isNaN(p) && (
                            <span className="p-value">{p < 0.05 ? '✓' : ''}</span>
                          )}
                        </div>
                      )}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="matrix-legend">
        <div className="legend-bar">
          <span className="legend-neg">-1 (Strong negative)</span>
          <div className="gradient-bar"></div>
          <span className="legend-pos">+1 (Strong positive)</span>
        </div>
        {!compact && (
          <>
            <p className="legend-note">✓ = statistically significant (p &lt; 0.05) &nbsp;|&nbsp; Hover cells for details</p>
            <p className="legend-note">Based on {selectedPatients.length} patients using mean values per vital</p>
          </>
        )}
      </div>

      {!compact && (
        <div className="matrix-summary">
          {vitals.map((vA, ai) =>
            vitals.slice(ai + 1).map((vB) => {
              const cell = matrix[vA]?.[vB];
              const r = cell?.r ?? NaN;
              if (isNaN(r)) return null;
              const interp = interpretCorrelation(r);
              if (Math.abs(r) < 0.3) return null;
              return (
                <div
                  key={`${vA}-${vB}`}
                  className={`insight-chip ${r > 0 ? 'positive' : 'negative'}`}
                >
                  <strong>{vA}</strong> &harr; <strong>{vB}</strong>: {interp.label} (r = {r.toFixed(2)})
                </div>
              );
            })
          )}
        </div>
      )}
    </div>
  );
}
