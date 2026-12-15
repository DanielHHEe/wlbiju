import { useState, useEffect } from 'react'
import api from '../../services/api'

export default function Stock() {
  const [products, setProducts] = useState([])
  const [fetching, setFetching] = useState(true)
  const [editing, setEditing] = useState(null)
  const [newStock, setNewStock] = useState('')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => { fetchProducts() }, [])

  const fetchProducts = async () => {
    try {
      const { data } = await api.get('/products')
      setProducts(data)
    } catch {
      setError('Erro ao carregar estoque.')
    } finally {
      setFetching(false)
    }
  }

  const handleSaveStock = async (id) => {
    setSaving(true)
    try {
      const { data } = await api.patch(`/products/${id}/stock`, { stock: newStock })
      setProducts(products.map(p => p.id === id ? { ...p, stock: data.stock } : p))
      setEditing(null)
      setNewStock('')
    } catch {
      setError('Erro ao atualizar estoque.')
    } finally {
      setSaving(false)
    }
  }

  const low = products.filter(p => p.stock < 5).length
  const medium = products.filter(p => p.stock >= 5 && p.stock < 10).length
  const ok = products.filter(p => p.stock >= 10).length

  const getStatus = (stock) => {
    if (stock < 5) return { label: stock <= 0 ? 'Esgotado' : 'Crítico', color: '#e53e3e', bg: 'rgba(229,62,62,0.08)' }
    if (stock < 10) return { label: 'Baixo', color: '#f59e0b', bg: 'rgba(245,158,11,0.1)' }
    return { label: 'Normal', color: '#22c55e', bg: 'rgba(34,197,94,0.1)' }
  }

  return (
    <div style={{ animation: 'fadeUp 0.4s ease both', padding: '0 0 32px' }}>
      <style>{`
        @keyframes fadeUp { from { opacity:0; transform:translateY(16px) } to { opacity:1; transform:translateY(0) } }
        input[type="number"]:focus { border-color: #111 !important; }
        .stock-stats-grid { display: grid; grid-template-columns: repeat(2, 1fr); gap: 12px; margin-bottom: 28px; }
        @media (min-width: 640px) { .stock-stats-grid { grid-template-columns: repeat(4, 1fr); gap: 16px; } }

        .stock-grid {
          display: grid;
          grid-template-columns: repeat(auto-fill, minmax(min(100%, 340px), 1fr));
          gap: 20px;
        }
        .scard {
          background: #fff;
          border: 1px solid #efefef;
          border-radius: 18px;
          padding: 26px;
          display: flex;
          flex-direction: column;
          gap: 22px;
          transition: box-shadow 0.25s ease, border-color 0.25s ease;
        }
        .scard:hover { box-shadow: 0 10px 34px rgba(0,0,0,0.06); border-color: #e6e6e6; }

        .stock-edit-row { display: flex; gap: 8px; align-items: center; }
        .stock-edit-row input {
          width: 0; flex: 1; min-width: 0;
          padding: 8px 12px; border: 1px solid #e8e8e8; border-radius: 8px;
          font-size: 16px; color: #111; outline: none; font-family: var(--font-body);
        }
        .btn-save { padding: 8px 16px; background: #111; color: #fff; border: none; border-radius: 8px; font-size: 12px; font-weight: 500; cursor: pointer; font-family: var(--font-body); }
        .btn-save:hover { background: #333; }
        .btn-save:disabled { opacity: 0.6; cursor: not-allowed; }
        .btn-cancel { padding: 8px 12px; background: none; color: #999; border: none; border-radius: 8px; font-size: 12px; cursor: pointer; font-family: var(--font-body); }
        .btn-cancel:hover { color: #111; }

        .btn-ajustar {
          display: inline-flex; align-items: center; gap: 6px;
          align-self: flex-start;
          padding: 4px 0; background: none; border: none;
          font-size: 12px; color: #888; letter-spacing: 0.3px;
          cursor: pointer; font-family: var(--font-body);
          border-bottom: 1px solid transparent;
          transition: color 0.2s, border-color 0.2s;
        }
        .btn-ajustar:hover { color: #111; border-bottom-color: #111; }

        .category-badge { font-size: 11px; padding: 3px 10px; background: #f6f6f6; color: #777; border-radius: 20px; white-space: nowrap; }
        .status-badge { font-size: 11px; padding: 4px 10px; border-radius: 20px; font-weight: 600; white-space: nowrap; }

        @media (max-width: 640px) {
          .stock-grid { grid-template-columns: 1fr; }
          .scard { padding: 22px; }
        }
      `}</style>

      <div style={{ marginBottom: '32px' }}>
        <p style={{ fontSize: '13px', color: '#aaa', marginBottom: '4px' }}>Gerenciamento</p>
        <h1 style={{ fontFamily: 'var(--font-display)', fontSize: 'clamp(1.6rem, 3vw, 2.2rem)', fontWeight: 300, color: '#111', margin: 0, letterSpacing: '-0.5px' }}>
          Estoque
        </h1>
      </div>

      {error && (
        <div style={{ padding: '12px 16px', background: 'rgba(229,62,62,0.06)', border: '1px solid rgba(229,62,62,0.2)', borderRadius: '6px', fontSize: '13px', color: '#e53e3e', marginBottom: '16px' }}>
          {error}
        </div>
      )}

      <div className="stock-stats-grid">
        {[
          { label: 'Estoque crítico', value: low, color: '#e53e3e', desc: 'Menos de 5 un.' },
          { label: 'Estoque baixo', value: medium, color: '#f59e0b', desc: 'Entre 5 e 9 un.' },
          { label: 'Estoque ok', value: ok, color: '#22c55e', desc: '10 ou mais un.' },
          { label: 'Total produtos', value: products.length, color: '#111', desc: 'Cadastrados' },
        ].map(({ label, value, color, desc }) => (
          <div key={label} style={{ background: '#fff', border: '1px solid #efefef', borderRadius: '16px', padding: '18px 20px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '10px' }}>
              <div style={{ width: '7px', height: '7px', borderRadius: '50%', background: color, flexShrink: 0 }} />
              <span style={{ fontSize: '10px', color: '#aaa', letterSpacing: '0.5px', textTransform: 'uppercase', lineHeight: 1.3 }}>{label}</span>
            </div>
            <p style={{ fontSize: '28px', fontWeight: 300, color, fontFamily: 'var(--font-display)', letterSpacing: '-1px', margin: '0 0 2px' }}>{value}</p>
            <p style={{ fontSize: '11px', color: '#aaa', margin: 0 }}>{desc}</p>
          </div>
        ))}
      </div>

      {fetching ? (
        <div style={{ background: '#fff', border: '1px solid #e8e8e8', borderRadius: '8px', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '64px 0' }}>
          <p style={{ fontSize: '14px', color: '#aaa' }}>Carregando...</p>
        </div>
      ) : products.length === 0 ? (
        <div style={{ background: '#fff', border: '1px solid #e8e8e8', borderRadius: '8px', display: 'flex', flexDirection: 'column', alignItems: 'center', padding: '64px 0', gap: '10px' }}>
          <svg width="36" height="36" fill="none" stroke="#ddd" strokeWidth="1" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" />
          </svg>
          <p style={{ fontSize: '14px', color: '#aaa', margin: 0 }}>Nenhum produto cadastrado</p>
          <p style={{ fontSize: '12px', color: '#ccc', margin: 0 }}>Cadastre produtos para ver o estoque aqui</p>
        </div>
      ) : (
        <div className="stock-grid">
          {products.map(p => {
            const status = getStatus(p.stock)
            const pct = Math.max(0, Math.min(100, (p.stock / 20) * 100))
            return (
              <div key={p.id} className="scard">

                {/* Produto */}
                <div style={{ display: 'flex', gap: '16px', alignItems: 'center' }}>
                  {p.imageUrl ? (
                    <img src={p.imageUrl} alt={p.name} style={{ width: '76px', height: '76px', objectFit: 'cover', borderRadius: '14px', flexShrink: 0 }} />
                  ) : (
                    <div style={{ width: '76px', height: '76px', borderRadius: '14px', background: '#f6f6f6', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                      <svg width="22" height="22" fill="none" stroke="#ccc" strokeWidth="1.5" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                      </svg>
                    </div>
                  )}
                  <div style={{ minWidth: 0, flex: 1 }}>
                    <p style={{
                      fontSize: '16px', fontWeight: 500, color: '#111', margin: '0 0 8px', lineHeight: 1.3,
                      display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden',
                    }}>
                      {p.name}
                    </p>
                    <span className="category-badge">{p.category}</span>
                  </div>
                </div>

                {/* Estoque atual */}
                <div>
                  <div style={{ display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between', marginBottom: '14px' }}>
                    <div>
                      <p style={{ fontSize: '10px', letterSpacing: '1.5px', textTransform: 'uppercase', color: '#a1a1aa', margin: '0 0 8px', fontWeight: 600 }}>
                        Estoque atual
                      </p>
                      <p style={{ fontFamily: 'var(--font-display)', fontSize: '44px', fontWeight: 300, color: '#111', margin: 0, letterSpacing: '-1.5px', lineHeight: 1 }}>
                        {p.stock}
                        <span style={{ fontSize: '14px', color: '#a1a1aa', marginLeft: '8px', letterSpacing: 0 }}>un.</span>
                      </p>
                    </div>
                    <span className="status-badge" style={{ background: status.bg, color: status.color }}>{status.label}</span>
                  </div>

                  <div style={{ height: '4px', background: '#f4f4f5', borderRadius: '99px', overflow: 'hidden' }}>
                    <div style={{ width: `${pct}%`, height: '100%', background: status.color, borderRadius: '99px', transition: 'width 0.4s ease' }} />
                  </div>
                </div>

                {/* Ajustar */}
                {editing === p.id ? (
                  <div className="stock-edit-row">
                    <input type="number" min="0" value={newStock} onChange={e => setNewStock(e.target.value)} autoFocus />
                    <button className="btn-save" onClick={() => handleSaveStock(p.id)} disabled={saving}>{saving ? '...' : 'Salvar'}</button>
                    <button className="btn-cancel" onClick={() => { setEditing(null); setNewStock('') }}>Cancelar</button>
                  </div>
                ) : (
                  <button className="btn-ajustar" onClick={() => { setEditing(p.id); setNewStock(p.stock) }}>
                    <svg width="13" height="13" fill="none" stroke="currentColor" strokeWidth="1.5" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" d="M16.862 4.487l1.687-1.688a1.875 1.875 0 112.652 2.652L10.582 16.07a4.5 4.5 0 01-1.897 1.13L6 18l.8-2.685a4.5 4.5 0 011.13-1.897l8.932-8.931zm0 0L19.5 7.125M18 14v4.75A2.25 2.25 0 0115.75 21H5.25A2.25 2.25 0 013 18.75V8.25A2.25 2.25 0 015.25 6H10" />
                    </svg>
                    Ajustar estoque
                  </button>
                )}
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}