'use strict';

const kunnaService = require('../services/kunna.service');
const sampleService = require('../services/sample.service');

function getHealth(req, res) {
  res.status(200).json({
    status: 'ok',
    service: 'acquisition-service'
  });
}

async function createSample(req, res) {
  try {
    const sampleData = await kunnaService.acquireSample();
    const saved = await sampleService.saveSample(sampleData);

    return res.status(201).json(saved);
  } catch (error) {
    console.error(error);
    const status = error.status || 500;
    return res.status(status).json({
      error: error.message || 'Error al adquirir y guardar la muestra'
    });
  }
}

module.exports = {
  getHealth,
  createSample
};
