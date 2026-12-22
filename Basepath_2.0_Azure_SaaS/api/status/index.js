const { handle } = require('../lib/http');
module.exports = async (context, req) => { context.res = await handle('status', req, context); };
