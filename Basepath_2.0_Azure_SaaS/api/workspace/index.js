const { handle } = require('../lib/http');
module.exports = async (context, req) => { context.res = await handle('workspace', req, context); };
