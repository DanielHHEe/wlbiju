const { PrismaClient } = require('@prisma/client')
const { PrismaPg } = require('@prisma/adapter-pg')
const { carregarItens, calcularFrete, cpfValido, soNumeros, arredonda, erro } = require('../services/freteService')

const adapter = new PrismaPg({ connectionString: process.env.DATABASE_URL })
const prisma = new PrismaClient({ adapter })

const DELIVERY_STATUS = ['in_preparation', 'dispatched', 'at_branch', 'out_for_delivery', 'delivered']

const getAll = async (req, res) => {
  try {
    const orders = await prisma.order.findMany({
      where: { arquivado: false },
      include: {
        items: true,
        user: {
          select: {
            id: true, name: true, email: true, telefone: true,
            cep: true, rua: true, numero: true, bairro: true, cidade: true, estado: true,
          },
        },
      },
      orderBy: { criadoEm: 'desc' },
    })
    res.json(orders)
  } catch (err) {
    console.error(err)
    res.status(500).json({ error: 'Erro ao buscar pedidos' })
  }
}

// Opções de entrega para o CEP e o carrinho do cliente
const cotarFrete = async (req, res) => {
  try {
    const { cep, items } = req.body
    const { linhas, subtotal } = await carregarItens(prisma, items)
    res.json(await calcularFrete({ cep, linhas, subtotal }))
  } catch (err) {
    if (err.status) return res.status(err.status).json({ error: err.message })
    console.error(err)
    res.status(500).json({ error: 'Erro ao calcular o frete' })
  }
}

const create = async (req, res) => {
  try {
    const { items, total, freteServico, endereco } = req.body
    const userId = req.userId || null

    // preço, frete e total são calculados aqui, nunca aceitos do navegador
    const { linhas, subtotal } = await carregarItens(prisma, items)
    const { opcoes } = await calcularFrete({ cep: endereco?.cep, linhas, subtotal })
    const opcao = opcoes.find(o => o.id === String(freteServico))
    if (!opcao) throw erro(409, 'Escolha novamente a forma de entrega.')

    const retirada = opcao.tipo === 'retirada'
    if (!retirada && !['rua', 'numero', 'bairro', 'cidade', 'estado'].every(c => endereco?.[c])) {
      throw erro(400, 'Preencha o endereço completo.')
    }

    // envio pelos Correios exige o CPF de quem recebe (declaração de conteúdo)
    const cpf = opcao.tipo === 'correios' ? soNumeros(req.body.cpf) : null
    if (cpf !== null && !cpfValido(cpf)) throw erro(400, 'Informe um CPF válido.')

    const totalFinal = arredonda(subtotal + opcao.preco)
    if (Math.abs(Number(total) - totalFinal) > 0.009 || !Number.isFinite(Number(total))) {
      const mudou = linhas.find(l => {
        const enviado = items.find(i => (i.productId || i.id) === l.product.id)
        return Math.abs(Number(enviado.price) - l.product.price) > 0.009
      })
      throw erro(409, mudou
        ? `O preço de "${mudou.product.name}" mudou. Remova o produto do carrinho e adicione de novo.`
        : 'O valor do frete mudou. Confira o novo total antes de confirmar.')
    }

    // estoque e pedido na mesma transação: se um falhar, nada é gravado
    const order = await prisma.$transaction(async (tx) => {
      for (const { product, qty } of linhas) {
        // só diminui se houver estoque suficiente (nunca fica negativo)
        const result = await tx.product.updateMany({
          where: { id: product.id, stock: { gte: qty } },
          data: { stock: { decrement: qty } },
        })

        if (result.count === 0) {
          const err = new Error(`Estoque insuficiente para: ${product.name}`)
          err.code = 'OUT_OF_STOCK'
          throw err
        }
      }

      return tx.order.create({
        data: {
          total: totalFinal,
          frete: opcao.preco,
          freteServico: opcao.id,
          freteNome: opcao.nome,
          fretePrazo: opcao.prazo,
          cpf,
          status: 'completed',
          deliveryStatus: 'in_preparation',
          arquivado: false,
          userId,
          cep: endereco?.cep || null,
          rua: retirada ? null : endereco.rua,
          numero: retirada ? null : endereco.numero,
          complemento: retirada ? null : endereco.complemento || null,
          bairro: retirada ? null : endereco.bairro,
          cidade: endereco?.cidade || null,
          estado: endereco?.estado || null,
          items: {
            create: linhas.map(({ product, qty, subtotal }) => ({
              name: product.name,
              category: product.category || '',
              price: product.price,
              qty,
              imageUrl: product.imageUrl || null,
              subtotal,
            })),
          },
        },
        include: {
          items: true,
          user: { select: { id: true, name: true, email: true, telefone: true } },
        },
      })
    })

    res.status(201).json(order)
  } catch (err) {
    if (err.code === 'OUT_OF_STOCK') {
      return res.status(400).json({ error: err.message })
    }
    if (err.status) return res.status(err.status).json({ error: err.message })
    console.error(err)
    res.status(500).json({ error: 'Erro ao criar pedido' })
  }
}

const updateStatus = async (req, res) => {
  try {
    const { id } = req.params
    const { status } = req.body

    const validStatus = ['completed']
    if (!validStatus.includes(status)) {
      return res.status(400).json({ error: 'Status inválido' })
    }

    const order = await prisma.order.update({
      where: { id },
      data: { status },
      include: {
        items: true,
        user: { select: { id: true, name: true, email: true, telefone: true } },
      },
    })

    res.json(order)
  } catch (err) {
    console.error(err)
    res.status(500).json({ error: 'Erro ao atualizar status' })
  }
}

const updateDeliveryStatus = async (req, res) => {
  try {
    const { id } = req.params
    const { deliveryStatus } = req.body

    if (!DELIVERY_STATUS.includes(deliveryStatus)) {
      return res.status(400).json({ error: 'Status de entrega inválido' })
    }

    const order = await prisma.order.update({
      where: { id },
      data: { deliveryStatus },
      include: {
        items: true,
        user: { select: { id: true, name: true, email: true, telefone: true } },
      },
    })

    res.json(order)
  } catch (err) {
    console.error(err)
    res.status(500).json({ error: 'Erro ao atualizar status de entrega' })
  }
}

const getMyOrders = async (req, res) => {
  try {
    const orders = await prisma.order.findMany({
      where: { userId: req.userId },
      include: { items: true },
      orderBy: { criadoEm: 'desc' },
    })
    res.json(orders)
  } catch (err) {
    console.error(err)
    res.status(500).json({ error: 'Erro ao buscar seus pedidos' })
  }
}

const arquivarOne = async (req, res) => {
  try {
    const { id } = req.params
    const order = await prisma.order.update({
      where: { id },
      data: { arquivado: true },
    })
    res.json(order)
  } catch (err) {
    console.error(err)
    res.status(500).json({ error: 'Erro ao arquivar pedido' })
  }
}

const arquivarAll = async (req, res) => {
  try {
    await prisma.order.updateMany({
      where: { arquivado: false },
      data: { arquivado: true },
    })
    res.json({ success: true })
  } catch (err) {
    console.error(err)
    res.status(500).json({ error: 'Erro ao arquivar pedidos' })
  }
}

const getRevenue = async (req, res) => {
  try {
    const orders = await prisma.order.findMany({
      where: { status: 'completed' },
      include: { items: true },
      orderBy: { criadoEm: 'asc' },
    })

    const byMonth = {}
    orders.forEach(order => {
      const date = new Date(order.criadoEm)
      const key = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`
      if (!byMonth[key]) byMonth[key] = { month: key, total: 0, count: 0 }
      byMonth[key].total += order.total
      byMonth[key].count += 1
    })

    const totalGeral = orders.reduce((acc, o) => acc + o.total, 0)
    const totalPedidos = orders.length
    const ticketMedio = totalPedidos > 0 ? totalGeral / totalPedidos : 0

    res.json({
      totalGeral,
      totalPedidos,
      ticketMedio,
      byMonth: Object.values(byMonth),
      orders: [...orders].reverse().slice(0, 10).map(o => ({
        id: o.id,
        total: o.total,
        criadoEm: o.criadoEm,
        itemCount: o.items.length,
        arquivado: o.arquivado,
      })),
    })
  } catch (err) {
    console.error(err)
    res.status(500).json({ error: 'Erro ao buscar faturamento' })
  }
}

module.exports = {
  getAll, create, cotarFrete, updateStatus, updateDeliveryStatus,
  getMyOrders, arquivarOne, arquivarAll, getRevenue
}