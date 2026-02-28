/**
 * Computes the mean of an array of numbers.
 */
export function mean(arr) {
  if (!arr || arr.length === 0) return NaN;
  return arr.reduce((s, v) => s + v, 0) / arr.length;
}

/**
 * Computes the standard deviation (sample) of an array of numbers.
 */
export function stdDev(arr) {
  if (!arr || arr.length < 2) return NaN;
  const m = mean(arr);
  const variance = arr.reduce((s, v) => s + (v - m) ** 2, 0) / (arr.length - 1);
  return Math.sqrt(variance);
}

/**
 * Pearson correlation coefficient between two numeric arrays.
 * Returns NaN if either array has length < 2 or zero variance.
 */
export function pearsonCorrelation(xArr, yArr) {
  const n = Math.min(xArr.length, yArr.length);
  if (n < 2) return NaN;

  const xs = xArr.slice(0, n);
  const ys = yArr.slice(0, n);

  const mx = mean(xs);
  const my = mean(ys);

  let num = 0;
  let dx2 = 0;
  let dy2 = 0;

  for (let i = 0; i < n; i++) {
    const dx = xs[i] - mx;
    const dy = ys[i] - my;
    num += dx * dy;
    dx2 += dx * dx;
    dy2 += dy * dy;
  }

  const denom = Math.sqrt(dx2 * dy2);
  if (denom === 0) return NaN;
  return num / denom;
}

/**
 * Spearman rank correlation.
 */
export function spearmanCorrelation(xArr, yArr) {
  const n = Math.min(xArr.length, yArr.length);
  if (n < 2) return NaN;

  const xs = xArr.slice(0, n);
  const ys = yArr.slice(0, n);

  const rankX = computeRanks(xs);
  const rankY = computeRanks(ys);

  return pearsonCorrelation(rankX, rankY);
}

function computeRanks(arr) {
  const sorted = arr.map((v, i) => ({ v, i })).sort((a, b) => a.v - b.v);
  const ranks = new Array(arr.length);
  for (let i = 0; i < sorted.length; i++) {
    ranks[sorted[i].i] = i + 1;
  }
  return ranks;
}

/**
 * Approximate two-tailed p-value for Pearson r with n observations.
 * Uses t-distribution approximation.
 */
export function pValueFromPearson(r, n) {
  if (isNaN(r) || n < 3) return NaN;
  const t = r * Math.sqrt((n - 2) / (1 - r * r));
  return 2 * (1 - tCDF(Math.abs(t), n - 2));
}

// Approximation of the CDF of the t-distribution using regularized incomplete beta function
function tCDF(t, df) {
  const x = df / (df + t * t);
  return 1 - 0.5 * regularizedIncompleteBeta(df / 2, 0.5, x);
}

function regularizedIncompleteBeta(a, b, x) {
  // Simple numerical approximation via continued fraction (Lentz)
  if (x < 0 || x > 1) return NaN;
  if (x === 0) return 0;
  if (x === 1) return 1;

  const lbeta = logGamma(a) + logGamma(b) - logGamma(a + b);
  const front = Math.exp(Math.log(x) * a + Math.log(1 - x) * b - lbeta) / a;

  // Use symmetry for x > (a+1)/(a+b+2)
  if (x > (a + 1) / (a + b + 2)) {
    return 1 - regularizedIncompleteBeta(b, a, 1 - x);
  }

  return front * betaCF(a, b, x);
}

function betaCF(a, b, x) {
  const MAXIT = 100;
  const EPS = 3e-7;
  let c = 1;
  let d = 1 - (a + b) * x / (a + 1);
  if (Math.abs(d) < 1e-30) d = 1e-30;
  d = 1 / d;
  let h = d;

  for (let m = 1; m <= MAXIT; m++) {
    // even step
    let aa = m * (b - m) * x / ((a + 2 * m - 1) * (a + 2 * m));
    d = 1 + aa * d;
    if (Math.abs(d) < 1e-30) d = 1e-30;
    c = 1 + aa / c;
    if (Math.abs(c) < 1e-30) c = 1e-30;
    d = 1 / d;
    h *= d * c;

    // odd step
    aa = -(a + m) * (a + b + m) * x / ((a + 2 * m) * (a + 2 * m + 1));
    d = 1 + aa * d;
    if (Math.abs(d) < 1e-30) d = 1e-30;
    c = 1 + aa / c;
    if (Math.abs(c) < 1e-30) c = 1e-30;
    d = 1 / d;
    const del = d * c;
    h *= del;

    if (Math.abs(del - 1) < EPS) break;
  }
  return h;
}

function logGamma(x) {
  // Lanczos approximation
  const g = 7;
  const p = [
    0.99999999999980993, 676.5203681218851, -1259.1392167224028, 771.32342877765313,
    -176.61502916214059, 12.507343278686905, -0.13857109526572012, 9.9843695780195716e-6,
    1.5056327351493116e-7,
  ];
  if (x < 0.5) return Math.log(Math.PI / Math.sin(Math.PI * x)) - logGamma(1 - x);
  x -= 1;
  let a = p[0];
  const t = x + g + 0.5;
  for (let i = 1; i < g + 2; i++) a += p[i] / (x + i);
  return 0.5 * Math.log(2 * Math.PI) + (x + 0.5) * Math.log(t) - t + Math.log(a);
}

/**
 * Interprets a Pearson r value.
 */
export function interpretCorrelation(r) {
  if (isNaN(r)) return { label: 'N/A', strength: 'none', direction: 'none' };
  const abs = Math.abs(r);
  const direction = r > 0 ? 'positive' : 'negative';
  let strength;
  if (abs >= 0.9) strength = 'very strong';
  else if (abs >= 0.7) strength = 'strong';
  else if (abs >= 0.5) strength = 'moderate';
  else if (abs >= 0.3) strength = 'weak';
  else strength = 'very weak';
  return { label: `${strength} ${direction}`, strength, direction };
}

/**
 * Computes a linear regression line y = mx + b for scatter plot.
 */
export function linearRegression(xArr, yArr) {
  const n = Math.min(xArr.length, yArr.length);
  if (n < 2) return null;

  const xs = xArr.slice(0, n);
  const ys = yArr.slice(0, n);
  const mx = mean(xs);
  const my = mean(ys);

  let num = 0;
  let denom = 0;
  for (let i = 0; i < n; i++) {
    num += (xs[i] - mx) * (ys[i] - my);
    denom += (xs[i] - mx) ** 2;
  }

  if (denom === 0) return null;
  const m = num / denom;
  const b = my - m * mx;
  return { m, b };
}

/**
 * Given a parsed dataset and lists of selected patients + vitals,
 * returns a flat array of { patient, vital, values: number[] }
 * and a correlation matrix { [vitalA]: { [vitalB]: { r, p, n } } }
 *
 * Mode can be 'across-patients' (each patient contributes their mean for that vital,
 * we correlate across patients) or 'within-patient' (single patient, correlate over time).
 */
export function buildCorrelationMatrix(parsedData, selectedPatients, selectedVitals, mode = 'across-patients') {
  const { data } = parsedData;
  const matrix = {};

  // For 'across-patients' mode: build one value per patient per vital (use mean if multiple readings)
  // Then correlate vital vectors across patients
  if (mode === 'across-patients') {
    // vitalVectors[vital] = [val_p1, val_p2, ...]
    const vitalVectors = {};
    const patientsWithData = selectedPatients.filter((p) =>
      selectedVitals.some((v) => data[p]?.[v]?.length > 0)
    );

    selectedVitals.forEach((vital) => {
      vitalVectors[vital] = patientsWithData.map((p) => {
        const vals = data[p]?.[vital];
        if (!vals || vals.length === 0) return NaN;
        return mean(vals);
      });
    });

    selectedVitals.forEach((vA) => {
      matrix[vA] = {};
      selectedVitals.forEach((vB) => {
        const xRaw = vitalVectors[vA];
        const yRaw = vitalVectors[vB];
        // Only use indices where both are valid
        const pairs = xRaw.map((x, i) => [x, yRaw[i]]).filter(([x, y]) => !isNaN(x) && !isNaN(y));
        const xs = pairs.map(([x]) => x);
        const ys = pairs.map(([, y]) => y);
        const r = pearsonCorrelation(xs, ys);
        const p = pValueFromPearson(r, xs.length);
        matrix[vA][vB] = { r, p, n: xs.length };
      });
    });
  }

  return { matrix, mode };
}

/**
 * Builds a per-patient correlation matrix.
 * For each selected patient, correlates their vitals using their individual readings over time.
 * Returns { [patient]: { matrix: { [vitalA]: { [vitalB]: { r, p, n } } } } }
 */
export function buildPerPatientMatrices(parsedData, selectedPatients, selectedVitals) {
  const { data } = parsedData;
  const result = {};

  selectedPatients.forEach((patient) => {
    const pMatrix = {};
    selectedVitals.forEach((vA) => {
      pMatrix[vA] = {};
      selectedVitals.forEach((vB) => {
        const xVals = data[patient]?.[vA] || [];
        const yVals = data[patient]?.[vB] || [];
        const n = Math.min(xVals.length, yVals.length);
        // Align paired readings
        const pairs = Array.from({ length: n }, (_, i) => [xVals[i], yVals[i]])
          .filter(([x, y]) => !isNaN(x) && !isNaN(y));
        const xs = pairs.map(([x]) => x);
        const ys = pairs.map(([, y]) => y);
        const r = pearsonCorrelation(xs, ys);
        const p = pValueFromPearson(r, xs.length);
        pMatrix[vA][vB] = { r, p, n: xs.length };
      });
    });
    result[patient] = { matrix: pMatrix };
  });

  return result;
}

/**
 * Returns scatter plot point data for two vitals across selected patients.
 */
export function getScatterData(parsedData, selectedPatients, vitalX, vitalY) {
  const { data } = parsedData;
  const points = [];

  selectedPatients.forEach((patient) => {
    const xVals = data[patient]?.[vitalX] || [];
    const yVals = data[patient]?.[vitalY] || [];
    const n = Math.min(xVals.length, yVals.length);
    for (let i = 0; i < n; i++) {
      if (!isNaN(xVals[i]) && !isNaN(yVals[i])) {
        points.push({ x: xVals[i], y: yVals[i], patient });
      }
    }
    // If one has multiple readings but other has one, use mean vs mean
    if (n === 0 && xVals.length > 0 && yVals.length > 0) {
      points.push({ x: mean(xVals), y: mean(yVals), patient });
    }
  });

  return points;
}

export function formatPValue(p) {
  if (isNaN(p)) return 'N/A';
  if (p < 0.001) return '< 0.001';
  return p.toFixed(3);
}
