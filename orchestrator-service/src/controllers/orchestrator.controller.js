'use strict';

const orchestratorService = require('../services/orchestrator.service');

function getHealth(req, res) {
  res.status(200).json({
    status: 'ok',
    service: 'orchestrator-service'
  });
}

async function executeOrchestration(req, res) {
  try {
    const result = await orchestratorService.runPipeline();
    return res.status(201).json(result);
  } catch (error) {
    console.error(error);
    const status = error.status || 500;
    return res.status(status).json({
      error: error.message || 'Error en la orquestación'
    });
  }
}

module.exports = {
  getHealth,
  executeOrchestration
};
