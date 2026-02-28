import { useState, useMemo } from 'react';
import FileUpload from './components/FileUpload';
import DataPreview from './components/DataPreview';
import PatientVitalSelector from './components/PatientVitalSelector';
import CorrelationMatrix from './components/CorrelationMatrix';
import PerPatientMatrix from './components/PerPatientMatrix';
import ScatterPlotGrid from './components/ScatterPlot';
import { parseExcelFile, detectAndParseFormat, parseWithConfig } from './utils/excelParser';
import { buildCorrelationMatrix } from './utils/statistics';
import './App.css';

const STEPS = ['upload', 'preview', 'analyze'];

export default function App() {
  const [step, setStep] = useState('upload');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const [sheetNames, setSheetNames] = useState([]);
  const [sheets, setSheets] = useState({});
  const [autoParseResult, setAutoParseResult] = useState(null);

  const [parsedData, setParsedData] = useState(null);

  const [selectedPatients, setSelectedPatients] = useState([]);
  const [selectedVitals, setSelectedVitals] = useState([]);

  const [analysisTab, setAnalysisTab] = useState('matrix');

  const handleFileLoaded = async (file) => {
    setLoading(true);
    setError('');
    try {
      const { sheetNames: names, sheets: rawSheets } = await parseExcelFile(file);
      setSheetNames(names);
      setSheets(rawSheets);
      const firstSheet = rawSheets[names[0]];
      const auto = detectAndParseFormat(firstSheet);
      setAutoParseResult(auto);
      setStep('preview');
    } catch (err) {
      setError('Failed to parse file: ' + err.message);
    } finally {
      setLoading(false);
    }
  };

  const handlePreviewConfirm = ({ parsedResult, sheet, manual }) => {
    let result;
    if (manual) {
      const rawRows = sheets[sheet] || [];
      result = parseWithConfig(rawRows, manual.nameColIdx, manual.vitalColIdxs, manual.headerRowIdx);
    } else {
      result = parsedResult;
    }

    if (!result || result.patients.length === 0) {
      setError('No patient data found. Please check your configuration.');
      return;
    }

    setParsedData(result);
    setSelectedPatients([...result.patients]);
    setSelectedVitals([...result.vitals]);
    setStep('analyze');
  };

  const correlationResult = useMemo(() => {
    if (!parsedData || selectedPatients.length < 2 || selectedVitals.length < 2) return null;
    return buildCorrelationMatrix(parsedData, selectedPatients, selectedVitals, 'across-patients');
  }, [parsedData, selectedPatients, selectedVitals]);

  const matrix = correlationResult?.matrix ?? null;

  const handleReset = () => {
    setStep('upload');
    setSheetNames([]);
    setSheets({});
    setAutoParseResult(null);
    setParsedData(null);
    setSelectedPatients([]);
    setSelectedVitals([]);
    setError('');
  };

  return (
    <div className="app">
      <header className="app-header">
        <div className="header-left">
          <div className="logo">
            <svg viewBox="0 0 36 36" fill="none" xmlns="http://www.w3.org/2000/svg">
              <rect width="36" height="36" rx="8" fill="#2E7D32"/>
              <path d="M10 18h4l3-6 4 12 3-6h6" stroke="white" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"/>
            </svg>
            <span>VitalCorr</span>
          </div>
          <span className="header-tagline">Patient Vitals Correlation Analyzer</span>
        </div>
        <div className="header-right">
          {step !== 'upload' && (
            <button className="btn-ghost-sm" onClick={handleReset}>
              &#8593; Upload new file
            </button>
          )}
        </div>
      </header>

      <div className="step-bar">
        {[
          { key: 'upload', label: 'Upload' },
          { key: 'preview', label: 'Preview & Configure' },
          { key: 'analyze', label: 'Analyze' },
        ].map(({ key, label }, idx) => {
          const stepIdx = STEPS.indexOf(step);
          const thisIdx = STEPS.indexOf(key);
          const isDone = thisIdx < stepIdx;
          const isActive = key === step;
          return (
            <div key={key} className={`step-item ${isActive ? 'active' : ''} ${isDone ? 'done' : ''}`}>
              <div className="step-circle">{isDone ? '✓' : idx + 1}</div>
              <span>{label}</span>
              {idx < 2 && <div className={`step-line ${isDone ? 'done' : ''}`} />}
            </div>
          );
        })}
      </div>

      <main className="app-main">
        {error && (
          <div className="error-banner">
            <span>⚠ {error}</span>
            <button onClick={() => setError('')}>✕</button>
          </div>
        )}

        {loading && (
          <div className="loading-overlay">
            <div className="spinner" />
            <p>Parsing your file...</p>
          </div>
        )}

        {step === 'upload' && <FileUpload onFileLoaded={handleFileLoaded} />}

        {step === 'preview' && (
          <DataPreview
            sheetNames={sheetNames}
            sheets={sheets}
            parsedResult={autoParseResult}
            onConfirm={handlePreviewConfirm}
            onBack={() => setStep('upload')}
          />
        )}

        {step === 'analyze' && parsedData && (
          <div className="analyze-layout">
            <aside className="analyze-sidebar">
              <h2 className="sidebar-title">Selection</h2>
              <PatientVitalSelector
                patients={parsedData.patients}
                vitals={parsedData.vitals}
                selectedPatients={selectedPatients}
                selectedVitals={selectedVitals}
                onPatientsChange={setSelectedPatients}
                onVitalsChange={setSelectedVitals}
              />
            </aside>

            <div className="analyze-content">
              <div className="analysis-tabs">
                <button
                  className={`tab-btn ${analysisTab === 'matrix' ? 'active' : ''}`}
                  onClick={() => setAnalysisTab('matrix')}
                >
                  Across Patients
                </button>
                <button
                  className={`tab-btn ${analysisTab === 'perpatient' ? 'active' : ''}`}
                  onClick={() => setAnalysisTab('perpatient')}
                >
                  Per Patient
                </button>
                <button
                  className={`tab-btn ${analysisTab === 'scatter' ? 'active' : ''}`}
                  onClick={() => setAnalysisTab('scatter')}
                >
                  Scatter Plots
                </button>
                <button
                  className={`tab-btn ${analysisTab === 'table' ? 'active' : ''}`}
                  onClick={() => setAnalysisTab('table')}
                >
                  Data Table
                </button>
              </div>

              <div className="tab-content">
                {analysisTab === 'matrix' && (
                  <div className="tab-pane">
                    <div className="pane-header">
                      <h3>Correlation Matrix — Across Patients</h3>
                      <p className="pane-desc">
                        Pearson r between selected vitals across {selectedPatients.length} patients.
                        Each patient contributes one mean value per vital. Shows whether vitals
                        tend to be high or low together <em>across the patient population</em>.
                      </p>
                    </div>
                    <CorrelationMatrix
                      matrix={matrix}
                      vitals={selectedVitals}
                      selectedPatients={selectedPatients}
                    />
                  </div>
                )}

                {analysisTab === 'perpatient' && (
                  <div className="tab-pane">
                    <div className="pane-header">
                      <h3>Correlation Matrix — Per Patient</h3>
                      <p className="pane-desc">
                        Pearson r computed from each individual patient's own readings over time.
                        Requires ≥2 readings per vital per patient. Shows how a patient's vitals
                        move together across their measurement history.
                      </p>
                    </div>
                    <PerPatientMatrix
                      parsedData={parsedData}
                      selectedPatients={selectedPatients}
                      selectedVitals={selectedVitals}
                    />
                  </div>
                )}

                {analysisTab === 'scatter' && (
                  <div className="tab-pane">
                    <div className="pane-header">
                      <h3>Scatter Plots</h3>
                      <p className="pane-desc">
                        One plot per pair of selected vitals. Dashed red line = linear trend.
                      </p>
                    </div>
                    <ScatterPlotGrid
                      parsedData={parsedData}
                      selectedPatients={selectedPatients}
                      selectedVitals={selectedVitals}
                      matrix={matrix}
                    />
                  </div>
                )}

                {analysisTab === 'table' && (
                  <div className="tab-pane">
                    <div className="pane-header">
                      <h3>Data Table</h3>
                      <p className="pane-desc">Mean values per patient per vital for the current selection.</p>
                    </div>
                    <DataTable
                      parsedData={parsedData}
                      selectedPatients={selectedPatients}
                      selectedVitals={selectedVitals}
                    />
                  </div>
                )}
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}

function DataTable({ parsedData, selectedPatients, selectedVitals }) {
  const { data } = parsedData;

  const getMean = (patient, vital) => {
    const vals = data[patient]?.[vital];
    if (!vals || vals.length === 0) return '—';
    const m = vals.reduce((s, v) => s + v, 0) / vals.length;
    return m.toFixed(2);
  };

  if (selectedPatients.length === 0 || selectedVitals.length === 0) {
    return <p className="empty-table">No patients or vitals selected.</p>;
  }

  return (
    <div className="data-table-wrap">
      <table className="data-table">
        <thead>
          <tr>
            <th>Patient</th>
            {selectedVitals.map((v) => <th key={v}>{v}</th>)}
          </tr>
        </thead>
        <tbody>
          {selectedPatients.map((p) => (
            <tr key={p}>
              <td className="patient-cell">{p}</td>
              {selectedVitals.map((v) => (
                <td key={v} className="value-cell">{getMean(p, v)}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
