import React, { useState, useEffect } from 'react';
import { api } from './api';
import { Link, useParams } from 'react-router-dom';
import {
  ArrowLeft, Plus, Edit2, Trash2, X, Save, MapPin,
  ExternalLink, User, Star, FileText, ShoppingBag, Building2, Calendar, Repeat, Eye, EyeOff, Key
} from 'lucide-react';

interface LocationItem {
  id: number;
  state: string;
  location: string;
}

interface OrderListingRecord {
  id: number;
  order_id: number;
  business_name: string;
  gmaps_url: string;
  location_id?: number | null;
  location?: LocationItem | null;
  total_reviews: number;
  frequency: number;
  start_date?: string | null;
  end_date?: string | null;
  items?: { id: number; status: number }[];
  _count?: { items: number };
}

interface OrderDetailData {
  id: number;
  customer_id: number;
  total_reviews: number;
  status: number;
  no_order?: string | null;
  no_invoice?: string | null;
  username?: string | null;
  password?: string | null;
  notes?: string | null;
  created_at: string;
  customer?: {
    id: number;
    name: string;
    email?: string | null;
    description?: string | null;
  };
  listings: OrderListingRecord[];
}

const ORDER_STATUS_META: Record<number, { label: string; color: string; bg: string }> = {
  0: { label: 'Pendiente', color: '#f59e0b', bg: 'rgba(245, 158, 11, 0.15)' },
  1: { label: 'Activa', color: '#3b82f6', bg: 'rgba(59, 130, 246, 0.15)' },
  2: { label: 'Finalizada', color: '#10b981', bg: 'rgba(16, 185, 129, 0.15)' },
  3: { label: 'Cancelada', color: '#ef4444', bg: 'rgba(239, 68, 68, 0.15)' },
};

const OrderDetail: React.FC = () => {
  const { orderId } = useParams<{ orderId: string }>();
  const [order, setOrder] = useState<OrderDetailData | null>(null);
  const [locations, setLocations] = useState<LocationItem[]>([]);
  const [loading, setLoading] = useState(true);

  const [showOrderModal, setShowOrderModal] = useState(false);
  const [orderTotalReviews, setOrderTotalReviews] = useState('0');
  const [orderStatus, setOrderStatus] = useState('0');
  const [orderNoOrder, setOrderNoOrder] = useState('');
  const [orderNoInvoice, setOrderNoInvoice] = useState('');
  const [orderUsername, setOrderUsername] = useState('');
  const [orderPassword, setOrderPassword] = useState('');
  const [showOrderPassword, setShowOrderPassword] = useState(false);
  const [showHeaderPassword, setShowHeaderPassword] = useState(false);
  const [orderNotes, setOrderNotes] = useState('');
  const [savingOrder, setSavingOrder] = useState(false);

  const [showListingModal, setShowListingModal] = useState(false);
  const [editingListing, setEditingListing] = useState<OrderListingRecord | null>(null);
  const [businessName, setBusinessName] = useState('');
  const [gmapsUrl, setGmapsUrl] = useState('');
  const [locationId, setLocationId] = useState('');
  const [listingTotalReviews, setListingTotalReviews] = useState('0');
  const [frequency, setFrequency] = useState('1');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [savingListing, setSavingListing] = useState(false);

  const fetchOrder = async () => {
    if (!orderId) return;
    setLoading(true);
    try {
      const res = await api.get(`/orders/${orderId}`);
      setOrder(res.data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const fetchLocations = async () => {
    try {
      const res = await api.get('/locations');
      setLocations(res.data);
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    fetchOrder();
    fetchLocations();
  }, [orderId]);

  const openEditOrderModal = () => {
    if (!order) return;
    setOrderTotalReviews(String(order.total_reviews ?? 0));
    setOrderStatus(String(order.status ?? 0));
    setOrderNoOrder(order.no_order || '');
    setOrderNoInvoice(order.no_invoice || '');
    setOrderUsername(order.username || '');
    setOrderPassword(order.password || '');
    setShowOrderPassword(false);
    setOrderNotes(order.notes || '');
    setShowOrderModal(true);
  };

  const handleSaveOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!order) return;
    setSavingOrder(true);
    try {
      await api.patch(`/orders/${order.id}`, {
        total_reviews: parseInt(orderTotalReviews || '0', 10),
        status: parseInt(orderStatus || '0', 10),
        no_order: orderNoOrder.trim(),
        no_invoice: orderNoInvoice.trim(),
        username: orderUsername.trim(),
        password: orderPassword,
        notes: orderNotes.trim(),
      });
      setShowOrderModal(false);
      fetchOrder();
    } catch (err) {
      console.error(err);
      alert('Error al actualizar la orden');
    } finally {
      setSavingOrder(false);
    }
  };

  const openCreateListingModal = () => {
    setEditingListing(null);
    setBusinessName('');
    setGmapsUrl('');
    setLocationId('');
    setListingTotalReviews('0');
    setFrequency('1');
    setStartDate('');
    setEndDate('');
    setShowListingModal(true);
  };

  const openEditListingModal = (listing: OrderListingRecord) => {
    setEditingListing(listing);
    setBusinessName(listing.business_name || '');
    setGmapsUrl(listing.gmaps_url || '');
    setLocationId(listing.location_id ? String(listing.location_id) : '');
    setListingTotalReviews(String(listing.total_reviews ?? 0));
    setFrequency(String(listing.frequency ?? 1));
    setStartDate(listing.start_date || '');
    setEndDate(listing.end_date || '');
    setShowListingModal(true);
  };

  const handleSaveListing = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!order) return;
    setSavingListing(true);
    try {
      const payload = {
        business_name: businessName.trim(),
        gmaps_url: gmapsUrl.trim(),
        location_id: locationId ? parseInt(locationId, 10) : null,
        total_reviews: parseInt(listingTotalReviews || '0', 10),
        frequency: parseInt(frequency || '1', 10),
        start_date: startDate,
        end_date: endDate,
      };
      if (editingListing) {
        await api.patch(`/orders/${order.id}/listings/${editingListing.id}`, payload);
      } else {
        await api.post(`/orders/${order.id}/listings`, payload);
      }
      setShowListingModal(false);
      setEditingListing(null);
      fetchOrder();
    } catch (err) {
      console.error(err);
      alert('Error al guardar la ficha');
    } finally {
      setSavingListing(false);
    }
  };

  const handleDeleteListing = async (listingId: number) => {
    if (!order) return;
    if (!window.confirm('¿Estás seguro de eliminar esta ficha y todas sus reseñas?')) return;
    try {
      await api.delete(`/orders/${order.id}/listings/${listingId}`);
      fetchOrder();
    } catch (err) {
      console.error(err);
      alert('Error al eliminar la ficha');
    }
  };

  if (loading) {
    return <div className="dashboard">Cargando...</div>;
  }

  if (!order) {
    return (
      <div className="dashboard">
        <Link to="/orders" style={{ display: 'inline-flex', alignItems: 'center', gap: '0.5rem', color: 'var(--text-muted)', textDecoration: 'none', marginBottom: '1rem' }}>
          <ArrowLeft size={18} /> Volver a Órdenes
        </Link>
        <div>Orden no encontrada.</div>
      </div>
    );
  }

  const listings = order.listings || [];

  return (
    <div className="dashboard">
      <Link to="/orders" style={{ display: 'inline-flex', alignItems: 'center', gap: '0.5rem', color: 'var(--text-muted)', textDecoration: 'none', marginBottom: '1.25rem' }}>
        <ArrowLeft size={18} /> Volver a Órdenes
      </Link>

      <div className="item-card" style={{ marginBottom: '2rem' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '1rem' }}>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '0.5rem', flexWrap: 'wrap' }}>
              <ShoppingBag size={24} color="var(--primary)" />
              <h1 style={{ margin: 0, fontSize: '1.5rem' }}>Orden #{order.id}</h1>
              {(() => {
                const st = ORDER_STATUS_META[order.status ?? 0] || ORDER_STATUS_META[0];
                return (
                  <span
                    className="badge"
                    style={{
                      background: st.bg,
                      color: st.color,
                      border: `1px solid ${st.color}44`,
                      borderRadius: '9999px',
                      padding: '0.2rem 0.65rem',
                    }}
                  >
                    {st.label}
                  </span>
                );
              })()}
            </div>
            <p style={{ margin: '0.35rem 0', display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
              <User size={16} color="var(--primary)" />
              <strong>Cliente:</strong> {order.customer?.name || `#${order.customer_id}`}
              {order.customer?.email ? ` (${order.customer.email})` : ''}
            </p>
            <p style={{ margin: '0.35rem 0', display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
              <Star size={16} color="#f59e0b" />
              <strong>Total Reseñas Orden:</strong> {order.total_reviews} | <strong>Fichas:</strong> {listings.length}
            </p>
            {(order.no_order || order.no_invoice) && (
              <p style={{ margin: '0.35rem 0', display: 'flex', alignItems: 'center', gap: '0.85rem', flexWrap: 'wrap', fontSize: '0.9rem', color: 'var(--text-muted)' }}>
                {order.no_order && <span><strong>No. Orden:</strong> {order.no_order}</span>}
                {order.no_invoice && <span><strong>No. Factura:</strong> {order.no_invoice}</span>}
              </p>
            )}
            {(order.username || order.password) && (
              <p style={{ margin: '0.35rem 0', display: 'flex', alignItems: 'center', gap: '0.6rem', flexWrap: 'wrap', fontSize: '0.9rem' }}>
                <Key size={15} color="var(--primary)" />
                {order.username && (
                  <span><strong>Username:</strong> {order.username}</span>
                )}
                {order.password && (
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem' }}>
                    <strong>Password:</strong> {showHeaderPassword ? order.password : '••••••••'}
                    <button
                      type="button"
                      onClick={() => setShowHeaderPassword((v) => !v)}
                      title={showHeaderPassword ? 'Ocultar password' : 'Ver password'}
                      style={{ background: 'transparent', border: 'none', padding: '0.1rem', margin: 0, width: 'auto', cursor: 'pointer', color: 'var(--primary)', display: 'inline-flex', alignItems: 'center' }}
                    >
                      {showHeaderPassword ? <EyeOff size={15} /> : <Eye size={15} />}
                    </button>
                  </span>
                )}
              </p>
            )}
            {order.notes && (
              <p style={{ margin: '0.35rem 0', display: 'flex', alignItems: 'flex-start', gap: '0.45rem', color: 'var(--text-muted)' }}>
                <FileText size={16} style={{ marginTop: '0.15rem', flexShrink: 0 }} />
                <span>{order.notes}</span>
              </p>
            )}
          </div>
          <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap' }}>
            <button type="button" className="edit-btn" onClick={openEditOrderModal}>
              <Edit2 size={16} /> Editar Orden
            </button>
            <button
              type="button"
              onClick={openCreateListingModal}
              style={{ width: 'auto', margin: 0, display: 'flex', alignItems: 'center', gap: '0.5rem' }}
            >
              <Plus size={18} /> Nueva Ficha
            </button>
          </div>
        </div>
      </div>

      <h2 style={{ marginBottom: '1rem' }}>Fichas de Negocio ({listings.length})</h2>

      {listings.length === 0 ? (
        <div style={{ textAlign: 'center', padding: '3rem', color: 'var(--text-muted)' }}>
          Esta orden aún no tiene fichas registradas. Haz clic en <strong>Nueva Ficha</strong> para agregar una.
        </div>
      ) : (
        <div className="list-container">
          {listings.map((listing) => {
            const itemsList = listing.items || [];
            const pendingCount = itemsList.filter((i) => i.status === 0).length;
            const publishedCount = itemsList.filter((i) => i.status === 2).length;
            const hibernatedCount = itemsList.filter((i) => i.status === 4).length;
            const totalItemsCount = itemsList.filter((i) => i.status !== 4).length;
            return (
              <div key={listing.id} className="item-card">
                <div>
                  <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: '0.6rem', gap: '0.5rem', flexWrap: 'wrap' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                      <Building2 size={18} color="var(--primary)" />
                      <div>
                        <h3 style={{ margin: 0, fontSize: '1.05rem' }}>{listing.business_name}</h3>
                        <span style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>Ficha #{listing.id}</span>
                      </div>
                    </div>
                    {listing.location && (
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.3rem', fontSize: '0.8rem', padding: '0.2rem 0.5rem', borderRadius: '999px', background: 'rgba(99, 102, 241, 0.15)', color: 'var(--primary)' }}>
                        <MapPin size={12} /> {listing.location.location} ({listing.location.state})
                      </span>
                    )}
                  </div>

                  <p style={{ margin: '0.35rem 0', fontSize: '0.9rem', display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                    <Star size={14} color="#f59e0b" />
                    <span>
                      Meta: <strong>{listing.total_reviews}</strong>
                    </span>
                  </p>

                  <div style={{ display: 'flex', gap: '0.45rem', flexWrap: 'wrap', margin: '0.45rem 0', fontSize: '0.8rem' }}>
                    <span className="badge" style={{ background: 'rgba(245, 158, 11, 0.15)', color: '#f59e0b', borderRadius: '999px', padding: '0.15rem 0.55rem' }}>
                      Pendientes: <strong>{pendingCount}</strong>
                    </span>
                    <span className="badge" style={{ background: 'rgba(16, 185, 129, 0.15)', color: '#10b981', borderRadius: '999px', padding: '0.15rem 0.55rem' }}>
                      Publicadas: <strong>{publishedCount}</strong>
                    </span>
                    <span className="badge" style={{ background: 'rgba(99, 102, 241, 0.15)', color: 'var(--primary)', borderRadius: '999px', padding: '0.15rem 0.55rem' }}>
                      Totales: <strong>{totalItemsCount}</strong>
                    </span>
                    <span className="badge" style={{ background: 'rgba(100, 116, 139, 0.15)', color: '#64748b', borderRadius: '999px', padding: '0.15rem 0.55rem' }}>
                      Hibernadas: <strong>{hibernatedCount}</strong>
                    </span>
                  </div>

                  <p style={{ margin: '0.35rem 0', fontSize: '0.88rem', display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                    <Repeat size={14} color="var(--primary)" />
                    <span>Frecuencia: <strong>{listing.frequency} semanal</strong></span>
                  </p>

                  {(listing.start_date || listing.end_date) && (
                    <p style={{ margin: '0.35rem 0', fontSize: '0.85rem', color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                      <Calendar size={14} />
                      <span>{listing.start_date || '—'} → {listing.end_date || '—'}</span>
                    </p>
                  )}

                  {listing.gmaps_url && (
                    <p style={{ margin: '0.35rem 0', fontSize: '0.85rem' }}>
                      <a href={listing.gmaps_url} target="_blank" rel="noreferrer" style={{ color: 'var(--primary)', display: 'inline-flex', alignItems: 'center', gap: '0.25rem' }}>
                        Ver en Google Maps <ExternalLink size={12} />
                      </a>
                    </p>
                  )}
                </div>

                <div className="card-actions" style={{ flexWrap: 'wrap' }}>
                  <Link to={`/orders/${order.id}/listings/${listing.id}`} style={{ textDecoration: 'none', flex: 1 }}>
                    <button
                      type="button"
                      className="edit-btn"
                      style={{ width: '100%', background: 'var(--primary)', color: 'white', borderColor: 'var(--primary)' }}
                    >
                      <Eye size={16} /> Reseñas
                    </button>
                  </Link>
                  <button className="edit-btn" onClick={() => openEditListingModal(listing)}>
                    <Edit2 size={16} /> Editar
                  </button>
                  <button className="delete-btn" onClick={() => handleDeleteListing(listing.id)}>
                    <Trash2 size={16} /> Eliminar
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {showOrderModal && (
        <div className="modal-overlay">
          <div className="modal-content">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
              <h2>Editar Orden #{order.id}</h2>
              <X size={24} style={{ cursor: 'pointer' }} onClick={() => setShowOrderModal(false)} />
            </div>
            <form onSubmit={handleSaveOrder}>
              <div className="form-group">
                <label>Total Reseñas</label>
                <input
                  type="number"
                  min="0"
                  value={orderTotalReviews}
                  onChange={(e) => setOrderTotalReviews(e.target.value)}
                  required
                />
              </div>
              <div className="form-group">
                <label>Status</label>
                <select
                  value={orderStatus}
                  onChange={(e) => setOrderStatus(e.target.value)}
                  required
                >
                  <option value="0">0 - Pendiente</option>
                  <option value="1">1 - Activa</option>
                  <option value="2">2 - Finalizada</option>
                  <option value="3">3 - Cancelada</option>
                </select>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
                <div className="form-group">
                  <label>No. Orden (Opcional)</label>
                  <input
                    type="text"
                    value={orderNoOrder}
                    onChange={(e) => setOrderNoOrder(e.target.value)}
                    placeholder="Ej. ORD-2026-001"
                  />
                </div>
                <div className="form-group">
                  <label>No. Factura (Opcional)</label>
                  <input
                    type="text"
                    value={orderNoInvoice}
                    onChange={(e) => setOrderNoInvoice(e.target.value)}
                    placeholder="Ej. FAC-001"
                  />
                </div>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
                <div className="form-group">
                  <label>Username (Opcional)</label>
                  <input
                    type="text"
                    value={orderUsername}
                    onChange={(e) => setOrderUsername(e.target.value)}
                    placeholder="Usuario de acceso..."
                  />
                </div>
                <div className="form-group">
                  <label>Password (Opcional)</label>
                  <div style={{ position: 'relative', display: 'flex', alignItems: 'center' }}>
                    <input
                      type={showOrderPassword ? 'text' : 'password'}
                      value={orderPassword}
                      onChange={(e) => setOrderPassword(e.target.value)}
                      placeholder="Contraseña..."
                      style={{ paddingRight: '2.25rem' }}
                    />
                    <button
                      type="button"
                      onClick={() => setShowOrderPassword((v) => !v)}
                      title={showOrderPassword ? 'Ocultar password' : 'Ver password'}
                      style={{ position: 'absolute', right: '0.5rem', background: 'transparent', border: 'none', padding: '0.2rem', margin: 0, width: 'auto', cursor: 'pointer', color: 'var(--text-muted)', display: 'inline-flex', alignItems: 'center' }}
                    >
                      {showOrderPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                    </button>
                  </div>
                </div>
              </div>
              <div className="form-group">
                <label>Notas (Opcional)</label>
                <textarea
                  value={orderNotes}
                  onChange={(e) => setOrderNotes(e.target.value)}
                  rows={3}
                  style={{ width: '100%', padding: '0.75rem', borderRadius: '0.5rem', border: '1px solid var(--border-color, #333)', background: 'var(--bg-input, rgba(255,255,255,0.05))', color: 'inherit', fontFamily: 'inherit' }}
                />
              </div>
              <div className="modal-actions">
                <button type="button" className="cancel-btn" onClick={() => setShowOrderModal(false)}>
                  Cancelar
                </button>
                <button type="submit" disabled={savingOrder} style={{ margin: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem' }}>
                  <Save size={18} /> {savingOrder ? 'Guardando...' : 'Guardar'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showListingModal && (
        <div className="modal-overlay">
          <div className="modal-content">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
              <h2>{editingListing ? `Editar Ficha #${editingListing.id}` : 'Nueva Ficha de Negocio'}</h2>
              <X size={24} style={{ cursor: 'pointer' }} onClick={() => setShowListingModal(false)} />
            </div>
            <form onSubmit={handleSaveListing}>
              <div className="form-group">
                <label>Nombre del Negocio (Cliente) *</label>
                <input
                  type="text"
                  value={businessName}
                  onChange={(e) => setBusinessName(e.target.value)}
                  placeholder="Ej. Tacos El Güero"
                  required
                />
              </div>
              <div className="form-group">
                <label>GMaps URL *</label>
                <input
                  type="url"
                  value={gmapsUrl}
                  onChange={(e) => setGmapsUrl(e.target.value)}
                  placeholder="https://maps.google.com/..."
                  required
                />
              </div>
              <div className="form-group">
                <label>Ubicación (Opcional)</label>
                <select
                  value={locationId}
                  onChange={(e) => setLocationId(e.target.value)}
                >
                  <option value="">Sin ubicación</option>
                  {locations.map((loc) => (
                    <option key={loc.id} value={loc.id}>
                      {loc.location} ({loc.state})
                    </option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label>Total Reseñas *</label>
                <input
                  type="number"
                  min="0"
                  value={listingTotalReviews}
                  onChange={(e) => setListingTotalReviews(e.target.value)}
                  required
                />
              </div>
              <div className="form-group">
                <label>Frecuencia Semanal *</label>
                <select
                  value={frequency}
                  onChange={(e) => setFrequency(e.target.value)}
                  required
                >
                  <option value="1">1 semanal</option>
                  <option value="2">2 semanal</option>
                  <option value="3">3 semanal</option>
                  <option value="4">4 semanal</option>
                  <option value="5">5 semanal</option>
                  <option value="6">6 semanal</option>
                  <option value="7">7 semanal</option>
                </select>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
                <div className="form-group">
                  <label>Fecha Inicio</label>
                  <input
                    type="date"
                    value={startDate}
                    onChange={(e) => setStartDate(e.target.value)}
                  />
                </div>
                <div className="form-group">
                  <label>Fecha Fin</label>
                  <input
                    type="date"
                    value={endDate}
                    onChange={(e) => setEndDate(e.target.value)}
                  />
                </div>
              </div>
              <div className="modal-actions">
                <button type="button" className="cancel-btn" onClick={() => setShowListingModal(false)}>
                  Cancelar
                </button>
                <button type="submit" disabled={savingListing} style={{ margin: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem' }}>
                  <Save size={18} /> {savingListing ? 'Guardando...' : 'Guardar'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default OrderDetail;
