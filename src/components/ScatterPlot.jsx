import {
  ScatterChart,
  Scatter,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  ReferenceLine,
  Label,
} from 'recharts';
import { getScatterData, linearRegression, pearsonCorrelation, interpretCorrelation, mean } from '../utils/statistics';

const PATIENT_COLORS = [
  '#2196F3', '#E91E63', '#FF9800', '#9C27B0', '#00BCD4',
  '#F44336', '#4CAF50', '#FF5722', '#3F51B5', '#009688',
  '#FFC107', '#795548', '#607D8B', '#8BC34A', '#CDDC39',
];

const CustomTooltip = ({ active, payload }) => {
  if (active && payload && payload.length) {
    const d = payload[0]?.payload;
    if (!d) return null;
    return (
      <div className="scatter-tooltip">
        <p className="tt-patient">{d.patient}</p>
        <p>{payload[0]?.name}: <strong>{d.x}</strong></p>
        <p>{payload[1]?.name || 'Y'}: <strong>{d.y}</strong></p>
      </div>
    );
  }
  return null;
};

function RegressionLine({ data, xKey, yKey, color, xDomain }) {
  if (!data || data.length < 2) return null;
  const reg = linearRegression(data.map((d) => d.x), data.map((d) => d.y));
  if (!reg) return null;
  const { m, b } = reg;
  const [x1, x2] = xDomain;
  const pts = [
    { x: x1, y: m * x1 + b },
    { x: x2, y: m * x2 + b },
  ];
  return null; // Recharts doesn't support raw SVG lines easily; handled in parent
}

export default function ScatterPlotGrid({ parsedData, selectedPatients, selectedVitals, matrix }) {
  if (selectedVitals.length < 2 || selectedPatients.length < 2) {
    return (
      <div className="scatter-empty">
        <p>Select at least 2 vitals and 2 patients to view scatter plots.</p>
      </div>
    );
  }

  // Build pairs (upper triangle)
  const pairs = [];
  for (let i = 0; i < selectedVitals.length; i++) {
    for (let j = i + 1; j < selectedVitals.length; j++) {
      pairs.push([selectedVitals[i], selectedVitals[j]]);
    }
  }

  const patientColorMap = {};
  selectedPatients.forEach((p, i) => {
    patientColorMap[p] = PATIENT_COLORS[i % PATIENT_COLORS.length];
  });

  return (
    <div className="scatter-grid">
      {pairs.map(([vX, vY]) => {
        const points = getScatterData(parsedData, selectedPatients, vX, vY);
        const r = matrix?.[vX]?.[vY]?.r ?? NaN;
        const interp = interpretCorrelation(r);
        const reg = linearRegression(points.map((p) => p.x), points.map((p) => p.y));

        // Group points by patient for separate scatter series
        const byPatient = {};
        points.forEach((pt) => {
          if (!byPatient[pt.patient]) byPatient[pt.patient] = [];
          byPatient[pt.patient].push(pt);
        });

        // Compute x/y domain with padding
        const xs = points.map((p) => p.x);
        const ys = points.map((p) => p.y);
        const xMin = xs.length ? Math.min(...xs) : 0;
        const xMax = xs.length ? Math.max(...xs) : 1;
        const yMin = ys.length ? Math.min(...ys) : 0;
        const yMax = ys.length ? Math.max(...ys) : 1;
        const xPad = (xMax - xMin) * 0.1 || 1;
        const yPad = (yMax - yMin) * 0.1 || 1;
        const xDomain = [xMin - xPad, xMax + xPad];
        const yDomain = [yMin - yPad, yMax + yPad];

        // Build regression line points
        let regPoints = [];
        if (reg) {
          const { m, b } = reg;
          regPoints = [
            { x: xDomain[0], y: m * xDomain[0] + b },
            { x: xDomain[1], y: m * xDomain[1] + b },
          ];
        }

        return (
          <div key={`${vX}-${vY}`} className="scatter-card">
            <div className="scatter-card-header">
              <h4>{vX} vs {vY}</h4>
              {!isNaN(r) && (
                <span
                  className={`r-badge ${Math.abs(r) >= 0.5 ? 'strong' : Math.abs(r) >= 0.3 ? 'moderate' : 'weak'} ${r < 0 ? 'neg' : 'pos'}`}
                >
                  r = {r.toFixed(3)} &nbsp; {interp.label}
                </span>
              )}
            </div>

            <ResponsiveContainer width="100%" height={260}>
              <ScatterChart margin={{ top: 10, right: 20, bottom: 30, left: 20 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#eee" />
                <XAxis
                  type="number"
                  dataKey="x"
                  domain={xDomain}
                  tickCount={5}
                  tick={{ fontSize: 11 }}
                >
                  <Label value={vX} position="insideBottom" offset={-15} fontSize={12} fill="#555" />
                </XAxis>
                <YAxis
                  type="number"
                  dataKey="y"
                  domain={yDomain}
                  tickCount={5}
                  tick={{ fontSize: 11 }}
                >
                  <Label value={vY} angle={-90} position="insideLeft" offset={10} fontSize={12} fill="#555" />
                </YAxis>
                <Tooltip content={<CustomTooltip />} />

                {/* Regression line as a special scatter with line */}
                {regPoints.length === 2 && (
                  <Scatter
                    name="Trend"
                    data={regPoints}
                    fill="none"
                    line={{ stroke: '#E53935', strokeWidth: 2, strokeDasharray: '5 4' }}
                    shape={() => null}
                    legendType="none"
                  />
                )}

                {/* One Scatter series per patient */}
                {Object.entries(byPatient).map(([patient, pts]) => (
                  <Scatter
                    key={patient}
                    name={patient}
                    data={pts}
                    fill={patientColorMap[patient]}
                    opacity={0.85}
                  />
                ))}
              </ScatterChart>
            </ResponsiveContainer>

            {/* Patient color legend */}
            <div className="scatter-legend">
              {Object.entries(byPatient).map(([patient]) => (
                <span key={patient} className="legend-dot-item">
                  <span className="legend-dot" style={{ backgroundColor: patientColorMap[patient] }} />
                  {patient}
                </span>
              ))}
            </div>
          </div>
        );
      })}
    </div>
  );
}
