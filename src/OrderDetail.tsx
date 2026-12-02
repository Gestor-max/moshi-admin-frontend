import React, { useState, useEffect } from 'react';
import { api } from './api';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, Plus, Edit2, Trash2, X, Save, MapPin, ExternalLink, User, Star, FileText, ShoppingBag } from 'lucide-react';

interface LocationItem {
  id: number;
  state: string;
  location: string;
}

interface OrderItemRecord {
  id: number;
  order_id: number;
  customer_id: number;
  review: string;
  client?: string | null;
  gmaps_url: string;
  review_url?: string | null;
  location_id?: number | null;
  location?: LocationItem | null;
  notes?: string | null;
}

interface OrderDetailData {
  id: number;
  customer_id: number;
  total_reviews: number;
  status: number;
  notes?: string | null;
  created_at: string;
  customer?: {
    id: number;
    name: string;
    email?: string | null;
    description?: string | null;
  };
  items: OrderItemRecord[];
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
  const [orderNotes, setOrderNotes] = useState('');
  const [savingOrder, setSavingOrder] = useState(false);

  const [showItemModal, setShowItemModal] = useState(false);
  const [editingItem, setEditingItem] = useState<OrderItemRecord | null>(null);
  const [review, setReview] = useState('');
  const [client, setClient] = useState('');
  const [gmapsUrl, setGmapsUrl] = useState('');
  const [reviewUrl, setReviewUrl] = useState('');
  const [locationId, setLocationId] = useState('');
  const [itemNotes, setItemNotes] = useState('');
  const [savingItem, setSavingItem] = useState(false);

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

  const openCreateItemModal = () => {
    setEditingItem(null);
    setReview('');
    setClient('');
    setGmapsUrl('');
    setReviewUrl('');
    setLocationId('');
    setItemNotes('');
    setShowItemModal(true);
  };

  const openEditItemModal = (item: OrderItemRecord) => {
    setEditingItem(item);
    setReview(item.review || '');
    setClient(item.client || '');
    setGmapsUrl(item.gmaps_url || '');
    setReviewUrl(item.review_url || '');
    setLocationId(item.location_id ? String(item.location_id) : '');
    setItemNotes(item.notes || '');
    setShowItemModal(true);
  };

  const handleSaveItem = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!order) return;
    setSavingItem(true);
    try {
      const payload = {
        review: review.trim(),
        client: client.trim(),
        gmaps_url: gmapsUrl.trim(),
        review_url: reviewUrl.trim(),
        location_id: locationId ? parseInt(locationId, 10) : null,
        notes: itemNotes.trim(),
      };
      if (editingItem) {
        await api.patch(`/orders/${order.id}/items/${editingItem.id}`, payload);
      } else {
        await api.post(`/orders/${order.id}/items`, payload);
      }
      setShowItemModal(false);
      setEditingItem(null);
      fetchOrder();
    } catch (err) {
      console.error(err);
      alert('Error al guardar el item');
    } finally {
      setSavingItem(false);
    }
  };

  const handleDeleteItem = async (itemId: number) => {
    if (!order) return;
    if (!window.confirm('¿Estás seguro de eliminar este item?')) return;
    try {
      await api.delete(`/orders/${order.id}/items/${itemId}`);
      fetchOrder();
    } catch (err) {
      console.error(err);
      alert('Error al eliminar el item');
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
              <strong>Total Reseñas:</strong> {order.total_reviews} | <strong>Items asociados:</strong> {order.items.length}
            </p>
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
              onClick={openCreateItemModal}
              style={{ width: 'auto', margin: 0, display: 'flex', alignItems: 'center', gap: '0.5rem' }}
            >
              <Plus size={18} /> Agregar Item
            </button>
          </div>
        </div>
      </div>

      <h2 style={{ marginBottom: '1rem' }}>Items de la Orden ({order.items.length})</h2>

      {order.items.length === 0 ? (
        <div style={{ textAlign: 'center', padding: '3rem', color: 'var(--text-muted)' }}>
          Esta orden aún no tiene items asociados.
        </div>
      ) : (
        <div className="list-container">
          {order.items.map((item) => (
            <div key={item.id} className="item-card">
              <div>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '0.6rem', gap: '0.5rem' }}>
                  <strong style={{ color: 'var(--primary)' }}>Item #{item.id}</strong>
                  {item.location && (
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.3rem', fontSize: '0.8rem', padding: '0.2rem 0.5rem', borderRadius: '999px', background: 'rgba(99, 102, 241, 0.15)', color: 'var(--primary)' }}>
                      <MapPin size={12} /> {item.location.location} ({item.location.state})
                    </span>
                  )}
                </div>

                {item.client && (
                  <p style={{ margin: '0.3rem 0', fontSize: '0.9rem' }}>
                    <strong>Cliente / Negocio:</strong> {item.client}
                  </p>
                )}

                <p style={{ margin: '0.4rem 0', fontSize: '0.95rem', whiteSpace: 'pre-wrap' }}>
                  <strong>Reseña:</strong> {item.review}
                </p>

                {item.gmaps_url && (
                  <p style={{ margin: '0.35rem 0', fontSize: '0.85rem' }}>
                    <strong>GMaps URL:</strong>{' '}
                    <a href={item.gmaps_url} target="_blank" rel="noreferrer" style={{ color: 'var(--primary)', display: 'inline-flex', alignItems: 'center', gap: '0.25rem', wordBreak: 'break-all' }}>
                      Abrir <ExternalLink size={12} />
                    </a>
                  </p>
                )}

                {item.review_url && (
                  <p style={{ margin: '0.35rem 0', fontSize: '0.85rem' }}>
                    <strong>Review URL:</strong>{' '}
                    <a href={item.review_url} target="_blank" rel="noreferrer" style={{ color: '#10b981', display: 'inline-flex', alignItems: 'center', gap: '0.25rem', wordBreak: 'break-all' }}>
                      Ver reseña <ExternalLink size={12} />
                    </a>
                  </p>
                )}

                {item.notes && (
                  <p style={{ margin: '0.35rem 0', fontSize: '0.85rem', color: 'var(--text-muted)' }}>
                    <strong>Notas:</strong> {item.notes}
                  </p>
                )}
              </div>

              <div className="card-actions">
                <button className="edit-btn" onClick={() => openEditItemModal(item)}>
                  <Edit2 size={16} /> Editar
                </button>
                <button className="delete-btn" onClick={() => handleDeleteItem(item.id)}>
                  <Trash2 size={16} /> Eliminar
                </button>
              </div>
            </div>
          ))}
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

      {showItemModal && (
        <div className="modal-overlay">
          <div className="modal-content">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
              <h2>{editingItem ? `Editar Item #${editingItem.id}` : 'Nuevo Item'}</h2>
              <X size={24} style={{ cursor: 'pointer' }} onClick={() => setShowItemModal(false)} />
            </div>
            <form onSubmit={handleSaveItem}>
              <div className="form-group">
                <label>Reseña *</label>
                <textarea
                  value={review}
                  onChange={(e) => setReview(e.target.value)}
                  placeholder="Texto de la reseña..."
                  rows={3}
                  required
                  style={{ width: '100%', padding: '0.75rem', borderRadius: '0.5rem', border: '1px solid var(--border-color, #333)', background: 'var(--bg-input, rgba(255,255,255,0.05))', color: 'inherit', fontFamily: 'inherit' }}
                />
              </div>
              <div className="form-group">
                <label>Client (Opcional)</label>
                <input
                  type="text"
                  value={client}
                  onChange={(e) => setClient(e.target.value)}
                  placeholder="Nombre del negocio / cliente en el item"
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
                <label>Review URL (Opcional)</label>
                <input
                  type="url"
                  value={reviewUrl}
                  onChange={(e) => setReviewUrl(e.target.value)}
                  placeholder="https://maps.google.com/..."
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
                <label>Notas (Opcional)</label>
                <textarea
                  value={itemNotes}
                  onChange={(e) => setItemNotes(e.target.value)}
                  placeholder="Notas adicionales..."
                  rows={2}
                  style={{ width: '100%', padding: '0.75rem', borderRadius: '0.5rem', border: '1px solid var(--border-color, #333)', background: 'var(--bg-input, rgba(255,255,255,0.05))', color: 'inherit', fontFamily: 'inherit' }}
                />
              </div>
              <div className="modal-actions">
                <button type="button" className="cancel-btn" onClick={() => setShowItemModal(false)}>
                  Cancelar
                </button>
                <button type="submit" disabled={savingItem} style={{ margin: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem' }}>
                  <Save size={18} /> {savingItem ? 'Guardando...' : 'Guardar'}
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
