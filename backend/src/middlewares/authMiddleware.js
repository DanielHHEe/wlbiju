const { PrismaClient } = require('@prisma/client')
const { PrismaPg } = require('@prisma/adapter-pg')
const jwt = require('jsonwebtoken')

const adapter = new PrismaPg({ connectionString: process.env.DATABASE_URL })
const prisma = new PrismaClient({ adapter })

const authMiddleware = async (req, res, next) => {
  const authHeader = req.headers.authorization
  if (!authHeader) return res.status(401).json({ error: 'Token não fornecido.' })

  const token = authHeader.split(' ')[1]
  let decoded
  try {
    decoded = jwt.verify(token, process.env.JWT_SECRET)
  } catch {
    return res.status(401).json({ error: 'Token inválido ou expirado.' })
  }

  try {
    // o token de cliente também é válido, então confere se é mesmo um admin
    const admin = decoded.id
      ? await prisma.admin.findUnique({ where: { id: decoded.id }, select: { id: true } })
      : null
    if (!admin) return res.status(403).json({ error: 'Acesso restrito ao administrador.' })

    req.adminId = admin.id
    next()
  } catch (err) {
    console.error(err)
    return res.status(500).json({ error: 'Erro interno no servidor.' })
  }
}

module.exports = authMiddleware