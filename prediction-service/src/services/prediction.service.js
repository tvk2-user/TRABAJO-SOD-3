
'use strict';

const ort = require('onnxruntime-node');
const path = require('path');
const fs = require('fs');
const Prediction = require('../models/prediction.model');

const modelPath = path.join(__dirname, '../../modelo/modelo.onnx');
const normPath = path.join(__dirname, '../../modelo/normalizacion.json');

const norm = JSON.parse(fs.readFileSync(normPath, 'utf8'));

let session = null;
let modelReady = false;

async function initModel() {
  try {
    session = await ort.InferenceSession.create(modelPath);
    modelReady = true;
    console.log('Modelo ONNX cargado correctamente');
  } catch (err) {
    session = null;
    modelReady = false;
    console.error('Error al cargar el modelo ONNX:', err);
  }
}

function isReady() {
  return modelReady && session !== null;
}

function getFeatures() {
  return norm.features;
}

async function predict(features, meta = {}) {
  if (!isReady()) {
    const error = new Error('Model is not ready');
    error.status = 503;
    throw error;
  }

  if (
    !Array.isArray(features) ||
    features.length !== norm.mean.length ||
    !features.every((v) => typeof v === 'number' && Number.isFinite(v))
  ) {
    const error = new Error(
      `Se esperan ${norm.mean.length} valores numéricos`
    );
    error.status = 400;
    throw error;
  }

  const inicio = performance.now();

  const datosNormalizados = features.map(
    (valor, i) => (valor - norm.mean[i]) / norm.scale[i]
  );

  const tensor = new ort.Tensor(
    'float32',
    Float32Array.from(datosNormalizados),
    [1, datosNormalizados.length]
  );

  const resultado = await session.run({
    [session.inputNames[0]]: tensor
  });

  const latencyMs = Number((performance.now() - inicio).toFixed(2));
  const rawPred = resultado[session.outputNames[0]].data[0];
  const prediction = Number(rawPred);

  const dataId = meta && meta.dataId ? String(meta.dataId) : null;
  const source = meta && meta.source ? String(meta.source) : 'orchestrator';
  const featureCount =
    meta && typeof meta.featureCount === 'number'
      ? meta.featureCount
      : features.length;

  const saved = await Prediction.create({
    dataId,
    features,
    featureCount,
    prediction,
    source,
    latencyMs
  });

  return {
    predictionId: saved._id.toString(),
    prediction,
    timestamp: saved.createdAt
      ? saved.createdAt.toISOString()
      : new Date().toISOString(),
    latencyMs
  };
}

module.exports = {
  initModel,
  isReady,
  getFeatures,
  predict
};
