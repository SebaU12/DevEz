require('dotenv').config();

const JsonDatabase = require('../src/database/JsonDatabase');
const seedDemoData = require('../src/database/seedDemoData');

const database = new JsonDatabase();
const result = seedDemoData(database);

console.log(JSON.stringify(result, null, 2));
