import { useState, useEffect } from 'react'
import { useAuth } from '../../context/AuthContext'
import { useNavigate } from 'react-router-dom'
import api from '../../services/api'

const quickActions = [
  { label: 'Adicionar produto', desc: 'Cadastrar novo item', to: '/admin/products', icon: 'M12 4v16m8-8H4' },
  { label: 'Ver pedidos', desc: 'Gerenciar pedidos', to: '/admin/orders', icon: 'M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2' },
  { label: 'Estoque', desc: 'Atualizar quantidades', to: '/admin/stock', icon: 'M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10' },
]

export default function Dashboard() {
  const { admin } = useAuth()
  const navigate = useNavigate()
  const [products, setProducts] = useState([])
  const [orders, setOrders] = useState([])
  const [loading, setLoading] = useState(true)
  const [hideRevenue, setHideRevenue] = useState(() => {
    try { return localStorage.getItem('wlbiju_hide_revenue') === '1' } catch { return false }
  })

  const toggleRevenue = () => {
    const next = !hideRevenue
    setHideRevenue(next)
    try { localStorage.setItem('wlbiju_hide_revenue', next ? '1' : '0') } catch { /* sem armazenamento */ }
  }

  const hour = new Date().getHours()
  const greeting = hour < 12 ? 'Bom dia' : hour < 18 ? 'Boa tarde' : 'Boa noite'

  useEffect(() => {
    Promise.all([
      api.get('/products'),
      api.get('/orders'),
    ])
      .then(([prodRes, ordRes]) => {
        setProducts(prodRes.data)
        setOrders(ordRes.data)
      })
      .catch(() => {})
      .finally(() => setLoading(false))
  }, [])

  const totalProdutos = products.length
  const totalPedidos = orders.length
  const estoquesBaixos = products.filter(p => p.stock < 5).length
  const receita = products.reduce((acc, p) => acc + (p.price * p.stock), 0)

  const metrics = [
    {
      label: 'Receita potencial',
      value: hideRevenue ? 'R$ ••••••' : loading ? '...' : `R$ ${receita.toFixed(2)}`,
      sub: 'Valor total em estoque',
      icon: 'M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z',
      featured: true,
    },
    {
      label: 'Pedidos',
      value: loading ? '...' : totalPedidos,
      sub: 'Pendentes de arquivar',
      icon: 'M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2',
    },
    {
      label: 'Produtos',
      value: loading ? '...' : totalProdutos,
      sub: 'Cadastrados',
      icon: 'M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4',
    },
    {
      label: 'Estoque crítico',
      value: loading ? '...' : estoquesBaixos,
      sub: 'Itens com menos de 5 un.',
      icon: 'M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z',
      alert: estoquesBaixos > 0,
    },
  ]

  const stockColor = (s) => (s < 5 ? '#dc2626' : s < 10 ? '#d97706' : '#16a34a')
  const stockBg = (s) => (s < 5 ? '#fef2f2' : s < 10 ? '#fffbeb' : '#f0fdf4')

  return (
    <div style={{ animation: 'fadeUp 0.5s ease both', maxWidth: '1200px' }}>
      <style>{`
        @keyframes fadeUp { from { opacity:0; transform:translateY(16px) } to { opacity:1; transform:translateY(0) } }

        .dash-metrics {
          display: grid;
          grid-template-columns: repeat(auto-fit, minmax(min(100%, 230px), 1fr));
          gap: 18px;
          margin-bottom: 28px;
        }
        .dash-metric {
          background: #fff;
          border: 1px solid #efefef;
          border-radius: 18px;
          padding: 24px;
          transition: box-shadow 0.25s ease, transform 0.25s ease;
        }
        .dash-metric:hover {
          box-shadow: 0 12px 34px rgba(0,0,0,0.06);
          transform: translateY(-2px);
        }
        .dash-metric.featured {
          background: #111;
          border-color: #111;
        }
        .dash-metric.alert { border-color: rgba(220,38,38,0.25); }

        .dash-icon {
          width: 38px; height: 38px;
          border-radius: 12px;
          background: #f5f5f5;
          display: flex; align-items: center; justify-content: center;
          flex-shrink: 0;
        }
        .dash-metric.featured .dash-icon { background: rgba(255,255,255,0.12); }
        .dash-metric.alert .dash-icon { background: #fef2f2; }

        .dash-eye {
          display: flex; align-items: center; justify-content: center;
          width: 32px; height: 32px; margin: -8px 0;
          background: none; border: none; border-radius: 8px;
          color: rgba(255,255,255,0.6); cursor: pointer; flex-shrink: 0;
          transition: color 0.2s, background 0.2s;
        }
        .dash-eye:hover { color: #fff; background: rgba(255,255,255,0.1); }

        .dash-card {
          background: #fff;
          border: 1px solid #efefef;
          border-radius: 18px;
          padding: 28px;
          margin-bottom: 28px;
        }

        .dash-actions {
          display: grid;
          grid-template-columns: repeat(auto-fit, minmax(min(100%, 200px), 1fr));
          gap: 14px;
        }
        .dash-action {
          display: flex; align-items: center; gap: 14px;
          padding: 16px 18px;
          background: #fafafa;
          border: 1px solid #f0f0f0;
          border-radius: 14px;
          cursor: pointer;
          text-align: left;
          font-family: var(--font-body);
          transition: background 0.2s, border-color 0.2s, transform 0.2s;
        }
        .dash-action:hover {
          background: #fff;
          border-color: #111;
          transform: translateY(-1px);
        }
        .dash-action .arrow { margin-left: auto; color: #ccc; transition: transform 0.2s, color 0.2s; }
        .dash-action:hover .arrow { transform: translateX(3px); color: #111; }

        .dash-prod {
          display: flex; align-items: center; gap: 16px;
          padding: 12px 14px;
          border-radius: 14px;
          transition: background 0.2s;
        }
        .dash-prod:hover { background: #fafafa; }
        .dash-prod + .dash-prod { border-top: 1px solid #f6f6f6; }

        .dash-more {
          background: none; border: none; color: #888;
          font-size: 13px; cursor: pointer; padding: 14px 0 0;
          font-family: var(--font-body); text-align: center; width: 100%;
          transition: color 0.2s;
        }
        .dash-more:hover { color: #111; }

        @media (max-width: 640px) {
          .dash-card { padding: 20px; border-radius: 16px; }
          .dash-metric { padding: 20px; border-radius: 16px; }
        }
      `}</style>

      <div style={{ marginBottom: '36px' }}>
        <p style={{ fontSize: '13px', color: '#a1a1aa', margin: '0 0 6px', letterSpacing: '0.3px' }}>{greeting},</p>
        <h1 style={{ fontFamily: 'var(--font-display)', fontSize: 'clamp(2rem, 4vw, 2.8rem)', fontWeight: 300, color: '#111', letterSpacing: '-1px', margin: 0, lineHeight: 1.1 }}>
          {admin?.name}
        </h1>
      </div>

      <div className="dash-metrics">
        {metrics.map(({ label, value, sub, icon, alert, featured }) => (
          <div key={label} className={`dash-metric${featured ? ' featured' : ''}${alert ? ' alert' : ''}`}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '28px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '4px', minWidth: 0 }}>
                <span style={{ fontSize: '11px', color: featured ? 'rgba(255,255,255,0.55)' : '#a1a1aa', letterSpacing: '1.2px', textTransform: 'uppercase', fontWeight: 500 }}>{label}</span>
                {featured && (
                  <button type="button" className="dash-eye" onClick={toggleRevenue} aria-label={hideRevenue ? 'Mostrar valor' : 'Ocultar valor'} title={hideRevenue ? 'Mostrar valor' : 'Ocultar valor'}>
                    <svg width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.5" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z" />
                      <circle cx="12" cy="12" r="3" />
                      {hideRevenue && <path strokeLinecap="round" d="M4 4l16 16" />}
                    </svg>
                  </button>
                )}
              </div>
              <div className="dash-icon">
                <svg width="17" height="17" fill="none" stroke={featured ? '#fff' : alert ? '#dc2626' : '#666'} strokeWidth="1.5" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" d={icon} />
                </svg>
              </div>
            </div>
            <p style={{
              fontSize: 'clamp(26px, 3vw, 34px)', fontWeight: 300,
              color: featured ? '#fff' : alert ? '#dc2626' : '#111',
              fontFamily: 'var(--font-display)', letterSpacing: '-1.2px',
              margin: '0 0 6px', lineHeight: 1.1, wordBreak: 'break-word',
            }}>{value}</p>
            <p style={{ fontSize: '12px', color: featured ? 'rgba(255,255,255,0.5)' : '#a1a1aa', margin: 0 }}>{sub}</p>
          </div>
        ))}
      </div>

      <div className="dash-card">
        <h2 style={{ fontFamily: 'var(--font-display)', fontSize: '22px', fontWeight: 300, color: '#111', margin: '0 0 20px', letterSpacing: '-0.4px' }}>
          Ações rápidas
        </h2>
        <div className="dash-actions">
          {quickActions.map(({ label, desc, to, icon }) => (
            <button key={to} className="dash-action" onClick={() => navigate(to)}>
              <div style={{ width: '40px', height: '40px', borderRadius: '12px', background: '#fff', border: '1px solid #eee', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                <svg width="17" height="17" fill="none" stroke="#111" strokeWidth="1.5" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" d={icon} />
                </svg>
              </div>
              <div>
                <p style={{ fontSize: '14px', fontWeight: 500, color: '#111', margin: '0 0 2px' }}>{label}</p>
                <p style={{ fontSize: '12px', color: '#a1a1aa', margin: 0 }}>{desc}</p>
              </div>
              <svg className="arrow" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.8" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
              </svg>
            </button>
          ))}
        </div>
      </div>

      <div className="dash-card" style={{ marginBottom: 0 }}>
        <h2 style={{ fontFamily: 'var(--font-display)', fontSize: '22px', fontWeight: 300, color: '#111', margin: '0 0 16px', letterSpacing: '-0.4px' }}>
          Produtos recentes
        </h2>
        {loading ? (
          <p style={{ fontSize: '14px', color: '#aaa', textAlign: 'center', padding: '32px 0' }}>Carregando...</p>
        ) : products.length === 0 ? (
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', padding: '48px 0', gap: '10px' }}>
            <svg width="36" height="36" fill="none" stroke="#ddd" strokeWidth="1" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4" />
            </svg>
            <p style={{ fontSize: '14px', color: '#aaa', margin: 0 }}>Nenhum produto ainda</p>
          </div>
        ) : (
          <div>
            {products.slice(0, 5).map(p => (
              <div key={p.id} className="dash-prod">
                {p.imageUrl ? (
                  <img src={p.imageUrl} alt={p.name} style={{ width: '48px', height: '48px', objectFit: 'cover', borderRadius: '12px', border: '1px solid #f0f0f0', flexShrink: 0 }} />
                ) : (
                  <div style={{ width: '48px', height: '48px', borderRadius: '12px', background: '#f5f5f5', border: '1px solid #f0f0f0', flexShrink: 0 }} />
                )}
                <div style={{ flex: 1, minWidth: 0 }}>
                  <p style={{ fontSize: '14px', color: '#111', margin: '0 0 3px', fontWeight: 500, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{p.name}</p>
                  <p style={{ fontSize: '12px', color: '#a1a1aa', margin: 0 }}>{p.category}</p>
                </div>
                <div style={{ textAlign: 'right', flexShrink: 0, display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: '5px' }}>
                  <p style={{ fontSize: '14px', color: '#111', margin: 0, fontWeight: 500 }}>R$ {parseFloat(p.price).toFixed(2)}</p>
                  <span style={{ fontSize: '11px', fontWeight: 600, padding: '2px 9px', borderRadius: '20px', background: stockBg(p.stock), color: stockColor(p.stock) }}>
                    {p.stock} un.
                  </span>
                </div>
              </div>
            ))}
            {products.length > 5 && (
              <button className="dash-more" onClick={() => navigate('/admin/products')}>
                Ver todos os {products.length} produtos →
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  )
}