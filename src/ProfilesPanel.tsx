import React, { useState, useEffect, useMemo } from 'react';
import { api } from './api';
import { Link } from 'react-router-dom';
import {
  Star,
  ListChecks,
  Edit2,
  Archive,
  Skull,
  Trash2,
  TableProperties,
  Plus,
} from 'lucide-react';

interface ProxyOption {
  id: number;
  ip: string;
  port: string;
  username?: string;
}

interface LocationOption {
  id: number;
  state: string;
  location: string;
}

interface TagOption {
  id: number;
  name: string;
  color?: string;
}

interface UserOption {
  id: number;
  name?: string | null;
  email: string;
}

interface PanelProfileItem {
  id: number;
  user_id: number;
  name: string;
  lastname: string;
  gmail?: string;
  profile_email?: string;
  proxy_id?: number | null;
  proxy2_id?: number | null;
  location_id?: number | null;
  tag_id?: number | null;
  status?: number;
  warm_status?: number;
  is_favorite?: boolean;
  asigned_at?: string | null;
  user?: UserOption | null;
  proxy?: ProxyOption | null;
  proxy2?: ProxyOption | null;
  location?: LocationOption | null;
  tag?: TagOption | null;
  profile_tags?: { tag_id: number; tag?: TagOption }[];
}

const formatEmailWithoutGmail = (gmail?: string, profileEmail?: string) => {
  const raw = (gmail || profileEmail || '').trim();
  if (!raw) return '—';
  return raw.replace(/@gmail\.com$/i, '');
};

const ProfilesPanel: React.FC = () => {
  const [profiles, setProfiles] = useState<PanelProfileItem[]>([]);
  const [users, setUsers] = useState<UserOption[]>([]);
  const [locations, setLocations] = useState<LocationOption[]>([]);
  const [proxies, setProxies] = useState<ProxyOption[]>([]);
  const [tags, setTags] = useState<TagOption[]>([]);
  const [loading, setLoading] = useState(true);
  const [savingId, setSavingId] = useState<number | null>(null);

  // Filters
  const [filterId, setFilterId] = useState('');
  const [filterName, setFilterName] = useState('');
  const [filterEmail, setFilterEmail] = useState('');
  const [filterTagId, setFilterTagId] = useState<string>('all');
  const [filterLocationId, setFilterLocationId] = useState<string>('all');
  const [filterStatus, setFilterStatus] = useState<string>('all');
  const [filterWarmStatus, setFilterWarmStatus] = useState<string>('all');
  const [filterUserId, setFilterUserId] = useState<string>('all');

  useEffect(() => {
    Promise.all([
      api.get('/profiles/panel'),
      api.get('/profiles/panel-users'),
      api.get('/locations'),
      api.get('/proxies'),
      api.get('/tags'),
    ])
      .then(([profRes, usersRes, locRes, proxRes, tagsRes]) => {
        setProfiles(Array.isArray(profRes.data) ? profRes.data : []);
        setUsers(Array.isArray(usersRes.data) ? usersRes.data : []);
        setLocations(Array.isArray(locRes.data) ? locRes.data : []);
        setProxies(Array.isArray(proxRes.data) ? proxRes.data : []);
        setTags(Array.isArray(tagsRes.data) ? tagsRes.data : []);
      })
      .catch((err) => console.error('Error cargando panel de perfiles:', err))
      .finally(() => setLoading(false));
  }, []);

  const filteredProfiles = useMemo(() => {
    const idQ = filterId.trim().replace(/^#/, '');
    const nameQ = filterName.trim().toLowerCase();
    const emailQ = filterEmail.trim().toLowerCase();

    return profiles.filter((p) => {
      if (idQ && String(p.id) !== idQ && !String(p.id).includes(idQ)) return false;

      if (nameQ) {
        const fullName = `${p.name || ''} ${p.lastname || ''}`.toLowerCase();
        if (!fullName.includes(nameQ)) return false;
      }

      if (emailQ) {
        const mail = `${p.gmail || ''} ${p.profile_email || ''}`.toLowerCase();
        if (!mail.includes(emailQ)) return false;
      }

      if (filterTagId !== 'all') {
        const pTagIds = new Set<number>();
        if (p.tag_id) pTagIds.add(p.tag_id);
        (p.profile_tags || []).forEach((pt) => pTagIds.add(pt.tag_id));
        if (filterTagId === 'none') {
          if (pTagIds.size > 0) return false;
        } else if (!pTagIds.has(Number(filterTagId))) {
          return false;
        }
      }

      if (filterLocationId === 'none') {
        if (p.location_id) return false;
      } else if (filterLocationId !== 'all') {
        if (p.location_id !== Number(filterLocationId)) return false;
      }

      if (filterStatus !== 'all' && Number(p.status ?? 1) !== Number(filterStatus)) {
        return false;
      }

      if (filterWarmStatus !== 'all' && Number(p.warm_status ?? 0) !== Number(filterWarmStatus)) {
        return false;
      }

      if (filterUserId !== 'all' && Number(p.user_id) !== Number(filterUserId)) {
        return false;
      }

      return true;
    });
  }, [
    profiles,
    filterId,
    filterName,
    filterEmail,
    filterTagId,
    filterLocationId,
    filterStatus,
    filterWarmStatus,
    filterUserId,
  ]);

  const handleInlineUpdate = async (id: number, patch: Record<string, any>) => {
    setSavingId(id);
    setProfiles((prev) =>
      prev.map((p) => (p.id === id ? { ...p, ...patch } : p)),
    );
    try {
      const res = await api.patch(`/profiles/${id}/panel`, patch);
      if (res.data) {
        setProfiles((prev) => prev.map((p) => (p.id === id ? res.data : p)));
      }
    } catch (err: any) {
      console.error(err);
      alert(err.response?.data?.message || 'Error al actualizar el perfil');
    } finally {
      setSavingId(null);
    }
  };

  const handleArchive = async (id: number) => {
    if (!window.confirm('¿Deseas archivar este perfil?')) return;
    try {
      await api.patch(`/profiles/${id}/archive`, { is_archived: true });
      setProfiles((prev) => prev.filter((p) => p.id !== id));
    } catch (err: any) {
      alert(err.response?.data?.message || 'Error al archivar perfil.');
    }
  };

  const handleZombie = async (id: number) => {
    if (!window.confirm('¿Deseas marcar este perfil como ZOMBIE?')) return;
    try {
      await api.patch(`/profiles/${id}/zombie`, { is_zombie: 1 });
      setProfiles((prev) => prev.filter((p) => p.id !== id));
    } catch (err: any) {
      alert(err.response?.data?.message || 'Error al marcar como zombie.');
    }
  };

  const handleDelete = async (id: number) => {
    if (!window.confirm('¿Estás seguro de eliminar este perfil?')) return;
    try {
      await api.delete(`/profiles/${id}`);
      setProfiles((prev) => prev.filter((p) => p.id !== id));
    } catch (err: any) {
      alert(err.response?.data?.message || 'Error al eliminar perfil.');
    }
  };

  return (
    <div className="dashboard" style={{ width: '100%', maxWidth: '100%' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem', flexWrap: 'wrap', gap: '1rem' }}>
        <div>
          <h1 style={{ display: 'flex', alignItems: 'center', gap: '0.55rem', margin: 0 }}>
            <TableProperties size={24} color="var(--primary)" /> Panel de Perfiles
          </h1>
          <p className="subtitle" style={{ textAlign: 'left', margin: '0.25rem 0 0' }}>
            Vista global de todos los usuarios ({filteredProfiles.length} de {profiles.length} perfiles) con edición directa.
          </p>
        </div>
        <Link to="/profiles/new" className="btn btn-primary">
          <Plus size={18} /> Nuevo Perfil
        </Link>
      </div>

      {/* Filtros */}
      <div
        className="card"
        style={{
          marginBottom: '1.25rem',
          padding: '0.9rem 1rem',
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))',
          gap: '0.65rem',
        }}
      >
        <input
          type="text"
          className="input-field"
          placeholder="ID..."
          value={filterId}
          onChange={(e) => setFilterId(e.target.value)}
        />
        <input
          type="text"
          className="input-field"
          placeholder="Nombre..."
          value={filterName}
          onChange={(e) => setFilterName(e.target.value)}
        />
        <input
          type="text"
          className="input-field"
          placeholder="Correo..."
          value={filterEmail}
          onChange={(e) => setFilterEmail(e.target.value)}
        />
        <select className="input-field" value={filterTagId} onChange={(e) => setFilterTagId(e.target.value)}>
          <option value="all">Todas las Etiquetas</option>
          <option value="none">Sin Etiqueta</option>
          {tags.map((tag) => (
            <option key={tag.id} value={tag.id}>
              {tag.name}
            </option>
          ))}
        </select>
        <select className="input-field" value={filterLocationId} onChange={(e) => setFilterLocationId(e.target.value)}>
          <option value="all">Todas las Ubicaciones</option>
          <option value="none">Sin Ubicación</option>
          {locations.map((loc) => (
            <option key={loc.id} value={loc.id}>
              {loc.location ? `${loc.location}, ${loc.state}` : loc.state}
            </option>
          ))}
        </select>
        <select className="input-field" value={filterStatus} onChange={(e) => setFilterStatus(e.target.value)}>
          <option value="all">Todos Status</option>
          <option value="1">Nuevo</option>
          <option value="2">En Preparación</option>
          <option value="3">Listo</option>
          <option value="4">Trabajando</option>
          <option value="5">En Pausa</option>
          <option value="6">En Observación</option>
        </select>
        <select className="input-field" value={filterWarmStatus} onChange={(e) => setFilterWarmStatus(e.target.value)}>
          <option value="all">Todos Warm Status</option>
          <option value="0">Inactive</option>
          <option value="2">Prepared for warmup</option>
          <option value="3">Warming</option>
          <option value="4">Running</option>
          <option value="5">Paused</option>
        </select>
        <select className="input-field" value={filterUserId} onChange={(e) => setFilterUserId(e.target.value)}>
          <option value="all">Todos los Usuarios</option>
          {users.map((u) => (
            <option key={u.id} value={u.id}>
              #{u.id} - {u.name || u.email}
            </option>
          ))}
        </select>
      </div>

      {loading ? (
        <div style={{ padding: '2rem', color: 'var(--text-muted)' }}>Cargando perfiles...</div>
      ) : filteredProfiles.length === 0 ? (
        <div className="card" style={{ padding: '2.5rem', textAlign: 'center', color: 'var(--text-muted)' }}>
          No hay perfiles que coincidan con los filtros seleccionados.
        </div>
      ) : (
        <div className="data-table-wrapper">
          <table className="data-table" style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.84rem' }}>
            <thead>
              <tr style={{ background: 'var(--surface-hover)', borderBottom: '1px solid var(--border)' }}>
                <th style={{ padding: '0.7rem 0.65rem' }}>ID</th>
                <th style={{ padding: '0.7rem 0.65rem' }}>Nombre</th>
                <th style={{ padding: '0.7rem 0.65rem' }}>Email</th>
                <th style={{ padding: '0.7rem 0.65rem' }}>Proxy</th>
                <th style={{ padding: '0.7rem 0.65rem' }}>Proxy 2</th>
                <th style={{ padding: '0.7rem 0.65rem' }}>Location</th>
                <th style={{ padding: '0.7rem 0.65rem' }}>Usuario</th>
                <th style={{ padding: '0.7rem 0.65rem' }}>Status</th>
                <th style={{ padding: '0.7rem 0.65rem' }}>Warm Status</th>
                <th style={{ padding: '0.7rem 0.65rem', textAlign: 'right' }}>Acciones</th>
              </tr>
            </thead>
            <tbody>
              {filteredProfiles.map((p) => (
                <tr
                  key={p.id}
                  style={{
                    borderBottom: '1px solid var(--border)',
                    opacity: savingId === p.id ? 0.75 : 1,
                  }}
                >
                  <td style={{ padding: '0.6rem 0.65rem', fontWeight: 700, whiteSpace: 'nowrap' }}>#{p.id}</td>
                  <td style={{ padding: '0.6rem 0.65rem', whiteSpace: 'nowrap' }}>
                    <div style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem', fontWeight: 600 }}>
                      <button
                        type="button"
                        onClick={() => handleInlineUpdate(p.id, { is_favorite: !p.is_favorite })}
                        title={p.is_favorite ? 'Quitar de favoritos' : 'Marcar como favorito'}
                        style={{
                          background: 'transparent',
                          border: 'none',
                          padding: 0,
                          margin: 0,
                          width: 'auto',
                          cursor: 'pointer',
                          display: 'inline-flex',
                          color: p.is_favorite ? '#eab308' : '#cbd5e1',
                        }}
                      >
                        <Star size={15} fill={p.is_favorite ? '#eab308' : 'none'} />
                      </button>
                      <span>{p.name} {p.lastname}</span>
                    </div>
                  </td>
                  <td style={{ padding: '0.6rem 0.65rem', fontFamily: 'monospace', fontSize: '0.82rem' }}>
                    {formatEmailWithoutGmail(p.gmail, p.profile_email)}
                  </td>
                  <td style={{ padding: '0.5rem 0.5rem', minWidth: '145px' }}>
                    <select
                      className="input-field"
                      style={{ padding: '0.3rem 0.45rem', fontSize: '0.8rem' }}
                      value={p.proxy_id ?? ''}
                      onChange={(e) => handleInlineUpdate(p.id, { proxy_id: e.target.value ? Number(e.target.value) : null })}
                    >
                      <option value="">Sin Proxy</option>
                      {proxies.map((pr) => (
                        <option key={pr.id} value={pr.id}>
                          {pr.ip}:{pr.port}
                        </option>
                      ))}
                    </select>
                  </td>
                  <td style={{ padding: '0.5rem 0.5rem', minWidth: '145px' }}>
                    <select
                      className="input-field"
                      style={{ padding: '0.3rem 0.45rem', fontSize: '0.8rem' }}
                      value={p.proxy2_id ?? ''}
                      onChange={(e) => handleInlineUpdate(p.id, { proxy2_id: e.target.value ? Number(e.target.value) : null })}
                    >
                      <option value="">Sin Proxy 2</option>
                      {proxies.map((pr) => (
                        <option key={pr.id} value={pr.id}>
                          {pr.ip}:{pr.port}
                        </option>
                      ))}
                    </select>
                  </td>
                  <td style={{ padding: '0.5rem 0.5rem', minWidth: '150px' }}>
                    <select
                      className="input-field"
                      style={{ padding: '0.3rem 0.45rem', fontSize: '0.8rem' }}
                      value={p.location_id ?? ''}
                      onChange={(e) => handleInlineUpdate(p.id, { location_id: e.target.value ? Number(e.target.value) : null })}
                    >
                      <option value="">Sin Ubicación</option>
                      {locations.map((loc) => (
                        <option key={loc.id} value={loc.id}>
                          {loc.location ? `${loc.location}, ${loc.state}` : loc.state}
                        </option>
                      ))}
                    </select>
                  </td>
                  <td style={{ padding: '0.5rem 0.5rem', minWidth: '145px' }}>
                    <select
                      className="input-field"
                      style={{ padding: '0.3rem 0.45rem', fontSize: '0.8rem' }}
                      value={p.user_id}
                      onChange={(e) => handleInlineUpdate(p.id, { user_id: Number(e.target.value) })}
                    >
                      {users.map((u) => (
                        <option key={u.id} value={u.id}>
                          #{u.id} - {u.name || u.email}
                        </option>
                      ))}
                    </select>
                  </td>
                  <td style={{ padding: '0.5rem 0.5rem', minWidth: '130px' }}>
                    <select
                      className="input-field"
                      style={{ padding: '0.3rem 0.45rem', fontSize: '0.8rem' }}
                      value={p.status ?? 1}
                      onChange={(e) => handleInlineUpdate(p.id, { status: Number(e.target.value) })}
                    >
                      <option value={1}>Nuevo</option>
                      <option value={2}>En Preparación</option>
                      <option value={3}>Listo</option>
                      <option value={4}>Trabajando</option>
                      <option value={5}>En Pausa</option>
                      <option value={6}>En Observación</option>
                    </select>
                  </td>
                  <td style={{ padding: '0.5rem 0.5rem', minWidth: '145px' }}>
                    <select
                      className="input-field"
                      style={{ padding: '0.3rem 0.45rem', fontSize: '0.8rem' }}
                      value={p.warm_status ?? 0}
                      onChange={(e) => handleInlineUpdate(p.id, { warm_status: Number(e.target.value) })}
                    >
                      <option value={0}>Inactive</option>
                      <option value={2}>Prepared for warmup</option>
                      <option value={3}>Warming</option>
                      <option value={4}>Running</option>
                      <option value={5}>Paused</option>
                    </select>
                  </td>
                  <td style={{ padding: '0.5rem 0.65rem', textAlign: 'right', whiteSpace: 'nowrap' }}>
                    <div style={{ display: 'inline-flex', alignItems: 'center', gap: '0.3rem' }}>
                      <Link
                        to={`/profiles/${p.id}/activities`}
                        className="btn-icon"
                        title="Actividades"
                        style={{ color: 'var(--primary)' }}
                      >
                        <ListChecks size={16} />
                      </Link>
                      <Link
                        to={`/profiles/${p.id}/edit`}
                        className="btn-icon"
                        title="Editar"
                      >
                        <Edit2 size={16} />
                      </Link>
                      <button
                        type="button"
                        onClick={() => handleArchive(p.id)}
                        className="btn-icon"
                        title="Archivar"
                        style={{ color: '#f59e0b' }}
                      >
                        <Archive size={16} />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleZombie(p.id)}
                        className="btn-icon"
                        title="Marcar Zombie"
                        style={{ color: '#ec4899' }}
                      >
                        <Skull size={16} />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(p.id)}
                        className="btn-icon"
                        title="Eliminar"
                        style={{ color: 'var(--error)' }}
                      >
                        <Trash2 size={16} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};

export default ProfilesPanel;
