import CorrelationMatrix from './CorrelationMatrix';
import { buildPerPatientMatrices, mean } from '../utils/statistics';
import { useMemo } from 'react';

export default function PerPatientMatrix({ parsedData, selectedPatients, selectedVitals }) {
  const perPatient = useMemo(() => {
    if (!parsedData || selectedPatients.length === 0 || selectedVitals.length < 2) return null;
    return buildPerPatientMatrices(parsedData, selectedPatients, selectedVitals);
  }, [parsedData, selectedPatients, selectedVitals]);

  if (selectedVitals.length < 2) {
    return <div className="matrix-empty"><p>Select at least 2 vitals to see per-patient correlations.</p></div>;
  }
  if (selectedPatients.length === 0) {
    return <div className="matrix-empty"><p>Select at least 1 patient.</p></div>;
  }

  const { data } = parsedData;

  return (
    <div className="per-patient-grid">
      {selectedPatients.map((patient) => {
        const patientResult = perPatient?.[patient];
        const matrix = patientResult?.matrix ?? null;

        // Compute how many readings this patient has per vital
        const readingCounts = selectedVitals.map((v) => ({
          vital: v,
          n: data[patient]?.[v]?.length ?? 0,
          mean: mean(data[patient]?.[v] || []),
        }));
        const maxReadings = Math.max(...readingCounts.map((r) => r.n));
        const hasEnoughData = maxReadings >= 2;

        return (
          <div key={patient} className="per-patient-card">
            <div className="per-patient-card-header">
              <div className="patient-avatar">{patient[0]?.toUpperCase()}</div>
              <div>
                <h4 className="per-patient-name">{patient}</h4>
                <div className="per-patient-stats">
                  {readingCounts.map(({ vital, n, mean: m }) => (
                    <span key={vital} className="reading-stat">
                      {vital}: {n} reading{n !== 1 ? 's' : ''}{!isNaN(m) ? ` (avg ${m.toFixed(1)})` : ''}
                    </span>
                  ))}
                </div>
              </div>
            </div>

            {!hasEnoughData ? (
              <div className="insufficient-data">
                <p>Not enough readings to compute correlations. This patient needs ≥2 readings per vital.</p>
              </div>
            ) : (
              <CorrelationMatrix
                matrix={matrix}
                vitals={selectedVitals}
                selectedPatients={[patient]}
                compact
              />
            )}
          </div>
        );
      })}
    </div>
  );
}
