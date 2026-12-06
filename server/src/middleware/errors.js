export const notFound = (req, res) => res.status(404).json({ error: 'Not found' })
// eslint-disable-next-line no-unused-vars
export const errorHandler = (err, req, res, next) => {
  if (err.name === 'ValidationError') return res.status(400).json({ error: Object.values(err.errors).map((e) => e.message).join(', ') })
  if (err.name === 'CastError') return res.status(400).json({ error: 'Invalid id' })
  if (err.code === 11000) return res.status(409).json({ error: 'That value is already in use' })
  if (err.code === 'LIMIT_FILE_SIZE') return res.status(413).json({ error: 'File too large' })
  console.error(err)
  res.status(err.status || 500).json({ error: err.message || 'Server error' })
}
