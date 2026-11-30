// Explicitly require pg and pg-hstore so Vercel's bundler bundles them
require('pg');
require('pg-hstore');

const app = require('../server');

module.exports = app;
