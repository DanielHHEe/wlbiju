import { useEffect, useState, useRef } from 'react'
import { createPortal } from 'react-dom'
import api from '../../services/api'

const DELIVERY_OPTIONS = [
  { value: 'in_preparation',   label: 'Em separação',          color: '#8b5cf6', bg: '#f5f3ff', dot: '#8b5cf6' },
  { value: 'dispatched',       label: 'Pedido despachado',     color: '#6366f1', bg: '#eef2ff', dot: '#6366f1' },
  { value: 'at_branch',        label: 'Chegou na filial final', color: '#f59e0b', bg: '#fffbeb', dot: '#f59e0b' },
  { value: 'out_for_delivery', label: 'Saiu para entrega',     color: '#3b82f6', bg: '#eff6ff', dot: '#3b82f6' },
  { value: 'delivered',        label: 'Pedido entregue',       color: '#10b981', bg: '#ecfdf5', dot: '#10b981' },
]

const BORDER = '#ededed'
const MUTED = '#9b9b9b'
const SOFT = '#5f5f5f'

const formatCPF = v => String(v).replace(/^(\d{3})(\d{3})(\d{3})(\d{2})$/, '$1.$2.$3-$4')
const formatBRL = v => `R$ ${Number(v).toFixed(2).replace('.', ',')}`

function DeliveryDropdown({ value, onChange }) {
  const [open, setOpen] = useState(false)
  const ref = useRef(null)
  const current = DELIVERY_OPTIONS.find(o => o.value === value) || DELIVERY_OPTIONS[0]

  useEffect(() => {
    const handleClick = e => {
      if (ref.current && !ref.current.contains(e.target)) setOpen(false)
    }
    document.addEventListener('mousedown', handleClick)
    return () => document.removeEventListener('mousedown', handleClick)
  }, [])

  return (
    <div ref={ref} style={{ position: 'relative', display: 'block' }} onClick={e => e.stopPropagation()}>
      <button
        onClick={() => setOpen(prev => !prev)}
        style={{
          width: '100%',
          display: 'flex', alignItems: 'center', gap: '10px',
          padding: '10px 12px', border: `1px solid ${BORDER}`,
          borderRadius: '10px', background: '#fff',
          cursor: 'pointer', transition: 'border-color 0.2s',
          fontFamily: 'var(--font-body)',
        }}
        onMouseEnter={e => e.currentTarget.style.borderColor = '#d4d4d4'}
        onMouseLeave={e => e.currentTarget.style.borderColor = BORDER}
      >
        <span style={{ width: '7px', height: '7px', borderRadius: '50%', background: current.dot, flexShrink: 0 }} />
        <span style={{ fontSize: '13px', color: '#111', fontWeight: 500 }}>{current.label}</span>
        <svg
          width="14" height="14" fill="none" stroke={MUTED} strokeWidth="2" viewBox="0 0 24 24"
          style={{ marginLeft: 'auto', transform: open ? 'rotate(180deg)' : 'rotate(0)', transition: 'transform 0.2s', flexShrink: 0 }}
        >
          <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
        </svg>
      </button>

      {open && (
        <div style={{
          position: 'absolute', top: 'calc(100% + 6px)', left: 0, right: 0,
          background: '#fff', border: `1px solid ${BORDER}`,
          borderRadius: '12px', boxShadow: '0 12px 32px rgba(0,0,0,0.08)',
          zIndex: 50, overflow: 'hidden', padding: '4px',
          animation: 'dropIn 0.15s ease both',
        }}>
          {DELIVERY_OPTIONS.map(opt => (
            <button
              key={opt.value}
              onClick={() => { onChange(opt.value); setOpen(false) }}
              style={{
                width: '100%', padding: '9px 10px',
                display: 'flex', alignItems: 'center', gap: '10px',
                background: opt.value === value ? '#f6f6f6' : 'none',
                border: 'none', cursor: 'pointer', borderRadius: '8px',
                fontFamily: 'var(--font-body)', transition: 'background 0.15s',
              }}
              onMouseEnter={e => { if (opt.value !== value) e.currentTarget.style.background = '#fafafa' }}
              onMouseLeave={e => { if (opt.value !== value) e.currentTarget.style.background = 'none' }}
            >
              <span style={{ width: '7px', height: '7px', borderRadius: '50%', background: opt.dot, flexShrink: 0 }} />
              <span style={{ fontSize: '13px', color: opt.value === value ? '#111' : SOFT, fontWeight: opt.value === value ? 500 : 400 }}>
                {opt.label}
              </span>
              {opt.value === value && (
                <svg width="13" height="13" fill="none" stroke="#111" strokeWidth="2.5" viewBox="0 0 24 24" style={{ marginLeft: 'auto' }}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                </svg>
              )}
            </button>
          ))}
        </div>
      )}
    </div>
  )
}

function ImageLightbox({ image, onClose }) {
  useEffect(() => {
    if (!image) return
    const onKey = e => { if (e.key === 'Escape') onClose() }
    document.addEventListener('keydown', onKey)
    const prevOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.removeEventListener('keydown', onKey)
      document.body.style.overflow = prevOverflow
    }
  }, [image, onClose])

  if (!image) return null

  // Portal no <body>: a janela cobre a tela inteira, inclusive o menu lateral e o topo
  return createPortal(
    <div
      onClick={onClose}
      style={{
        position: 'fixed', inset: 0, zIndex: 1000,
        background: 'rgba(250,250,250,0.7)', backdropFilter: 'blur(10px)', WebkitBackdropFilter: 'blur(10px)',
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        padding: '24px', animation: 'fadeIn 0.18s ease both', cursor: 'zoom-out',
      }}
    >
      <div
        onClick={e => e.stopPropagation()}
        style={{
          position: 'relative', background: '#fff', borderRadius: '16px',
          padding: '12px', maxWidth: 'min(560px, 100%)', width: '100%',
          boxShadow: '0 24px 64px rgba(0,0,0,0.12), 0 0 0 1px rgba(0,0,0,0.04)', animation: 'zoomIn 0.2s ease both',
          cursor: 'default',
        }}
      >
        <button
          onClick={onClose}
          aria-label="Fechar"
          style={{
            position: 'absolute', top: '20px', right: '20px', zIndex: 1,
            width: '32px', height: '32px', borderRadius: '50%',
            background: 'rgba(255,255,255,0.92)', border: `1px solid ${BORDER}`,
            display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer',
          }}
        >
          <svg width="14" height="14" fill="none" stroke="#111" strokeWidth="2" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
          </svg>
        </button>
        <img
          src={image.src} alt={image.name}
          style={{ width: '100%', maxHeight: '70vh', objectFit: 'contain', borderRadius: '10px', display: 'block', background: '#fafafa' }}
        />
        {(image.name || image.category) && (
          <div style={{ padding: '14px 6px 4px', display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: '12px' }}>
            <div style={{ minWidth: 0 }}>
              <p style={{ fontSize: '14px', color: '#111', fontWeight: 500, margin: 0 }}>{image.name}</p>
              {image.category && <p style={{ fontSize: '12px', color: MUTED, margin: '2px 0 0' }}>{image.category}</p>}
            </div>
            {image.price != null && (
              <span style={{ fontSize: '14px', color: '#111', flexShrink: 0 }}>{formatBRL(image.price)}</span>
            )}
          </div>
        )}
      </div>
    </div>,
    document.body
  )
}

function SectionTitle({ children }) {
  return (
    <p style={{ fontSize: '11px', color: MUTED, margin: '0 0 10px', fontWeight: 500 }}>
      {children}
    </p>
  )
}

export default function Orders() {
  const [orders, setOrders] = useState([])
  const [loading, setLoading] = useState(true)
  const [expanded, setExpanded] = useState(null)
  const [confirming, setConfirming] = useState(false)
  const [arquivandoId, setArquivandoId] = useState(null)
  const [lightbox, setLightbox] = useState(null)

  const fetchOrders = () => {
    setLoading(true)
    api.get('/orders')
      .then(res => setOrders(res.data))
      .catch(() => setOrders([]))
      .finally(() => setLoading(false))
  }

  useEffect(() => { fetchOrders() }, [])

  const handleArquivarOne = async (id, e) => {
    e.stopPropagation()
    setArquivandoId(id)
    try {
      await api.patch(`/orders/${id}/arquivar`)
      setOrders(prev => prev.filter(o => o.id !== id))
    } catch (err) {
      console.error('Erro ao arquivar pedido', err)
    } finally {
      setArquivandoId(null)
    }
  }

  const handleArquivarAll = async () => {
    try {
      await api.post('/orders/arquivar-todos')
      setOrders([])
      setConfirming(false)
    } catch (err) {
      console.error('Erro ao arquivar todos', err)
    }
  }

  const handleDeliveryStatus = async (orderId, newStatus) => {
    try {
      await api.patch(`/orders/${orderId}/delivery-status`, { deliveryStatus: newStatus })
      setOrders(prev => prev.map(o => o.id === orderId ? { ...o, deliveryStatus: newStatus } : o))
    } catch (err) {
      console.error('Erro ao atualizar status de entrega', err)
    }
  }

  const openImage = (item, e) => {
    if (e) e.stopPropagation()
    if (!item.imageUrl) return
    setLightbox({ src: item.imageUrl, name: item.name, category: item.category, price: item.price })
  }

  const ArchiveIcon = ({ size = 14 }) => (
    <svg width={size} height={size} fill="none" stroke="currentColor" strokeWidth="1.5" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" d="M20.25 7.5l-.625 10.632a2.25 2.25 0 01-2.247 2.118H6.622a2.25 2.25 0 01-2.247-2.118L3.75 7.5M10 11.25h4M3.375 7.5h17.25c.621 0 1.125-.504 1.125-1.125v-1.5c0-.621-.504-1.125-1.125-1.125H3.375c-.621 0-1.125.504-1.125 1.125v1.5c0 .621.504 1.125 1.125 1.125z" />
    </svg>
  )

  return (
    <div style={{ animation: 'fadeUp 0.4s ease both' }}>
      <style>{`
        @keyframes fadeUp { from { opacity:0; transform:translateY(12px) } to { opacity:1; transform:translateY(0) } }
        @keyframes fadeIn { from { opacity:0 } to { opacity:1 } }
        @keyframes zoomIn { from { opacity:0; transform:scale(0.96) } to { opacity:1; transform:scale(1) } }
        @keyframes dropIn { from { opacity:0; transform:translateY(-4px) } to { opacity:1; transform:translateY(0) } }
        .archive-btn {
          display: inline-flex; align-items: center; justify-content: center; gap: 6px;
          background: #fff; border: 1px solid ${BORDER};
          border-radius: 10px; padding: 9px 12px;
          font-size: 12px; color: ${SOFT};
          cursor: pointer; transition: all 0.2s;
          font-family: var(--font-body); white-space: nowrap;
        }
        .archive-btn:hover { border-color: #cfcfcf; color: #111; }
        .archive-btn:disabled { opacity: 0.4; cursor: not-allowed; }
        .archive-all-btn {
          display: inline-flex; align-items: center; gap: 8px;
          background: #fff; color: #111; border: 1px solid ${BORDER};
          padding: 9px 16px; border-radius: 10px;
          font-size: 13px; font-weight: 500;
          cursor: pointer; transition: all 0.2s;
          font-family: var(--font-body);
        }
        .archive-all-btn:hover { border-color: #cfcfcf; background: #fafafa; }
        .confirm-btn {
          display: inline-flex; align-items: center; gap: 6px;
          background: #111; color: #fff; border: none;
          padding: 8px 14px; border-radius: 8px;
          font-size: 12px; font-weight: 500; cursor: pointer;
          font-family: var(--font-body);
        }
        .cancel-btn {
          background: none; color: ${SOFT}; border: none;
          padding: 8px 12px; border-radius: 8px;
          font-size: 12px; cursor: pointer;
          font-family: var(--font-body);
        }
        .cancel-btn:hover { background: #f4f4f4; }

        .orders-grid {
          display: grid;
          grid-template-columns: repeat(auto-fill, minmax(min(100%, 330px), 1fr));
          gap: 16px;
          align-items: start;
        }
        .ocard {
          background: #fff;
          border: 1px solid ${BORDER};
          border-radius: 16px;
          padding: 20px;
          display: flex;
          flex-direction: column;
          gap: 16px;
          transition: box-shadow 0.2s ease, border-color 0.2s ease;
        }
        .ocard:hover { box-shadow: 0 8px 24px rgba(0,0,0,0.05); border-color: #e2e2e2; }
        .ocard-head { cursor: pointer; display: flex; flex-direction: column; gap: 16px; }
        .detail-btn {
          flex: 1;
          display: inline-flex; align-items: center; justify-content: center; gap: 6px;
          background: #111; color: #fff; border: 1px solid #111;
          border-radius: 10px; padding: 9px 12px;
          font-size: 12px; font-weight: 500;
          cursor: pointer; transition: opacity 0.2s;
          font-family: var(--font-body);
        }
        .detail-btn:hover { opacity: 0.85; }
        .thumb {
          position: relative; overflow: hidden; border-radius: 10px;
          background: #f6f6f6; flex-shrink: 0; padding: 0;
          border: 1px solid ${BORDER}; cursor: zoom-in;
          transition: transform 0.2s, box-shadow 0.2s;
        }
        .thumb:hover { transform: translateY(-1px); box-shadow: 0 4px 12px rgba(0,0,0,0.08); }
        .thumb img { width: 100%; height: 100%; object-fit: cover; display: block; }
        .thumb.no-img { cursor: default; }
        .thumb.no-img:hover { transform: none; box-shadow: none; }
        .divider { height: 1px; background: ${BORDER}; }

        @media (max-width: 640px) {
          .orders-header { flex-direction: column !important; align-items: stretch !important; }
          .archive-all-btn { width: 100%; justify-content: center; }
        }
      `}</style>

      {/* Header */}
      <div className="orders-header" style={{ display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between', marginBottom: '28px', flexWrap: 'wrap', gap: '16px' }}>
        <div>
          <h1 style={{ fontFamily: 'var(--font-display)', fontSize: 'clamp(1.6rem, 3vw, 2.1rem)', fontWeight: 400, color: '#111', margin: 0, letterSpacing: '-0.5px' }}>
            Pedidos
          </h1>
          <p style={{ fontSize: '13px', color: MUTED, margin: '6px 0 0' }}>
            {!loading && <><strong style={{ color: '#111', fontWeight: 500 }}>{orders.length}</strong> {orders.length === 1 ? 'pedido concluído' : 'pedidos concluídos'} · </>}
            Pedidos arquivados ficam salvos no <strong style={{ color: SOFT, fontWeight: 500 }}>Faturamento</strong>
          </p>
        </div>

        {!confirming ? (
          <button className="archive-all-btn" onClick={() => setConfirming(true)}>
            <ArchiveIcon size={15} />
            Arquivar todos
          </button>
        ) : (
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px', background: '#fff', border: `1px solid ${BORDER}`, borderRadius: '12px', padding: '8px 8px 8px 14px', flexWrap: 'wrap' }}>
            <span style={{ fontSize: '13px', color: SOFT, marginRight: '6px' }}>Arquivar todos os pedidos?</span>
            <button className="cancel-btn" onClick={() => setConfirming(false)}>Cancelar</button>
            <button className="confirm-btn" onClick={handleArquivarAll}>
              <ArchiveIcon size={13} />
              Confirmar
            </button>
          </div>
        )}
      </div>

      {loading ? (
        <div style={{ background: '#fff', border: `1px solid ${BORDER}`, borderRadius: '16px', padding: '60px 0', textAlign: 'center', color: MUTED, fontSize: '14px' }}>
          Carregando pedidos...
        </div>
      ) : orders.length === 0 ? (
        <div style={{ background: '#fff', border: `1px solid ${BORDER}`, borderRadius: '16px', display: 'flex', flexDirection: 'column', alignItems: 'center', padding: '80px 0', gap: '10px' }}>
          <svg width="26" height="26" fill="none" stroke="#c8c8c8" strokeWidth="1.4" viewBox="0 0 24 24" style={{ marginBottom: '6px' }}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
          </svg>
          <p style={{ fontSize: '14px', color: '#111', margin: 0, fontWeight: 500 }}>Nenhum pedido pendente</p>
          <p style={{ fontSize: '13px', color: MUTED, margin: 0 }}>Os novos pedidos aparecerão aqui</p>
        </div>
      ) : (
        <div className="orders-grid">
          {orders.map((order, idx) => {
            const status = DELIVERY_OPTIONS.find(o => o.value === (order.deliveryStatus || 'in_preparation')) || DELIVERY_OPTIONS[0]
            const isOpen = expanded === idx
            const previewItems = order.items.slice(0, 3)
            const extra = order.items.length - previewItems.length

            // Endereço salvo no pedido; para pedidos antigos, usa o do cadastro do cliente
            const retirada = order.freteServico === 'retirada'
            const endereco = retirada ? null : order.rua
              ? { cep: order.cep, rua: order.rua, numero: order.numero, complemento: order.complemento, bairro: order.bairro, cidade: order.cidade, estado: order.estado }
              : order.user?.rua
                ? { cep: order.user.cep, rua: order.user.rua, numero: order.user.numero, complemento: null, bairro: order.user.bairro, cidade: order.user.cidade, estado: order.user.estado }
                : null
            const enderecoDoCadastro = !order.rua && !!endereco

            return (
              <div key={order.id || idx} className="ocard">

                {/* Cabeçalho clicável do card */}
                <div className="ocard-head" onClick={() => setExpanded(isOpen ? null : idx)}>

                  {/* Número, data e status */}
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '10px' }}>
                    <p style={{ fontSize: '12px', color: MUTED, margin: 0 }}>
                      <span style={{ color: '#111', fontWeight: 600, fontVariantNumeric: 'tabular-nums' }}>
                        #{String(idx + 1).padStart(4, '0')}
                      </span>
                      <span style={{ margin: '0 6px', color: '#d4d4d4' }}>·</span>
                      {new Date(order.criadoEm).toLocaleDateString('pt-BR')}
                    </p>
                    <span style={{
                      display: 'inline-flex', alignItems: 'center', gap: '6px',
                      fontSize: '12px', color: SOFT, fontWeight: 500, flexShrink: 0,
                    }}>
                      <span style={{ width: '7px', height: '7px', borderRadius: '50%', background: status.dot }} />
                      {status.label}
                    </span>
                  </div>

                  {/* Cliente */}
                  <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                    <div style={{
                      width: '34px', height: '34px', borderRadius: '50%',
                      background: '#f4f4f4',
                      display: 'flex', alignItems: 'center', justifyContent: 'center',
                      fontSize: '13px', fontWeight: 600, color: '#111', flexShrink: 0,
                    }}>
                      {(order.user?.name || '—').charAt(0).toUpperCase()}
                    </div>
                    <div style={{ minWidth: 0 }}>
                      <p style={{ fontSize: '14px', color: '#111', margin: 0, fontWeight: 500, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                        {order.user?.name || '—'}
                      </p>
                      {order.user?.telefone && (
                        <p style={{ fontSize: '12px', color: MUTED, margin: '1px 0 0' }}>{order.user.telefone}</p>
                      )}
                    </div>
                  </div>

                  {/* Prévia dos itens (clique na foto para ampliar) */}
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    {previewItems.map((item, i) => (
                      <button
                        key={i}
                        type="button"
                        className={item.imageUrl ? 'thumb' : 'thumb no-img'}
                        style={{ width: '44px', height: '44px' }}
                        onClick={e => openImage(item, e)}
                        title={item.imageUrl ? `Ver foto: ${item.name}` : item.name}
                      >
                        {item.imageUrl && <img src={item.imageUrl} alt={item.name} />}
                      </button>
                    ))}
                    {extra > 0 && (
                      <div style={{ width: '44px', height: '44px', borderRadius: '10px', background: '#f4f4f4', color: SOFT, fontSize: '12px', fontWeight: 500, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                        +{extra}
                      </div>
                    )}
                    <span style={{ fontSize: '13px', color: MUTED, marginLeft: '4px' }}>
                      {order.items.length} {order.items.length === 1 ? 'produto' : 'produtos'}
                    </span>
                  </div>
                </div>

                <div className="divider" />

                {/* Total e ações */}
                <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' }}>
                    <div>
                      <span style={{ fontSize: '13px', color: MUTED }}>Total</span>
                      {order.frete === 0 && (
                        <span style={{ fontSize: '12px', color: '#16a34a', marginLeft: '8px' }}>{retirada ? 'Retirada na loja' : 'Frete grátis'}</span>
                      )}
                      {order.frete > 0 && (
                        <span style={{ fontSize: '12px', color: MUTED, marginLeft: '8px' }}>Frete {formatBRL(order.frete)}</span>
                      )}
                    </div>
                    <span style={{ fontFamily: 'var(--font-display)', fontSize: '22px', color: '#111', fontWeight: 400, letterSpacing: '-0.5px' }}>
                      {formatBRL(order.total)}
                    </span>
                  </div>

                  <div style={{ display: 'flex', gap: '8px' }}>
                    <button className="detail-btn" onClick={() => setExpanded(isOpen ? null : idx)}>
                      {isOpen ? 'Ocultar detalhes' : 'Ver detalhes'}
                      <svg width="13" height="13" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"
                        style={{ transform: isOpen ? 'rotate(180deg)' : 'rotate(0)', transition: 'transform 0.2s' }}>
                        <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
                      </svg>
                    </button>
                    <button className="archive-btn" onClick={e => handleArquivarOne(order.id, e)} disabled={arquivandoId === order.id}>
                      <ArchiveIcon size={13} />
                      {arquivandoId === order.id ? 'Arquivando...' : 'Arquivar'}
                    </button>
                  </div>
                </div>

                {/* Detalhes expandidos */}
                {isOpen && (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '18px', animation: 'fadeIn 0.2s ease both' }}>
                    <div className="divider" />

                    {/* Status de entrega */}
                    <div>
                      <SectionTitle>Status de entrega</SectionTitle>
                      <DeliveryDropdown
                        value={order.deliveryStatus || 'in_preparation'}
                        onChange={newStatus => handleDeliveryStatus(order.id, newStatus)}
                      />
                    </div>

                    {/* Dados do cliente */}
                    {order.user && (
                      <div>
                        <SectionTitle>Cliente</SectionTitle>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                          <span style={{ fontSize: '13px', color: '#111', fontWeight: 500 }}>{order.user.name}</span>
                          <span style={{ fontSize: '13px', color: SOFT, wordBreak: 'break-all' }}>{order.user.email}</span>
                          {order.user.telefone && (
                            <span style={{ fontSize: '13px', color: SOFT }}>{order.user.telefone}</span>
                          )}
                        </div>
                      </div>
                    )}

                    {/* Forma de entrega */}
                    {order.freteNome && (
                      <div>
                        <SectionTitle>Forma de entrega</SectionTitle>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                          <span style={{ fontSize: '13px', color: '#111', fontWeight: 500 }}>
                            {order.freteNome} · {order.frete > 0 ? formatBRL(order.frete) : 'Grátis'}
                          </span>
                          {order.fretePrazo && (
                            <span style={{ fontSize: '13px', color: SOFT }}>Prazo: {order.fretePrazo} {order.fretePrazo === 1 ? 'dia útil' : 'dias úteis'}</span>
                          )}
                          {order.cpf && (
                            <span style={{ fontSize: '13px', color: SOFT }}>CPF para a etiqueta: {formatCPF(order.cpf)}</span>
                          )}
                        </div>
                      </div>
                    )}

                    {/* Endereço de entrega */}
                    <div>
                      <SectionTitle>Endereço de entrega</SectionTitle>
                      {endereco ? (
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                          <span style={{ fontSize: '13px', color: '#111', fontWeight: 500 }}>
                            {endereco.rua}, {endereco.numero}
                            {endereco.complemento ? ` — ${endereco.complemento}` : ''}
                          </span>
                          {endereco.bairro && (
                            <span style={{ fontSize: '13px', color: SOFT }}>{endereco.bairro}</span>
                          )}
                          <span style={{ fontSize: '13px', color: SOFT }}>
                            {endereco.cidade}{endereco.estado ? ` - ${endereco.estado}` : ''}
                            {endereco.cep ? <span style={{ color: MUTED }}> · CEP {endereco.cep}</span> : null}
                          </span>
                          {enderecoDoCadastro && (
                            <span style={{ fontSize: '12px', color: '#d97706', marginTop: '4px' }}>
                              Pedido antigo: endereço atual do cadastro do cliente
                            </span>
                          )}
                        </div>
                      ) : (
                        <p style={{ fontSize: '13px', color: MUTED, margin: 0 }}>{retirada ? 'O cliente vai retirar na loja' : 'Endereço não informado'}</p>
                      )}
                    </div>

                    {/* Itens */}
                    <div>
                      <SectionTitle>Itens do pedido</SectionTitle>
                      <div style={{ display: 'flex', flexDirection: 'column' }}>
                        {order.items.map((item, i) => (
                          <div key={i} style={{
                            display: 'flex', alignItems: 'center', gap: '12px', padding: '10px 0',
                            borderTop: i === 0 ? 'none' : `1px solid ${BORDER}`,
                          }}>
                            <button
                              type="button"
                              className={item.imageUrl ? 'thumb' : 'thumb no-img'}
                              style={{ width: '44px', height: '52px' }}
                              onClick={e => openImage(item, e)}
                              title={item.imageUrl ? `Ver foto: ${item.name}` : item.name}
                            >
                              {item.imageUrl && <img src={item.imageUrl} alt={item.name} />}
                            </button>
                            <div style={{ flex: 1, minWidth: 0 }}>
                              <p style={{ fontSize: '13px', color: '#111', margin: 0, fontWeight: 500, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{item.name}</p>
                              <p style={{ fontSize: '12px', color: MUTED, margin: '2px 0 0' }}>{item.category} · Qtd. {item.qty}</p>
                            </div>
                            <p style={{ fontSize: '13px', color: '#111', margin: 0, flexShrink: 0 }}>
                              {formatBRL(item.subtotal)}
                            </p>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                )}
              </div>
            )
          })}
        </div>
      )}

      <ImageLightbox image={lightbox} onClose={() => setLightbox(null)} />
    </div>
  )
}