'use strict';

const express = require('express');
const mongoose = require('mongoose');
const predictionService = require('./services/prediction.service');
const predictionController = require('./controllers/prediction.controller');

const app = express();
const PORT = process.env.PORT || 3002;
const MONGO_URI =
  process.env.MONGO_URI || 'mongodb://localhost:27017/predicciones_sd';

app.use(express.json());

app.get('/health', predictionController.getHealth);
app.get('/ready', predictionController.getReady);
app.get('/features', predictionController.getFeatures);
app.post('/predictions', predictionController.predict);

async function start() {
  try {
    await mongoose.connect(MONGO_URI);
    console.log('Conexión a MongoDB establecida');
  } catch (err) {
    console.error('Error conectando a MongoDB:', err);
  }

  await predictionService.initModel();

  app.listen(PORT, () => {
    console.log(`prediction-service escuchando en el puerto ${PORT}`);
  });
}

start();
