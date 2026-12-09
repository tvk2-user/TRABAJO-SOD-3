'use strict';

const express = require('express');
const orchestratorController = require('./controllers/orchestrator.controller');

const app = express();
app.use(express.json());

app.get('/health', orchestratorController.getHealth);
app.post('/orchestrate', orchestratorController.executeOrchestration);

module.exports = app;
