import { useRef, useState } from 'react';

export default function FileUpload({ onFileLoaded }) {
  const inputRef = useRef(null);
  const [dragging, setDragging] = useState(false);
  const [error, setError] = useState('');

  const handleFile = (file) => {
    if (!file) return;
    const ext = file.name.split('.').pop().toLowerCase();
    if (!['xlsx', 'xls', 'csv'].includes(ext)) {
      setError('Please upload an Excel file (.xlsx, .xls) or CSV file.');
      return;
    }
    setError('');
    onFileLoaded(file);
  };

  const onInputChange = (e) => handleFile(e.target.files[0]);

  const onDrop = (e) => {
    e.preventDefault();
    setDragging(false);
    handleFile(e.dataTransfer.files[0]);
  };

  return (
    <div className="upload-wrapper">
      <div
        className={`drop-zone ${dragging ? 'drag-over' : ''}`}
        onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
        onDragLeave={() => setDragging(false)}
        onDrop={onDrop}
        onClick={() => inputRef.current.click()}
        role="button"
        tabIndex={0}
        onKeyDown={(e) => e.key === 'Enter' && inputRef.current.click()}
      >
        <div className="drop-icon">
          <svg viewBox="0 0 64 64" fill="none" xmlns="http://www.w3.org/2000/svg">
            <rect width="64" height="64" rx="12" fill="#E8F5E9"/>
            <path d="M32 14v24M22 28l10-14 10 14" stroke="#2E7D32" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"/>
            <path d="M16 46h32" stroke="#2E7D32" strokeWidth="3" strokeLinecap="round"/>
          </svg>
        </div>
        <p className="drop-title">Drop your Excel file here</p>
        <p className="drop-sub">or click to browse</p>
        <p className="drop-formats">Supports .xlsx, .xls, .csv</p>
        <input
          ref={inputRef}
          type="file"
          accept=".xlsx,.xls,.csv"
          onChange={onInputChange}
          style={{ display: 'none' }}
        />
      </div>
      {error && <p className="upload-error">{error}</p>}

      <div className="format-hint">
        <h4>Expected Excel format</h4>
        <div className="format-examples">
          <div className="format-example">
            <p className="fmt-label">Standard table (wide format)</p>
            <table className="fmt-table">
              <thead>
                <tr><th>Name</th><th>BP</th><th>Sugar</th><th>HR</th></tr>
              </thead>
              <tbody>
                <tr><td>John</td><td>120</td><td>85</td><td>72</td></tr>
                <tr><td>Jane</td><td>115</td><td>90</td><td>68</td></tr>
              </tbody>
            </table>
          </div>
          <div className="format-example">
            <p className="fmt-label">Stacked / block format</p>
            <table className="fmt-table">
              <tbody>
                <tr><td colSpan={2}><strong>John</strong></td></tr>
                <tr><td>Blood Pressure</td><td>120</td></tr>
                <tr><td>Blood Sugar</td><td>85</td></tr>
                <tr><td colSpan={2}><strong>Jane</strong></td></tr>
                <tr><td>Blood Pressure</td><td>115</td></tr>
                <tr><td>Blood Sugar</td><td>90</td></tr>
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
