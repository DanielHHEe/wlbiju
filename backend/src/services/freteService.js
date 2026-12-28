// Regras de frete da loja + cotação na SuperFrete.
// Variáveis de ambiente: SUPERFRETE_TOKEN, SUPERFRETE_CEP_ORIGEM, SUPERFRETE_EMAIL
// Opcional: LOJA_RETIRADA_ENDERECO (endereço mostrado na retirada na loja)

const FRETE_GRATIS_MINIMO = 69.9 // só para Imperatriz - MA
const SERVICOS = '1,2,3,17' // PAC, SEDEX, Jadlog e Mini Envios
const CACHE_MS = 10 * 60 * 1000

// Usado só quando o produto ainda não tem peso e medidas cadastrados (g e cm, já embalado)
const MEDIDA_PADRAO = { pesoGramas: 100, altura: 2, largura: 11, comprimento: 16 }
const MEDIDAS_POR_CATEGORIA = {
  Bolsas: { pesoGramas: 900, altura: 12, largura: 32, comprimento: 35 },
  Perfumaria: { pesoGramas: 600, altura: 10, largura: 12, comprimento: 18 },
  'Relógios': { pesoGramas: 300, altura: 9, largura: 11, comprimento: 16 },
  'Óculos': { pesoGramas: 200, altura: 7, largura: 11, comprimento: 17 },
  Cintos: { pesoGramas: 350, altura: 6, largura: 12, comprimento: 17 },
}

const cache = new Map()

const erro = (status, message) => Object.assign(new Error(message), { status })
const arredonda = v => Math.round(v * 100) / 100
const soNumeros = v => String(v || '').replace(/\D/g, '')

// CEPs da cidade de Imperatriz - MA: 65900-000 a 65919-999
const isImperatriz = cep => {
  const n = Number(cep)
  return n >= 65900000 && n <= 65919999
}

const cpfValido = valor => {
  const cpf = soNumeros(valor)
  if (cpf.length !== 11 || /^(\d)\1+$/.test(cpf)) return false
  const digito = tamanho => {
    let soma = 0
    for (let i = 0; i < tamanho; i++) soma += Number(cpf[i]) * (tamanho + 1 - i)
    return ((soma * 10) % 11) % 10
  }
  return digito(9) === Number(cpf[9]) && digito(10) === Number(cpf[10])
}

const medidasDo = product => {
  const { pesoGramas, altura, largura, comprimento } = product
  const completo = [pesoGramas, altura, largura, comprimento].every(v => v > 0)
  return completo
    ? { pesoGramas, altura, largura, comprimento }
    : MEDIDAS_POR_CATEGORIA[product.category] || MEDIDA_PADRAO
}

// Busca os produtos no banco: preço e medidas nunca vêm do navegador
const carregarItens = async (prisma, items) => {
  if (!Array.isArray(items) || items.length === 0) throw erro(400, 'Itens inválidos')

  const quantidades = new Map()
  for (const item of items) {
    const id = item?.productId || item?.id
    const qty = Number(item?.qty)
    if (typeof id !== 'string' || !Number.isInteger(qty) || qty < 1) throw erro(400, 'Itens inválidos')
    quantidades.set(id, (quantidades.get(id) || 0) + qty)
  }

  const products = await prisma.product.findMany({ where: { id: { in: [...quantidades.keys()] } } })
  if (products.length !== quantidades.size) {
    throw erro(400, 'Um dos produtos não está mais disponível. Atualize o carrinho.')
  }

  const linhas = products.map(product => {
    const qty = quantidades.get(product.id)
    return { product, qty, subtotal: arredonda(product.price * qty) }
  })
  return { linhas, subtotal: arredonda(linhas.reduce((acc, l) => acc + l.subtotal, 0)) }
}

const cotarSuperFrete = async (cep, linhas) => {
  const token = (process.env.SUPERFRETE_TOKEN || '').trim()
  const origem = soNumeros(process.env.SUPERFRETE_CEP_ORIGEM)
  const email = (process.env.SUPERFRETE_EMAIL || '').trim()
  if (!token || origem.length !== 8 || !email) {
    console.error('SuperFrete: variáveis de ambiente ausentes ou inválidas')
    throw erro(502, 'Não foi possível calcular o frete agora. Tente novamente em instantes.')
  }

  const products = linhas
    .map(({ product, qty }) => {
      const m = medidasDo(product)
      return { quantity: qty, weight: m.pesoGramas / 1000, height: m.altura, width: m.largura, length: m.comprimento }
    })
    .sort((a, b) => JSON.stringify(a).localeCompare(JSON.stringify(b)))

  const chave = JSON.stringify([origem, cep, products])
  const salvo = cache.get(chave)
  if (salvo && salvo.expira > Date.now()) return salvo.opcoes

  let res, data
  try {
    res = await fetch('https://api.superfrete.com/api/v0/calculator', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'User-Agent': `WLBiju/1.0 (${email})`,
        Accept: 'application/json',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from: { postal_code: origem },
        to: { postal_code: cep },
        services: SERVICOS,
        options: { own_hand: false, receipt: false, insurance_value: 0, use_insurance_value: false },
        products,
      }),
      signal: AbortSignal.timeout(12000),
    })
    data = await res.json()
  } catch (err) {
    console.error('SuperFrete: falha na consulta', err.message)
    throw erro(502, 'Não foi possível calcular o frete agora. Tente novamente em instantes.')
  }

  if (res.status === 400) {
    console.error('SuperFrete 400:', JSON.stringify(data))
    throw erro(400, 'Não encontramos opção de envio para este CEP. Confira o número ou fale com a loja.')
  }
  if (!res.ok || !Array.isArray(data)) {
    console.error(`SuperFrete ${res.status}:`, JSON.stringify(data))
    throw erro(502, 'Não foi possível calcular o frete agora. Tente novamente em instantes.')
  }

  const opcoes = data
    .filter(s => !s.error && !s.has_error && Number(s.price) > 0)
    .map(s => ({
      id: String(s.id),
      nome: String(s.id) === '3' ? 'Jadlog' : s.name,
      preco: arredonda(Number(s.price)),
      prazo: Number.isFinite(Number(s.delivery_time)) ? Number(s.delivery_time) : null,
      tipo: 'correios',
    }))
    .sort((a, b) => a.preco - b.preco)

  if (opcoes.length === 0) {
    throw erro(400, 'Não encontramos opção de envio para este CEP. Confira o número ou fale com a loja.')
  }

  if (cache.size > 500) cache.clear()
  cache.set(chave, { opcoes, expira: Date.now() + CACHE_MS })
  return opcoes
}

const calcularFrete = async ({ cep, linhas, subtotal }) => {
  const destino = soNumeros(cep)
  if (destino.length !== 8) throw erro(400, 'CEP inválido')

  if (!isImperatriz(destino)) {
    return { local: false, freteGratisMinimo: null, opcoes: await cotarSuperFrete(destino, linhas) }
  }

  const opcoes = [{
    id: 'retirada',
    nome: 'Retirada na loja',
    preco: 0,
    prazo: null,
    tipo: 'retirada',
    descricao: process.env.LOJA_RETIRADA_ENDERECO || 'A loja combina com você o local e o horário',
  }]

  if (subtotal >= FRETE_GRATIS_MINIMO) {
    opcoes.push({ id: 'entrega_local', nome: 'Entrega em Imperatriz', preco: 0, prazo: null, tipo: 'entrega_local' })
  } else {
    try {
      opcoes.push(...await cotarSuperFrete(destino, linhas))
    } catch (err) {
      if (!err.status) throw err // sem cotação, a retirada continua disponível
    }
  }

  return { local: true, freteGratisMinimo: FRETE_GRATIS_MINIMO, opcoes }
}

module.exports = { carregarItens, calcularFrete, cpfValido, soNumeros, arredonda, erro }