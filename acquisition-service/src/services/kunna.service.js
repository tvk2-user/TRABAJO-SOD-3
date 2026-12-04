'use strict';

const KUNNA_URL =
  process.env.KUNNA_URL ||
  'https://api.kunna.io/openapi/measurements/query/data';
const TOKEN = process.env.TOKEN || '';
const ALIAS = process.env.KUNNA_ALIAS || '6339566';

function getTimeRange(now = new Date()) {
  const predictionDate = new Date(
    now.getFullYear(),
    now.getMonth(),
    now.getDate() + (now.getHours() >= 23 ? 1 : 0),
    0,
    0,
    0,
    0
  );

  const end = new Date(predictionDate);
  end.setDate(end.getDate() - 1);

  const start = new Date(end);
  start.setDate(start.getDate() - 3);

  return {
    start,
    end,
    predictionDate
  };
}

async function fetchKunna(timeStart, timeEnd) {
  const headers = {
    'Content-Type': 'application/json',
    'x-token-open-api': TOKEN
  };

  const body = {
    time_range: {
      start: timeStart.toISOString(),
      end: timeEnd.toISOString()
    },
    filters: [
      { field: 'magnitude', values: ['electricityfacility'] },
      { field: 'device_id', values: [String(ALIAS)] }
    ],
    options: {
      limit: 4000
    }
  };

  const response = await fetch(KUNNA_URL, {
    method: 'POST',
    headers,
    body: JSON.stringify(body)
  });

  if (!response.ok) {
    throw new Error(`KUNNA_BAD_STATUS:${response.status}`);
  }

  const json = await response.json();
  const records = json?.data?.records;

  if (!Array.isArray(records)) {
    throw new Error('KUNNA_INVALID_RESULT');
  }

  return records;
}

function processMeasurements(records) {
  const mapped = records
    .filter((r) => r && r.timestamp && typeof r.value === 'number')
    .map((r) => ({
      timestamp: new Date(r.timestamp),
      consumption: Number(r.value)
    }))
    .sort((a, b) => b.timestamp.getTime() - a.timestamp.getTime());

  const byDay = [];
  const seenDays = new Set();

  for (const item of mapped) {
    const dayKey = item.timestamp.toISOString().slice(0, 10);
    if (!seenDays.has(dayKey)) {
      seenDays.add(dayKey);
      byDay.push(item);
    }
    if (byDay.length === 3) break;
  }

  if (byDay.length < 3) {
    const error = new Error('No se encontraron 3 días de medidas en KUNNA');
    error.status = 422;
    throw error;
  }

  return byDay;
}

function buildFeatures(measurements, predictionDate) {
  const consumoT = measurements[0].consumption;
  const consumoT1 = measurements[1].consumption;
  const consumoT2 = measurements[2].consumption;

  const target = new Date(predictionDate);
  const hora = target.getHours();
  const diaSemana = target.getDay();
  const mes = target.getMonth();
  const diaMes = target.getDate();

  return [
    consumoT,
    consumoT1,
    consumoT2,
    hora,
    diaSemana,
    mes,
    diaMes
  ];
}

async function acquireSample() {
  const timeRange = getTimeRange();
  const records = await fetchKunna(timeRange.start, timeRange.end);
  const measurements = processMeasurements(records);
  const features = buildFeatures(measurements, timeRange.predictionDate);

  return {
    source: 'KUNNA',
    deviceId: String(process.env.KUNNA_ALIAS || ALIAS),
    magnitude: 'electricityfacility',
    metric: 'kWh',
    timeStart: timeRange.start,
    timeEnd: timeRange.end,
    predictionDate: timeRange.predictionDate,
    measurements,
    features,
    featureCount: features.length
  };
}

module.exports = {
  getTimeRange,
  fetchKunna,
  processMeasurements,
  buildFeatures,
  acquireSample
};
