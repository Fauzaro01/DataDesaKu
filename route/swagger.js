const express = require('express');
const swaggerUi = require('swagger-ui-express');
const swaggerSpec = require('../config/swagger');

const router = express.Router();

// Custom CSS for Swagger UI
const customCss = `
  .swagger-ui .topbar { display: none; }
  .swagger-ui .info .title { color: #0ea5e9; }
  .swagger-ui .scheme-container { background: #f0f9ff; border-radius: 8px; padding: 1rem; }
  .swagger-ui .btn.execute { background-color: #0ea5e9; border-color: #0ea5e9; }
  .swagger-ui .btn.execute:hover { background-color: #0284c7; border-color: #0284c7; }
`;

// Swagger UI options
const swaggerUiOptions = {
  customCss,
  customSiteTitle: 'DataDesaKu API Documentation',
  customfavIcon: '/img/favicon.ico',
  swaggerOptions: {
    persistAuthorization: true,
    displayRequestDuration: true,
    filter: true,
    showExtensions: true,
    showCommonExtensions: true,
    tryItOutEnabled: true,
  },
};

// Serve Swagger UI
router.use('/', swaggerUi.serve);
router.get('/', swaggerUi.setup(swaggerSpec, swaggerUiOptions));

// Serve raw OpenAPI JSON
router.get('/json', (req, res) => {
  res.setHeader('Content-Type', 'application/json');
  res.send(swaggerSpec);
});

// Serve raw OpenAPI YAML
router.get('/yaml', (req, res) => {
  const yaml = require('js-yaml');
  res.setHeader('Content-Type', 'application/x-yaml');
  res.send(yaml.dump(swaggerSpec));
});

module.exports = router;