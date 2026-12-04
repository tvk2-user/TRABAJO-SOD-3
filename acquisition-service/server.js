'use strict';

require('dotenv').config();

const mongoose = require('mongoose');
const app = require('./src/app');

const PORT = process.env.PORT || 3001;
const MONGO_URI = process.env.MONGO_URI;

async function iniciar() {
  if (!MONGO_URI) {
    throw new Error('Falta la variable de entorno MONGO_URI');
  }

  await mongoose.connect(MONGO_URI);
  console.log('Conectado a MongoDB');

  app.listen(PORT, () => {
    console.log(`Servidor en http://localhost:${PORT}`);
  });
}

iniciar().catch((error) => {
  console.error('Error al iniciar el servidor:', error);
  process.exit(1);
});
