import React, { useState, useEffect } from 'react';
import { api } from './api';
import { Link, useParams } from 'react-router-dom';
import {
  ArrowLeft, Plus, Edit2, Trash2, X, Save, MapPin,
  ExternalLink, User, Star, Building2, Calendar, Repeat, Upload, Sparkles
} from 'lucide-react';

interface LocationItem {
  id: number;
  state: string;
  location: string;
}

interface ProfileOption {
  id: number;
  name: string;
  lastname: string;
  gmail?: string | null;
}

interface ListingReviewItem {
  id: number;
  order_id: number;
  listing_id?: number | null;
  review: string;
  review_status?: number;
  suggested_review?: string | null;
  suggested_review_status?: number;
  client_review?: string | null;
  client_review_status?: number;
  review_url?: string | null;
  image?: string | null;
  location_id?: number | null;
  location?: LocationItem | null;
  status: number;
  source?: number;
  applied_at?: string | null;
  profile_id?: number | null;
  profile?: ProfileOption | null;
  notes?: string | null;
}

interface ListingDetailData {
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
  order?: {
    id: number;
    customer?: { id: number; name: string; email?: string | null };
  };
  items: ListingReviewItem[];
}

const REVIEW_STATUS_META: Record<number, { label: string; color: string; bg: string }> = {
  0: { label: 'Pendiente', color: '#f59e0b', bg: 'rgba(245, 158, 11, 0.15)' },
  1: { label: 'Asignada', color: '#3b82f6', bg: 'rgba(59, 130, 246, 0.15)' },
  2: { label: 'Publicada', color: '#10b981', bg: 'rgba(16, 185, 129, 0.15)' },
  3: { label: 'Cancelada', color: '#ef4444', bg: 'rgba(239, 68, 68, 0.15)' },
  4: { label: 'Hibernado', color: '#64748b', bg: 'rgba(100, 116, 139, 0.15)' },
};

const REVIEW_SOURCE_META: Record<number, { label: string; color: string; bg: string }> = {
  1: { label: 'System', color: '#6366f1', bg: 'rgba(99, 102, 241, 0.15)' },
  2: { label: 'Tasks', color: '#0ea5e9', bg: 'rgba(14, 165, 233, 0.15)' },
  3: { label: 'Human', color: '#10b981', bg: 'rgba(16, 185, 129, 0.15)' },
  4: { label: 'Other', color: '#64748b', bg: 'rgba(100, 116, 139, 0.15)' },
};

const OrderListingDetail: React.FC = () => {
  const { orderId, listingId } = useParams<{ orderId: string; listingId: string }>();
  const [listing, setListing] = useState<ListingDetailData | null>(null);
  const [locations, setLocations] = useState<LocationItem[]>([]);
  const [profiles, setProfiles] = useState<ProfileOption[]>([]);
  const [loading, setLoading] = useState(true);

  const [showItemModal, setShowItemModal] = useState(false);
  const [editingItem, setEditingItem] = useState<ListingReviewItem | null>(null);
  const [review, setReview] = useState('');
  const [reviewStatus, setReviewStatus] = useState(1);
  const [suggestedReview, setSuggestedReview] = useState('');
  const [suggestedReviewStatus, setSuggestedReviewStatus] = useState(0);
  const [clientReview, setClientReview] = useState('');
  const [clientReviewStatus, setClientReviewStatus] = useState(0);
  const [reviewUrl, setReviewUrl] = useState('');
  const [imageData, setImageData] = useState('');
  const [previewImage, setPreviewImage] = useState<string | null>(null);
  const [status, setStatus] = useState('0');
  const [source, setSource] = useState('1');
  const [appliedAt, setAppliedAt] = useState('');
  const [profileId, setProfileId] = useState('');
  const [locationId, setLocationId] = useState('');
  const [notes, setNotes] = useState('');
  const [savingItem, setSavingItem] = useState(false);
  const [rewritingId, setRewritingId] = useState<number | null>(null);

  const [showBulkModal, setShowBulkModal] = useState(false);
  const [bulkText, setBulkText] = useState('');
  const [savingBulk, setSavingBulk] = useState(false);

  const [showAssignDatesModal, setShowAssignDatesModal] = useState(false);
  const [assignStartDate, setAssignStartDate] = useState('');
  const [assigningDates, setAssigningDates] = useState(false);

  const fetchListing = async () => {
    if (!orderId || !listingId) return;
    setLoading(true);
    try {
      const res = await api.get(`/orders/${orderId}/listings/${listingId}`);
      setListing(res.data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchListing();
    api.get('/locations').then((r) => setLocations(r.data || [])).catch(console.error);
    api.get('/profiles?archived=all&zombie=all').then((r) => setProfiles(r.data || [])).catch(console.error);
  }, [orderId, listingId]);

  const handleSetAcceptance = (target: 'review' | 'suggested' | 'client', val: number) => {
    if (val === 1) {
      setReviewStatus(target === 'review' ? 1 : 0);
      setSuggestedReviewStatus(target === 'suggested' ? 1 : 0);
      setClientReviewStatus(target === 'client' ? 1 : 0);
    } else {
      if (target === 'review') setReviewStatus(0);
      if (target === 'suggested') setSuggestedReviewStatus(0);
      if (target === 'client') setClientReviewStatus(0);
    }
  };

  const openCreateModal = () => {
    setEditingItem(null);
    setReview('');
    setReviewStatus(1);
    setSuggestedReview('');
    setSuggestedReviewStatus(0);
    setClientReview('');
    setClientReviewStatus(0);
    setReviewUrl('');
    setImageData('');
    setStatus('0');
    setSource('1');
    setAppliedAt('');
    setProfileId('');
    setLocationId(listing?.location_id ? String(listing.location_id) : '');
    setNotes('');
    setShowItemModal(true);
  };

  const openEditModal = (item: ListingReviewItem) => {
    setEditingItem(item);
    setReview(item.review || '');
    setReviewStatus(item.review_status ?? 1);
    setSuggestedReview(item.suggested_review || '');
    setSuggestedReviewStatus(item.suggested_review_status ?? 0);
    setClientReview(item.client_review || '');
    setClientReviewStatus(item.client_review_status ?? 0);
    setReviewUrl(item.review_url || '');
    setImageData(item.image || '');
    setStatus(String(item.status ?? 0));
    setSource(String(item.source ?? 1));
    setAppliedAt(item.applied_at || '');
    setProfileId(item.profile_id ? String(item.profile_id) : '');
    setLocationId(item.location_id ? String(item.location_id) : '');
    setNotes(item.notes || '');
    setShowItemModal(true);
  };

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const maxDim = 1000;
        let { width, height } = img;
        if (width > maxDim || height > maxDim) {
          if (width >= height) {
            height = Math.round((height * maxDim) / width);
            width = maxDim;
          } else {
            width = Math.round((width * maxDim) / height);
            height = maxDim;
          }
        }
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.drawImage(img, 0, 0, width, height);
          setImageData(canvas.toDataURL('image/jpeg', 0.8));
          setStatus('2');
        } else if (typeof reader.result === 'string') {
          setImageData(reader.result);
          setStatus('2');
        }
      };
      if (typeof reader.result === 'string') {
        img.src = reader.result;
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSaveItem = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!orderId || !listingId) return;
    setSavingItem(true);
    try {
      const payload = {
        review: review.trim(),
        review_status: reviewStatus,
        suggested_review: suggestedReview.trim(),
        suggested_review_status: suggestedReviewStatus,
        client_review: clientReview.trim(),
        client_review_status: clientReviewStatus,
        review_url: reviewUrl.trim(),
        image: imageData,
        status: parseInt(status || '0', 10),
        source: parseInt(source || '1', 10),
        applied_at: appliedAt,
        profile_id: profileId ? parseInt(profileId, 10) : null,
        location_id: locationId ? parseInt(locationId, 10) : null,
        notes: notes.trim(),
      };
      if (editingItem) {
        await api.patch(`/orders/${orderId}/listings/${listingId}/items/${editingItem.id}`, payload);
      } else {
        await api.post(`/orders/${orderId}/listings/${listingId}/items`, payload);
      }
      setShowItemModal(false);
      setEditingItem(null);
      fetchListing();
    } catch (err) {
      console.error(err);
      alert('Error al guardar la reseña');
    } finally {
      setSavingItem(false);
    }
  };

  const handleRewriteItem = async (item: ListingReviewItem) => {
    if (!orderId || !listingId) return;
    setRewritingId(item.id);
    try {
      await api.post(`/orders/${orderId}/listings/${listingId}/items/${item.id}/rewrite`);
      fetchListing();
    } catch (err: any) {
      console.error(err);
      alert(err?.response?.data?.message || 'Error al reescribir la reseña con IA');
    } finally {
      setRewritingId(null);
    }
  };

  const handleRewriteInModal = async () => {
    if (!orderId || !listingId || !editingItem) return;
    setRewritingId(editingItem.id);
    try {
      const res = await api.post(
        `/orders/${orderId}/listings/${listingId}/items/${editingItem.id}/rewrite`,
        { review },
      );
      if (res.data?.review) setReview(res.data.review);
      if (res.data?.suggested_review !== undefined) {
        setSuggestedReview(res.data.suggested_review || '');
      }
      fetchListing();
    } catch (err: any) {
      console.error(err);
      alert(err?.response?.data?.message || 'Error al reescribir la reseña con IA');
    } finally {
      setRewritingId(null);
    }
  };

  const handleSaveBulk = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!orderId || !listingId) return;
    const lines = bulkText
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter((l) => l.length > 0);
    if (lines.length === 0) return;

    setSavingBulk(true);
    try {
      await api.post(`/orders/${orderId}/listings/${listingId}/items/bulk`, {
        items: lines.map((text) => ({ review: text })),
      });
      setShowBulkModal(false);
      setBulkText('');
      fetchListing();
    } catch (err) {
      console.error(err);
      alert('Error en carga masiva');
    } finally {
      setSavingBulk(false);
    }
  };

  const handleDeleteItem = async (itemId: number) => {
    if (!orderId || !listingId) return;
    if (!window.confirm('¿Estás seguro de eliminar esta reseña?')) return;
    try {
      await api.delete(`/orders/${orderId}/listings/${listingId}/items/${itemId}`);
      fetchListing();
    } catch (err) {
      console.error(err);
      alert('Error al eliminar la reseña');
    }
  };

  const openAssignDatesModal = () => {
    const today = new Date().toISOString().slice(0, 10);
    setAssignStartDate(listing?.start_date?.trim() || today);
    setShowAssignDatesModal(true);
  };

  const handleAssignDates = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!orderId || !listingId) return;
    setAssigningDates(true);
    try {
      await api.post(`/orders/${orderId}/listings/${listingId}/assign-dates`, {
        start_date: assignStartDate,
      });
      setShowAssignDatesModal(false);
      fetchListing();
    } catch (err) {
      console.error(err);
      alert('Error al asignar fechas');
    } finally {
      setAssigningDates(false);
    }
  };

  if (loading) {
    return <div className="dashboard">Cargando...</div>;
  }

  if (!listing) {
    return (
      <div className="dashboard">
        <Link to={`/orders/${orderId}`} style={{ display: 'inline-flex', alignItems: 'center', gap: '0.5rem', color: 'var(--text-muted)', textDecoration: 'none', marginBottom: '1rem' }}>
          <ArrowLeft size={18} /> Volver a Orden #{orderId}
        </Link>
        <div>Ficha no encontrada.</div>
      </div>
    );
  }

  const unscheduledCount = listing.items.filter(
    (item) => !item.applied_at || item.applied_at.trim() === '',
  ).length;

  return (
    <div className="dashboard">
      <Link to={`/orders/${orderId}`} style={{ display: 'inline-flex', alignItems: 'center', gap: '0.5rem', color: 'var(--text-muted)', textDecoration: 'none', marginBottom: '1.25rem' }}>
        <ArrowLeft size={18} /> Volver a Orden #{orderId}
      </Link>

      <div className="item-card" style={{ marginBottom: '2rem' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '1rem' }}>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '0.5rem', flexWrap: 'wrap' }}>
              <Building2 size={24} color="var(--primary)" />
              <h1 style={{ margin: 0, fontSize: '1.5rem' }}>{listing.business_name}</h1>
              <span style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>Ficha #{listing.id}</span>
            </div>

            {listing.order?.customer && (
              <p style={{ margin: '0.35rem 0', display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
                <User size={15} color="var(--primary)" />
                <strong>Cliente:</strong> {listing.order.customer.name} (Orden #{listing.order_id})
              </p>
            )}

            <p style={{ margin: '0.35rem 0', display: 'flex', alignItems: 'center', gap: '0.45rem', flexWrap: 'wrap' }}>
              <Star size={15} color="#f59e0b" />
              <span>
                <strong>Meta:</strong> {listing.total_reviews} |{' '}
                <strong>Cargadas:</strong> {listing.items.filter((i) => i.status !== 4).length} |{' '}
                <strong>Hibernadas:</strong> {listing.items.filter((i) => i.status === 4).length}
              </span>
              <span>·</span>
              <Repeat size={15} color="var(--primary)" />
              <span><strong>{listing.frequency} semanal</strong></span>
            </p>

            {(listing.start_date || listing.end_date) && (
              <p style={{ margin: '0.35rem 0', display: 'flex', alignItems: 'center', gap: '0.45rem', color: 'var(--text-muted)', fontSize: '0.9rem' }}>
                <Calendar size={15} />
                <span>{listing.start_date || '—'} → {listing.end_date || '—'}</span>
              </p>
            )}

            <div style={{ display: 'flex', gap: '1rem', alignItems: 'center', marginTop: '0.5rem', flexWrap: 'wrap' }}>
              {listing.location && (
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.3rem', fontSize: '0.85rem', padding: '0.2rem 0.6rem', borderRadius: '999px', background: 'rgba(99, 102, 241, 0.15)', color: 'var(--primary)' }}>
                  <MapPin size={13} /> {listing.location.location} ({listing.location.state})
                </span>
              )}
              {listing.gmaps_url && (
                <a href={listing.gmaps_url} target="_blank" rel="noreferrer" style={{ color: 'var(--primary)', display: 'inline-flex', alignItems: 'center', gap: '0.25rem', fontSize: '0.9rem' }}>
                  Abrir Google Maps <ExternalLink size={13} />
                </a>
              )}
            </div>
          </div>

          <div style={{ display: 'flex', gap: '0.6rem', flexWrap: 'wrap' }}>
            {unscheduledCount > 0 && (
              <button
                type="button"
                className="edit-btn"
                onClick={openAssignDatesModal}
                style={{ width: 'auto', margin: 0, display: 'flex', alignItems: 'center', gap: '0.45rem' }}
              >
                <Calendar size={16} /> Asignar Fecha ({unscheduledCount})
              </button>
            )}
            <button
              type="button"
              className="edit-btn"
              onClick={() => setShowBulkModal(true)}
              style={{ width: 'auto', margin: 0, display: 'flex', alignItems: 'center', gap: '0.45rem' }}
            >
              <Upload size={16} /> Carga Masiva
            </button>
            <button
              type="button"
              onClick={openCreateModal}
              style={{ width: 'auto', margin: 0, display: 'flex', alignItems: 'center', gap: '0.45rem' }}
            >
              <Plus size={18} /> Agregar Reseña
            </button>
          </div>
        </div>
      </div>

      <h2 style={{ marginBottom: '1rem' }}>Reseñas de la Ficha ({listing.items.length})</h2>

      {listing.items.length === 0 ? (
        <div style={{ textAlign: 'center', padding: '3rem', color: 'var(--text-muted)' }}>
          No hay reseñas cargadas para esta ficha todavía.
        </div>
      ) : (
        <div className="list-container">
          {listing.items.map((item) => {
            const st = REVIEW_STATUS_META[item.status ?? 0] || REVIEW_STATUS_META[0];
            const src = REVIEW_SOURCE_META[item.source ?? 1] || REVIEW_SOURCE_META[1];
            return (
              <div key={item.id} className="item-card">
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '0.6rem', gap: '0.5rem', flexWrap: 'wrap' }}>
                    <strong style={{ color: 'var(--primary)' }}>Reseña #{item.id}</strong>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', flexWrap: 'wrap' }}>
                      <span
                        className="badge"
                        style={{
                          background: src.bg,
                          color: src.color,
                          border: `1px solid ${src.color}44`,
                          borderRadius: '9999px',
                        }}
                      >
                        {src.label}
                      </span>
                      <span
                        className="badge"
                        style={{
                          background: st.bg,
                          color: st.color,
                          border: `1px solid ${st.color}44`,
                          borderRadius: '9999px',
                        }}
                      >
                        {st.label}
                      </span>
                    </div>
                  </div>

                  <div style={{ margin: '0.4rem 0' }}>
                    <span
                      className="badge"
                      style={{
                        background: (item.review_status ?? 1) === 1 ? 'rgba(16, 185, 129, 0.15)' : 'rgba(100, 116, 139, 0.15)',
                        color: (item.review_status ?? 1) === 1 ? '#10b981' : '#64748b',
                        borderRadius: '9999px',
                        fontSize: '0.72rem',
                        marginRight: '0.4rem',
                      }}
                    >
                      {(item.review_status ?? 1) === 1 ? 'Aceptado' : 'No aceptado'}
                    </span>
                    <span style={{ fontSize: '0.95rem', whiteSpace: 'pre-wrap' }}>
                      {item.review}
                    </span>
                  </div>

                  {item.suggested_review && (
                    <p style={{ margin: '0.35rem 0', fontSize: '0.85rem', color: 'var(--text-muted)', whiteSpace: 'pre-wrap' }}>
                      <span
                        className="badge"
                        style={{
                          background: item.suggested_review_status === 1 ? 'rgba(16, 185, 129, 0.15)' : 'rgba(100, 116, 139, 0.15)',
                          color: item.suggested_review_status === 1 ? '#10b981' : '#64748b',
                          borderRadius: '9999px',
                          fontSize: '0.7rem',
                          marginRight: '0.4rem',
                        }}
                      >
                        {item.suggested_review_status === 1 ? 'Aceptado' : 'No aceptado'}
                      </span>
                      <strong>Suggested Review:</strong> {item.suggested_review}
                    </p>
                  )}

                  {item.client_review && (
                    <p style={{ margin: '0.35rem 0', fontSize: '0.85rem', color: 'var(--text-muted)', whiteSpace: 'pre-wrap' }}>
                      <span
                        className="badge"
                        style={{
                          background: item.client_review_status === 1 ? 'rgba(16, 185, 129, 0.15)' : 'rgba(100, 116, 139, 0.15)',
                          color: item.client_review_status === 1 ? '#10b981' : '#64748b',
                          borderRadius: '9999px',
                          fontSize: '0.7rem',
                          marginRight: '0.4rem',
                        }}
                      >
                        {item.client_review_status === 1 ? 'Aceptado' : 'No aceptado'}
                      </span>
                      <strong>Client Review:</strong> {item.client_review}
                    </p>
                  )}

                  {item.location && (
                    <p style={{ margin: '0.35rem 0', fontSize: '0.82rem', color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: '0.3rem' }}>
                      <MapPin size={12} /> {item.location.location} ({item.location.state})
                    </p>
                  )}

                  {item.profile && (
                    <p style={{ margin: '0.35rem 0', fontSize: '0.85rem', display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
                      <User size={13} color="var(--primary)" />
                      <span>
                        Perfil: <strong>#{item.profile.id} - {item.profile.name} {item.profile.lastname}</strong>
                        {item.profile.gmail ? ` (${item.profile.gmail})` : ''}
                      </span>
                    </p>
                  )}

                  {item.applied_at && (
                    <p style={{ margin: '0.35rem 0', fontSize: '0.85rem', color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
                      <Calendar size={13} /> Fecha aplicación: <strong>{item.applied_at}</strong>
                    </p>
                  )}

                  {item.review_url && (
                    <p style={{ margin: '0.35rem 0', fontSize: '0.85rem' }}>
                      <a href={item.review_url} target="_blank" rel="noreferrer" style={{ color: '#10b981', display: 'inline-flex', alignItems: 'center', gap: '0.25rem' }}>
                        Ver reseña publicada <ExternalLink size={12} />
                      </a>
                    </p>
                  )}

                  {item.image && (
                    <div style={{ margin: '0.45rem 0' }}>
                      <img
                        src={item.image}
                        alt={`Reseña #${item.id}`}
                        onClick={() => setPreviewImage(item.image || null)}
                        style={{
                          maxWidth: '140px',
                          maxHeight: '100px',
                          objectFit: 'cover',
                          borderRadius: '0.45rem',
                          border: '1px solid rgba(255,255,255,0.15)',
                          cursor: 'pointer',
                        }}
                      />
                    </div>
                  )}

                  {item.notes && (
                    <p style={{ margin: '0.35rem 0', fontSize: '0.83rem', color: 'var(--text-muted)' }}>
                      <strong>Notas:</strong> {item.notes}
                    </p>
                  )}
                </div>

                <div className="card-actions">
                  <button
                    type="button"
                    className="edit-btn"
                    onClick={() => handleRewriteItem(item)}
                    disabled={rewritingId === item.id || !item.review?.trim()}
                    title="Reescribir reseña con DeepSeek y guardar original en Suggested Review"
                  >
                    <Sparkles size={16} /> {rewritingId === item.id ? 'Reescribiendo...' : 'Reescribir'}
                  </button>
                  <button className="edit-btn" onClick={() => openEditModal(item)}>
                    <Edit2 size={16} /> Editar
                  </button>
                  <button className="delete-btn" onClick={() => handleDeleteItem(item.id)}>
                    <Trash2 size={16} /> Eliminar
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {showItemModal && (
        <div className="modal-overlay">
          <div className="modal-content">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
              <h2>{editingItem ? `Editar Reseña #${editingItem.id}` : 'Nueva Reseña'}</h2>
              <X size={24} style={{ cursor: 'pointer' }} onClick={() => setShowItemModal(false)} />
            </div>
            <form onSubmit={handleSaveItem}>
              <div className="form-group">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.35rem', gap: '0.5rem', flexWrap: 'wrap' }}>
                  <label style={{ marginBottom: 0 }}>Texto de la Reseña *</label>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                    <select
                      value={reviewStatus}
                      onChange={(e) => handleSetAcceptance('review', Number(e.target.value))}
                      style={{ width: 'auto', padding: '0.25rem 0.5rem', fontSize: '0.78rem' }}
                    >
                      <option value={1}>Aceptado</option>
                      <option value={0}>No aceptado</option>
                    </select>
                    {editingItem && (
                      <button
                        type="button"
                        className="edit-btn"
                        onClick={handleRewriteInModal}
                        disabled={rewritingId === editingItem.id || !review.trim()}
                        style={{ width: 'auto', margin: 0, padding: '0.3rem 0.65rem', fontSize: '0.8rem', display: 'inline-flex', alignItems: 'center', gap: '0.35rem' }}
                      >
                        <Sparkles size={14} /> {rewritingId === editingItem.id ? 'Reescribiendo...' : 'Reescribir con IA'}
                      </button>
                    )}
                  </div>
                </div>
                <textarea
                  value={review}
                  onChange={(e) => setReview(e.target.value)}
                  rows={3}
                  required
                  style={{ width: '100%', padding: '0.75rem', borderRadius: '0.5rem', border: '1px solid var(--border-color, #333)', background: 'var(--bg-input, rgba(255,255,255,0.05))', color: 'inherit', fontFamily: 'inherit' }}
                />
              </div>
              <div className="form-group">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.35rem', gap: '0.5rem' }}>
                  <label style={{ marginBottom: 0 }}>Suggested Review (Optional)</label>
                  <select
                    value={suggestedReviewStatus}
                    onChange={(e) => handleSetAcceptance('suggested', Number(e.target.value))}
                    style={{ width: 'auto', padding: '0.25rem 0.5rem', fontSize: '0.78rem' }}
                  >
                    <option value={1}>Aceptado</option>
                    <option value={0}>No aceptado</option>
                  </select>
                </div>
                <textarea
                  value={suggestedReview}
                  onChange={(e) => setSuggestedReview(e.target.value)}
                  rows={3}
                  style={{ width: '100%', padding: '0.75rem', borderRadius: '0.5rem', border: '1px solid var(--border-color, #333)', background: 'var(--bg-input, rgba(255,255,255,0.05))', color: 'inherit', fontFamily: 'inherit' }}
                />
              </div>
              <div className="form-group">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.35rem', gap: '0.5rem' }}>
                  <label style={{ marginBottom: 0 }}>Client Review (Optional)</label>
                  <select
                    value={clientReviewStatus}
                    onChange={(e) => handleSetAcceptance('client', Number(e.target.value))}
                    style={{ width: 'auto', padding: '0.25rem 0.5rem', fontSize: '0.78rem' }}
                  >
                    <option value={1}>Aceptado</option>
                    <option value={0}>No aceptado</option>
                  </select>
                </div>
                <textarea
                  value={clientReview}
                  onChange={(e) => setClientReview(e.target.value)}
                  rows={3}
                  style={{ width: '100%', padding: '0.75rem', borderRadius: '0.5rem', border: '1px solid var(--border-color, #333)', background: 'var(--bg-input, rgba(255,255,255,0.05))', color: 'inherit', fontFamily: 'inherit' }}
                />
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '0.75rem' }}>
                <div className="form-group">
                  <label>Status</label>
                  <select value={status} onChange={(e) => setStatus(e.target.value)}>
                    <option value="0">0 - Pendiente</option>
                    <option value="1">1 - Asignada</option>
                    <option value="2">2 - Publicada</option>
                    <option value="3">3 - Cancelada</option>
                    <option value="4">4 - Hibernado</option>
                  </select>
                </div>
                <div className="form-group">
                  <label>Source</label>
                  <select value={source} onChange={(e) => setSource(e.target.value)}>
                    <option value="1">System</option>
                    <option value="2">Tasks</option>
                    <option value="3">Human</option>
                    <option value="4">Other</option>
                  </select>
                </div>
                <div className="form-group">
                  <label>Fecha Aplicación</label>
                  <input type="date" value={appliedAt} onChange={(e) => setAppliedAt(e.target.value)} />
                </div>
              </div>
              <div className="form-group">
                <label>Perfil Asignado (Opcional)</label>
                <select value={profileId} onChange={(e) => setProfileId(e.target.value)}>
                  <option value="">Sin perfil asignado</option>
                  {profiles.map((p) => (
                    <option key={p.id} value={p.id}>
                      #{p.id} - {p.name} {p.lastname} ({p.gmail || '-'})
                    </option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label>Ubicación (heredada de ficha)</label>
                <select value={locationId} onChange={(e) => setLocationId(e.target.value)}>
                  <option value="">Sin ubicación</option>
                  {locations.map((loc) => (
                    <option key={loc.id} value={loc.id}>
                      {loc.location} ({loc.state})
                    </option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label>Review URL (Opcional)</label>
                <input
                  type="url"
                  value={reviewUrl}
                  onChange={(e) => {
                    const val = e.target.value;
                    setReviewUrl(val);
                    if (val.trim().length > 0) {
                      setStatus('2');
                    }
                  }}
                  placeholder="https://maps.google.com/..."
                />
              </div>
              <div className="form-group">
                <label>Imagen (Opcional)</label>
                <input type="file" accept="image/*" onChange={handleImageUpload} />
                {imageData && (
                  <div style={{ marginTop: '0.5rem', display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                    <img
                      src={imageData}
                      alt="Preview"
                      style={{ maxWidth: '120px', maxHeight: '85px', objectFit: 'cover', borderRadius: '0.4rem', border: '1px solid #cbd5e1' }}
                    />
                    <button
                      type="button"
                      className="delete-btn"
                      onClick={() => setImageData('')}
                      style={{ width: 'auto', margin: 0, padding: '0.35rem 0.7rem', fontSize: '0.8rem' }}
                    >
                      Quitar imagen
                    </button>
                  </div>
                )}
              </div>
              <div className="form-group">
                <label>Notas (Opcional)</label>
                <textarea
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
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

      {showBulkModal && (
        <div className="modal-overlay">
          <div className="modal-content">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
              <h2>Carga Masiva de Reseñas</h2>
              <X size={24} style={{ cursor: 'pointer' }} onClick={() => setShowBulkModal(false)} />
            </div>
            <form onSubmit={handleSaveBulk}>
              <div className="form-group">
                <label>Una reseña por línea (heredan ubicación de la ficha)</label>
                <textarea
                  value={bulkText}
                  onChange={(e) => setBulkText(e.target.value)}
                  placeholder="Excelente servicio, muy recomendado.&#10;Muy buena atención y rapidez."
                  rows={8}
                  required
                  style={{ width: '100%', padding: '0.75rem', borderRadius: '0.5rem', border: '1px solid var(--border-color, #333)', background: 'var(--bg-input, rgba(255,255,255,0.05))', color: 'inherit', fontFamily: 'inherit' }}
                />
              </div>
              <div className="modal-actions">
                <button type="button" className="cancel-btn" onClick={() => setShowBulkModal(false)}>
                  Cancelar
                </button>
                <button type="submit" disabled={savingBulk} style={{ margin: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem' }}>
                  <Upload size={18} /> {savingBulk ? 'Guardando...' : 'Cargar Reseñas'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showAssignDatesModal && (
        <div className="modal-overlay">
          <div className="modal-content">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
              <h2>Asignar Fechas por Frecuencia</h2>
              <X size={24} style={{ cursor: 'pointer' }} onClick={() => setShowAssignDatesModal(false)} />
            </div>
            <form onSubmit={handleAssignDates}>
              <p style={{ margin: '0 0 1rem 0', color: 'var(--text-muted)', fontSize: '0.92rem' }}>
                Se asignará fecha a <strong>{unscheduledCount}</strong> reseña(s) sin fecha usando una frecuencia de <strong>{listing.frequency} semanal</strong>.
              </p>
              <div className="form-group">
                <label>Fecha de inicio *</label>
                <input
                  type="date"
                  value={assignStartDate}
                  onChange={(e) => setAssignStartDate(e.target.value)}
                  required
                />
              </div>
              <div className="modal-actions">
                <button type="button" className="cancel-btn" onClick={() => setShowAssignDatesModal(false)}>
                  Cancelar
                </button>
                <button type="submit" disabled={assigningDates} style={{ margin: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem' }}>
                  <Calendar size={18} /> {assigningDates ? 'Asignando...' : 'Asignar Fechas'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
      {previewImage && (
        <div
          className="modal-overlay"
          onClick={() => setPreviewImage(null)}
          style={{ cursor: 'pointer', zIndex: 1200 }}
        >
          <img
            src={previewImage}
            alt="Vista previa"
            onClick={(e) => e.stopPropagation()}
            style={{ maxWidth: '90vw', maxHeight: '88vh', borderRadius: '0.5rem', cursor: 'default' }}
          />
        </div>
      )}
    </div>
  );
};

export default OrderListingDetail;
