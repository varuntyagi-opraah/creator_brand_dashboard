import { serveCover } from '../server/post-covers.mjs';

export default function handler(req, res) {
  return serveCover(req, res, req.query.code);
}
