import { useState, useEffect } from 'react'
import { createPortal } from 'react-dom'
import api from '../../services/api'
import { supabase } from '../../services/supabase'
import Toast from '../../components/Toast'

const empty = { name: '', price: '', category: '', description: '', stock: '', imageUrl: '', pesoGramas: '', altura: '', largura: '', comprimento: '' }
const categories = [
  'Colares',
  'Brincos',
  'Pulseiras',
  'Anéis',
  'Tornozeleiras',
  'Conjuntos',
  'Piercing Fake',
  'Relógios',
  'Bolsas',
  'Cintos',
  'Óculos',
  'Linha Masculina',
  'Perfumaria',
]

export default function Products() {
  const [products, setProducts] = useState([])
  const [showForm, setShowForm] = useState(false)
  const [form, setForm] = useState(empty)
  const [editId, setEditId] = useState(null)
  const [loading, setLoading] = useState(false)
  const [fetching, setFetching] = useState(true)
  const [error, setError] = useState('')
  const [photos, setPhotos] = useState([])
  const [uploading, setUploading] = useState(false)
  const [modalImg, setModalImg] = useState(null)
  const [toast, setToast] = useState(null)

  const showToast = (message, type = 'success') => setToast({ message, type })

  useEffect(() => { fetchProducts() }, [])

  useEffect(() => {
    if (modalImg) {
      document.body.style.overflow = 'hidden'
    } else {
      document.body.style.overflow = ''
    }
    return () => { document.body.style.overflow = '' }
  }, [modalImg])

  const fetchProducts = async () => {
    try {
      const { data } = await api.get('/products')
      setProducts(data)
    } catch {
      setError('Erro ao carregar produtos.')
    } finally {
      setFetching(false)
    }
  }

  const handleImageChange = (e) => {
    const files = Array.from(e.target.files || [])
    if (!files.length) return
    const novas = files.map(file => ({
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      file,
      preview: URL.createObjectURL(file),
    }))
    setPhotos(prev => [...prev, ...novas])
    e.target.value = ''
  }

  const removePhoto = (index) => setPhotos(prev => prev.filter((_, i) => i !== index))

  const makeCover = (index) => setPhotos(prev => {
    const copy = [...prev]
    const [item] = copy.splice(index, 1)
    return [item, ...copy]
  })

  const uploadImages = async () => {
    setUploading(true)
    try {
      const urls = []
      for (const ph of photos) {
        if (ph.url) { urls.push(ph.url); continue }
        const ext = ph.file.name.split('.').pop()
        const fileName = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`
        const { error } = await supabase.storage
          .from('Products')
          .upload(fileName, ph.file, { upsert: true })
        if (error) throw error
        const { data } = supabase.storage.from('Products').getPublicUrl(fileName)
        urls.push(data.publicUrl)
      }
      return urls
    } catch (err) {
      console.error(err)
      setError('Erro ao fazer upload das imagens.')
      return null
    } finally {
      setUploading(false)
    }
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setLoading(true)
    setError('')
    try {
      const urls = await uploadImages()
      if (urls === null) return
      const payload = { ...form, images: urls, imageUrl: urls[0] || null }
      if (editId) {
        const { data } = await api.put(`/products/${editId}`, payload)
        setProducts(products.map(p => p.id === editId ? data : p))
        setEditId(null)
        showToast('Produto atualizado com sucesso!')
      } else {
        const { data } = await api.post('/products', payload)
        setProducts([data, ...products])
        showToast('Produto cadastrado com sucesso!')
      }
      setForm(empty)
      setPhotos([])
      setShowForm(false)
    } catch (err) {
      setError(err.response?.data?.error || 'Erro ao salvar produto.')
      showToast('Erro ao salvar produto.', 'error')
    } finally {
      setLoading(false)
    }
  }

  const handleEdit = (p) => {
    setForm({ name: p.name, price: p.price, category: p.category, description: p.description, stock: p.stock, imageUrl: p.imageUrl || '', pesoGramas: p.pesoGramas ?? '', altura: p.altura ?? '', largura: p.largura ?? '', comprimento: p.comprimento ?? '' })
    const existentes = p.images && p.images.length ? p.images : (p.imageUrl ? [p.imageUrl] : [])
    setPhotos(existentes.map((url, i) => ({ id: `${p.id}-${i}`, url, preview: url })))
    setEditId(p.id)
    setShowForm(true)
    setTimeout(() => window.scrollTo({ top: 0, behavior: 'smooth' }), 50)
  }

  const handleDelete = async (id) => {
    if (!confirm('Excluir este produto?')) return
    try {
      await api.delete(`/products/${id}`)
      setProducts(products.filter(p => p.id !== id))
      showToast('Produto excluído.', 'info')
    } catch {
      showToast('Erro ao excluir produto.', 'error')
    }
  }

  const getStockInfo = (stock) => {
    if (stock <= 0) return { label: 'Esgotado', color: '#991b1b', bg: '#fee2e2' }
    if (stock < 5) return { label: `${stock} un.`, color: '#b91c1c', bg: '#fef2f2' }
    if (stock < 10) return { label: `${stock} un.`, color: '#b45309', bg: '#fffbeb' }
    return { label: `${stock} un.`, color: '#15803d', bg: '#f0fdf4' }
  }

  const inputStyle = {
    width: '100%',
    padding: '11px 14px',
    background: '#fff',
    border: '1px solid #e8e8e8',
    borderRadius: '6px',
    fontSize: '16px',
    color: '#111',
    outline: 'none',
    fontFamily: 'var(--font-body)',
    boxSizing: 'border-box',
    transition: 'border-color 0.2s',
    WebkitAppearance: 'none',
  }

  return (
    <div style={{ animation: 'fadeUp 0.4s ease both' }}>
      <style>{`
        @keyframes fadeUp { from { opacity:0; transform:translateY(16px) } to { opacity:1; transform:translateY(0) } }
        input:focus, select:focus, textarea:focus { border-color: #111 !important; outline: none; }
        input, select, textarea { font-size: 16px !important; }
        input, select, textarea, button { touch-action: manipulation; }
        select option { background: #fff; color: #111; }
        .upload-area { border: 2px dashed #e8e8e8; border-radius: 8px; padding: 24px; text-align: center; cursor: pointer; transition: border-color 0.2s; display: block; }
        .upload-area:hover { border-color: #111; }

        .photos-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(84px, 1fr)); gap: 10px; }
        .photo-thumb { position: relative; aspect-ratio: 1/1; border-radius: 10px; overflow: hidden; border: 1px solid #eee; cursor: pointer; background: #f6f6f6; }
        .photo-thumb.is-cover { border: 2px solid #111; cursor: default; }
        .photo-thumb img { width: 100%; height: 100%; object-fit: cover; display: block; }
        .photo-tag { position: absolute; left: 6px; bottom: 6px; background: #111; color: #fff; font-size: 9px; letter-spacing: 1px; text-transform: uppercase; padding: 2px 7px; border-radius: 10px; }
        .photo-remove { position: absolute; top: 5px; right: 5px; width: 22px; height: 22px; border-radius: 50%; border: none; background: rgba(0,0,0,0.65); color: #fff; font-size: 15px; line-height: 1; cursor: pointer; display: flex; align-items: center; justify-content: center; }
        .photo-add { aspect-ratio: 1/1; border: 2px dashed #e0e0e0; border-radius: 10px; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 4px; color: #999; font-size: 11px; cursor: pointer; transition: border-color 0.2s, color 0.2s; }
        .photo-add:hover { border-color: #111; color: #111; }
        .medidas-grid { display: grid; grid-template-columns: repeat(4, 1fr); gap: 12px; }
        @media (max-width: 640px) { .medidas-grid { grid-template-columns: 1fr 1fr; } }
        .products-grid {
          display: grid;
          grid-template-columns: repeat(auto-fill, minmax(min(100%, 220px), 1fr));
          gap: 18px;
        }
        .pcard {
          background: #fff;
          border: 1px solid #efefef;
          border-radius: 14px;
          overflow: hidden;
          display: flex;
          flex-direction: column;
          transition: box-shadow 0.25s ease, border-color 0.25s ease;
        }
        .pcard:hover {
          box-shadow: 0 12px 38px rgba(0,0,0,0.07);
          border-color: #e6e6e6;
        }
        .pcard-img-wrap {
          width: 100%;
          aspect-ratio: 1 / 1;
          background: #f6f6f6;
          overflow: hidden;
        }
        .pcard-img {
          width: 100%;
          height: 100%;
          object-fit: cover;
          display: block;
          cursor: zoom-in;
          transition: transform 0.4s ease;
        }
        .pcard:hover .pcard-img { transform: scale(1.03); }

        .pcard-actions { display: flex; border-top: 1px solid #f4f4f4; }
        .pcard-btn {
          flex: 1;
          padding: 11px 0;
          background: none;
          border: none;
          font-size: 12px;
          letter-spacing: 0.4px;
          cursor: pointer;
          font-family: var(--font-body);
          transition: background 0.2s, color 0.2s;
        }
        .pcard-btn + .pcard-btn { border-left: 1px solid #f4f4f4; }
        .pcard-btn-edit { color: #666; }
        .pcard-btn-edit:hover { background: #fafafa; color: #111; }
        .pcard-btn-del { color: #c0392b; }
        .pcard-btn-del:hover { background: #fef6f5; color: #e53e3e; }

        @media (max-width: 640px) {
          .products-grid { grid-template-columns: 1fr; gap: 16px; }
          .form-actions { flex-direction: column !important; }
          .form-actions button { width: 100% !important; justify-content: center !important; }
          .page-header { flex-direction: column !important; align-items: flex-start !important; gap: 14px !important; }
          .novo-btn { width: 100% !important; justify-content: center !important; }
        }
      `}</style>

      {toast && (
        <Toast message={toast.message} type={toast.type} onClose={() => setToast(null)} />
      )}

      {modalImg && createPortal(
        <div
          onClick={() => setModalImg(null)}
          style={{
            position: 'fixed', top: 0, left: 0,
            width: '100vw', height: '100vh',
            background: 'rgba(0,0,0,0.15)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            zIndex: 99999, backdropFilter: 'blur(3px)',
          }}
        >
          <div
            onClick={e => e.stopPropagation()}
            style={{
              position: 'relative', background: '#fff', borderRadius: '16px',
              padding: '20px', width: '420px', maxWidth: '90vw',
              boxShadow: '0 20px 60px rgba(0,0,0,0.15)',
            }}
          >
            <button
              onClick={() => setModalImg(null)}
              style={{
                position: 'absolute', top: '12px', right: '12px',
                width: '28px', height: '28px', borderRadius: '50%',
                background: '#111', border: 'none', cursor: 'pointer',
                color: '#fff', fontSize: '16px',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
              }}
            >×</button>
            <img src={modalImg} alt="produto" style={{ width: '100%', maxHeight: '380px', objectFit: 'contain', borderRadius: '8px', display: 'block' }} />
          </div>
        </div>,
        document.body
      )}

      <div className="page-header" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '32px', flexWrap: 'wrap', gap: '12px' }}>
        <div>
          <p style={{ fontSize: '13px', color: '#aaa', marginBottom: '4px' }}>Gerenciamento</p>
          <h1 style={{ fontFamily: 'var(--font-display)', fontSize: 'clamp(1.6rem, 3vw, 2.2rem)', fontWeight: 300, color: '#111', margin: 0, letterSpacing: '-0.5px' }}>
            Produtos
          </h1>
        </div>
        <button
          className="novo-btn"
          onClick={() => { setShowForm(!showForm); setForm(empty); setEditId(null); setPhotos([]) }}
          style={{
            padding: '10px 20px', background: '#111', color: '#fff',
            border: 'none', borderRadius: '6px', fontSize: '12px', fontWeight: 500,
            letterSpacing: '1.5px', textTransform: 'uppercase', cursor: 'pointer',
            fontFamily: 'var(--font-body)', display: 'flex', alignItems: 'center', gap: '8px',
          }}
        >
          <svg width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" />
          </svg>
          Novo produto
        </button>
      </div>

      {error && (
        <div style={{ padding: '12px 16px', background: 'rgba(229,62,62,0.06)', border: '1px solid rgba(229,62,62,0.2)', borderRadius: '6px', fontSize: '13px', color: '#e53e3e', marginBottom: '16px' }}>
          {error}
        </div>
      )}

      {showForm && (
        <div style={{ background: '#fff', border: '1px solid #e8e8e8', borderRadius: '8px', padding: '20px', marginBottom: '24px' }}>
          <h2 style={{ fontFamily: 'var(--font-display)', fontSize: '20px', fontWeight: 400, color: '#111', margin: '0 0 20px' }}>
            {editId ? 'Editar produto' : 'Novo produto'}
          </h2>
          <form onSubmit={handleSubmit}>
            <div style={{ marginBottom: '14px' }}>
              <label style={{ display: 'block', fontSize: '11px', letterSpacing: '1px', color: '#aaa', textTransform: 'uppercase', marginBottom: '8px' }}>Nome</label>
              <input type="text" value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} placeholder="Ex: Colar Dourado" required style={inputStyle} />
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px', marginBottom: '14px' }}>
              <div>
                <label style={{ display: 'block', fontSize: '11px', letterSpacing: '1px', color: '#aaa', textTransform: 'uppercase', marginBottom: '8px' }}>Preço (R$)</label>
                <input type="number" value={form.price} onChange={e => setForm({ ...form, price: e.target.value })} placeholder="0.00" required style={inputStyle} step="0.01" min="0" />
              </div>
              <div>
                <label style={{ display: 'block', fontSize: '11px', letterSpacing: '1px', color: '#aaa', textTransform: 'uppercase', marginBottom: '8px' }}>Estoque</label>
                <input type="number" value={form.stock} onChange={e => setForm({ ...form, stock: e.target.value })} placeholder="0" required style={inputStyle} step="1" min="0" />
              </div>
            </div>

            <div style={{ marginBottom: '14px' }}>
              <label style={{ display: 'block', fontSize: '11px', letterSpacing: '1px', color: '#aaa', textTransform: 'uppercase', marginBottom: '8px' }}>Categoria</label>
              <select value={form.category} onChange={e => setForm({ ...form, category: e.target.value })} required style={{ ...inputStyle, cursor: 'pointer' }}>
                <option value="">Selecionar categoria</option>
                {categories.map(c => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>

            <div style={{ marginBottom: '14px' }}>
              <p style={{ display: 'block', fontSize: '11px', letterSpacing: '1px', color: '#aaa', textTransform: 'uppercase', marginBottom: '8px', marginTop: 0 }}>Peso e medidas para o frete</p>
              <div className="medidas-grid">
                {[['pesoGramas', 'Peso (g)', '100'], ['altura', 'Altura (cm)', '2'], ['largura', 'Largura (cm)', '11'], ['comprimento', 'Compr. (cm)', '16']].map(([campo, rotulo, exemplo]) => (
                  <div key={campo}>
                    <label htmlFor={`medida-${campo}`} style={{ display: 'block', fontSize: '12px', color: '#888', marginBottom: '6px' }}>{rotulo}</label>
                    <input id={`medida-${campo}`} type="number" inputMode="decimal" value={form[campo]} onChange={e => setForm({ ...form, [campo]: e.target.value })} placeholder={exemplo} style={inputStyle} step={campo === 'pesoGramas' ? '1' : '0.1'} min={campo === 'pesoGramas' ? '1' : '0.1'} />
                  </div>
                ))}
              </div>
              <p style={{ fontSize: '11px', color: '#bbb', margin: '8px 0 0' }}>Use o produto já embalado. Preencha os quatro campos, ou o frete será calculado com uma medida estimada pela categoria.</p>
            </div>

            <div style={{ marginBottom: '14px' }}>
              <label style={{ display: 'block', fontSize: '11px', letterSpacing: '1px', color: '#aaa', textTransform: 'uppercase', marginBottom: '8px' }}>Descrição</label>
              <textarea value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} placeholder="Descreva o produto..." rows={3} style={{ ...inputStyle, resize: 'vertical' }} />
            </div>

            <div style={{ marginBottom: '20px' }}>
              <label style={{ display: 'block', fontSize: '11px', letterSpacing: '1px', color: '#aaa', textTransform: 'uppercase', marginBottom: '8px' }}>Fotos do produto</label>
              <div className="photos-grid">
                {photos.map((ph, i) => (
                  <div
                    key={ph.id}
                    className={`photo-thumb${i === 0 ? ' is-cover' : ''}`}
                    onClick={() => i !== 0 && makeCover(i)}
                    title={i === 0 ? 'Foto de capa' : 'Clique para definir como capa'}
                  >
                    <img src={ph.preview} alt="" />
                    {i === 0 && <span className="photo-tag">Capa</span>}
                    <button type="button" className="photo-remove" onClick={(e) => { e.stopPropagation(); removePhoto(i) }} aria-label="Remover foto">×</button>
                  </div>
                ))}
                <label className="photo-add" htmlFor="image-upload">
                  <svg width="22" height="22" fill="none" stroke="currentColor" strokeWidth="1.5" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M12 4.5v15m7.5-7.5h-15" />
                  </svg>
                  <span>Adicionar</span>
                  <input id="image-upload" type="file" accept="image/*" multiple onChange={handleImageChange} style={{ display: 'none' }} />
                </label>
              </div>
              <p style={{ fontSize: '11px', color: '#bbb', margin: '8px 0 0' }}>A primeira foto é a capa. Clique em outra foto para torná-la a capa.</p>
            </div>

            <div className="form-actions" style={{ display: 'flex', gap: '12px' }}>
              <button type="submit" disabled={loading || uploading} style={{ flex: 1, padding: '12px 24px', background: loading || uploading ? '#aaa' : '#111', color: '#fff', border: 'none', borderRadius: '6px', fontSize: '12px', fontWeight: 500, letterSpacing: '1.5px', textTransform: 'uppercase', cursor: loading || uploading ? 'not-allowed' : 'pointer', fontFamily: 'var(--font-body)' }}>
                {uploading ? 'Enviando imagem...' : loading ? 'Salvando...' : editId ? 'Salvar' : 'Adicionar'}
              </button>
              <button type="button" onClick={() => { setShowForm(false); setForm(empty); setEditId(null); setPhotos([]) }} style={{ flex: 1, padding: '12px 24px', background: 'transparent', color: '#888', border: '1px solid #e8e8e8', borderRadius: '6px', fontSize: '12px', letterSpacing: '1.5px', textTransform: 'uppercase', cursor: 'pointer', fontFamily: 'var(--font-body)' }}>
                Cancelar
              </button>
            </div>
          </form>
        </div>
      )}

      {fetching ? (
        <div style={{ background: '#fff', border: '1px solid #e8e8e8', borderRadius: '8px', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '64px 0' }}>
          <p style={{ fontSize: '14px', color: '#aaa' }}>Carregando...</p>
        </div>
      ) : products.length === 0 ? (
        <div style={{ background: '#fff', border: '1px solid #e8e8e8', borderRadius: '8px', display: 'flex', flexDirection: 'column', alignItems: 'center', padding: '64px 0', gap: '10px' }}>
          <svg width="36" height="36" fill="none" stroke="#ddd" strokeWidth="1" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4" />
          </svg>
          <p style={{ fontSize: '14px', color: '#aaa', margin: 0 }}>Nenhum produto cadastrado</p>
          <p style={{ fontSize: '12px', color: '#ccc', margin: 0 }}>Clique em "Novo produto" para começar</p>
        </div>
      ) : (
        <div className="products-grid">
          {products.map(p => {
            const stock = getStockInfo(p.stock)
            return (
              <div key={p.id} className="pcard">
                <div className="pcard-img-wrap">
                  {p.imageUrl ? (
                    <img
                      className="pcard-img"
                      src={p.imageUrl}
                      alt={p.name}
                      onClick={() => setModalImg(p.imageUrl)}
                    />
                  ) : (
                    <div style={{ width: '100%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                      <svg width="40" height="40" fill="none" stroke="#ccc" strokeWidth="1.2" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                      </svg>
                    </div>
                  )}
                </div>

                <div style={{ padding: '14px 16px 16px', display: 'flex', flexDirection: 'column', gap: '10px', flex: 1 }}>
                  <div style={{ flex: 1 }}>
                    <p style={{ fontSize: '10px', letterSpacing: '1.5px', textTransform: 'uppercase', color: '#a1a1aa', margin: '0 0 8px', fontWeight: 600 }}>
                      {p.category}
                    </p>
                    <p style={{
                      fontSize: '14px', fontWeight: 500, color: '#111', margin: 0,
                      lineHeight: 1.35, display: '-webkit-box', WebkitLineClamp: 2,
                      WebkitBoxOrient: 'vertical', overflow: 'hidden',
                    }}>
                      {p.name}
                    </p>
                    {!(p.pesoGramas && p.altura && p.largura && p.comprimento) && (
                      <p style={{ fontSize: '11px', color: '#b45309', margin: '6px 0 0' }}>Sem peso e medidas</p>
                    )}
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '10px' }}>
                    <p style={{ fontFamily: 'var(--font-display)', fontSize: '20px', fontWeight: 300, color: '#111', margin: 0, letterSpacing: '-0.5px' }}>
                      R$ {parseFloat(p.price).toFixed(2).replace('.', ',')}
                    </p>
                    <span style={{
                      fontSize: '11px', fontWeight: 600,
                      padding: '4px 10px', borderRadius: '20px',
                      background: stock.bg, color: stock.color, whiteSpace: 'nowrap',
                    }}>
                      {stock.label}
                    </span>
                  </div>
                </div>

                <div className="pcard-actions">
                  <button className="pcard-btn pcard-btn-edit" onClick={() => handleEdit(p)}>Editar</button>
                  <button className="pcard-btn pcard-btn-del" onClick={() => handleDelete(p.id)}>Excluir</button>
                </div>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}