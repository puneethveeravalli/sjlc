// Backward-compatible root entrypoint; dependencies are installed inside backend/.
require('./backend/src/server').start().catch(error=>{console.error('Startup failed:',error.message);process.exit(1);});
