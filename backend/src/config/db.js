const mongoose = require('mongoose');
module.exports = async function connectDB(){if(!process.env.MONGO_URI)throw new Error('MONGO_URI is required');mongoose.set('sanitizeFilter',false);return mongoose.connect(process.env.MONGO_URI,{serverSelectionTimeoutMS:10000});};
