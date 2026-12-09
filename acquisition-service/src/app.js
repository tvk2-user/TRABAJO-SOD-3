'use strict';

const express = require('express');
const acquisitionController = require('./controllers/acquisition.controller');

const app = express();

app.use(express.json());

app.get('/health', acquisitionController.getHealth);
app.post('/samples', acquisitionController.createSample);

module.exports = app;
