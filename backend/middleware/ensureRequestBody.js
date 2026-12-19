export default function ensureRequestBody(req, res, next) {
  if (req.body === undefined || req.body === null) {
    req.body = {};
  }
  next();
}
