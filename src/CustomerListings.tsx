import React, { useState, useEffect } from 'react';
import { api } from './api';
import { Link, useParams } from 'react-router-dom';
import {
  ArrowLeft, Plus, Edit2, Trash2, X, Save, MapPin,
  ExternalLink, Building2, Calendar, Repeat, Star, Mail
} from 'lucide-react';

interface LocationItem {
  id: number;
  state: string;
  location: string;
}

interface CustomerListing {
  id: number;
  customer_id: number;
  business_name: string;
  gmaps_url: string;
  location_id?: number | null;
  location?: LocationItem | null;
  total_reviews: number;
  frequency: number;
  start_date?: string | null;
  end_date?: string | null;
  _count?: { items: number };
}

interface CustomerDetailData {
  id: number;
  name: string;
  email?: string | null;
  description?: string | null;
  listings: CustomerListing[];
}

const CustomerListings: React.FC = () => {
  const { customerId } = useParams<{ customerId: string }>();
  const [customer, setCustomer] = useState<CustomerDetailData | null>(null);
  const [locations, setLocations] = useState<LocationItem[]>([]);
  const [loading, setLoading] = useState(true);

  const [showModal, setShowModal] = useState(false);
  const [editingListing, setEditingListing] = useState<CustomerListing | null>(null);
  const [businessName, setBusinessName] = useState('');
  const [gmapsUrl, setGmapsUrl] = useState('');
  const [locationId, setLocationId] = useState('');
  const [totalReviews, setTotalReviews] = useState('0');
  const [frequency, setFrequency] = useState('1');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [saving, setSaving] = useState(false);

  const fetchCustomer = async () => {
    if (!customerId) return;
    setLoading(true);
    try {
      const res = await api.get(`/customers/${customerId}`);
      setCustomer(res.data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCustomer();
    api.get('/locations').then((r) => setLocations(r.data || [])).catch(console.error);
  }, [customerId]);

  const openCreateModal = () => {
    setEditingListing(null);
    setBusinessName('');
    setGmapsUrl('');
    setLocationId('');
    setTotalReviews('0');
    setFrequency('1');
    setStartDate('');
    setEndDate('');
    setShowModal(true);
  };

  const openEditModal = (listing: CustomerListing) => {
    setEditingListing(listing);
    setBusinessName(listing.business_name || '');
    setGmapsUrl(listing.gmaps_url || '');
    setLocationId(listing.location_id ? String(listing.location_id) : '');
    setTotalReviews(String(listing.total_reviews ?? 0));
    setFrequency(String(listing.frequency ?? 1));
    setStartDate(listing.start_date || '');
    setEndDate(listing.end_date || '');
    setShowModal(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!customerId) return;
    setSaving(true);
    try {
      const payload = {
        business_name: businessName.trim(),
        gmaps_url: gmapsUrl.trim(),
        location_id: locationId ? parseInt(locationId, 10) : null,
        total_reviews: parseInt(totalReviews || '0', 10),
        frequency: parseInt(frequency || '1', 10),
        start_date: startDate,
        end_date: endDate,
      };
      if (editingListing) {
        await api.patch(`/customers/${customerId}/listings/${editingListing.id}`, payload);
      } else {
        await api.post(`/customers/${customerId}/listings`, payload);
      }
      setShowModal(false);
      setEditingListing(null);
      fetchCustomer();
    } catch (err) {
      console.error(err);
      alert('Error al guardar la ficha');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (listingId: number) => {
    if (!customerId) return;
    if (!window.confirm('¿Eliminar esta ficha del cliente?')) return;
    try {
      await api.delete(`/customers/${customerId}/listings/${listingId}`);
      fetchCustomer();
    } catch (err) {
      console.error(err);
      alert('Error al eliminar la ficha');
    }
  };

  if (loading) {
    return <div className="dashboard">Cargando...</div>;
  }

  if (!customer) {
    return (
      <div className="dashboard">
        <Link to="/customers" style={{ display: 'inline-flex', alignItems: 'center', gap: '0.5rem', color: 'var(--text-muted)', textDecoration: 'none', marginBottom: '1rem' }}>
          <ArrowLeft size={18} /> Volver a Clientes
        </Link>
        <div>Cliente no encontrado.</div>
      </div>
    );
  }

  return (
    <div className="dashboard">
      <Link to="/customers" style={{ display: 'inline-flex', alignItems: 'center', gap: '0.5rem', color: 'var(--text-muted)', textDecoration: 'none', marginBottom: '1.25rem' }}>
        <ArrowLeft size={18} /> Volver a Clientes
      </Link>

      <div className="item-card" style={{ marginBottom: '2rem' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '1rem' }}>
          <div>
            <h1 style={{ margin: 0 }}>{customer.name}</h1>
            {customer.email && (
              <p style={{ margin: '0.35rem 0', display: 'flex', alignItems: 'center', gap: '0.4rem', color: 'var(--text-muted)' }}>
                <Mail size={14} /> {customer.email}
              </p>
            )}
            {customer.description && (
              <p style={{ margin: '0.35rem 0', color: 'var(--text-muted)' }}>{customer.description}</p>
            )}
          </div>
          <button
            type="button"
            onClick={openCreateModal}
            style={{ width: 'auto', margin: 0, display: 'flex', alignItems: 'center', gap: '0.45rem' }}
          >
            <Plus size={18} /> Agregar Ficha
          </button>
        </div>
      </div>

      <h2 style={{ marginBottom: '1rem' }}>Fichas de Google ({customer.listings.length})</h2>

      {customer.listings.length === 0 ? (
        <div className="item-card" style={{ textAlign: 'center', padding: '3rem', color: 'var(--text-muted)' }}>
          Este cliente no tiene fichas registradas todavía.
        </div>
      ) : (
        <div className="list-container">
          {customer.listings.map((listing) => (
            <div key={listing.id} className="item-card">
              <div>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '0.5rem', marginBottom: '0.5rem' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                    <Building2 size={18} color="var(--primary)" />
                    <h3 style={{ margin: 0 }}>{listing.business_name}</h3>
                  </div>
                  <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>#{listing.id}</span>
                </div>

                <p style={{ margin: '0.35rem 0', display: 'flex', alignItems: 'center', gap: '0.45rem', fontSize: '0.9rem' }}>
                  <Star size={14} color="#f59e0b" />
                  <span>Meta: <strong>{listing.total_reviews}</strong></span>
                  <span>·</span>
                  <Repeat size={14} color="var(--primary)" />
                  <span><strong>{listing.frequency} semanal</strong></span>
                </p>

                {(listing.start_date || listing.end_date) && (
                  <p style={{ margin: '0.35rem 0', display: 'flex', alignItems: 'center', gap: '0.4rem', fontSize: '0.85rem', color: 'var(--text-muted)' }}>
                    <Calendar size={14} /> {listing.start_date || '—'} → {listing.end_date || '—'}
                  </p>
                )}

                {listing.location && (
                  <p style={{ margin: '0.35rem 0', display: 'flex', alignItems: 'center', gap: '0.35rem', fontSize: '0.85rem', color: 'var(--text-muted)' }}>
                    <MapPin size={14} /> {listing.location.location} ({listing.location.state})
                  </p>
                )}

                {listing.gmaps_url && (
                  <p style={{ margin: '0.4rem 0 0' }}>
                    <a href={listing.gmaps_url} target="_blank" rel="noreferrer" style={{ color: 'var(--primary)', display: 'inline-flex', alignItems: 'center', gap: '0.25rem', fontSize: '0.88rem' }}>
                      Abrir Google Maps <ExternalLink size={12} />
                    </a>
                  </p>
                )}
              </div>

              <div className="card-actions">
                <button className="edit-btn" onClick={() => openEditModal(listing)}>
                  <Edit2 size={16} /> Editar
                </button>
                <button className="delete-btn" onClick={() => handleDelete(listing.id)}>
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
              <h2>{editingListing ? `Editar Ficha #${editingListing.id}` : 'Nueva Ficha'}</h2>
              <X size={24} style={{ cursor: 'pointer' }} onClick={() => setShowModal(false)} />
            </div>
            <form onSubmit={handleSave}>
              <div className="form-group">
                <label>Nombre del Negocio *</label>
                <input type="text" value={businessName} onChange={(e) => setBusinessName(e.target.value)} required />
              </div>
              <div className="form-group">
                <label>URL de Google Maps *</label>
                <input type="url" value={gmapsUrl} onChange={(e) => setGmapsUrl(e.target.value)} required placeholder="https://maps.google.com/..." />
              </div>
              <div className="form-group">
                <label>Ubicación</label>
                <select value={locationId} onChange={(e) => setLocationId(e.target.value)}>
                  <option value="">Sin ubicación</option>
                  {locations.map((loc) => (
                    <option key={loc.id} value={loc.id}>
                      {loc.location} ({loc.state})
                    </option>
                  ))}
                </select>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
                <div className="form-group">
                  <label>Total Reseñas</label>
                  <input type="number" min="0" value={totalReviews} onChange={(e) => setTotalReviews(e.target.value)} />
                </div>
                <div className="form-group">
                  <label>Frecuencia</label>
                  <select value={frequency} onChange={(e) => setFrequency(e.target.value)}>
                    {[1, 2, 3, 4, 5, 6, 7].map((n) => (
                      <option key={n} value={n}>{n} semanal</option>
                    ))}
                  </select>
                </div>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
                <div className="form-group">
                  <label>Fecha Inicio</label>
                  <input type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} />
                </div>
                <div className="form-group">
                  <label>Fecha Fin</label>
                  <input type="date" value={endDate} onChange={(e) => setEndDate(e.target.value)} />
                </div>
              </div>
              <div className="modal-actions">
                <button type="button" className="cancel-btn" onClick={() => setShowModal(false)}>Cancelar</button>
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

export default CustomerListings;
