export default function PatientVitalSelector({
  patients,
  vitals,
  selectedPatients,
  selectedVitals,
  onPatientsChange,
  onVitalsChange,
}) {
  const allPatientsSelected = selectedPatients.length === patients.length;
  const allVitalsSelected = selectedVitals.length === vitals.length;

  const togglePatient = (p) => {
    onPatientsChange(
      selectedPatients.includes(p)
        ? selectedPatients.filter((x) => x !== p)
        : [...selectedPatients, p]
    );
  };

  const toggleVital = (v) => {
    onVitalsChange(
      selectedVitals.includes(v)
        ? selectedVitals.filter((x) => x !== v)
        : [...selectedVitals, v]
    );
  };

  const toggleAllPatients = () => {
    onPatientsChange(allPatientsSelected ? [] : [...patients]);
  };

  const toggleAllVitals = () => {
    onVitalsChange(allVitalsSelected ? [] : [...vitals]);
  };

  return (
    <div className="selector-panel">
      <div className="selector-col">
        <div className="selector-header">
          <h3>Patients</h3>
          <button className="btn-link" onClick={toggleAllPatients}>
            {allPatientsSelected ? 'Deselect all' : 'Select all'}
          </button>
        </div>
        <div className="selector-list">
          {patients.map((p) => (
            <label key={p} className={`selector-item ${selectedPatients.includes(p) ? 'selected' : ''}`}>
              <input
                type="checkbox"
                checked={selectedPatients.includes(p)}
                onChange={() => togglePatient(p)}
              />
              <span className="patient-name">{p}</span>
            </label>
          ))}
        </div>
      </div>

      <div className="selector-col">
        <div className="selector-header">
          <h3>Vitals</h3>
          <button className="btn-link" onClick={toggleAllVitals}>
            {allVitalsSelected ? 'Deselect all' : 'Select all'}
          </button>
        </div>
        <div className="selector-list">
          {vitals.map((v) => (
            <label key={v} className={`selector-item ${selectedVitals.includes(v) ? 'selected' : ''}`}>
              <input
                type="checkbox"
                checked={selectedVitals.includes(v)}
                onChange={() => toggleVital(v)}
              />
              <span className="vital-name">{v}</span>
            </label>
          ))}
        </div>
      </div>

      <div className="selector-summary">
        <span className={`summary-pill ${selectedPatients.length === 0 ? 'empty' : ''}`}>
          {selectedPatients.length} / {patients.length} patients
        </span>
        <span className={`summary-pill ${selectedVitals.length === 0 ? 'empty' : ''}`}>
          {selectedVitals.length} / {vitals.length} vitals
        </span>
        {selectedVitals.length >= 2 && selectedPatients.length >= 2 && (
          <span className="summary-pill ok">Ready to analyze</span>
        )}
        {(selectedVitals.length < 2 || selectedPatients.length < 2) && (
          <span className="summary-pill warn">Select ≥2 patients &amp; ≥2 vitals to correlate</span>
        )}
      </div>
    </div>
  );
}
