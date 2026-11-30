import React, { useState, useEffect } from 'react';
import { api } from './api';
import {
  Star,
  Plus,
  Upload,
  RefreshCw,
  Search,
  Trash2,
  Edit2,
  ExternalLink,
  MapPin,
  CheckCircle,
  Clock,
  Layers,
  X,
  Save,
  FileText,
  UserPlus
} from 'lucide-react';

export const GMAPS_PLACE_TYPES = [
  'Escuelas',
  'Iglesias',
  'Parques',
  'Gasolineras',
  'Walmart',
  'Sams club',
  'Museo',
  'Sitio publico',
  'Otro',
] as const;

interface LocationOption {
  id: number;
  state: string;
  location: string;
  is_shared?: number;
}

interface ProfileOption {
  id: number;
  name: string;
  lastname: string;
  gmail?: string;
}

interface GmapsReviewItem {
  id: number;
  place_id: string;
  name_place?: string;
  place_type?: string;
  rating: number;
  review: string;
  status: number; // 0: Nueva/Disponible, 1: Aplicada
  link_review?: string;
  profile_id?: number | null;
  location_id?: number | null;
  created_at: string;
  updated_at: string;
  profile?: {
    id: number;
    name: string;
    lastname: string;
    gmail?: string;
    profile_email?: string;
  } | null;
  location?: {
    id: number;
    state: string;
    location: string;
    is_shared?: number;
  } | null;
}

export const GmapsReviews: React.FC = () => {
  const [reviews, setReviews] = useState<GmapsReviewItem[]>([]);
  const [locations, setLocations] = useState<LocationOption[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all'); // 'all' | '0' | '1'
  const [locationFilter, setLocationFilter] = useState<string>('all'); // 'all' | 'none' | '<id>'
  const [placeTypeFilter, setPlaceTypeFilter] = useState<string>('all');

  // Modal Crear / Editar
  const [showModal, setShowModal] = useState(false);
  const [editingReview, setEditingReview] = useState<GmapsReviewItem | null>(null);
  const [formData, setFormData] = useState({
    place_id: '',
    name_place: '',
    place_type: '',
    rating: 5,
    review: '',
    status: 0,
    link_review: '',
    location_id: '' as string | number,
  });

  // Modal Importar CSV
  const [showCsvModal, setShowCsvModal] = useState(false);
  const [csvText, setCsvText] = useState('');
  const [csvLocationId, setCsvLocationId] = useState<string>('');
  const [csvPlaceType, setCsvPlaceType] = useState<string>('');
  const [csvPreview, setCsvPreview] = useState<Array<{ place_id: string; rating: number; review: string }>>([]);
  const [importing, setImporting] = useState(false);

  // Modal Asignar a Perfil (Mover a Reseñas Publicadas del Perfil)
  const [assignReview, setAssignReview] = useState<GmapsReviewItem | null>(null);
  const [assignLocationId, setAssignLocationId] = useState<string>('');
  const [assignProfiles, setAssignProfiles] = useState<ProfileOption[]>([]);
  const [assignProfileId, setAssignProfileId] = useState<string>('');
  const [loadingAssignProfiles, setLoadingAssignProfiles] = useState(false);
  const [assigning, setAssigning] = useState(false);

  // Modal Asignar 1 Review por cada Tipo de Lugar según Location del Perfil (status=0)
  const [showAssignByTypeModal, setShowAssignByTypeModal] = useState(false);
  const [assignByTypeProfileId, setAssignByTypeProfileId] = useState<string>('');
  const [assigningByType, setAssigningByType] = useState(false);
  const [assignByTypeResult, setAssignByTypeResult] = useState<any>(null);

  const fetchLocations = async () => {
    try {
      const res = await api.get('/locations');
      setLocations(Array.isArray(res.data) ? res.data : []);
    } catch (err) {
      console.error('Error al cargar ubicaciones:', err);
    }
  };

  const fetchReviews = async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (statusFilter !== 'all') params.append('status', statusFilter);
      if (locationFilter !== 'all') params.append('location_id', locationFilter);
      if (placeTypeFilter !== 'all') params.append('place_type', placeTypeFilter);
      if (search.trim()) params.append('search', search.trim());

      const res = await api.get(`/gmaps-reviews?${params.toString()}`);
      setReviews(res.data);
    } catch (err) {
      console.error('Error al cargar reseñas globales:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchLocations();
  }, []);

  useEffect(() => {
    fetchReviews();
  }, [statusFilter, locationFilter, placeTypeFilter]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    fetchReviews();
  };

  // Métricas
  const totalCount = reviews.length;
  const availableCount = reviews.filter((r) => r.status === 0).length;
  const appliedCount = reviews.filter((r) => r.status === 1).length;

  // Abrir Modal Crear
  const handleOpenCreate = () => {
    setEditingReview(null);
    setFormData({
      place_id: '',
      name_place: '',
      place_type: placeTypeFilter !== 'all' ? placeTypeFilter : '',
      rating: 5,
      review: '',
      status: 0,
      link_review: '',
      location_id: locationFilter !== 'all' && locationFilter !== 'none' ? locationFilter : '',
    });
    setShowModal(true);
  };

  // Abrir Modal Editar
  const handleOpenEdit = (item: GmapsReviewItem) => {
    setEditingReview(item);
    setFormData({
      place_id: item.place_id || '',
      name_place: item.name_place || '',
      place_type: item.place_type || '',
      rating: item.rating || 5,
      review: item.review || '',
      status: item.status || 0,
      link_review: item.link_review || '',
      location_id: item.location_id ? String(item.location_id) : '',
    });
    setShowModal(true);
  };

  // Abrir Modal Asignar a Perfil
  const fetchProfilesByLocation = async (locId: string) => {
    if (!locId) {
      setAssignProfiles([]);
      setAssignProfileId('');
      return;
    }
    setLoadingAssignProfiles(true);
    setAssignProfiles([]);
    setAssignProfileId('');
    try {
      const res = await api.get(`/profiles?location_id=${locId}`);
      const list = Array.isArray(res.data) ? res.data : [];
      setAssignProfiles(list);
      if (list.length > 0) {
        setAssignProfileId(String(list[0].id));
      }
    } catch (err) {
      console.error('Error al cargar perfiles de la ubicación:', err);
    } finally {
      setLoadingAssignProfiles(false);
    }
  };

  const handleOpenAssign = (item: GmapsReviewItem) => {
    const defaultLoc = item.location_id ? String(item.location_id) : '';
    setAssignReview(item);
    setAssignLocationId(defaultLoc);
    if (defaultLoc) {
      fetchProfilesByLocation(defaultLoc);
    } else {
      setAssignProfiles([]);
      setAssignProfileId('');
    }
  };

  const handleAssignLocationChange = (locId: string) => {
    setAssignLocationId(locId);
    fetchProfilesByLocation(locId);
  };

  const handleConfirmAssign = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!assignReview || !assignProfileId) {
      alert('Selecciona una ubicación y un perfil.');
      return;
    }
    setAssigning(true);
    try {
      const res = await api.post(`/gmaps-reviews/${assignReview.id}/assign-profile`, {
        profile_id: Number(assignProfileId),
      });
      alert(`✅ ${res.data?.message || 'Reseña movida al perfil correctamente.'}`);
      setAssignReview(null);
      fetchReviews();
    } catch (err: any) {
      console.error(err);
      alert(err.response?.data?.message || 'Error al asignar la reseña al perfil.');
    } finally {
      setAssigning(false);
    }
  };

  const handleConfirmAssignByType = async (e: React.FormEvent) => {
    e.preventDefault();
    const pid = Number(assignByTypeProfileId);
    if (!pid || isNaN(pid)) {
      alert('Ingresa un ID de perfil válido.');
      return;
    }
    setAssigningByType(true);
    setAssignByTypeResult(null);
    try {
      const res = await api.post('/gmaps-reviews/assign-by-type', { profile_id: pid });
      setAssignByTypeResult(res.data);
      fetchReviews();
    } catch (err: any) {
      console.error(err);
      alert(err.response?.data?.message || 'Error al asignar reseñas por tipo al perfil.');
    } finally {
      setAssigningByType(false);
    }
  };

  // Guardar (Crear o Actualizar)
  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.place_id.trim()) {
      alert('El campo Place ID es obligatorio.');
      return;
    }

    const payload = {
      ...formData,
      location_id: formData.location_id !== '' ? Number(formData.location_id) : null,
    };

    try {
      if (editingReview) {
        await api.patch(`/gmaps-reviews/${editingReview.id}`, payload);
      } else {
        await api.post('/gmaps-reviews', payload);
      }
      setShowModal(false);
      fetchReviews();
    } catch (err: any) {
      console.error(err);
      alert(err.response?.data?.message || 'Error al guardar la reseña.');
    }
  };

  // Eliminar
  const handleDelete = async (id: number) => {
    if (!window.confirm(`¿Estás seguro de eliminar la reseña #${id}?`)) return;
    try {
      await api.delete(`/gmaps-reviews/${id}`);
      setReviews((prev) => prev.filter((r) => r.id !== id));
    } catch (err) {
      console.error(err);
      alert('Error al eliminar la reseña.');
    }
  };

  // Parser de CSV
  const parseCSV = (text: string) => {
    const lines: string[] = [];
    let current = '';
    let inQuotes = false;

    for (let i = 0; i < text.length; i++) {
      const char = text[i];
      if (char === '"') {
        inQuotes = !inQuotes;
        current += char;
      } else if ((char === '\n' || char === '\r') && !inQuotes) {
        if (char === '\r' && text[i + 1] === '\n') {
          i++;
        }
        if (current.trim().length > 0) {
          lines.push(current);
        }
        current = '';
      } else {
        current += char;
      }
    }
    if (current.trim().length > 0) {
      lines.push(current);
    }

    const results: Array<{ place_id: string; rating: number; review: string }> = [];

    for (let i = 0; i < lines.length; i++) {
      const line = lines[i].trim();
      if (!line) continue;

      const delimiter = line.includes(';') && !line.includes(',') ? ';' : ',';
      const cells: string[] = [];
      let cell = '';
      let cellInQuotes = false;

      for (let c = 0; c < line.length; c++) {
        const ch = line[c];
        if (ch === '"') {
          cellInQuotes = !cellInQuotes;
        } else if (ch === delimiter && !cellInQuotes) {
          cells.push(cell.trim().replace(/^"|"$/g, '').replace(/""/g, '"'));
          cell = '';
        } else {
          cell += ch;
        }
      }
      cells.push(cell.trim().replace(/^"|"$/g, '').replace(/""/g, '"'));

      if (cells.length < 1) continue;

      const col0 = cells[0] || '';
      const col1 = cells[1] || '';
      const col2 = cells[2] || '';

      // Omitir cabecera si incluye palabras clave
      if (
        i === 0 &&
        (col0.toLowerCase().includes('place') || col0.toLowerCase().includes('id') || col1.toLowerCase().includes('rating'))
      ) {
        continue;
      }

      if (!col0) continue;

      let parsedRating = 5;
      let reviewText = col2;

      const num = parseInt(col1, 10);
      if (!isNaN(num) && num >= 1 && num <= 5) {
        parsedRating = num;
      } else if (col1 && !col2) {
        reviewText = col1;
        parsedRating = 5;
      }

      results.push({
        place_id: col0.trim(),
        rating: parsedRating,
        review: reviewText ? reviewText.trim() : '',
      });
    }

    return results;
  };

  const handleCsvTextChange = (text: string) => {
    setCsvText(text);
    const parsed = parseCSV(text);
    setCsvPreview(parsed);
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      const content = event.target?.result as string;
      handleCsvTextChange(content || '');
    };
    reader.readAsText(file);
  };

  const handleConfirmImport = async () => {
    if (csvPreview.length === 0) {
      alert('No hay reseñas válidas para importar. Revisa el texto o archivo.');
      return;
    }

    setImporting(true);
    try {
      const res = await api.post('/gmaps-reviews/bulk', {
        reviews: csvPreview,
        location_id: csvLocationId !== '' ? Number(csvLocationId) : null,
        place_type: csvPlaceType,
      });
      alert(`✅ ${res.data.message || 'Reseñas importadas correctamente.'}`);
      setShowCsvModal(false);
      setCsvText('');
      setCsvPreview([]);
      setCsvLocationId('');
      setCsvPlaceType('');
      fetchReviews();
    } catch (err: any) {
      console.error(err);
      alert(err.response?.data?.message || 'Error al importar reseñas.');
    } finally {
      setImporting(false);
    }
  };

  return (
    <div>
      {/* HEADER PRINCIPAL */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '1.5rem', flexWrap: 'wrap', gap: '1rem' }}>
        <div>
          <h1 style={{ margin: 0, fontSize: '1.6rem', display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
            <Star color="#f59e0b" fill="#f59e0b" size={26} /> Reseñas Globales (Pool de Reviews)
          </h1>
          <p style={{ margin: '0.35rem 0 0', color: 'var(--text-muted)', fontSize: '0.9rem' }}>
            Bolsa centralizada de reseñas para Google Maps asignables por Ubicación (Location) o Pool Global.
          </p>
        </div>

        <div style={{ display: 'flex', gap: '0.6rem', flexWrap: 'wrap' }}>
          <button
            type="button"
            className="btn btn-secondary"
            style={{ color: '#10b981', borderColor: 'rgba(16, 185, 129, 0.4)' }}
            onClick={() => {
              setAssignByTypeProfileId('');
              setAssignByTypeResult(null);
              setShowAssignByTypeModal(true);
            }}
          >
            <UserPlus size={16} /> Asignar por Tipo a Perfil
          </button>
          <button
            type="button"
            className="btn btn-secondary"
            onClick={() => {
              setCsvText('');
              setCsvPreview([]);
              setCsvLocationId(locationFilter !== 'all' && locationFilter !== 'none' ? locationFilter : '');
              setShowCsvModal(true);
            }}
          >
            <Upload size={16} /> Importar CSV
          </button>
          <button type="button" className="btn btn-primary" onClick={handleOpenCreate}>
            <Plus size={16} /> Nueva Reseña
          </button>
          <button type="button" className="btn btn-secondary" onClick={fetchReviews} disabled={loading} title="Recargar">
            <RefreshCw size={16} className={loading ? 'animate-spin' : ''} />
          </button>
        </div>
      </div>

      {/* TARJETAS DE MÉTRICAS */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '1rem', marginBottom: '1.5rem' }}>
        <div className="card" style={{ padding: '1.25rem', display: 'flex', alignItems: 'center', gap: '1rem' }}>
          <div style={{ background: 'rgba(59, 130, 246, 0.15)', padding: '0.75rem', borderRadius: '0.5rem', color: '#3b8df6' }}>
            <Layers size={24} />
          </div>
          <div>
            <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', fontWeight: 'bold' }}>TOTAL RESEÑAS</div>
            <div style={{ fontSize: '1.5rem', fontWeight: 'bold', color: 'var(--text)' }}>{totalCount}</div>
          </div>
        </div>

        <div className="card" style={{ padding: '1.25rem', display: 'flex', alignItems: 'center', gap: '1rem' }}>
          <div style={{ background: 'rgba(234, 179, 8, 0.15)', padding: '0.75rem', borderRadius: '0.5rem', color: '#eab308' }}>
            <Clock size={24} />
          </div>
          <div>
            <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', fontWeight: 'bold' }}>DISPONIBLES (NUEVAS)</div>
            <div style={{ fontSize: '1.5rem', fontWeight: 'bold', color: '#eab308' }}>{availableCount}</div>
          </div>
        </div>

        <div className="card" style={{ padding: '1.25rem', display: 'flex', alignItems: 'center', gap: '1rem' }}>
          <div style={{ background: 'rgba(34, 197, 94, 0.15)', padding: '0.75rem', borderRadius: '0.5rem', color: '#22c55e' }}>
            <CheckCircle size={24} />
          </div>
          <div>
            <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', fontWeight: 'bold' }}>APLICADAS (PUBLICADAS)</div>
            <div style={{ fontSize: '1.5rem', fontWeight: 'bold', color: '#22c55e' }}>{appliedCount}</div>
          </div>
        </div>
      </div>

      {/* FILTROS Y BÚSQUEDA */}
      <div className="card" style={{ marginBottom: '1.5rem', padding: '1rem 1.25rem' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem' }}>
          {/* TABS DE ESTADO Y FILTRO POR LOCATION */}
          <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', alignItems: 'center' }}>
            <button
              type="button"
              className={`btn ${statusFilter === 'all' ? 'btn-primary' : 'btn-secondary'}`}
              style={{ padding: '0.45rem 1rem', fontSize: '0.85rem' }}
              onClick={() => setStatusFilter('all')}
            >
              Todas ({totalCount})
            </button>
            <button
              type="button"
              className={`btn ${statusFilter === '0' ? 'btn-primary' : 'btn-secondary'}`}
              style={{ padding: '0.45rem 1rem', fontSize: '0.85rem' }}
              onClick={() => setStatusFilter('0')}
            >
              ⏳ Disponibles ({availableCount})
            </button>
            <button
              type="button"
              className={`btn ${statusFilter === '1' ? 'btn-primary' : 'btn-secondary'}`}
              style={{ padding: '0.45rem 1rem', fontSize: '0.85rem' }}
              onClick={() => setStatusFilter('1')}
            >
              ✅ Aplicadas ({appliedCount})
            </button>

            <select
              className="input-field"
              value={locationFilter}
              onChange={(e) => setLocationFilter(e.target.value)}
              style={{ margin: 0, padding: '0.45rem 0.75rem', fontSize: '0.85rem', minWidth: '210px', width: 'auto' }}
              title="Filtrar por Ubicación"
            >
              <option value="all">📍 Todas las Ubicaciones</option>
              <option value="none">🌐 Sin Ubicación (Global)</option>
              {locations.map((loc) => (
                <option key={loc.id} value={String(loc.id)}>
                  📍 {loc.location} ({loc.state}) {loc.is_shared === 1 ? '🌐' : ''}
                </option>
              ))}
            </select>

            <select
              className="input-field"
              value={placeTypeFilter}
              onChange={(e) => setPlaceTypeFilter(e.target.value)}
              style={{ margin: 0, padding: '0.45rem 0.75rem', fontSize: '0.85rem', minWidth: '175px', width: 'auto' }}
              title="Filtrar por Tipo de Negocio"
            >
              <option value="all">🏷️ Todos los Tipos</option>
              {GMAPS_PLACE_TYPES.map((tipo) => (
                <option key={tipo} value={tipo}>
                  {tipo}
                </option>
              ))}
            </select>
          </div>

          {/* BUSCADOR */}
          <form onSubmit={handleSearchSubmit} style={{ display: 'flex', gap: '0.5rem', minWidth: '280px' }}>
            <input
              type="text"
              className="input-field"
              placeholder="Buscar por Place ID, negocio o texto..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              style={{ margin: 0, padding: '0.45rem 0.75rem', fontSize: '0.85rem' }}
            />
            <button type="submit" className="btn btn-secondary" style={{ padding: '0.45rem 0.85rem' }}>
              <Search size={16} />
            </button>
          </form>
        </div>
      </div>

      {/* TABLA PRINCIPAL */}
      <div className="card" style={{ padding: 0, overflowX: 'auto' }}>
        {loading ? (
          <div style={{ padding: '3rem', textAlign: 'center', color: 'var(--text-muted)' }}>Cargando reseñas globales...</div>
        ) : reviews.length === 0 ? (
          <div style={{ padding: '3rem', textAlign: 'center', color: 'var(--text-muted)' }}>
            No se encontraron reseñas en el pool global con los filtros aplicados.
          </div>
        ) : (
          <table className="data-table" style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
            <thead>
              <tr style={{ background: 'var(--surface-hover)', borderBottom: '1px solid var(--border)' }}>
                <th style={{ padding: '0.85rem 1rem', fontSize: '0.85rem', color: 'var(--text-muted)' }}>ID</th>
                <th style={{ padding: '0.85rem 1rem', fontSize: '0.85rem', color: 'var(--text-muted)' }}>Place ID / Negocio</th>
                <th style={{ padding: '0.85rem 1rem', fontSize: '0.85rem', color: 'var(--text-muted)' }}>Tipo</th>
                <th style={{ padding: '0.85rem 1rem', fontSize: '0.85rem', color: 'var(--text-muted)' }}>Ubicación</th>
                <th style={{ padding: '0.85rem 1rem', fontSize: '0.85rem', color: 'var(--text-muted)' }}>Calificación</th>
                <th style={{ padding: '0.85rem 1rem', fontSize: '0.85rem', color: 'var(--text-muted)' }}>Texto de la Reseña</th>
                <th style={{ padding: '0.85rem 1rem', fontSize: '0.85rem', color: 'var(--text-muted)' }}>Perfil Asignado</th>
                <th style={{ padding: '0.85rem 1rem', fontSize: '0.85rem', color: 'var(--text-muted)' }}>Estado</th>
                <th style={{ padding: '0.85rem 1rem', fontSize: '0.85rem', color: 'var(--text-muted)' }}>Link de Reseña</th>
                <th style={{ padding: '0.85rem 1rem', fontSize: '0.85rem', color: 'var(--text-muted)' }}>Fecha</th>
                <th style={{ padding: '0.85rem 1rem', fontSize: '0.85rem', color: 'var(--text-muted)', textAlign: 'right' }}>Acciones</th>
              </tr>
            </thead>
            <tbody>
              {reviews.map((rev) => {
                const targetHref = rev.place_id
                  ? rev.place_id.startsWith('http')
                    ? rev.place_id
                    : `https://www.google.com/maps/place/?q=place_id:${rev.place_id}`
                  : '';
                const truncatedPlaceId =
                  rev.place_id && rev.place_id.length > 32
                    ? `${rev.place_id.slice(0, 32)}...`
                    : rev.place_id;

                return (
                  <tr key={rev.id} style={{ borderBottom: '1px solid var(--border)' }}>
                    <td style={{ padding: '0.85rem 1rem', fontSize: '0.85rem', fontWeight: 'bold' }}>#{rev.id}</td>
                    <td style={{ padding: '0.85rem 1rem', fontSize: '0.85rem', maxWidth: '220px', overflow: 'hidden' }}>
                      {rev.name_place && (
                        <div
                          style={{
                            fontWeight: 'bold',
                            color: 'var(--text)',
                            marginBottom: '2px',
                            overflow: 'hidden',
                            textOverflow: 'ellipsis',
                            whiteSpace: 'nowrap',
                            maxWidth: '200px',
                          }}
                          title={rev.name_place}
                        >
                          {rev.name_place}
                        </div>
                      )}
                      {rev.place_id ? (
                        <a
                          href={targetHref}
                          target="_blank"
                          rel="noopener noreferrer"
                          title={rev.place_id}
                          style={{
                            color: '#38bdf8',
                            textDecoration: 'none',
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '4px',
                            maxWidth: '200px',
                          }}
                        >
                          <MapPin size={13} style={{ flexShrink: 0 }} />
                          <span
                            style={{
                              overflow: 'hidden',
                              textOverflow: 'ellipsis',
                              whiteSpace: 'nowrap',
                              display: 'block',
                            }}
                          >
                            {truncatedPlaceId}
                          </span>
                        </a>
                      ) : (
                        '-'
                      )}
                    </td>
                    <td style={{ padding: '0.85rem 1rem', fontSize: '0.85rem', whiteSpace: 'nowrap' }}>
                      {rev.place_type ? (
                        <span className="badge" style={{ background: 'rgba(139, 92, 246, 0.15)', color: '#a78bfa', fontWeight: 600 }}>
                          {rev.place_type}
                        </span>
                      ) : (
                        <span style={{ color: 'var(--text-muted)', fontSize: '0.8rem' }}>-</span>
                      )}
                    </td>
                    <td style={{ padding: '0.85rem 1rem', fontSize: '0.85rem', whiteSpace: 'nowrap' }}>
                      {rev.location ? (
                        <span
                          className="badge"
                          style={{
                            background: 'rgba(16, 185, 129, 0.15)',
                            color: '#10b981',
                            fontWeight: 600,
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '4px',
                          }}
                        >
                          <MapPin size={12} /> {rev.location.location} ({rev.location.state})
                        </span>
                      ) : (
                        <span className="badge" style={{ background: 'rgba(156, 163, 175, 0.15)', color: '#9ca3af' }}>
                          Global
                        </span>
                      )}
                    </td>
                    <td style={{ padding: '0.85rem 1rem', fontSize: '0.85rem', whiteSpace: 'nowrap' }}>
                      <span style={{ color: '#f59e0b', fontWeight: 'bold', fontSize: '1rem' }}>
                        {'★'.repeat(rev.rating || 5)}{'☆'.repeat(5 - (rev.rating || 5))}
                      </span>
                      <span style={{ marginLeft: '6px', color: 'var(--text-muted)', fontSize: '0.8rem' }}>
                        ({rev.rating || 5}/5)
                      </span>
                    </td>
                    <td style={{ padding: '0.85rem 1rem', fontSize: '0.85rem', color: 'var(--text)', maxWidth: '300px' }}>
                      <div style={{ maxHeight: '80px', overflowY: 'auto', whiteSpace: 'pre-wrap', lineHeight: '1.4' }}>
                        {rev.review || <span style={{ color: 'var(--text-muted)', fontStyle: 'italic' }}>Sin texto</span>}
                      </div>
                    </td>
                    <td style={{ padding: '0.85rem 1rem', fontSize: '0.85rem', whiteSpace: 'nowrap' }}>
                      {rev.profile ? (
                        <div style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                          <span className="badge" style={{ background: 'rgba(59, 130, 246, 0.15)', color: '#3b8df6', fontWeight: 'bold' }}>
                            Perfil #{rev.profile.id}
                          </span>
                          <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                            {rev.profile.gmail || rev.profile.name}
                          </span>
                        </div>
                      ) : (
                        <span className="badge" style={{ background: 'rgba(156, 163, 175, 0.2)', color: '#9ca3af' }}>
                          Sin asignar
                        </span>
                      )}
                    </td>
                    <td style={{ padding: '0.85rem 1rem', fontSize: '0.85rem', whiteSpace: 'nowrap' }}>
                      {rev.status === 1 ? (
                        <span className="badge" style={{ background: 'rgba(34, 197, 94, 0.15)', color: '#22c55e', fontWeight: 'bold' }}>
                          ✅ Aplicada
                        </span>
                      ) : (
                        <span className="badge" style={{ background: 'rgba(234, 179, 8, 0.15)', color: '#eab308', fontWeight: 'bold' }}>
                          ⏳ Nueva / Pool
                        </span>
                      )}
                    </td>
                    <td style={{ padding: '0.85rem 1rem', fontSize: '0.85rem' }}>
                      {rev.link_review && rev.link_review.trim() !== '' ? (
                        <a
                          href={rev.link_review}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="btn btn-secondary"
                          style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '6px',
                            padding: '0.3rem 0.65rem',
                            fontSize: '0.8rem',
                            color: '#38bdf8',
                            borderColor: 'rgba(56, 189, 248, 0.3)',
                            textDecoration: 'none',
                            whiteSpace: 'nowrap',
                          }}
                        >
                          <ExternalLink size={13} /> Ver Reseña
                        </a>
                      ) : (
                        <span style={{ color: 'var(--text-muted)', fontSize: '0.8rem', fontStyle: 'italic' }}>Pendiente</span>
                      )}
                    </td>
                    <td style={{ padding: '0.85rem 1rem', fontSize: '0.8rem', color: 'var(--text-muted)', whiteSpace: 'nowrap' }}>
                      {rev.created_at ? new Date(rev.created_at).toLocaleDateString() : '-'}
                    </td>
                    <td style={{ padding: '0.85rem 1rem', textAlign: 'right', whiteSpace: 'nowrap' }}>
                      <button
                        type="button"
                        className="btn btn-secondary"
                        style={{ padding: '0.35rem 0.6rem', marginRight: '0.4rem', color: '#10b981', borderColor: 'rgba(16, 185, 129, 0.35)' }}
                        onClick={() => handleOpenAssign(rev)}
                        title="Asignar y mover a un perfil"
                      >
                        <UserPlus size={14} />
                      </button>
                      <button
                        type="button"
                        className="btn btn-secondary"
                        style={{ padding: '0.35rem 0.6rem', marginRight: '0.4rem' }}
                        onClick={() => handleOpenEdit(rev)}
                        title="Editar"
                      >
                        <Edit2 size={14} />
                      </button>
                      <button
                        type="button"
                        className="btn btn-secondary"
                        style={{ padding: '0.35rem 0.6rem', color: 'var(--error)' }}
                        onClick={() => handleDelete(rev.id)}
                        title="Eliminar"
                      >
                        <Trash2 size={14} />
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>

      {/* MODAL CREAR / EDITAR */}
      {showModal && (
        <div className="modal-overlay" style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.6)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000, padding: '1rem' }}>
          <div className="modal-content card" style={{ maxWidth: '560px', width: '100%', padding: '1.75rem', position: 'relative' }}>
            <button
              type="button"
              onClick={() => setShowModal(false)}
              style={{ position: 'absolute', top: '1.25rem', right: '1.25rem', background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer' }}
            >
              <X size={20} />
            </button>

            <h2 style={{ marginTop: 0, marginBottom: '1.25rem', fontSize: '1.3rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <Star color="#f59e0b" fill="#f59e0b" size={20} />
              {editingReview ? `Editar Reseña #${editingReview.id}` : 'Nueva Reseña Global'}
            </h2>

            <form onSubmit={handleSave}>
              <div className="form-group" style={{ marginBottom: '1rem' }}>
                <label style={{ display: 'block', fontSize: '0.85rem', marginBottom: '0.35rem', fontWeight: 'bold' }}>
                  📍 Ubicación / Location (Opcional)
                </label>
                <select
                  className="input-field"
                  value={formData.location_id}
                  onChange={(e) => setFormData({ ...formData, location_id: e.target.value })}
                >
                  <option value="">-- Sin Ubicación (Pool Global) --</option>
                  {locations.map((loc) => (
                    <option key={loc.id} value={loc.id}>
                      {loc.location} ({loc.state}) {loc.is_shared === 1 ? '🌐' : ''}
                    </option>
                  ))}
                </select>
              </div>

              <div className="form-group" style={{ marginBottom: '1rem' }}>
                <label style={{ display: 'block', fontSize: '0.85rem', marginBottom: '0.35rem', fontWeight: 'bold' }}>
                  Place ID o Link de Google Maps *
                </label>
                <input
                  type="text"
                  className="input-field"
                  placeholder="Ej. ChIJN1t_tDeuEmsRUsoyG83frY4 o URL maps.google.com"
                  value={formData.place_id}
                  onChange={(e) => setFormData({ ...formData, place_id: e.target.value })}
                  required
                />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', marginBottom: '1rem' }}>
                <div className="form-group">
                  <label style={{ display: 'block', fontSize: '0.85rem', marginBottom: '0.35rem', fontWeight: 'bold' }}>
                    Calificación (Estrellas)
                  </label>
                  <select
                    className="input-field"
                    value={formData.rating}
                    onChange={(e) => setFormData({ ...formData, rating: Number(e.target.value) })}
                  >
                    <option value={5}>⭐⭐⭐⭐⭐ (5 Estrellas)</option>
                    <option value={4}>⭐⭐⭐⭐ (4 Estrellas)</option>
                    <option value={3}>⭐⭐⭐ (3 Estrellas)</option>
                    <option value={2}>⭐⭐ (2 Estrellas)</option>
                    <option value={1}>⭐ (1 Estrella)</option>
                  </select>
                </div>

                <div className="form-group">
                  <label style={{ display: 'block', fontSize: '0.85rem', marginBottom: '0.35rem', fontWeight: 'bold' }}>
                    Estado
                  </label>
                  <select
                    className="input-field"
                    value={formData.status}
                    onChange={(e) => setFormData({ ...formData, status: Number(e.target.value) })}
                  >
                    <option value={0}>⏳ 0: Nueva / Disponible en Pool</option>
                    <option value={1}>✅ 1: Aplicada / Publicada</option>
                  </select>
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', marginBottom: '1rem' }}>
                <div className="form-group">
                  <label style={{ display: 'block', fontSize: '0.85rem', marginBottom: '0.35rem', fontWeight: 'bold' }}>
                    Nombre del Lugar / Negocio (Opcional)
                  </label>
                  <input
                    type="text"
                    className="input-field"
                    placeholder="Ej. Dental Care Center"
                    value={formData.name_place}
                    onChange={(e) => setFormData({ ...formData, name_place: e.target.value })}
                  />
                </div>

                <div className="form-group">
                  <label style={{ display: 'block', fontSize: '0.85rem', marginBottom: '0.35rem', fontWeight: 'bold' }}>
                    Tipo de Negocio / Lugar
                  </label>
                  <select
                    className="input-field"
                    value={formData.place_type}
                    onChange={(e) => setFormData({ ...formData, place_type: e.target.value })}
                  >
                    <option value="">-- Seleccionar tipo --</option>
                    {GMAPS_PLACE_TYPES.map((tipo) => (
                      <option key={tipo} value={tipo}>
                        {tipo}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="form-group" style={{ marginBottom: '1rem' }}>
                <label style={{ display: 'block', fontSize: '0.85rem', marginBottom: '0.35rem', fontWeight: 'bold' }}>
                  Texto de la Reseña
                </label>
                <textarea
                  className="input-field"
                  rows={4}
                  placeholder="Redacta la reseña que el perfil escribirá en Google Maps..."
                  value={formData.review}
                  onChange={(e) => setFormData({ ...formData, review: e.target.value })}
                />
              </div>

              {editingReview && (
                <div className="form-group" style={{ marginBottom: '1rem' }}>
                  <label style={{ display: 'block', fontSize: '0.85rem', marginBottom: '0.35rem', fontWeight: 'bold' }}>
                    Link de Reseña Publicada (Opcional)
                  </label>
                  <input
                    type="text"
                    className="input-field"
                    placeholder="https://maps.app.goo.gl/..."
                    value={formData.link_review}
                    onChange={(e) => setFormData({ ...formData, link_review: e.target.value })}
                  />
                </div>
              )}

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.6rem', marginTop: '1.5rem' }}>
                <button type="button" className="btn btn-secondary" onClick={() => setShowModal(false)}>
                  Cancelar
                </button>
                <button type="submit" className="btn btn-primary">
                  <Save size={16} /> {editingReview ? 'Guardar Cambios' : 'Crear Reseña'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL IMPORTAR CSV */}
      {showCsvModal && (
        <div className="modal-overlay" style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.6)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000, padding: '1rem' }}>
          <div className="modal-content card" style={{ maxWidth: '650px', width: '100%', maxHeight: '90vh', overflowY: 'auto', padding: '1.75rem', position: 'relative' }}>
            <button
              type="button"
              onClick={() => setShowCsvModal(false)}
              style={{ position: 'absolute', top: '1.25rem', right: '1.25rem', background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer' }}
            >
              <X size={20} />
            </button>

            <h2 style={{ marginTop: 0, marginBottom: '0.5rem', fontSize: '1.3rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <Upload size={22} color="#38bdf8" /> Importar Reseñas desde CSV
            </h2>
            <p style={{ margin: '0 0 1rem', color: 'var(--text-muted)', fontSize: '0.85rem', lineHeight: '1.4' }}>
              Formato esperado por fila: <strong>Place ID, Rating, Review Text</strong>. Si omites el rating se asignará 5 por defecto.
            </p>

            {/* SELECCIÓN DE UBICACIÓN / LOCATION Y TIPO PARA EL LOTE CSV */}
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', marginBottom: '1rem' }}>
              <div className="form-group">
                <label style={{ display: 'block', fontSize: '0.85rem', marginBottom: '0.35rem', fontWeight: 'bold' }}>
                  📍 Ubicación / Location (CSV)
                </label>
                <select
                  className="input-field"
                  value={csvLocationId}
                  onChange={(e) => setCsvLocationId(e.target.value)}
                >
                  <option value="">-- Sin Ubicación (Pool Global) --</option>
                  {locations.map((loc) => (
                    <option key={loc.id} value={loc.id}>
                      {loc.location} ({loc.state}) {loc.is_shared === 1 ? '🌐' : ''}
                    </option>
                  ))}
                </select>
              </div>

              <div className="form-group">
                <label style={{ display: 'block', fontSize: '0.85rem', marginBottom: '0.35rem', fontWeight: 'bold' }}>
                  🏷️ Tipo de Negocio / Lugar (CSV)
                </label>
                <select
                  className="input-field"
                  value={csvPlaceType}
                  onChange={(e) => setCsvPlaceType(e.target.value)}
                >
                  <option value="">-- Sin Tipo --</option>
                  {GMAPS_PLACE_TYPES.map((tipo) => (
                    <option key={tipo} value={tipo}>
                      {tipo}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* SELECCIÓN DE ARCHIVO */}
            <div style={{ marginBottom: '1rem', border: '2px dashed var(--border)', padding: '1.25rem', borderRadius: '0.5rem', textAlign: 'center' }}>
              <input
                type="file"
                accept=".csv, .txt"
                id="csvFileInput"
                onChange={handleFileUpload}
                style={{ display: 'none' }}
              />
              <label htmlFor="csvFileInput" className="btn btn-secondary" style={{ cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                <FileText size={16} /> Seleccionar archivo CSV / TXT
              </label>
              <div style={{ marginTop: '0.5rem', fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                O pega el contenido directamente abajo:
              </div>
            </div>

            {/* TEXTAREA PEGAR CONTENIDO */}
            <div className="form-group" style={{ marginBottom: '1rem' }}>
              <textarea
                className="input-field"
                rows={5}
                placeholder={`ChIJN1t_tDeuEmsRUsoyG83frY4, 5, "Excelente servicio y atención profesional"\nhttps://maps.app.goo.gl/example, 5, "Muy recomendado volveré sin duda"`}
                value={csvText}
                onChange={(e) => handleCsvTextChange(e.target.value)}
                style={{ fontFamily: 'monospace', fontSize: '0.8rem' }}
              />
            </div>

            {/* VISTA PREVIA DETECTADA */}
            {csvPreview.length > 0 && (
              <div style={{ marginBottom: '1rem' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.5rem' }}>
                  <span style={{ fontSize: '0.85rem', fontWeight: 'bold', color: '#22c55e' }}>
                    ✅ {csvPreview.length} reseñas válidas detectadas para importar:
                  </span>
                </div>

                <div style={{ maxHeight: '180px', overflowY: 'auto', border: '1px solid var(--border)', borderRadius: '0.375rem' }}>
                  <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.8rem' }}>
                    <thead>
                      <tr style={{ background: 'var(--surface-hover)', textAlign: 'left', borderBottom: '1px solid var(--border)' }}>
                        <th style={{ padding: '0.4rem 0.6rem' }}>#</th>
                        <th style={{ padding: '0.4rem 0.6rem' }}>Place ID</th>
                        <th style={{ padding: '0.4rem 0.6rem' }}>Rating</th>
                        <th style={{ padding: '0.4rem 0.6rem' }}>Review Text</th>
                      </tr>
                    </thead>
                    <tbody>
                      {csvPreview.slice(0, 10).map((row, idx) => (
                        <tr key={idx} style={{ borderBottom: '1px solid var(--border)' }}>
                          <td style={{ padding: '0.4rem 0.6rem' }}>{idx + 1}</td>
                          <td style={{ padding: '0.4rem 0.6rem', maxWidth: '140px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                            {row.place_id}
                          </td>
                          <td style={{ padding: '0.4rem 0.6rem', color: '#f59e0b', whiteSpace: 'nowrap' }}>
                            {'★'.repeat(row.rating)}
                          </td>
                          <td style={{ padding: '0.4rem 0.6rem', maxWidth: '200px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                            {row.review || '-'}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                {csvPreview.length > 10 && (
                  <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: '0.35rem', textAlign: 'right' }}>
                    ...y {csvPreview.length - 10} filas más.
                  </div>
                )}
              </div>
            )}

            {/* BOTONES ACCIÓN */}
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.6rem', marginTop: '1.25rem' }}>
              <button type="button" className="btn btn-secondary" onClick={() => setShowCsvModal(false)} disabled={importing}>
                Cancelar
              </button>
              <button
                type="button"
                className="btn btn-primary"
                onClick={handleConfirmImport}
                disabled={importing || csvPreview.length === 0}
              >
                {importing ? 'Importando...' : `Importar ${csvPreview.length} Reseñas`}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL ASIGNAR Y MOVER A PERFIL */}
      {assignReview && (
        <div className="modal-overlay" style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.6)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000, padding: '1rem' }}>
          <div className="modal-content card" style={{ maxWidth: '520px', width: '100%', padding: '1.75rem', position: 'relative' }}>
            <button
              type="button"
              onClick={() => setAssignReview(null)}
              disabled={assigning}
              style={{ position: 'absolute', top: '1.25rem', right: '1.25rem', background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer' }}
            >
              <X size={20} />
            </button>

            <h2 style={{ marginTop: 0, marginBottom: '0.5rem', fontSize: '1.25rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <UserPlus size={20} color="#10b981" />
              Asignar Reseña #{assignReview.id} a Perfil
            </h2>
            <p style={{ margin: '0 0 1.25rem', color: 'var(--text-muted)', fontSize: '0.85rem', lineHeight: '1.4' }}>
              Selecciona primero la <strong>Location</strong> y luego el perfil al que deseas mover esta reseña (pasará a <strong>⭐ Reseñas de Google Maps Publicadas</strong> del perfil).
            </p>

            <form onSubmit={handleConfirmAssign}>
              <div className="form-group" style={{ marginBottom: '1rem' }}>
                <label style={{ display: 'block', fontSize: '0.85rem', marginBottom: '0.35rem', fontWeight: 'bold' }}>
                  1. Seleccionar Location *
                </label>
                <select
                  className="input-field"
                  value={assignLocationId}
                  onChange={(e) => handleAssignLocationChange(e.target.value)}
                  required
                >
                  <option value="">-- Selecciona una ubicación --</option>
                  {locations.map((loc) => (
                    <option key={loc.id} value={String(loc.id)}>
                      {loc.location} ({loc.state}) {loc.is_shared === 1 ? '🌐' : ''}
                    </option>
                  ))}
                </select>
              </div>

              <div className="form-group" style={{ marginBottom: '1.25rem' }}>
                <label style={{ display: 'block', fontSize: '0.85rem', marginBottom: '0.35rem', fontWeight: 'bold' }}>
                  2. Seleccionar Perfil / Usuario de la Location *
                </label>
                {loadingAssignProfiles ? (
                  <div style={{ padding: '0.6rem', fontSize: '0.85rem', color: 'var(--text-muted)' }}>
                    Cargando perfiles de la ubicación...
                  </div>
                ) : !assignLocationId ? (
                  <div style={{ padding: '0.6rem', fontSize: '0.85rem', color: 'var(--text-muted)' }}>
                    Primero selecciona una ubicación arriba.
                  </div>
                ) : assignProfiles.length === 0 ? (
                  <div style={{ padding: '0.6rem', fontSize: '0.85rem', color: '#f59e0b' }}>
                    No hay perfiles activos asignados a esta ubicación.
                  </div>
                ) : (
                  <select
                    className="input-field"
                    value={assignProfileId}
                    onChange={(e) => setAssignProfileId(e.target.value)}
                    required
                  >
                    {assignProfiles.map((prof) => (
                      <option key={prof.id} value={String(prof.id)}>
                        #{prof.id} - {prof.name} {prof.lastname} {prof.gmail ? `(${prof.gmail})` : ''}
                      </option>
                    ))}
                  </select>
                )}
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.6rem' }}>
                <button type="button" className="btn btn-secondary" onClick={() => setAssignReview(null)} disabled={assigning}>
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="btn btn-primary"
                  style={{ background: '#10b981', borderColor: '#10b981' }}
                  disabled={assigning || !assignProfileId}
                >
                  <UserPlus size={16} /> {assigning ? 'Moviendo...' : 'Asignar y Mover al Perfil'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL ASIGNAR 1 RESEÑA POR CADA TIPO DE LUGAR A UN PERFIL (status=0) */}
      {showAssignByTypeModal && (
        <div className="modal-overlay" style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.6)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000, padding: '1rem' }}>
          <div className="modal-content card" style={{ maxWidth: '540px', width: '100%', padding: '1.75rem', position: 'relative' }}>
            <button
              type="button"
              onClick={() => setShowAssignByTypeModal(false)}
              disabled={assigningByType}
              style={{ position: 'absolute', top: '1.25rem', right: '1.25rem', background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer' }}
            >
              <X size={20} />
            </button>

            <h2 style={{ marginTop: 0, marginBottom: '0.5rem', fontSize: '1.25rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <UserPlus size={20} color="#10b981" />
              Asignar 1 Reseña por Tipo a Perfil
            </h2>
            <p style={{ margin: '0 0 1.25rem', color: 'var(--text-muted)', fontSize: '0.85rem', lineHeight: '1.4' }}>
              Ingresa el <strong>ID del Perfil</strong>. El sistema detectará su <strong>Ubicación (Location)</strong> y moverá <strong>1 reseña disponible por cada tipo de lugar</strong> hacia sus actividades pendientes (<code>status = 0</code>) sin repetir negocios.
            </p>

            <form onSubmit={handleConfirmAssignByType}>
              <div className="form-group" style={{ marginBottom: '1rem' }}>
                <label style={{ display: 'block', fontSize: '0.85rem', marginBottom: '0.35rem', fontWeight: 'bold' }}>
                  ID del Perfil *
                </label>
                <input
                  type="number"
                  min={1}
                  className="input-field"
                  placeholder="Ej. 794"
                  value={assignByTypeProfileId}
                  onChange={(e) => setAssignByTypeProfileId(e.target.value)}
                  required
                />
              </div>

              {assignByTypeResult && (
                <div
                  style={{
                    marginBottom: '1rem',
                    padding: '0.85rem 1rem',
                    borderRadius: '0.5rem',
                    background: assignByTypeResult.success ? 'rgba(16, 185, 129, 0.12)' : 'rgba(234, 179, 8, 0.12)',
                    border: `1px solid ${assignByTypeResult.success ? 'rgba(16, 185, 129, 0.35)' : 'rgba(234, 179, 8, 0.35)'}`,
                    fontSize: '0.85rem',
                  }}
                >
                  <div style={{ fontWeight: 'bold', marginBottom: assignByTypeResult.assigned?.length ? '0.5rem' : 0 }}>
                    {assignByTypeResult.message}
                  </div>
                  {Array.isArray(assignByTypeResult.assigned) && assignByTypeResult.assigned.length > 0 && (
                    <ul style={{ margin: 0, paddingLeft: '1.25rem', lineHeight: '1.6' }}>
                      {assignByTypeResult.assigned.map((item: any) => (
                        <li key={item.activity_id}>
                          <strong>{item.place_type}</strong>: {item.name_place || 'Sin nombre'} (Actividad #{item.activity_id})
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              )}

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.6rem' }}>
                <button type="button" className="btn btn-secondary" onClick={() => setShowAssignByTypeModal(false)} disabled={assigningByType}>
                  Cerrar
                </button>
                <button
                  type="submit"
                  className="btn btn-primary"
                  style={{ background: '#10b981', borderColor: '#10b981' }}
                  disabled={assigningByType || !assignByTypeProfileId}
                >
                  <UserPlus size={16} /> {assigningByType ? 'Asignando...' : 'Asignar Reseñas (status=0)'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default GmapsReviews;
