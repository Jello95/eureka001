const { handle } = require('../lib/http');
module.exports = async (context, req) => { context.res = await handle('assistant', req, context); };
