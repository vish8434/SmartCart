const recommendationModel = require('../models/recommendationModel');

/**
 * AI-style recommendation service: suggests "Customers also bought" products
 * based on shared category and historical pairing scores.
 */
async function getRecommendations(productId, limit = 4) {
  return recommendationModel.getRecommendationsForProduct(productId, limit);
}

module.exports = { getRecommendations };
