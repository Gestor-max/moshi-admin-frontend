import React, { useState, useEffect } from 'react';
import { api } from './api';
import { Link, useSearchParams } from 'react-router-dom';
import { ShoppingBag, Plus, Search, Trash2, Edit2, X, Save, Eye, User, FileText, Star } from 'lucide-react';

interface CustomerOption {
  id: number;
  name: string;
  email?: string | null;
}

interface OrderItemSummary {
  id: number;
  customer_id: number;
  total_reviews: number;
  status: number;
  notes?: string | null;
  created_at: string;
  customer?: CustomerOption;
  _count?: {
    listings?: number;
    items: number;
  };
}

const ORDER_STATUS_META: Record<number, { label: string; color: string; bg: string }> = {
  0: { label: 'Pendiente', color: '#f59e0b', bg: 'rgba(245, 158, 11, 0.15)' },
  1: { label: 'Activa', color: '#3b82f6', bg: 'rgba(59, 130, 246, 0.15)' },
  2: { label: 'Finalizada', color: '#10b981', bg: 'rgba(16, 185, 129, 0.15)' },
  3: { label: 'Cancelada', color: '#ef4444', bg: 'rgba(239, 68, 68, 0.15)' },
};

const Orders: React.FC = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const initialCustomerId = searchParams.get('customer_id') || '';

  const [orders, setOrders] = useState<OrderItemSummary[]>([]);
  const [customers, setCustomers] = useState<CustomerOption[]>([]);
  const [search, setSearch] = useState('');
  const [filterCustomerId, setFilterCustomerId] = useState(initialCustomerId);
  const [filterStatus, setFilterStatus] = useState('all');
  const [loading, setLoading] = useState(true);

  const [showModal, setShowModal] = useState(false);
  const [editingOrder, setEditingOrder] = useState<OrderItemSummary | null>(null);
  const [customerId, setCustomerId] = useState('');
  const [totalReviews, setTotalReviews] = useState('0');
  const [status, setStatus] = useState('0');
  const [notes, setNotes] = useState('');
  const [saving, setSaving] = useState(false);

  const fetchCustomers = async () => {
    try {
      const res = await api.get('/customers');
      setCustomers(res.data);
    } catch (err) {
      console.error(err);
    }
  };

  const fetchOrders = async (
    searchQuery = search,
    custId = filterCustomerId,
    statusVal = filterStatus,
  ) => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (searchQuery.trim()) params.set('search', searchQuery.trim());
      if (custId) params.set('customer_id', custId);
      if (statusVal && statusVal !== 'all') params.set('status', statusVal);
      const qs = params.toString();
      const res = await api.get(`/orders${qs ? `?${qs}` : ''}`);
      setOrders(res.data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCustomers();
    fetchOrders(search, initialCustomerId, filterStatus);
  }, []);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    fetchOrders(search, filterCustomerId, filterStatus);
  };

  const handleCustomerFilterChange = (val: string) => {
    setFilterCustomerId(val);
    if (val) {
      setSearchParams({ customer_id: val });
    } else {
      setSearchParams({});
    }
    fetchOrders(search, val, filterStatus);
  };

  const handleStatusFilterChange = (val: string) => {
    setFilterStatus(val);
    fetchOrders(search, filterCustomerId, val);
  };

  const openCreateModal = () => {
    setEditingOrder(null);
    setCustomerId(filterCustomerId || (customers[0]?.id ? String(customers[0].id) : ''));
    setTotalReviews('0');
    setStatus('0');
    setNotes('');
    setShowModal(true);
  };

  const openEditModal = (order: OrderItemSummary) => {
    setEditingOrder(order);
    setCustomerId(String(order.customer_id));
    setTotalReviews(String(order.total_reviews ?? 0));
    setStatus(String(order.status ?? 0));
    setNotes(order.notes || '');
    setShowModal(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!customerId) return;
    setSaving(true);
    try {
      const payload = {
        customer_id: parseInt(customerId, 10),
        total_reviews: parseInt(totalReviews || '0', 10),
        status: parseInt(status || '0', 10),
        notes: notes.trim(),
      };
      if (editingOrder) {
        await api.patch(`/orders/${editingOrder.id}`, payload);
      } else {
        await api.post('/orders', payload);
      }
      setShowModal(false);
      setEditingOrder(null);
      fetchOrders(search, filterCustomerId, filterStatus);
    } catch (err) {
      console.error(err);
      alert('Error al guardar la orden');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: number) => {
    if (!window.confirm('¿Estás seguro de eliminar esta orden y todos sus items?')) return;
    try {
      await api.delete(`/orders/${id}`);
      fetchOrders(search, filterCustomerId, filterStatus);
    } catch (err) {
      console.error(err);
      alert('Error al eliminar la orden');
    }
  };

  return (
    <div className="dashboard">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2rem', flexWrap: 'wrap', gap: '1rem' }}>
        <div>
          <h1>Órdenes</h1>
          <p className="subtitle" style={{ textAlign: 'left', margin: 0 }}>
            Gestiona órdenes por cliente y sus items de reseñas.
          </p>
        </div>
        <button
          onClick={openCreateModal}
          style={{ width: 'auto', margin: 0, display: 'flex', alignItems: 'center', gap: '0.5rem' }}
        >
          <Plus size={18} /> Nueva Orden
        </button>
      </div>

      <div style={{ display: 'flex', gap: '1rem', marginBottom: '1.5rem', flexWrap: 'wrap', alignItems: 'center' }}>
        <form onSubmit={handleSearch} className="search-bar" style={{ flex: 1, minWidth: '240px', marginBottom: 0 }}>
          <Search size={20} className="search-icon" />
          <input
            type="text"
            placeholder="Buscar por cliente o notas..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </form>
        <select
          value={filterCustomerId}
          onChange={(e) => handleCustomerFilterChange(e.target.value)}
          style={{
            padding: '0.75rem 1rem',
            borderRadius: '0.5rem',
            border: '1px solid var(--border-color, #333)',
            background: 'var(--bg-card, #1e293b)',
            color: 'inherit',
            minWidth: '200px',
          }}
        >
          <option value="">Todos los clientes</option>
          {customers.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>
        <select
          value={filterStatus}
          onChange={(e) => handleStatusFilterChange(e.target.value)}
          style={{
            padding: '0.75rem 1rem',
            borderRadius: '0.5rem',
            border: '1px solid var(--border-color, #333)',
            background: 'var(--bg-card, #1e293b)',
            color: 'inherit',
            minWidth: '170px',
          }}
        >
          <option value="all">Todos los status</option>
          <option value="0">0 - Pendiente</option>
          <option value="1">1 - Activa</option>
          <option value="2">2 - Finalizada</option>
          <option value="3">3 - Cancelada</option>
        </select>
      </div>

      {loading ? (
        <div>Cargando...</div>
      ) : orders.length === 0 ? (
        <div style={{ textAlign: 'center', padding: '3rem', color: 'var(--text-muted)' }}>
          No hay órdenes registradas.
        </div>
      ) : (
        <div className="list-container">
          {orders.map((order) => {
            const st = ORDER_STATUS_META[order.status ?? 0] || ORDER_STATUS_META[0];
            return (
            <div key={order.id} className="item-card">
              <div>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '0.75rem', marginBottom: '0.75rem', flexWrap: 'wrap' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                    <ShoppingBag size={22} color="var(--primary)" />
                    <h3 style={{ margin: 0 }}>Orden #{order.id}</h3>
                  </div>
                  <span
                    className="badge"
                    style={{
                      background: st.bg,
                      color: st.color,
                      border: `1px solid ${st.color}44`,
                      borderRadius: '9999px',
                      padding: '0.2rem 0.6rem',
                    }}
                  >
                    {st.label}
                  </span>
                </div>

                <p style={{ margin: '0.35rem 0', display: 'flex', alignItems: 'center', gap: '0.4rem', fontSize: '0.95rem' }}>
                  <User size={15} color="var(--primary)" />
                  <strong>{order.customer?.name || `Cliente #${order.customer_id}`}</strong>
                </p>

                <p style={{ margin: '0.35rem 0', display: 'flex', alignItems: 'center', gap: '0.4rem', fontSize: '0.9rem' }}>
                  <Star size={14} color="#f59e0b" />
                  <span>
                    Total reseñas: <strong>{order.total_reviews}</strong> ({order._count?.listings ?? 0} fichas · {order._count?.items ?? 0} reseñas)
                  </span>
                </p>

                {order.notes && (
                  <p style={{ margin: '0.35rem 0', display: 'flex', alignItems: 'flex-start', gap: '0.4rem', fontSize: '0.85rem', color: 'var(--text-muted)' }}>
                    <FileText size={14} style={{ marginTop: '0.15rem', flexShrink: 0 }} />
                    <span>{order.notes}</span>
                  </p>
                )}
              </div>

              <div className="card-actions" style={{ flexWrap: 'wrap' }}>
                <Link to={`/orders/${order.id}`} style={{ textDecoration: 'none', flex: 1 }}>
                  <button
                    type="button"
                    className="edit-btn"
                    style={{ width: '100%', background: 'var(--primary)', color: 'white', borderColor: 'var(--primary)' }}
                  >
                    <Eye size={16} /> Detalle
                  </button>
                </Link>
                <button className="edit-btn" onClick={() => openEditModal(order)}>
                  <Edit2 size={16} /> Editar
                </button>
                <button className="delete-btn" onClick={() => handleDelete(order.id)}>
                  <Trash2 size={16} /> Eliminar
                </button>
              </div>
            </div>
            );
          })}
        </div>
      )}

      {showModal && (
        <div className="modal-overlay">
          <div className="modal-content">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
              <h2>{editingOrder ? `Editar Orden #${editingOrder.id}` : 'Nueva Orden'}</h2>
              <X size={24} style={{ cursor: 'pointer' }} onClick={() => setShowModal(false)} />
            </div>
            <form onSubmit={handleSave}>
              <div className="form-group">
                <label>Cliente *</label>
                <select
                  value={customerId}
                  onChange={(e) => setCustomerId(e.target.value)}
                  required
                >
                  <option value="">Seleccionar cliente...</option>
                  {customers.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name} {c.email ? `(${c.email})` : ''}
                    </option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label>Total Reseñas</label>
                <input
                  type="number"
                  min="0"
                  value={totalReviews}
                  onChange={(e) => setTotalReviews(e.target.value)}
                  required
                />
              </div>
              <div className="form-group">
                <label>Status</label>
                <select
                  value={status}
                  onChange={(e) => setStatus(e.target.value)}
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
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Notas de la orden..."
                  rows={3}
                  style={{ width: '100%', padding: '0.75rem', borderRadius: '0.5rem', border: '1px solid var(--border-color, #333)', background: 'var(--bg-input, rgba(255,255,255,0.05))', color: 'inherit', fontFamily: 'inherit' }}
                />
              </div>
              <div className="modal-actions">
                <button type="button" className="cancel-btn" onClick={() => setShowModal(false)}>
                  Cancelar
                </button>
                <button type="submit" disabled={saving} style={{ margin: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem' }}>
                  <Save size={18} /> {saving ? 'Guardando...' : 'Guardar'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default Orders;
