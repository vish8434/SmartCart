// Must be used after the `protect` middleware since it relies on req.user
function delivery(req, res, next) {
  if (req.user?.role === 'delivery') {
    return next();
  }
  return res.status(403).json({ success: false, message: 'Access denied: delivery staff only' });
}

module.exports = { delivery };
