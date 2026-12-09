'use strict';

const ACQUISITION_URL =
  process.env.ACQUISITION_URL || 'http://localhost:3001/samples';
const PREDICTION_URL =
  process.env.PREDICTION_URL || 'http://localhost:3002/predictions';

async function runPipeline() {
  const acqRes = await fetch(ACQUISITION_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({})
  });

  if (!acqRes.ok) {
    const errText = await acqRes.text();
    const error = new Error(
      `Error en acquisition-service (${acqRes.status}): ${errText}`
    );
    error.status = acqRes.status;
    throw error;
  }

  const sampleDoc = await acqRes.json();
  const sample = sampleDoc.sample || sampleDoc;
  const features = sample.features;

  if (!Array.isArray(features) || features.length === 0) {
    const error = new Error('La muestra adquirida no contiene features válidas');
    error.status = 422;
    throw error;
  }

  const predRes = await fetch(PREDICTION_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      features,
      meta: {
        dataId: sample._id ? String(sample._id) : null,
        source: 'orchestrator',
        featureCount: sample.featureCount || features.length
      }
    })
  });

  if (!predRes.ok) {
    const errText = await predRes.text();
    const error = new Error(
      `Error en prediction-service (${predRes.status}): ${errText}`
    );
    error.status = predRes.status;
    throw error;
  }

  const predictionData = await predRes.json();

  return {
    sampleId: sample._id || null,
    predictionDate: sample.predictionDate || null,
    features,
    prediction: predictionData
  };
}

module.exports = {
  runPipeline
};
