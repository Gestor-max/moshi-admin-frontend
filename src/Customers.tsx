import React, { useState, useEffect } from 'react';
import { api } from './api';
import { Link } from 'react-router-dom';
import { Users, Plus, Search, Trash2, Edit2, X, Save, Mail, FileText, ShoppingBag, Building2 } from 'lucide-react';

interface CustomerItem {
  id: number;
  name: string;
  email?: string | null;
  description?: string | null;
  created_at?: string;
  _count?: {
    orders: number;
    listings?: number;
  };
}

const Customers: React.FC = () => {
  const [customers, setCustomers] = useState<CustomerItem[]>([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);

  const [showModal, setShowModal] = useState(false);
  const [editingCustomer, setEditingCustomer] = useState<CustomerItem | null>(null);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [description, setDescription] = useState('');
  const [saving, setSaving] = useState(false);

  const fetchCustomers = async (searchQuery = '') => {
    setLoading(true);
    try {
      const res = await api.get(`/customers${searchQuery ? `?search=${encodeURIComponent(searchQuery)}` : ''}`);
      setCustomers(res.data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCustomers();
  }, []);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    fetchCustomers(search);
  };

  const openCreateModal = () => {
    setEditingCustomer(null);
    setName('');
    setEmail('');
    setDescription('');
    setShowModal(true);
  };

  const openEditModal = (customer: CustomerItem) => {
    setEditingCustomer(customer);
    setName(customer.name || '');
    setEmail(customer.email || '');
    setDescription(customer.description || '');
    setShowModal(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    setSaving(true);
    try {
      const payload = {
        name: name.trim(),
        email: email.trim(),
        description: description.trim(),
      };
      if (editingCustomer) {
        await api.patch(`/customers/${editingCustomer.id}`, payload);
      } else {
        await api.post('/customers', payload);
      }
      setShowModal(false);
      setEditingCustomer(null);
      fetchCustomers(search);
    } catch (err) {
      console.error(err);
      alert('Error al guardar el cliente');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: number) => {
    if (!window.confirm('¿Estás seguro de eliminar este cliente?')) return;
    try {
      await api.delete(`/customers/${id}`);
      fetchCustomers(search);
    } catch (err) {
      console.error(err);
      alert('No se pudo eliminar el cliente (verifica si tiene órdenes asociadas).');
    }
  };

  return (
    <div className="dashboard">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2rem', flexWrap: 'wrap', gap: '1rem' }}>
        <div>
          <h1>Clientes</h1>
          <p className="subtitle" style={{ textAlign: 'left', margin: 0 }}>
            Administra los clientes asociados a órdenes y reseñas.
          </p>
        </div>
        <button
          onClick={openCreateModal}
          style={{ width: 'auto', margin: 0, display: 'flex', alignItems: 'center', gap: '0.5rem' }}
        >
          <Plus size={18} /> Nuevo Cliente
        </button>
      </div>

      <form onSubmit={handleSearch} className="search-bar">
        <Search size={20} className="search-icon" />
        <input
          type="text"
          placeholder="Buscar por nombre, email o descripción..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </form>

      {loading ? (
        <div>Cargando...</div>
      ) : customers.length === 0 ? (
        <div style={{ textAlign: 'center', padding: '3rem', color: 'var(--text-muted)' }}>
          No hay clientes registrados.
        </div>
      ) : (
        <div className="list-container">
          {customers.map((customer) => (
            <div key={customer.id} className="item-card">
              <div>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '0.75rem', marginBottom: '0.75rem' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                    <Users size={22} color="var(--primary)" />
                    <h3 style={{ margin: 0 }}>{customer.name}</h3>
                  </div>
                  <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>#{customer.id}</span>
                </div>

                {customer.email && (
                  <p style={{ margin: '0.35rem 0', display: 'flex', alignItems: 'center', gap: '0.4rem', fontSize: '0.9rem' }}>
                    <Mail size={14} color="var(--text-muted)" />
                    <span>{customer.email}</span>
                  </p>
                )}

                {customer.description && (
                  <p style={{ margin: '0.35rem 0', display: 'flex', alignItems: 'flex-start', gap: '0.4rem', fontSize: '0.9rem', color: 'var(--text-muted)' }}>
                    <FileText size={14} style={{ marginTop: '0.2rem', flexShrink: 0 }} />
                    <span>{customer.description}</span>
                  </p>
                )}

                <div style={{ margin: '0.5rem 0 0', display: 'flex', alignItems: 'center', gap: '1rem', fontSize: '0.85rem', flexWrap: 'wrap' }}>
                  <Link to={`/orders?customer_id=${customer.id}`} style={{ color: 'var(--primary)', textDecoration: 'none', fontWeight: 500, display: 'inline-flex', alignItems: 'center', gap: '0.35rem' }}>
                    <ShoppingBag size={14} /> {customer._count?.orders ?? 0} órdenes
                  </Link>
                  <Link to={`/customers/${customer.id}`} style={{ color: 'var(--primary)', textDecoration: 'none', fontWeight: 500, display: 'inline-flex', alignItems: 'center', gap: '0.35rem' }}>
                    <Building2 size={14} /> {customer._count?.listings ?? 0} fichas
                  </Link>
                </div>
              </div>

              <div className="card-actions">
                <button className="edit-btn" onClick={() => openEditModal(customer)}>
                  <Edit2 size={16} /> Editar
                </button>
                <button className="delete-btn" onClick={() => handleDelete(customer.id)}>
                  <Trash2 size={16} /> Eliminar
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {showModal && (
        <div className="modal-overlay">
          <div className="modal-content">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
              <h2>{editingCustomer ? `Editar Cliente #${editingCustomer.id}` : 'Nuevo Cliente'}</h2>
              <X size={24} style={{ cursor: 'pointer' }} onClick={() => setShowModal(false)} />
            </div>
            <form onSubmit={handleSave}>
              <div className="form-group">
                <label>Nombre *</label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Nombre del cliente"
                  required
                />
              </div>
              <div className="form-group">
                <label>Email (Opcional)</label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="cliente@ejemplo.com"
                />
              </div>
              <div className="form-group">
                <label>Descripción (Opcional)</label>
                <textarea
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Notas o detalles del cliente..."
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

export default Customers;
