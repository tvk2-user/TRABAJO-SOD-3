'use strict';

const predictionService = require('../services/prediction.service');

function getHealth(req, res) {
  res.status(200).json({
    status: 'ok',
    service: 'prediction-service'
  });
}

function getReady(req, res) {
  if (predictionService.isReady()) {
    return res.status(200).json({
      ready: true,
      modelVersion: 'v1.0'
    });
  }

  return res.status(503).json({
    ready: false,
    modelVersion: 'v1.0',
    message: 'Model is not ready'
  });
}

function getFeatures(req, res) {
  res.status(200).json({
    features: predictionService.getFeatures()
  });
}

async function predict(req, res) {
  try {
    const { features, meta } = req.body || {};
    const result = await predictionService.predict(features, meta);

    return res.status(201).json({
      predictionId: result.predictionId,
      prediction: result.prediction,
      timestamp: result.timestamp,
      latencyMs: result.latencyMs
    });
  } catch (error) {
    console.error(error);
    const status = error.status || 500;
    return res.status(status).json({
      error:
        status === 400 || status === 503
          ? error.message
          : 'Error al ejecutar la predicción'
    });
  }
}

module.exports = {
  getHealth,
  getReady,
  getFeatures,
  predict
};
