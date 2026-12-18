function validateEnv(){if(!process.env.MONGO_URI)throw new Error('MONGO_URI required');if(!process.env.JWT_SECRET||process.env.JWT_SECRET.length<32||process.env.JWT_SECRET.startsWith('replace'))throw new Error('JWT_SECRET must be a unique secret of at least 32 characters');}
module.exports={validateEnv};
