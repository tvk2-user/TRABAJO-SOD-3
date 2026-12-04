'use strict';

const mongoose = require('mongoose');

const predictionSchema = new mongoose.Schema(
  {
    dataId: {
      type: String,
      default: null
    },
    features: {
      type: [Number],
      required: true
    },
    featureCount: {
      type: Number,
      required: true
    },
    prediction: {
      type: Number,
      required: true
    },
    source: {
      type: String,
      default: 'direct'
    },
    latencyMs: {
      type: Number,
      required: true
    }
  },
  {
    timestamps: true
  }
);

module.exports = mongoose.model('Prediction', predictionSchema);
