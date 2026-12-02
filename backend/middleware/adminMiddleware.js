// Must be used after the `protect` middleware since it relies on req.user
function admin(req, res, next) {
  if (req.user?.role === 'admin') {
    return next();
  }
  return res.status(403).json({ success: false, message: 'Access denied: admin privileges required' });
}

module.exports = { admin };
