const { PrismaClient } = require('@prisma/client')
const { PrismaPg } = require('@prisma/adapter-pg')

const adapter = new PrismaPg({ connectionString: process.env.DATABASE_URL })
const prisma = new PrismaClient({ adapter })

// Lista os produtos favoritos do cliente logado
const list = async (req, res) => {
  try {
    const favs = await prisma.favorite.findMany({
      where: { userId: req.userId },
      include: { product: true },
      orderBy: { createdAt: 'desc' },
    })
    return res.json(favs.map(f => f.product))
  } catch (err) {
    console.error(err)
    return res.status(500).json({ error: 'Erro ao buscar favoritos.' })
  }
}

// Adiciona um produto aos favoritos
const add = async (req, res) => {
  try {
    const { productId } = req.params
    await prisma.favorite.upsert({
      where: { userId_productId: { userId: req.userId, productId } },
      create: { userId: req.userId, productId },
      update: {},
    })
    return res.status(201).json({ success: true })
  } catch (err) {
    console.error(err)
    if (err.code === 'P2003') return res.status(404).json({ error: 'Produto não encontrado.' })
    return res.status(500).json({ error: 'Erro ao adicionar favorito.' })
  }
}

// Remove um produto dos favoritos
const remove = async (req, res) => {
  try {
    const { productId } = req.params
    await prisma.favorite.deleteMany({ where: { userId: req.userId, productId } })
    return res.json({ success: true })
  } catch (err) {
    console.error(err)
    return res.status(500).json({ error: 'Erro ao remover favorito.' })
  }
}

module.exports = { list, add, remove }