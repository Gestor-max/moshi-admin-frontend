import React, { useState, useEffect, useMemo } from 'react';
import { api } from './api';
import { useLanguage } from './LanguageContext';
import { useAuth } from './AuthContext';
import { UserCheck, Plus, Search, Trash2, Edit2, X, Save, Link as LinkIcon, ListChecks, AlertCircle, Archive, Skull, Send, CheckCircle, MapPin } from 'lucide-react';
import { Link } from 'react-router-dom';

interface ProxyItem {
  id: number;
  ip: string;
  port: string;
  username: string;
}

interface WebsiteItem {
  id: number;
  name: string;
  url: string;
}

interface LocationItem {
  id: number;
  state: string;
  location: string;
}

interface TagItem {
  id: number;
  name: string;
  color?: string;
}

interface LoteItem {
  id: number;
  name: string;
  fecha_compra?: string;
  proveedor?: string;
}

interface ProfileWebsiteAccount {
  id: number;
  website_id: number;
  email: string;
  password: string;
  cookie?: string;
  website?: WebsiteItem;
}

interface ActivityCount {
  google_activities?: number;
  youtube_activities?: number;
  gmaps_activities?: number;
  browser_activities?: number;
  quora_activities?: number;
  medium_activities?: number;
}

interface ProfileItem {
  id: number;
  name: string;
  lastname: string;
  username?: string;
  website?: string;
  pronouns?: string;
  company_basic?: string;
  location_basic?: string;
  social_accounts?: string;
  topic_about_you?: string;
  profile_credential?: string;
  description_html?: string;
  gmail?: string;
  gmail_password?: string;
  gmail_password_prev?: string;
  email_recovery?: string;
  email_recovery_prev?: string;
  profile_email?: string;
  profile_email_password?: string;
  bio?: string;
  img?: string;
  pais_iso?: string;
  mes_nac?: number;
  year_nac?: number;
  day_nac?: number;
  gender?: string;
  time_zone?: string;
  proxy_id?: number | null;
  proxy2_id?: number | null;
  location_id?: number | null;
  location_proxy_id?: number | null;
  location_proxy_alt_id?: number | null;
  tag_id?: number | null;
  lote_id?: number | null;
  status?: number;
  is_zombie?: number;
  empleo?: string;
  educacion?: string;
  ubicacion?: string;
  two_fa?: string;
  two_fa_prev?: string;
  telefono?: string;
  gmail_new_password?: string;
  gmail_new_recovery_email?: string;
  gmail_change_2fa?: boolean;
  proxy?: ProxyItem;
  proxy2?: ProxyItem;
  location?: LocationItem;
  location_proxy?: LocationItem;
  location_proxy_alt?: LocationItem;
  tag?: TagItem;
  lote?: LoteItem;
  profile_websites?: ProfileWebsiteAccount[];
  _count?: ActivityCount;
}

const getStatusBadge = (status?: number) => {
  switch (Number(status)) {
    case 1:
      return {
        label: 'Nuevo',
        bg: 'rgba(14, 165, 233, 0.15)',
        color: '#0284c7',
        border: 'rgba(14, 165, 233, 0.35)',
      };
    case 2:
      return {
        label: 'En Prep.',
        bg: 'rgba(245, 158, 11, 0.15)',
        color: '#d97706',
        border: 'rgba(245, 158, 11, 0.35)',
      };
    case 3:
      return {
        label: 'Listo',
        bg: 'rgba(16, 185, 129, 0.15)',
        color: '#059669',
        border: 'rgba(16, 185, 129, 0.35)',
      };
    case 4:
      return {
        label: 'Trabajando',
        bg: 'rgba(139, 92, 246, 0.15)',
        color: '#7c3aed',
        border: 'rgba(139, 92, 246, 0.35)',
      };
    case 5:
      return {
        label: 'En Pausa',
        bg: 'rgba(239, 68, 68, 0.15)',
        color: '#ef4444',
        border: 'rgba(239, 68, 68, 0.35)',
      };
    case 6:
      return {
        label: 'En Observación',
        bg: 'rgba(249, 115, 22, 0.15)',
        color: '#ea580c',
        border: 'rgba(249, 115, 22, 0.35)',
      };
    default:
      return {
        label: 'Trabajando',
        bg: 'rgba(139, 92, 246, 0.15)',
        color: '#7c3aed',
        border: 'rgba(139, 92, 246, 0.35)',
      };
  }
};

const Profiles: React.FC = () => {
  const { t } = useLanguage();
  const { user } = useAuth();
  const [profiles, setProfiles] = useState<ProfileItem[]>([]);
  const [websites, setWebsites] = useState<WebsiteItem[]>([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [locations, setLocations] = useState<{ id: number; location: string; state: string }[]>([]);
  const [selectedLocationId, setSelectedLocationId] = useState<number | 'all' | 'none'>('all');

  // Quick Modal for adding a website account to a specific profile
  const [addingSiteToProfile, setAddingSiteToProfile] = useState<ProfileItem | null>(null);
  const [selectedWebsiteId, setSelectedWebsiteId] = useState('');
  const [siteEmail, setSiteEmail] = useState('');
  const [sitePassword, setSitePassword] = useState('');
  const [siteCookie, setSiteCookie] = useState('');
  const [modalError, setModalError] = useState('');

  // Modal para Transferir a Admin / Admin 2
  const [confirmTransfer, setConfirmTransfer] = useState<{ profile: ProfileItem; target: 'admin' | 'admin2' } | null>(null);
  const [transferringId, setTransferringId] = useState<number | null>(null);
  const [transferSuccess, setTransferSuccess] = useState<string | null>(null);

  const handleTransferToAdmin = async (profile: ProfileItem, target: 'admin' | 'admin2') => {
    try {
      setTransferringId(profile.id);
      const endpoint = target === 'admin2' ? 'transfer-to-admin2' : 'transfer-to-admin';
      await api.patch(`/profiles/${profile.id}/${endpoint}`);
      setConfirmTransfer(null);
      setTransferSuccess(target === 'admin2' ? t('send_to_admin2_success') : t('send_to_admin_success'));
      setTimeout(() => setTransferSuccess(null), 4000);
      fetchProfiles(search);
    } catch (err: any) {
      console.error(err);
      alert(err.response?.data?.message || 'Error al transferir el perfil al administrador');
    } finally {
      setTransferringId(null);
    }
  };

  const fetchProfiles = async (searchQuery = '') => {
    try {
      const res = await api.get(`/profiles${searchQuery ? `?search=${searchQuery}` : ''}`);
      const sorted = Array.isArray(res.data) ? [...res.data].sort((a, b) => b.id - a.id) : res.data;
      setProfiles(sorted);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const fetchWebsites = async () => {
    try {
      const res = await api.get('/websites');
      setWebsites(res.data);
      if (res.data.length > 0) {
        setSelectedWebsiteId(String(res.data[0].id));
      }
    } catch (err) {
      console.error(err);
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
    fetchProfiles();
    fetchWebsites();
    fetchLocations();
  }, []);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    fetchProfiles(search);
  };

  const filteredProfiles = useMemo(() => {
    return profiles.filter((p) => {
      // Excluir perfiles en observación de la lista general
      if (Number(p.status) === 6) return false;
      if (selectedLocationId === 'none') {
        return !p.location_id;
      }
      if (selectedLocationId !== 'all') {
        return p.location_id === selectedLocationId;
      }
      return true;
    });
  }, [profiles, selectedLocationId]);

  const handleDelete = async (id: number) => {
    if (!window.confirm('¿Estás seguro de eliminar este perfil?')) return;
    try {
      await api.delete(`/profiles/${id}`);
      fetchProfiles(search);
    } catch (err) {
      console.error(err);
    }
  };

  const openAddSiteModal = (profile: ProfileItem) => {
    setAddingSiteToProfile(profile);
    setSiteEmail(profile.profile_email || profile.gmail || '');
    setSitePassword('');
    setSiteCookie('');
    setModalError('');
  };

  const handleCreateProfileSiteAccount = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!addingSiteToProfile || !selectedWebsiteId) return;
    setModalError('');

    try {
      await api.post('/websites/accounts', {
          profile_id: addingSiteToProfile.id,
          website_id: Number(selectedWebsiteId),
          email: siteEmail,
          password: sitePassword,
          cookie: siteCookie,
        });

      setAddingSiteToProfile(null);
      fetchProfiles(search);
    } catch (err: any) {
      setModalError(err.response?.data?.message || 'Error al vincular sitio web al perfil.');
    }
  };

  const handleArchive = async (id: number) => {
    if (!window.confirm('¿Deseas archivar este perfil? Se moverá a la sección de "Perfiles Archivados".')) {
      return;
    }

    try {
      await api.patch(`/profiles/${id}/archive`, { is_archived: true });
      fetchProfiles(search);
    } catch (err: any) {
      alert(err.response?.data?.message || 'Error al archivar el perfil.');
    }
  };

  const handleZombie = async (id: number) => {
    if (!window.confirm('¿Deseas marcar este perfil como ZOMBIE? Se moverá a la sección de "Cuentas Zombie".')) {
      return;
    }

    try {
      await api.patch(`/profiles/${id}/zombie`, { is_zombie: 1 });
      fetchProfiles(search);
    } catch (err: any) {
      alert(err.response?.data?.message || 'Error al marcar perfil como zombie.');
    }
  };

  return (
    <div className="dashboard" style={{ width: '100%', maxWidth: '100%' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
        <div>
          <h1>{t('profiles_title')}</h1>
          <p className="subtitle" style={{ textAlign: 'left', margin: 0 }}>
            {t('profiles_subtitle')}
          </p>
        </div>
        <Link to="/profiles/new" className="btn btn-primary">
          <Plus size={18} /> {t('new_profile')}
        </Link>
      </div>

      {transferSuccess && (
        <div style={{
          padding: '0.85rem 1rem',
          marginBottom: '1.25rem',
          borderRadius: '8px',
          background: 'rgba(16, 185, 129, 0.15)',
          color: '#10b981',
          border: '1px solid rgba(16, 185, 129, 0.3)',
          display: 'flex',
          alignItems: 'center',
          gap: '0.6rem',
          fontSize: '0.9rem'
        }}>
          <CheckCircle size={18} />
          <span>{transferSuccess}</span>
        </div>
      )}

      {/* Buscador y Filtros */}
      <div style={{ marginBottom: '1.5rem', display: 'flex', gap: '0.75rem', flexWrap: 'wrap', alignItems: 'center' }}>
        <form onSubmit={handleSearch} style={{ display: 'flex', gap: '0.75rem', flex: '1 1 320px' }}>
          <div style={{ position: 'relative', width: '100%', maxWidth: '400px' }}>
            <Search size={18} style={{ position: 'absolute', left: '1rem', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
            <input
              type="text"
              className="input-field"
              style={{ paddingLeft: '2.75rem' }}
              placeholder="Buscar por nombre, correo..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <button type="submit" className="btn btn-secondary">
            Buscar
          </button>
        </form>

        {/* Filtro por Ubicación */}
        <div style={{ minWidth: '220px' }}>
          <select
            className="input-field"
            value={selectedLocationId}
            onChange={(e) => {
              const val = e.target.value === 'all' ? 'all' : e.target.value === 'none' ? 'none' : Number(e.target.value);
              setSelectedLocationId(val);
            }}
            style={{ width: '100%' }}
          >
            <option value="all">📍 Todas las Ubicaciones</option>
            <option value="none">🚫 Sin Ubicación</option>
            {locations.map((loc) => (
              <option key={loc.id} value={loc.id}>
                {loc.location ? `${loc.location}, ${loc.state}` : loc.state}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* VISTA EN FORMATO DE TABLA */}
      {loading ? (
        <div style={{ padding: '3rem', textAlign: 'center', color: 'var(--text-muted)' }}>
          {t('loading')}
        </div>
      ) : profiles.length === 0 ? (
        <div className="card" style={{ padding: '3rem', textAlign: 'center', color: 'var(--text-muted)' }}>
          <UserCheck size={48} style={{ margin: '0 auto 1rem', opacity: 0.4 }} />
          <h3>{t('profiles_empty_title')}</h3>
          <p style={{ margin: '0.5rem 0 1.5rem' }}>{t('profiles_empty_text')}</p>
          <Link to="/profiles/new" className="btn btn-primary">
            <Plus size={18} /> {t('new_profile')}
          </Link>
        </div>
      ) : filteredProfiles.length === 0 ? (
        <div className="card" style={{ padding: '3rem', textAlign: 'center', color: 'var(--text-muted)' }}>
          <MapPin size={48} style={{ margin: '0 auto 1rem', opacity: 0.4 }} />
          <h3>No se encontraron perfiles</h3>
          <p style={{ margin: '0.5rem 0 1.5rem' }}>No hay perfiles que coincidan con la ubicación seleccionada.</p>
          <button type="button" onClick={() => setSelectedLocationId('all')} className="btn btn-secondary">
            Mostrar todas las ubicaciones
          </button>
        </div>
      ) : (
        <div className="card" style={{ padding: 0, overflowX: 'auto', width: '100%' }}>
          <table className="data-table" style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
            <thead>
              <tr style={{ background: 'var(--surface-hover)', borderBottom: '1px solid var(--border)' }}>
                <th style={{ padding: '0.85rem 1rem', fontSize: '0.85rem', color: 'var(--text-muted)' }}>ID</th>
                <th style={{ padding: '0.85rem 1rem', fontSize: '0.85rem', color: 'var(--text-muted)' }}>Nombre Completo</th>
                <th style={{ padding: '0.85rem 1rem', fontSize: '0.85rem', color: 'var(--text-muted)' }}>Status</th>
                <th style={{ padding: '0.85rem 1rem', fontSize: '0.85rem', color: 'var(--text-muted)' }}>Etiqueta</th>
                <th style={{ padding: '0.85rem 1rem', fontSize: '0.85rem', color: 'var(--text-muted)' }}>Gmail</th>
                <th style={{ padding: '0.85rem 1rem', fontSize: '0.85rem', color: 'var(--text-muted)' }}>Proxy</th>
                <th style={{ padding: '0.85rem 1rem', fontSize: '0.85rem', color: 'var(--text-muted)' }}>Ubicación</th>
                <th style={{ padding: '0.85rem 1rem', fontSize: '0.85rem', color: 'var(--text-muted)' }}>🛰️ Location Proxy</th>
                <th style={{ padding: '0.85rem 1rem', fontSize: '0.85rem', color: 'var(--text-muted)' }}>🔄 Location Proxy Alt</th>
                <th style={{ padding: '0.85rem 1rem', fontSize: '0.85rem', color: 'var(--text-muted)' }}>País</th>
                <th style={{ padding: '0.85rem 1rem', fontSize: '0.85rem', color: 'var(--text-muted)', textAlign: 'right' }}>Acciones</th>
              </tr>
            </thead>
            <tbody>
              {filteredProfiles.map((p) => {
                const tagColor = p.tag?.color || '#3b82f6';
                return (
                  <tr key={p.id} style={{ borderBottom: '1px solid var(--border)' }}>
                    <td style={{ padding: '1rem', fontSize: '0.875rem', fontWeight: 600 }}>#{p.id}</td>
                    <td style={{ padding: '1rem' }}>
                      <div style={{ fontWeight: 600, color: 'var(--text)' }}>
                        {p.name} {p.lastname}
                      </div>
                    </td>
                    <td style={{ padding: '1rem' }}>
                      {(() => {
                        const s = getStatusBadge(p.status);
                        return (
                          <span
                            className="badge"
                            style={{
                              background: s.bg,
                              color: s.color,
                              border: `1px solid ${s.border}`,
                              fontWeight: 700,
                              fontSize: '0.78rem',
                              padding: '0.2rem 0.55rem',
                              borderRadius: '9999px',
                              display: 'inline-flex',
                              alignItems: 'center',
                              whiteSpace: 'nowrap',
                            }}
                          >
                            {s.label}
                          </span>
                        );
                      })()}
                    </td>
                    <td style={{ padding: '1rem' }}>
                      {p.tag ? (
                        <span
                          className="badge"
                          style={{
                            background: `${tagColor}22`,
                            color: tagColor,
                            border: `1px solid ${tagColor}66`,
                            fontWeight: 'bold',
                            fontSize: '0.8rem',
                            padding: '0.25rem 0.55rem',
                            borderRadius: '9999px',
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '0.35rem',
                          }}
                        >
                          <span style={{ width: 6, height: 6, borderRadius: '50%', background: tagColor }} />
                          {p.tag.name}
                        </span>
                      ) : (
                        <span style={{ color: 'var(--text-muted)', fontSize: '0.8rem' }}>-</span>
                      )}
                    </td>
                    <td style={{ padding: '1rem', fontSize: '0.875rem', color: 'var(--text-muted)' }}>
                      {p.gmail || '-'}
                    </td>
                    <td style={{ padding: '1rem', fontSize: '0.85rem' }}>
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.25rem', alignItems: 'flex-start' }}>
                        {p.proxy ? (
                          <span className="badge" style={{ background: 'rgba(168, 85, 247, 0.15)', color: '#a855f7' }}>
                            {p.proxy.ip}:{p.proxy.port}
                          </span>
                        ) : (
                          <span style={{ color: 'var(--text-muted)' }}>Sin Proxy</span>
                        )}
                        {p.proxy2 && (
                          <span className="badge" style={{ background: 'rgba(236, 72, 153, 0.15)', color: '#ec4899' }} title="Proxy 2 Secundario">
                            P2: {p.proxy2.ip}:{p.proxy2.port}
                          </span>
                        )}
                      </div>
                    </td>
                    <td style={{ padding: '1rem', fontSize: '0.85rem' }}>
                      {p.location ? (
                        <span className="badge" style={{ background: 'rgba(59, 130, 246, 0.15)', color: '#3b82f6' }}>
                          {p.location.location} ({p.location.state})
                        </span>
                      ) : (
                        <span style={{ color: 'var(--text-muted)' }}>Sin Ubicación</span>
                      )}
                    </td>
                    <td style={{ padding: '1rem', fontSize: '0.85rem' }}>
                      {p.location_proxy ? (
                        <span className="badge" style={{ background: 'rgba(16, 185, 129, 0.15)', color: '#10b981' }}>
                          {p.location_proxy.location} ({p.location_proxy.state})
                        </span>
                      ) : (
                        <span style={{ color: 'var(--text-muted)' }}>-</span>
                      )}
                    </td>
                    <td style={{ padding: '1rem', fontSize: '0.85rem' }}>
                      {p.location_proxy_alt ? (
                        <span className="badge" style={{ background: 'rgba(245, 158, 11, 0.15)', color: '#f59e0b' }}>
                          {p.location_proxy_alt.location} ({p.location_proxy_alt.state})
                        </span>
                      ) : (
                        <span style={{ color: 'var(--text-muted)' }}>-</span>
                      )}
                    </td>
                    <td style={{ padding: '1rem', fontSize: '0.85rem', color: 'var(--text-muted)' }}>
                      {p.pais_iso || '-'}
                    </td>
                    <td style={{ padding: '1rem', textAlign: 'right' }}>
                      <div style={{ display: 'inline-flex', gap: '0.4rem', justifyContent: 'flex-end', flexWrap: 'wrap' }}>
                        <Link
                          to={`/profiles/${p.id}/activities`}
                          className="btn btn-secondary"
                          style={{ padding: '0.35rem 0.6rem', fontSize: '0.8rem', background: 'var(--primary)', color: 'white', borderColor: 'var(--primary)', textDecoration: 'none', display: 'inline-flex', alignItems: 'center', gap: '0.3rem' }}
                          title="Ver y Gestionar Actividades"
                        >
                          <ListChecks size={14} /> Actividades
                        </Link>
                        {user?.rol === 2 && (
                          <>
                            <button
                              className="btn btn-secondary"
                              style={{
                                padding: '0.35rem 0.6rem',
                                fontSize: '0.8rem',
                                color: '#059669',
                                borderColor: 'rgba(5, 150, 105, 0.4)',
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: '0.3rem',
                              }}
                              title={t('send_to_admin')}
                              onClick={() => setConfirmTransfer({ profile: p, target: 'admin' })}
                              disabled={transferringId === p.id}
                            >
                              <Send size={14} /> {t('send_to_admin')}
                            </button>
                            <button
                              className="btn btn-secondary"
                              style={{
                                padding: '0.35rem 0.6rem',
                                fontSize: '0.8rem',
                                color: '#0ea5e9',
                                borderColor: 'rgba(14, 165, 233, 0.4)',
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: '0.3rem',
                              }}
                              title={t('send_to_admin2')}
                              onClick={() => setConfirmTransfer({ profile: p, target: 'admin2' })}
                              disabled={transferringId === p.id}
                            >
                              <Send size={14} /> {t('send_to_admin2')}
                            </button>
                          </>
                        )}
                        <button
                          className="btn btn-secondary"
                          style={{ padding: '0.35rem 0.6rem', fontSize: '0.8rem' }}
                          title="Vincular Sitio Web"
                          onClick={() => openAddSiteModal(p)}
                        >
                          <LinkIcon size={14} /> Vincular
                        </button>
                        <Link
                          to={`/profiles/${p.id}/edit`}
                          className="btn btn-secondary"
                          style={{ padding: '0.35rem 0.6rem', fontSize: '0.8rem', textDecoration: 'none', display: 'inline-flex', alignItems: 'center', gap: '0.3rem' }}
                          title="Editar Perfil"
                        >
                          <Edit2 size={14} /> Editar
                        </Link>
                        <button
                          className="btn btn-secondary"
                          style={{ padding: '0.35rem 0.6rem', fontSize: '0.8rem', color: '#f59e0b', borderColor: 'rgba(245, 158, 11, 0.4)', display: 'inline-flex', alignItems: 'center', gap: '0.3rem' }}
                          title="Archivar Perfil"
                          onClick={() => handleArchive(p.id)}
                        >
                          <Archive size={14} /> Archivar
                        </button>
                        <button
                          className="btn btn-secondary"
                          style={{ padding: '0.35rem 0.6rem', fontSize: '0.8rem', color: '#ec4899', borderColor: 'rgba(236, 72, 153, 0.4)', display: 'inline-flex', alignItems: 'center', gap: '0.3rem' }}
                          title="Marcar como Zombie"
                          onClick={() => handleZombie(p.id)}
                        >
                          <Skull size={14} /> Zombie
                        </button>
                        <button
                          className="btn btn-danger"
                          style={{ padding: '0.35rem 0.6rem', fontSize: '0.8rem' }}
                          title="Eliminar Perfil"
                          onClick={() => handleDelete(p.id)}
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {/* Modal para Vincular Sitio Web */}
      {addingSiteToProfile && (
        <div className="modal-backdrop">
          <div className="modal-content" style={{ maxWidth: '450px' }}>
            <div className="modal-header">
              <h2>Vincular Sitio Web a {addingSiteToProfile.name}</h2>
              <button className="modal-close" onClick={() => setAddingSiteToProfile(null)}>
                <X size={20} />
              </button>
            </div>
            {modalError && (
              <div className="error-message" style={{ margin: '1rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <AlertCircle size={18} /> {modalError}
              </div>
            )}
            <form onSubmit={handleCreateProfileSiteAccount} className="modal-body">
              <div className="form-group">
                <label>Selecciona Sitio Web</label>
                <select
                  className="input-field"
                  value={selectedWebsiteId}
                  onChange={(e) => setSelectedWebsiteId(e.target.value)}
                  required
                >
                  {websites.map((w) => (
                    <option key={w.id} value={w.id}>
                      {w.name} ({w.url})
                    </option>
                  ))}
                </select>
              </div>

              <div className="form-group">
                <label>Email o Usuario en Sitio Web</label>
                <input
                  type="email"
                  className="input-field"
                  value={siteEmail}
                  onChange={(e) => setSiteEmail(e.target.value)}
                  required
                />
              </div>

              <div className="form-group">
                <label>Contraseña en Sitio Web</label>
                <input
                  type="password"
                  className="input-field"
                  value={sitePassword}
                  onChange={(e) => setSitePassword(e.target.value)}
                  required
                />
              </div>

              <div className="form-group">
                <label>Cookie (Opcional)</label>
                <textarea
                  className="input-field"
                  value={siteCookie}
                  onChange={(e) => setSiteCookie(e.target.value)}
                  rows={2}
                />
              </div>

              <div className="modal-footer" style={{ padding: 0, marginTop: '1.5rem' }}>
                <button type="button" className="btn btn-secondary" onClick={() => setAddingSiteToProfile(null)}>
                  Cancelar
                </button>
                <button type="submit" className="btn btn-primary">
                  <Save size={18} /> Vincular Sitio
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal para Confirmar Enviar a Admin / Admin 2 */}
      {confirmTransfer && (
        <div className="modal-backdrop">
          <div className="modal-content" style={{ maxWidth: '480px' }}>
            <div className="modal-header">
              <h2>{confirmTransfer.target === 'admin2' ? t('send_to_admin2_title') : t('send_to_admin_title')}</h2>
              <button
                className="modal-close"
                onClick={() => setConfirmTransfer(null)}
                disabled={transferringId !== null}
              >
                <X size={20} />
              </button>
            </div>
            <div className="modal-body" style={{ padding: '1.25rem 0' }}>
              <p style={{ marginBottom: '1rem', fontSize: '0.95rem', lineHeight: '1.5' }}>
                {confirmTransfer.target === 'admin2' ? t('send_to_admin2_confirm') : t('send_to_admin_confirm')} (<strong>{confirmTransfer.profile.name} {confirmTransfer.profile.lastname}</strong>)
              </p>
              <div
                style={{
                  padding: '0.75rem 1rem',
                  borderRadius: '6px',
                  background: 'rgba(239, 68, 68, 0.1)',
                  border: '1px solid rgba(239, 68, 68, 0.25)',
                  color: '#ef4444',
                  fontSize: '0.85rem',
                  display: 'flex',
                  alignItems: 'flex-start',
                  gap: '0.5rem',
                }}
              >
                <AlertCircle size={18} style={{ flexShrink: 0, marginTop: '2px' }} />
                <span>{t('send_to_admin_warning')}</span>
              </div>
            </div>
            <div className="modal-footer" style={{ padding: 0, marginTop: '1.5rem', display: 'flex', justifyContent: 'flex-end', gap: '0.75rem' }}>
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => setConfirmTransfer(null)}
                disabled={transferringId !== null}
              >
                {t('cancel')}
              </button>
              <button
                type="button"
                className="btn btn-primary"
                style={{
                  background: confirmTransfer.target === 'admin2' ? '#0ea5e9' : '#059669',
                  borderColor: confirmTransfer.target === 'admin2' ? '#0ea5e9' : '#059669',
                }}
                onClick={() => handleTransferToAdmin(confirmTransfer.profile, confirmTransfer.target)}
                disabled={transferringId !== null}
              >
                <Send size={16} /> {transferringId ? '...' : t('confirm_send')}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Profiles;
