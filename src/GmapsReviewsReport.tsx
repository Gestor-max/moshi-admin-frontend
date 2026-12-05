import React, { useState, useEffect, useMemo } from 'react';
import { api } from './api';
import { Link } from 'react-router-dom';
import { BarChart3, MapPin, AlertTriangle, AlertCircle, CheckCircle2, Ban, Search, RefreshCw, Star } from 'lucide-react';

interface TypeBreakdown {
  place_type: string;
  count: number;
}

interface LocationReportItem {
  location_id: number;
  location: string;
  state: string;
  total_available: number;
  status_level: 'ok' | 'warning' | 'alert' | 'empty';
  by_type: TypeBreakdown[];
}

interface ReportSummary {
  total_available_reviews: number;
  total_locations: number;
  locations_with_reviews: number;
  locations_ok: number;
  locations_warning: number;
  locations_alert: number;
  locations_empty: number;
  unassigned_reviews: number;
}

const STATUS_LEVEL_META: Record<
  'ok' | 'warning' | 'alert' | 'empty',
  { label: string; color: string; bg: string }
> = {
  ok: { label: 'Disponible (20+)', color: '#10b981', bg: 'rgba(16, 185, 129, 0.14)' },
  warning: { label: 'Advertencia (<20)', color: '#f59e0b', bg: 'rgba(245, 158, 11, 0.14)' },
  alert: { label: 'Alerta (<10)', color: '#ef4444', bg: 'rgba(239, 68, 68, 0.14)' },
  empty: { label: 'Sin Reviews (0)', color: '#64748b', bg: 'rgba(100, 116, 139, 0.14)' },
};

const GmapsReviewsReport: React.FC = () => {
  const [summary, setSummary] = useState<ReportSummary>({
    total_available_reviews: 0,
    total_locations: 0,
    locations_with_reviews: 0,
    locations_ok: 0,
    locations_warning: 0,
    locations_alert: 0,
    locations_empty: 0,
    unassigned_reviews: 0,
  });
  const [locations, setLocations] = useState<LocationReportItem[]>([]);
  const [unassignedByType, setUnassignedByType] = useState<TypeBreakdown[]>([]);
  const [loading, setLoading] = useState(true);

  const [search, setSearch] = useState('');
  const [levelFilter, setLevelFilter] = useState<'all' | 'with_reviews' | 'ok' | 'warning' | 'alert' | 'empty'>('all');

  const fetchReport = async () => {
    setLoading(true);
    try {
      const res = await api.get('/gmaps-reviews/available-report');
      setSummary(res.data?.summary || {});
      setLocations(res.data?.locations || []);
      setUnassignedByType(res.data?.unassigned_by_type || []);
    } catch (err) {
      console.error('Error al cargar reporte de reseñas:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchReport();
  }, []);

  const filteredLocations = useMemo(() => {
    const q = search.trim().toLowerCase();
    return locations.filter((loc) => {
      if (levelFilter === 'with_reviews' && loc.total_available <= 0) return false;
      if (levelFilter === 'ok' && loc.status_level !== 'ok') return false;
      if (levelFilter === 'warning' && loc.status_level !== 'warning') return false;
      if (levelFilter === 'alert' && loc.status_level !== 'alert') return false;
      if (levelFilter === 'empty' && loc.status_level !== 'empty') return false;

      if (!q) return true;
      const locName = `${loc.location} ${loc.state}`.toLowerCase();
      const matchesLoc = locName.includes(q) || String(loc.location_id) === q;
      const matchesType = loc.by_type.some((t) => t.place_type.toLowerCase().includes(q));
      return matchesLoc || matchesType;
    });
  }, [locations, search, levelFilter]);

  const toggleFilter = (target: 'with_reviews' | 'warning' | 'alert' | 'empty') => {
    setLevelFilter((prev) => (prev === target ? 'all' : target));
  };

  return (
    <div className="dashboard">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem', flexWrap: 'wrap', gap: '1rem' }}>
        <div>
          <h1 style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', margin: 0 }}>
            <BarChart3 size={26} color="var(--primary)" /> Reporte de Reseñas Disponibles
          </h1>
          <p className="subtitle" style={{ textAlign: 'left', margin: '0.25rem 0 0' }}>
            Reseñas globales sin perfil asignado ({summary.total_available_reviews} disponibles en total), agrupadas por ubicación y tipo.
          </p>
        </div>
        <div style={{ display: 'flex', gap: '0.6rem', flexWrap: 'wrap' }}>
          <button
            type="button"
            className="edit-btn"
            onClick={fetchReport}
            disabled={loading}
            style={{ width: 'auto', margin: 0, display: 'flex', alignItems: 'center', gap: '0.45rem' }}
          >
            <RefreshCw size={16} /> Actualizar
          </button>
          <Link to="/gmaps-reviews" style={{ textDecoration: 'none' }}>
            <button type="button" style={{ width: 'auto', margin: 0, display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
              <Star size={16} /> Ir a Reseñas Globales
            </button>
          </Link>
        </div>
      </div>

      {/* Contadores Superiores */}
      <div className="stats-grid" style={{ marginBottom: '1.5rem' }}>
        <div
          className="stat-card"
          onClick={() => toggleFilter('with_reviews')}
          style={{
            cursor: 'pointer',
            border: levelFilter === 'with_reviews' ? '2px solid #3b82f6' : undefined,
          }}
        >
          <div className="stat-icon" style={{ background: 'rgba(59, 130, 246, 0.15)', color: '#3b82f6' }}>
            <CheckCircle2 size={22} />
          </div>
          <div className="stat-info">
            <h3>{summary.locations_with_reviews}</h3>
            <p>Locations con Reviews</p>
          </div>
        </div>

        <div
          className="stat-card"
          onClick={() => toggleFilter('warning')}
          style={{
            cursor: 'pointer',
            border: levelFilter === 'warning' ? '2px solid #f59e0b' : undefined,
          }}
        >
          <div className="stat-icon" style={{ background: 'rgba(245, 158, 11, 0.15)', color: '#f59e0b' }}>
            <AlertTriangle size={22} />
          </div>
          <div className="stat-info">
            <h3>{summary.locations_warning}</h3>
            <p>En Advertencia (10–19)</p>
          </div>
        </div>

        <div
          className="stat-card"
          onClick={() => toggleFilter('alert')}
          style={{
            cursor: 'pointer',
            border: levelFilter === 'alert' ? '2px solid #ef4444' : undefined,
          }}
        >
          <div className="stat-icon" style={{ background: 'rgba(239, 68, 68, 0.15)', color: '#ef4444' }}>
            <AlertCircle size={22} />
          </div>
          <div className="stat-info">
            <h3>{summary.locations_alert}</h3>
            <p>En Alerta (&lt; 10)</p>
          </div>
        </div>

        <div
          className="stat-card"
          onClick={() => toggleFilter('empty')}
          style={{
            cursor: 'pointer',
            border: levelFilter === 'empty' ? '2px solid #64748b' : undefined,
          }}
        >
          <div className="stat-icon" style={{ background: 'rgba(100, 116, 139, 0.15)', color: '#64748b' }}>
            <Ban size={22} />
          </div>
          <div className="stat-info">
            <h3>{summary.locations_empty}</h3>
            <p>Locations sin Reviews</p>
          </div>
        </div>
      </div>

      {/* Buscador y filtro por estado */}
      <div style={{ display: 'flex', gap: '0.75rem', marginBottom: '1.5rem', flexWrap: 'wrap', alignItems: 'center' }}>
        <div className="search-bar" style={{ flex: 1, minWidth: '240px', marginBottom: 0 }}>
          <Search size={20} className="search-icon" />
          <input
            type="text"
            placeholder="Buscar por ubicación, estado o tipo de reseña..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <select
          value={levelFilter}
          onChange={(e) => setLevelFilter(e.target.value as any)}
          style={{
            padding: '0.75rem 1rem',
            borderRadius: '0.5rem',
            border: '1px solid var(--border-color, #333)',
            background: 'var(--bg-card, #ffffff)',
            color: 'inherit',
            minWidth: '210px',
          }}
        >
          <option value="all">Todas las locations ({summary.total_locations})</option>
          <option value="with_reviews">Con reviews ({summary.locations_with_reviews})</option>
          <option value="ok">OK 20+ ({summary.locations_ok})</option>
          <option value="warning">Advertencia 10–19 ({summary.locations_warning})</option>
          <option value="alert">Alerta &lt;10 ({summary.locations_alert})</option>
          <option value="empty">Sin reviews ({summary.locations_empty})</option>
        </select>
      </div>

      {loading ? (
        <div>Cargando reporte...</div>
      ) : (
        <>
          {unassignedByType.length > 0 && levelFilter === 'all' && !search.trim() && (
            <div className="item-card" style={{ marginBottom: '1.25rem', borderLeft: '4px solid #8b5cf6' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.75rem', flexWrap: 'wrap', gap: '0.5rem' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  <MapPin size={18} color="#8b5cf6" />
                  <h3 style={{ margin: 0 }}>Sin Ubicación Asignada (Pool General)</h3>
                </div>
                <span className="badge" style={{ background: 'rgba(139, 92, 246, 0.14)', color: '#8b5cf6' }}>
                  {summary.unassigned_reviews} disponibles
                </span>
              </div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
                {unassignedByType.map((t) => (
                  <span
                    key={t.place_type}
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '0.4rem',
                      padding: '0.3rem 0.65rem',
                      borderRadius: '999px',
                      background: 'rgba(148, 163, 184, 0.12)',
                      fontSize: '0.85rem',
                    }}
                  >
                    <span>{t.place_type}</span>
                    <strong style={{ color: '#8b5cf6' }}>{t.count}</strong>
                  </span>
                ))}
              </div>
            </div>
          )}

          {filteredLocations.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '3rem', color: 'var(--text-muted)' }}>
              No hay ubicaciones que coincidan con el filtro seleccionado.
            </div>
          ) : (
            <div className="list-container">
              {filteredLocations.map((loc) => {
                const meta = STATUS_LEVEL_META[loc.status_level];
                return (
                  <div
                    key={loc.location_id}
                    className="item-card"
                    style={{ borderLeft: `4px solid ${meta.color}` }}
                  >
                    <div>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '0.5rem', marginBottom: '0.6rem', flexWrap: 'wrap' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                          <MapPin size={18} color={meta.color} />
                          <div>
                            <h3 style={{ margin: 0, fontSize: '1.05rem' }}>{loc.location}</h3>
                            <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                              {loc.state} · #{loc.location_id}
                            </span>
                          </div>
                        </div>
                        <span
                          className="badge"
                          style={{
                            background: meta.bg,
                            color: meta.color,
                            border: `1px solid ${meta.color}44`,
                            borderRadius: '9999px',
                          }}
                        >
                          {meta.label}
                        </span>
                      </div>

                      <div style={{ margin: '0.6rem 0', fontSize: '0.95rem' }}>
                        Disponibles: <strong style={{ color: meta.color, fontSize: '1.1rem' }}>{loc.total_available}</strong>
                      </div>

                      {loc.by_type.length === 0 ? (
                        <p style={{ margin: '0.4rem 0 0', fontSize: '0.85rem', color: 'var(--text-muted)' }}>
                          Sin reseñas disponibles en esta ubicación.
                        </p>
                      ) : (
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.35rem', marginTop: '0.65rem' }}>
                          {loc.by_type.map((item) => (
                            <div
                              key={item.place_type}
                              style={{
                                display: 'flex',
                                justifyContent: 'space-between',
                                alignItems: 'center',
                                padding: '0.35rem 0.6rem',
                                borderRadius: '0.4rem',
                                background: 'rgba(148, 163, 184, 0.1)',
                                fontSize: '0.85rem',
                              }}
                            >
                              <span>{item.place_type}</span>
                              <strong style={{ color: 'var(--primary)' }}>{item.count}</strong>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>

                    <div className="card-actions" style={{ marginTop: '0.85rem' }}>
                      <Link to={`/gmaps-reviews?location_id=${loc.location_id}`} style={{ textDecoration: 'none', width: '100%' }}>
                        <button type="button" className="edit-btn" style={{ width: '100%' }}>
                          Ver Reseñas
                        </button>
                      </Link>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </>
      )}
    </div>
  );
};

export default GmapsReviewsReport;
