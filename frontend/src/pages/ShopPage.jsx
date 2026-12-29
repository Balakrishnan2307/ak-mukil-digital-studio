import React, { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Search, ShoppingBag } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { apiRequest, formatINR } from '../lib/api';
import { Reveal, StaggerContainer, StaggerItem } from '../components/MotionPrimitives';

export default function ShopPage() {
  const { categories, addToCart } = useApp();
  const [params, setParams] = useSearchParams();
  const activeCat = params.get('category') || 'all';
  const [search, setSearch] = useState('');
  const [sort, setSort] = useState('featured');
  const [products, setProducts] = useState([]);

  useEffect(() => {
    const q = new URLSearchParams();
    if (activeCat !== 'all') q.set('category', activeCat);
    if (search.trim()) q.set('search', search.trim());
    if (sort) q.set('sort', sort);
    apiRequest(`/api/products?${q.toString()}`).then(setProducts).catch(() => {});
  }, [activeCat, search, sort]);

  return (
    <>
      <section className="page-banner">
        <div className="container">
          <Reveal>
            <span className="eyebrow">Shop &amp; Services</span>
            <h1>Explore All Products &amp; Packages</h1>
            <p>Filter by category, search items, sort by price, and customize printing, frames, albums, or bridal makeup appointments.</p>
          </Reveal>
        </div>
      </section>

      <section className="section">
        <div className="container">
          <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 14, marginBottom: 20, alignItems: 'center' }}>
            <div style={{ position: 'relative', flex: '1 1 280px', maxWidth: 420 }}>
              <Search size={16} style={{ position: 'absolute', left: 13, top: '50%', transform: 'translateY(-50%)', color: 'var(--muted)' }} />
              <input className="input" style={{ paddingLeft: 38 }} placeholder="Search cards, frames, makeup, mugs..." value={search} onChange={(e) => setSearch(e.target.value)} />
            </div>
            <select className="select" style={{ width: 'auto', minWidth: 190 }} value={sort} onChange={(e) => setSort(e.target.value)}>
              <option value="featured">Sort: Featured</option>
              <option value="price_asc">Price: Low to High</option>
              <option value="price_desc">Price: High to Low</option>
              <option value="name">Name: A to Z</option>
            </select>
          </div>

          <div className="chip-row">
            <button type="button" className={`chip ${activeCat === 'all' ? 'active' : ''}`} onClick={() => setParams({})}>All</button>
            {categories.map((c) => (
              <button key={c.id} type="button" className={`chip ${activeCat === c.slug ? 'active' : ''}`} onClick={() => setParams({ category: c.slug })}>
                {c.name}
              </button>
            ))}
          </div>

          {products.length === 0 ? (
            <div className="card" style={{ padding: 52, textAlign: 'center' }}>
              <p style={{ color: 'var(--muted)' }}>No matching products found.</p>
              <button type="button" className="btn btn-outline btn-sm" onClick={() => { setSearch(''); setParams({}); }}>Reset Filters</button>
            </div>
          ) : (
            <StaggerContainer className="grid grid-3" key={`${activeCat}-${sort}-${search}-${products.length}`} stagger={0.05}>
              {products.map((p) => (
                <StaggerItem key={p.id}>
                  <div className="card" style={{ height: '100%' }}>
                    <Link to={`/product/${p.slug}`} className="card-media">
                      <img src={p.image} alt={p.name} loading="lazy" />
                      <span className={`badge ${p.stock_status === 'In Stock' ? 'badge-success' : p.stock_status === 'Low Stock' ? 'badge-gold' : p.stock_status === 'Out of Stock' ? 'badge-danger' : 'badge-teal'}`} style={{ position: 'absolute', top: 12, right: 12 }}>
                        {p.stock_status}
                      </span>
                    </Link>
                    <div className="card-body">
                      <span style={{ fontSize: '0.74rem', color: 'var(--muted)', fontWeight: 600 }}>{p.category_name} · {p.sku}</span>
                      <Link to={`/product/${p.slug}`}><h3 className="card-title" style={{ marginTop: 3 }}>{p.name}</h3></Link>
                      <p className="card-text">{p.short_description}</p>
                      <div className="card-footer">
                        <div>
                          <strong style={{ fontSize: '1.14rem', color: 'var(--brand-deep)' }}>{formatINR(p.price)}</strong>
                          {p.compare_price && <span style={{ fontSize: '0.8rem', color: 'var(--muted)', textDecoration: 'line-through', marginLeft: 6 }}>{formatINR(p.compare_price)}</span>}
                        </div>
                        <div style={{ display: 'flex', gap: 8 }}>
                          <Link to={`/product/${p.slug}`} className="btn btn-outline btn-sm">Details</Link>
                          <button type="button" className="btn btn-primary btn-sm" disabled={p.stock_status === 'Out of Stock'} onClick={() => addToCart(p, 1)}>
                            <ShoppingBag size={14} /> Order Now
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                </StaggerItem>
              ))}
            </StaggerContainer>
          )}
        </div>
      </section>
    </>
  );
}
