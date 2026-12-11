import React, { useState, useEffect } from 'react';
import { api } from './api';
import { useLanguage } from './LanguageContext';
import { useNavigate, useParams, Link } from 'react-router-dom';
import { UserCheck, Save, ArrowLeft, Briefcase, GraduationCap, MapPin, Key, User, Eye, EyeOff, ShieldCheck, Wand2, Sparkles, RefreshCw, FileText } from 'lucide-react';
import { generateSecurePassword, generateRecoveryEmail, generateRandomRecoveryEmail, DEFAULT_RECOVERY_DOMAIN } from './profileGenerators';

interface ProxyItem {
  id: number;
  ip: string;
  port: string;
  username: string;
}

interface LocationItem {
  id: number;
  state: string;
  location: string;
  is_shared?: number;
  location_proxy_id?: number | null;
  location_proxy_alt_id?: number | null;
}

interface TagItem {
  id: number;
  name: string;
  color?: string;
}

interface LoteItem {
  id: number;
  name: string;
  proveedor?: string;
  is_shared?: number;
}

type TabType = 'principal' | 'adicional' | 'empleo' | 'educacion' | 'ubicacion';

const EditProfile: React.FC = () => {
  const { t } = useLanguage();
  const navigate = useNavigate();
  const { profileId } = useParams<{ profileId: string }>();

  const [proxies, setProxies] = useState<ProxyItem[]>([]);
  const [locations, setLocations] = useState<LocationItem[]>([]);
  const [tags, setTags] = useState<TagItem[]>([]);
  const [lotes, setLotes] = useState<LoteItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [activeTab, setActiveTab] = useState<TabType>('principal');
  const [showPasswords, setShowPasswords] = useState<{ [key: string]: boolean }>({});

  const togglePasswordVisibility = (field: string) => {
    setShowPasswords((prev) => ({ ...prev, [field]: !prev[field] }));
  };

  const handleGenerateNewPassword = () => {
    const newPass = generateSecurePassword(14);
    setFormData((prev) => ({ ...prev, gmail_new_password: newPass }));
    setShowPasswords((prev) => ({ ...prev, gmail_new_password: true }));
  };

  const handleGenerateNewRecoveryEmailRandom = () => {
    const newEmail = generateRandomRecoveryEmail();
    setFormData((prev) => ({ ...prev, gmail_new_recovery_email: newEmail }));
  };

  const handleGenerateNewRecoveryEmailFromName = () => {
    const newEmail = generateRecoveryEmail(formData.name, formData.lastname);
    setFormData((prev) => ({ ...prev, gmail_new_recovery_email: newEmail }));
  };

  // Basic Profile fields
    const [syncingLocationActivities, setSyncingLocationActivities] = useState(false);
  const [syncLocationSuccess, setSyncLocationSuccess] = useState('');
  const [syncLocationError, setSyncLocationError] = useState('');

  const handleSyncLocationActivities = async () => {
    if (!formData.location_id) {
      alert('Selecciona primero una Ubicación Asociada.');
      return;
    }
    setSyncingLocationActivities(true);
    setSyncLocationSuccess('');
    setSyncLocationError('');
    try {
      // 1. Guardar primero el location_id en el perfil
      await api.patch(`/profiles/${profileId}`, {
        location_id: Number(formData.location_id),
      });

      // 2. Ejecutar la sincronización desde el backend
      const res = await api.post(`/profiles/${profileId}/sync-location-activities`);
      const counts = res.data?.counts || {};
      const total = counts.total || 0;
      setSyncLocationSuccess(
        `✅ ¡Éxito! Se cargaron ${total} actividades de la ubicación al perfil (Google: ${counts.google || 0}, YouTube: ${counts.youtube || 0}, Maps: ${counts.gmaps || 0}, Browser: ${counts.browser || 0}, Quora: ${counts.quora || 0}, Medium: ${counts.medium || 0}).`
      );
    } catch (err: any) {
      console.error(err);
      setSyncLocationError(err.response?.data?.message || 'Error al cargar actividades de la ubicación.');
    } finally {
      setSyncingLocationActivities(false);
    }
  };

  const [formData, setFormData] = useState({
    name: '',
    lastname: '',
    username: '',
    website: '',
    pronouns: "Don't specify",
    company_basic: '',
    location_basic: '',
    social_accounts: '{"x.com":"", "facebook.com":""}',
    topic_about_you: '',
    profile_credential: '',
    description_html: '',
    gmail: '',
    gmail_password: '',
    gmail_password_prev: '',
    email_recovery: '',
    email_recovery_prev: '',
    profile_email: '',
    profile_email_password: '',
    bio: '',
    img: '',
    pais_iso: 'MEX',
    mes_nac: 1,
    year_nac: 2000,
    day_nac: 1,
    gender: 'M',
    time_zone: 'America/Mexico_City',
    proxy_id: '',
    proxy2_id: '',
    location_id: '',
    location_proxy_id: '',
    location_proxy_alt_id: '',
    tag_id: '',
    lote_id: '',
    two_fa: '',
    two_fa_prev: '',
    telefono: '',
    gmail_new_password: '',
    gmail_new_recovery_email: '',
    gmail_change_2fa: false,
    is_favorite: false,
    fp_os: 'windows',
    warm_status: 0,
    status: 1,
  });
  const [savedFingerprint, setSavedFingerprint] = useState<any>(null);
  const [clearingFp, setClearingFp] = useState(false);

  // Empleo fields
  const [empleo, setEmpleo] = useState({
    position: '',
    company: '',
    start_year: '',
    end_year: '',
    currently_work_here: true,
  });

  // Educación fields
  const [educacion, setEducacion] = useState({
    school: '',
    primary_major: '',
    secondary_major: '',
    degree_type: '',
    graduation_year: '',
  });

  // Ubicación fields
  const [ubicacion, setUbicacion] = useState({
    location: '',
    start_year: '',
    end_year: '',
    currently_live_here: true,
  });

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [resProfile, resProxies, resLocs, resTags, resLotes] = await Promise.all([
          api.get(`/profiles/${profileId}`),
          api.get('/proxies'),
          api.get('/locations'),
          api.get('/tags'),
          api.get('/lotes'),
        ]);

        setProxies(resProxies.data);
        setLocations(resLocs.data);
        setTags((resTags.data || []).filter((t: any) => !t.is_system));
        setLotes(resLotes.data);

        const prof = resProfile.data;
        if (prof) {
          setFormData({
            name: prof.name || '',
            lastname: prof.lastname || '',
            username: prof.username || '',
            website: prof.website || '',
            pronouns: prof.pronouns || "Don't specify",
            company_basic: prof.company_basic || '',
            location_basic: prof.location_basic || '',
            social_accounts: prof.social_accounts || '{"x.com":"", "facebook.com":""}',
            topic_about_you: prof.topic_about_you || '',
            profile_credential: prof.profile_credential || '',
            description_html: prof.description_html || '',
            gmail: prof.gmail || '',
            gmail_password: prof.gmail_password || '',
            gmail_password_prev: prof.gmail_password_prev || '',
            email_recovery: prof.email_recovery || '',
            email_recovery_prev: prof.email_recovery_prev || '',
            profile_email: prof.profile_email || '',
            profile_email_password: prof.profile_email_password || '',
            bio: prof.bio || '',
            img: prof.img || '',
            pais_iso: prof.pais_iso || 'MEX',
            mes_nac: prof.mes_nac || 1,
            year_nac: prof.year_nac || 2000,
            day_nac: prof.day_nac || 1,
            gender: prof.gender || 'M',
            time_zone: prof.time_zone || 'America/Mexico_City',
            proxy_id: prof.proxy_id ? String(prof.proxy_id) : '',
            proxy2_id: prof.proxy2_id ? String(prof.proxy2_id) : '',
            location_id: prof.location_id ? String(prof.location_id) : '',
            location_proxy_id: prof.location_proxy_id ? String(prof.location_proxy_id) : '',
            location_proxy_alt_id: prof.location_proxy_alt_id ? String(prof.location_proxy_alt_id) : '',
            tag_id: prof.tag_id ? String(prof.tag_id) : '',
            lote_id: prof.lote_id ? String(prof.lote_id) : '',
            two_fa: prof.two_fa || '',
            two_fa_prev: prof.two_fa_prev || '',
            telefono: prof.telefono || '',
            gmail_new_password: prof.gmail_new_password || '',
            gmail_new_recovery_email: prof.gmail_new_recovery_email || '',
            gmail_change_2fa: Boolean(prof.gmail_change_2fa),
            is_favorite: Boolean(prof.is_favorite),
            fp_os: prof.fp_os || 'windows',
            warm_status: prof.warm_status !== undefined && prof.warm_status !== null ? Number(prof.warm_status) : 0,
            status: prof.status !== undefined && prof.status !== null ? Number(prof.status) : 1,
          });
          setSavedFingerprint(prof.fingerprint || null);

          try {
            if (prof.empleo) setEmpleo(JSON.parse(prof.empleo));
          } catch {}

          try {
            if (prof.educacion) setEducacion(JSON.parse(prof.educacion));
          } catch {}

          try {
            if (prof.ubicacion) setUbicacion(JSON.parse(prof.ubicacion));
          } catch {}
        }
        setProxies(resProxies.data);
        setLocations(resLocs.data);
        setTags((resTags.data || []).filter((t: any) => !t.is_system));
      } catch (err) {
        console.error(err);
        setError('Error al cargar la información del perfil.');
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, [profileId]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    const { name, value, type } = e.target;
    if (type === 'checkbox') {
      const checked = (e.target as HTMLInputElement).checked;
      setFormData((prev) => ({ ...prev, [name]: checked }));
    } else {
      if (name === 'location_id') {
        const selectedId = Number(value);
        const foundLoc = locations.find((l) => l.id === selectedId);
        setFormData((prev) => ({
          ...prev,
          location_id: value,
          location_proxy_id: foundLoc?.location_proxy_id ? String(foundLoc.location_proxy_id) : (value ? prev.location_proxy_id : ''),
          location_proxy_alt_id: foundLoc?.location_proxy_alt_id ? String(foundLoc.location_proxy_alt_id) : (value ? prev.location_proxy_alt_id : ''),
        }));
        return;
      }
      setFormData((prev) => ({ ...prev, [name]: value }));
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name.trim() || !formData.lastname.trim()) {
      setError('Nombre y Apellido son campos obligatorios.');
      setActiveTab('principal');
      return;
    }

    setSaving(true);
    setError('');

    try {
      await api.patch(
        `/profiles/${profileId}`,
        {
          ...formData,
          mes_nac: Number(formData.mes_nac) || 1,
          year_nac: Number(formData.year_nac) || 2000,
          day_nac: Number(formData.day_nac) || 1,
          status: Number(formData.status) || 1,
          warm_status: Number(formData.warm_status) || 0,
          proxy_id: formData.proxy_id ? Number(formData.proxy_id) : null,
          proxy2_id: formData.proxy2_id ? Number(formData.proxy2_id) : null,
          gmail_change_2fa: Boolean(formData.gmail_change_2fa),
          is_favorite: Boolean(formData.is_favorite),
          location_id: formData.location_id ? Number(formData.location_id) : null,
          location_proxy_id: formData.location_proxy_id ? Number(formData.location_proxy_id) : null,
          location_proxy_alt_id: formData.location_proxy_alt_id ? Number(formData.location_proxy_alt_id) : null,
          tag_id: formData.tag_id ? Number(formData.tag_id) : null,
          lote_id: formData.lote_id ? Number(formData.lote_id) : null,
          empleo: JSON.stringify(empleo),
          educacion: JSON.stringify(educacion),
          ubicacion: JSON.stringify(ubicacion),
        }
      );
      navigate('/profiles');
    } catch (err: any) {
      console.error(err);
      setError(err.response?.data?.message || 'Error al actualizar el perfil');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="dashboard" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: '60vh' }}>
        <div>{t('loading') || 'Cargando perfil...'}</div>
      </div>
    );
  }

  return (
    <div className="dashboard">
      <div style={{ width: '100%', margin: '0 auto', paddingBottom: '2rem' }}>
        <Link to="/profiles" style={{ display: 'inline-flex', alignItems: 'center', gap: '0.5rem', color: 'var(--text-muted)', textDecoration: 'none', marginBottom: '1.25rem' }}>
          <ArrowLeft size={18} /> Volver a Perfiles
        </Link>

        <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', marginBottom: '1.5rem' }}>
          <div style={{ background: 'var(--primary)', padding: '0.75rem', borderRadius: '0.75rem', color: 'white' }}>
            <UserCheck size={24} />
          </div>
          <div>
            <h1 style={{ margin: 0, fontSize: '1.5rem' }}>Editar Perfil #{profileId}: {formData.name} {formData.lastname}</h1>
            <p className="subtitle" style={{ margin: 0, textAlign: 'left' }}>
              Modifica la información general, credenciales, experiencia laboral, educación y ubicación del perfil.
            </p>
          </div>
        </div>

        {error && <div className="error-message" style={{ marginBottom: '1.25rem' }}>{error}</div>}

        {/* NAVEGACIÓN POR TABS */}
        <div style={{ display: 'flex', gap: '0.5rem', borderBottom: '1px solid var(--border)', marginBottom: '1.5rem', overflowX: 'auto', paddingBottom: '0.5rem' }}>
          <button
            type="button"
            className={`btn ${activeTab === 'principal' ? 'btn-primary' : 'btn-secondary'}`}
            style={{ padding: '0.5rem 1rem', fontSize: '0.875rem', display: 'inline-flex', alignItems: 'center', gap: '0.4rem' }}
            onClick={() => setActiveTab('principal')}
          >
            <User size={16} /> Principal (Básica & Credenciales)
          </button>
          <button
            type="button"
            className={`btn ${activeTab === 'adicional' ? 'btn-primary' : 'btn-secondary'}`}
            style={{ padding: '0.5rem 1rem', fontSize: '0.875rem', display: 'inline-flex', alignItems: 'center', gap: '0.4rem' }}
            onClick={() => setActiveTab('adicional')}
          >
            <FileText size={16} /> Información Adicional
          </button>
          <button
            type="button"
            className={`btn ${activeTab === 'empleo' ? 'btn-primary' : 'btn-secondary'}`}
            style={{ padding: '0.5rem 1rem', fontSize: '0.875rem', display: 'inline-flex', alignItems: 'center', gap: '0.4rem' }}
            onClick={() => setActiveTab('empleo')}
          >
            <Briefcase size={16} /> {t('tab_employment')}
          </button>
          <button
            type="button"
            className={`btn ${activeTab === 'educacion' ? 'btn-primary' : 'btn-secondary'}`}
            style={{ padding: '0.5rem 1rem', fontSize: '0.875rem', display: 'inline-flex', alignItems: 'center', gap: '0.4rem' }}
            onClick={() => setActiveTab('educacion')}
          >
            <GraduationCap size={16} /> {t('tab_education')}
          </button>
          <button
            type="button"
            className={`btn ${activeTab === 'ubicacion' ? 'btn-primary' : 'btn-secondary'}`}
            style={{ padding: '0.5rem 1rem', fontSize: '0.875rem', display: 'inline-flex', alignItems: 'center', gap: '0.4rem' }}
            onClick={() => setActiveTab('ubicacion')}
          >
            <MapPin size={16} /> {t('tab_location')}
          </button>
        </div>

        <form onSubmit={handleSubmit}>
          {/* TAB 1: PRINCIPAL (INFORMACIÓN BÁSICA Y CONECTIVIDAD + CREDENCIALES) */}
          {activeTab === 'principal' && (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(520px, 1fr))', gap: '1.5rem', alignItems: 'start' }}>
              
              {/* COLUMNA 1: INFORMACIÓN BÁSICA & CONECTIVIDAD */}
              <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem', padding: '1.5rem' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', borderBottom: '1px solid var(--border)', paddingBottom: '0.75rem', marginBottom: '0.25rem' }}>
                  <User size={18} style={{ color: 'var(--primary)' }} />
                  <h3 style={{ margin: 0, fontSize: '1.05rem', fontWeight: 600 }}>Información Básica & Conectividad</h3>
                </div>

                {/* Fila 1: Nombre, Apellido, Ubicación Básica */}
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '1rem' }}>
                  <div className="form-group">
                    <label>Nombre <span style={{ color: 'var(--error)' }}>*</span></label>
                    <input type="text" className="input-field" name="name" value={formData.name} onChange={handleChange} placeholder="ej. Mario" required />
                  </div>

                  <div className="form-group">
                    <label>Apellido <span style={{ color: 'var(--error)' }}>*</span></label>
                    <input type="text" className="input-field" name="lastname" value={formData.lastname} onChange={handleChange} placeholder="ej. Mosca" required />
                  </div>

                  <div className="form-group">
                    <label>Ubicación Básica</label>
                    <input type="text" className="input-field" name="location_basic" value={formData.location_basic} onChange={handleChange} placeholder="ej. Austin, TX" />
                  </div>
                </div>

                {/* Fila 2: Proxy Asociado, Proxy 2 Secundario */}
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                  <div className="form-group">
                    <label>Proxy Asociado (Opcional)</label>
                    <select name="proxy_id" className="input-field" value={formData.proxy_id} onChange={handleChange}>
                      <option value="">-- Sin Proxy --</option>
                      {proxies.map((p) => (
                        <option key={p.id} value={p.id}>
                          Proxy #{p.id} ({p.ip}:{p.port})
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="form-group">
                    <label>Proxy 2 Secundario (Opcional)</label>
                    <select name="proxy2_id" className="input-field" value={formData.proxy2_id} onChange={handleChange}>
                      <option value="">-- Sin Proxy 2 --</option>
                      {proxies.map((p) => (
                        <option key={p.id} value={p.id}>
                          Proxy #{p.id} ({p.ip}:{p.port})
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                {/* Fila 3: Ubicación Asociada, Location Proxy, Location Proxy Alternativa */}
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '1rem' }}>
                  <div className="form-group">
                    <label>Ubicación Asociada (Opcional)</label>
                    <select name="location_id" className="input-field" value={formData.location_id} onChange={handleChange}>
                      <option value="">-- Sin Ubicación --</option>
                      {locations.map((loc) => (
                        <option key={loc.id} value={loc.id}>
                          {loc.location} ({loc.state}) {loc.is_shared === 1 ? '🌐' : ''}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="form-group">
                    <label>🛰️ Location Proxy (Opcional)</label>
                    <select name="location_proxy_id" className="input-field" value={formData.location_proxy_id} onChange={handleChange}>
                      <option value="">-- Sin Location Proxy --</option>
                      {locations.map((loc) => (
                        <option key={loc.id} value={loc.id}>
                          {loc.location} ({loc.state}) {loc.is_shared === 1 ? '🌐' : ''}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="form-group">
                    <label>🔄 Location Proxy Alternativa (Opcional)</label>
                    <select name="location_proxy_alt_id" className="input-field" value={formData.location_proxy_alt_id} onChange={handleChange}>
                      <option value="">-- Sin Location Proxy Alternativa --</option>
                      {locations.map((loc) => (
                        <option key={loc.id} value={loc.id}>
                          {loc.location} ({loc.state}) {loc.is_shared === 1 ? '🌐' : ''}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                {/* Banner de Sincronización de Actividades */}
                {formData.location_id && (
                  <div style={{ marginTop: '-0.25rem' }}>
                    <button
                      type="button"
                      className="btn btn-secondary"
                      style={{
                        width: '100%',
                        fontSize: '0.82rem',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        gap: '0.45rem',
                        padding: '0.45rem 0.75rem',
                        background: 'rgba(59, 130, 246, 0.12)',
                        color: '#3b82f6',
                        border: '1px solid rgba(59, 130, 246, 0.3)',
                        fontWeight: 600,
                      }}
                      onClick={handleSyncLocationActivities}
                      disabled={syncingLocationActivities}
                    >
                      <RefreshCw size={14} className={syncingLocationActivities ? 'spin' : ''} />
                      {syncingLocationActivities
                        ? 'Cargando actividades de la ubicación...'
                        : '⚡ Cargar Actividades de esta Ubicación al Perfil'}
                    </button>
                    {syncLocationSuccess && (
                      <div
                        style={{
                          marginTop: '0.5rem',
                          padding: '0.5rem 0.75rem',
                          borderRadius: '6px',
                          background: 'rgba(16, 185, 129, 0.15)',
                          color: '#10b981',
                          fontSize: '0.8rem',
                          border: '1px solid rgba(16, 185, 129, 0.3)',
                          lineHeight: 1.4,
                        }}
                      >
                        {syncLocationSuccess}
                      </div>
                    )}
                    {syncLocationError && (
                      <div
                        style={{
                          marginTop: '0.5rem',
                          padding: '0.5rem 0.75rem',
                          borderRadius: '6px',
                          background: 'rgba(239, 68, 68, 0.15)',
                          color: '#ef4444',
                          fontSize: '0.8rem',
                          border: '1px solid rgba(239, 68, 68, 0.3)',
                          lineHeight: 1.4,
                        }}
                      >
                        {syncLocationError}
                      </div>
                    )}
                  </div>
                )}

                {/* Fila 4: Etiqueta, Lote, Estado */}
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '1rem' }}>
                  <div className="form-group">
                    <label>🏷️ Etiqueta / Tag (Opcional)</label>
                    <select name="tag_id" className="input-field" value={formData.tag_id} onChange={handleChange}>
                      <option value="">-- Sin Etiqueta --</option>
                      {tags.map((t) => (
                        <option key={t.id} value={t.id}>
                          {t.name}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="form-group">
                    <label>📦 Lote de Perfiles (Opcional)</label>
                    <select name="lote_id" className="input-field" value={formData.lote_id} onChange={handleChange}>
                      <option value="">-- Sin Lote --</option>
                      {lotes.map((l) => (
                        <option key={l.id} value={l.id}>
                          {l.name} {l.proveedor ? `(${l.proveedor})` : ''} {l.is_shared === 1 ? '🌐' : ''}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="form-group">
                    <label style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', fontWeight: 600 }}>
                      <span>🚦 Estado del Perfil (Status)</span>
                    </label>
                    <select
                      name="status"
                      className="input-field"
                      value={formData.status}
                      onChange={handleChange}
                      style={{ fontWeight: 600 }}
                    >
                      <option value={1}>Nuevo</option>
                      <option value={2}>En Preparación</option>
                      <option value={3}>Listo</option>
                      <option value={4}>Trabajando</option>
                      <option value={5}>En Pausa</option>
                      <option value={6}>En Observación</option>
                    </select>
                  </div>

                  <div className="form-group">
                    <label>Warm Status</label>
                    <select
                      name="warm_status"
                      className="input-field"
                      value={formData.warm_status}
                      onChange={handleChange}
                    >
                      <option value={0}>Inactive</option>
                      <option value={2}>Prepared for warmup</option>
                      <option value={3}>Warming</option>
                      <option value={4}>Running</option>
                      <option value={5}>Paused</option>
                    </select>
                  </div>

                  <div className="form-group" style={{ marginTop: '0.25rem' }}>
                    <label style={{ display: 'inline-flex', alignItems: 'center', gap: '0.6rem', cursor: 'pointer', fontWeight: 600 }}>
                      <input
                        type="checkbox"
                        name="is_favorite"
                        checked={Boolean(formData.is_favorite)}
                        onChange={handleChange}
                        style={{ width: '1.15rem', height: '1.15rem', accentColor: '#eab308', cursor: 'pointer' }}
                      />
                      <span>⭐ Perfil Favorito (is_favorite)</span>
                    </label>
                  </div>

                  <div className="form-group" style={{ marginTop: '0.5rem', paddingTop: '0.75rem', borderTop: '1px solid var(--border)' }}>
                    <label>SO del Fingerprint (MoshiFox / Camoufox)</label>
                    <select
                      name="fp_os"
                      className="input-field"
                      value={formData.fp_os}
                      onChange={handleChange}
                    >
                      <option value="windows">Windows</option>
                      <option value="macos">macOS</option>
                      <option value="linux">Linux</option>
                    </select>
                    <div style={{ marginTop: '0.5rem', fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                      {savedFingerprint ? (
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.25rem', padding: '0.5rem 0.65rem', borderRadius: '0.45rem', background: 'rgba(16, 185, 129, 0.08)', border: '1px solid rgba(16, 185, 129, 0.25)' }}>
                          <span style={{ color: '#10b981', fontWeight: 600 }}>Fingerprint guardado en BD</span>
                          <span><strong>UA:</strong> {savedFingerprint?.navigator?.userAgent || '—'}</span>
                          <span><strong>Pantalla:</strong> {savedFingerprint?.screen?.width || '?'}×{savedFingerprint?.screen?.height || '?'}</span>
                          <button
                            type="button"
                            disabled={clearingFp}
                            onClick={async () => {
                              if (!window.confirm('¿Limpiar el fingerprint guardado? Se generará uno nuevo en el próximo arranque en MoshiFox.')) return;
                              setClearingFp(true);
                              try {
                                await api.patch(`/profiles/${profileId}/fingerprint`, { fingerprint: null });
                                setSavedFingerprint(null);
                              } catch (err) {
                                console.error(err);
                                alert('Error al limpiar fingerprint');
                              } finally {
                                setClearingFp(false);
                              }
                            }}
                            style={{ marginTop: '0.35rem', width: 'auto', alignSelf: 'flex-start', padding: '0.3rem 0.65rem', fontSize: '0.78rem', background: '#ef4444' }}
                          >
                            {clearingFp ? 'Limpiando...' : 'Limpiar Fingerprint'}
                          </button>
                        </div>
                      ) : (
                        <span>Sin fingerprint guardado (se generará automáticamente al abrir en MoshiFox).</span>
                      )}
                    </div>
                  </div>
                </div>
              </div>

              {/* COLUMNA 2: CREDENCIALES & SEGURIDAD GOOGLE */}
              <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem', padding: '1.5rem' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', borderBottom: '1px solid var(--border)', paddingBottom: '0.75rem', marginBottom: '0.25rem' }}>
                  <Key size={18} style={{ color: 'var(--primary)' }} />
                  <h3 style={{ margin: 0, fontSize: '1.05rem', fontWeight: 600 }}>Credenciales & Seguridad Google</h3>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                  <div className="form-group">
                    <label>Correo Gmail</label>
                    <input type="email" className="input-field" name="gmail" value={formData.gmail} onChange={handleChange} placeholder="cuenta@gmail.com" />
                  </div>

                  <div className="form-group">
                    <label>Teléfono (Opcional)</label>
                    <input type="text" className="input-field" name="telefono" value={formData.telefono} onChange={handleChange} placeholder="Ej: +52 55 1234 5678" />
                  </div>

                  <div className="form-group">
                    <label>Contraseña Gmail Actual</label>
                    <div style={{ position: 'relative', display: 'flex', alignItems: 'center' }}>
                      <input
                        type={showPasswords.gmail_password ? 'text' : 'password'}
                        className="input-field"
                        name="gmail_password"
                        value={formData.gmail_password}
                        onChange={handleChange}
                        placeholder="••••••••"
                        style={{ paddingRight: '2.5rem' }}
                      />
                      <button
                        type="button"
                        onClick={() => togglePasswordVisibility('gmail_password')}
                        style={{
                          position: 'absolute',
                          right: '0.75rem',
                          background: 'none',
                          border: 'none',
                          cursor: 'pointer',
                          color: 'var(--text-muted)',
                          display: 'flex',
                          alignItems: 'center',
                          padding: 0
                        }}
                        title={showPasswords.gmail_password ? 'Ocultar contraseña' : 'Ver contraseña'}
                      >
                        {showPasswords.gmail_password ? <EyeOff size={16} /> : <Eye size={16} />}
                      </button>
                    </div>
                  </div>

                  <div className="form-group">
                    <label>Contraseña Google Anterior</label>
                    <div style={{ position: 'relative', display: 'flex', alignItems: 'center' }}>
                      <input
                        type={showPasswords.gmail_password_prev ? 'text' : 'password'}
                        className="input-field"
                        name="gmail_password_prev"
                        value={formData.gmail_password_prev}
                        onChange={handleChange}
                        placeholder="Contraseña anterior..."
                        style={{ paddingRight: '2.5rem' }}
                      />
                      <button
                        type="button"
                        onClick={() => togglePasswordVisibility('gmail_password_prev')}
                        style={{
                          position: 'absolute',
                          right: '0.75rem',
                          background: 'none',
                          border: 'none',
                          cursor: 'pointer',
                          color: 'var(--text-muted)',
                          display: 'flex',
                          alignItems: 'center',
                          padding: 0
                        }}
                        title={showPasswords.gmail_password_prev ? 'Ocultar contraseña' : 'Ver contraseña'}
                      >
                        {showPasswords.gmail_password_prev ? <EyeOff size={16} /> : <Eye size={16} />}
                      </button>
                    </div>
                  </div>

                  <div className="form-group">
                    <label>Correo de Recuperación (Gmail)</label>
                    <input type="email" className="input-field" name="email_recovery" value={formData.email_recovery} onChange={handleChange} placeholder="recuperacion@gmail.com" />
                  </div>

                  <div className="form-group">
                    <label>Correo de Recuperación Anterior</label>
                    <input type="email" className="input-field" name="email_recovery_prev" value={formData.email_recovery_prev} onChange={handleChange} placeholder="recuperacion_anterior@gmail.com" />
                  </div>

                  <div className="form-group">
                    <label>Código 2FA Actual (Opcional)</label>
                    <input type="text" className="input-field" name="two_fa" value={formData.two_fa} onChange={handleChange} placeholder="Ej: JBSWY3DPEHPK3PXP" />
                  </div>

                  <div className="form-group">
                    <label>Código 2FA Anterior (Opcional)</label>
                    <input type="text" className="input-field" name="two_fa_prev" value={formData.two_fa_prev} onChange={handleChange} placeholder="Secreto OTP anterior..." />
                  </div>

                  <div className="form-group">
                    <label>Correo de Perfil Secundario</label>
                    <input type="email" className="input-field" name="profile_email" value={formData.profile_email} onChange={handleChange} placeholder="perfil@dominio.com" />
                  </div>

                  <div className="form-group">
                    <label>Contraseña Correo Perfil</label>
                    <div style={{ position: 'relative', display: 'flex', alignItems: 'center' }}>
                      <input
                        type={showPasswords.profile_email_password ? 'text' : 'password'}
                        className="input-field"
                        name="profile_email_password"
                        value={formData.profile_email_password}
                        onChange={handleChange}
                        placeholder="••••••••"
                        style={{ paddingRight: '2.5rem' }}
                      />
                      <button
                        type="button"
                        onClick={() => togglePasswordVisibility('profile_email_password')}
                        style={{
                          position: 'absolute',
                          right: '0.75rem',
                          background: 'none',
                          border: 'none',
                          cursor: 'pointer',
                          color: 'var(--text-muted)',
                          display: 'flex',
                          alignItems: 'center',
                          padding: 0
                        }}
                        title={showPasswords.profile_email_password ? 'Ocultar contraseña' : 'Ver contraseña'}
                      >
                        {showPasswords.profile_email_password ? <EyeOff size={16} /> : <Eye size={16} />}
                      </button>
                    </div>
                  </div>
                </div>

                {/* Sección Cambio de Credenciales Google */}
                <div style={{ marginTop: '0.5rem', paddingTop: '1rem', borderTop: '1px solid var(--border)' }}>
                  <h4 style={{ margin: '0 0 0.4rem 0', display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.95rem', color: 'var(--primary)' }}>
                    <ShieldCheck size={18} /> Actualización de Seguridad / Cambio de Datos en Google
                  </h4>
                  <p style={{ margin: '0 0 0.85rem 0', fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                    Datos para activar el cambio forzado de contraseña, correo de recuperación y 2FA en Google.
                  </p>

                  <div className="form-group" style={{ marginBottom: '1rem' }}>
                    <label style={{ display: 'inline-flex', alignItems: 'center', gap: '0.6rem', cursor: 'pointer', fontWeight: 600 }}>
                      <input
                        type="checkbox"
                        name="gmail_change_2fa"
                        checked={Boolean(formData.gmail_change_2fa)}
                        onChange={handleChange}
                        style={{ width: '1.15rem', height: '1.15rem', accentColor: 'var(--primary)', cursor: 'pointer' }}
                      />
                      <span>Activar cambio de 2FA en Google (gmail_change_2fa)</span>
                    </label>
                    <small style={{ display: 'block', color: 'var(--text-muted)', marginTop: '0.25rem' }}>
                      Habilita la orden para cambiar y actualizar el código de verificación en dos pasos (2FA) en la cuenta de Google.
                    </small>
                  </div>

                  <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                    <div className="form-group">
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.4rem', flexWrap: 'wrap', gap: '0.5rem' }}>
                        <label style={{ margin: 0, fontWeight: 600 }}>Nueva Contraseña de Gmail</label>
                        <button
                          type="button"
                          onClick={handleGenerateNewPassword}
                          className="btn-secondary"
                          style={{
                            padding: '0.25rem 0.65rem',
                            fontSize: '0.75rem',
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '0.35rem',
                            borderRadius: '6px',
                            cursor: 'pointer',
                            border: '1px solid var(--border-color)',
                            backgroundColor: 'var(--bg-card)'
                          }}
                          title="Generar contraseña segura aleatoria para Google"
                        >
                          <Wand2 size={13} style={{ color: 'var(--primary)' }} />
                          <span>Generar Password</span>
                        </button>
                      </div>
                      <div style={{ position: 'relative', display: 'flex', alignItems: 'center' }}>
                        <input
                          type={showPasswords.gmail_new_password ? 'text' : 'password'}
                          className="input-field"
                          name="gmail_new_password"
                          value={formData.gmail_new_password}
                          onChange={handleChange}
                          placeholder="Nueva contraseña deseada..."
                          style={{ paddingRight: '2.5rem' }}
                        />
                        <button
                          type="button"
                          onClick={() => togglePasswordVisibility('gmail_new_password')}
                          style={{
                            position: 'absolute',
                            right: '0.75rem',
                            background: 'none',
                            border: 'none',
                            cursor: 'pointer',
                            color: 'var(--text-muted)',
                            display: 'flex',
                            alignItems: 'center',
                            padding: 0
                          }}
                          title={showPasswords.gmail_new_password ? 'Ocultar contraseña' : 'Ver contraseña'}
                        >
                          {showPasswords.gmail_new_password ? <EyeOff size={16} /> : <Eye size={16} />}
                        </button>
                      </div>
                    </div>

                    <div className="form-group">
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.4rem', flexWrap: 'wrap', gap: '0.4rem' }}>
                        <label style={{ margin: 0, fontWeight: 600 }}>Nuevo Correo de Recuperación</label>
                        <div style={{ display: 'flex', gap: '0.4rem', flexWrap: 'wrap' }}>
                          {Boolean(formData.name || formData.lastname) && (
                            <button
                              type="button"
                              onClick={handleGenerateNewRecoveryEmailFromName}
                              className="btn-secondary"
                              style={{
                                padding: '0.25rem 0.6rem',
                                fontSize: '0.75rem',
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: '0.35rem',
                                borderRadius: '6px',
                                cursor: 'pointer',
                                border: '1px solid var(--border-color)',
                                backgroundColor: 'var(--bg-card)'
                              }}
                              title={`Generar usando "${formData.name || ''} ${formData.lastname || ''}" + 00..99 + ${DEFAULT_RECOVERY_DOMAIN}`}
                            >
                              <Sparkles size={12} style={{ color: 'var(--primary)' }} />
                              <span>Con Nombre Perfil</span>
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={handleGenerateNewRecoveryEmailRandom}
                            className="btn-secondary"
                            style={{
                              padding: '0.25rem 0.65rem',
                              fontSize: '0.75rem',
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: '0.35rem',
                              borderRadius: '6px',
                              cursor: 'pointer',
                              border: '1px solid var(--border-color)',
                              backgroundColor: 'var(--bg-card)'
                            }}
                            title={`Generar correo aleatorio (nombres + apellidos + 00..99 + ${DEFAULT_RECOVERY_DOMAIN})`}
                          >
                            <Sparkles size={13} style={{ color: 'var(--primary)' }} />
                            <span>Generar Correo ({DEFAULT_RECOVERY_DOMAIN})</span>
                          </button>
                        </div>
                      </div>
                      <input
                        type="email"
                        className="input-field"
                        name="gmail_new_recovery_email"
                        value={formData.gmail_new_recovery_email}
                        onChange={handleChange}
                        placeholder={`ej: juanperez42${DEFAULT_RECOVERY_DOMAIN}`}
                      />
                      <small style={{ display: 'block', color: 'var(--text-muted)', marginTop: '0.25rem', fontSize: '0.75rem' }}>
                        Formato: nombre + apellido + 00..99 + {DEFAULT_RECOVERY_DOMAIN} (nombres y dominio modificables en <code>src/profileGenerators.ts</code>)
                      </small>
                    </div>
                  </div>
                </div>
              </div>

            </div>
          )}

          {/* TAB 2: INFORMACIÓN ADICIONAL (RESTO DE CAMPOS BÁSICOS) */}
          {activeTab === 'adicional' && (
            <div className="card" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1.25rem', padding: '1.5rem' }}>
              <div className="form-group">
                <label>Username</label>
                <input type="text" className="input-field" name="username" value={formData.username} onChange={handleChange} placeholder="ej. mariomosca" />
              </div>

              <div className="form-group">
                <label>Website</label>
                <input type="text" className="input-field" name="website" value={formData.website} onChange={handleChange} placeholder="https://mariomosca.com" />
              </div>

              <div className="form-group">
                <label>Pronouns (Pronombres)</label>
                <select name="pronouns" className="input-field" value={formData.pronouns} onChange={handleChange}>
                  <option value="Don't specify">Don't specify</option>
                  <option value="they/them">they/them</option>
                  <option value="she/her">she/her</option>
                  <option value="he/him">he/him</option>
                </select>
              </div>

              <div className="form-group">
                <label>Company (Empresa Básica)</label>
                <input type="text" className="input-field" name="company_basic" value={formData.company_basic} onChange={handleChange} placeholder="ej. Coca Cola" />
              </div>

              <div className="form-group" style={{ gridColumn: 'span 2' }}>
                <label>Profile Credential (Incluye Ubicación)</label>
                <input type="text" className="input-field" name="profile_credential" value={formData.profile_credential} onChange={handleChange} placeholder="ej. Full Stack Programmer at Coca Cola" />
              </div>

              <div className="form-group" style={{ gridColumn: 'span 2' }}>
                <label>Topic About You (Temas / Intereses)</label>
                <input type="text" className="input-field" name="topic_about_you" value={formData.topic_about_you} onChange={handleChange} placeholder="ej. Live Music, Street Tacos, Hiking, Paddleboarding" />
              </div>

              <div className="form-group" style={{ gridColumn: 'span 2' }}>
                <label>Social Accounts (JSON Format)</label>
                <textarea name="social_accounts" rows={2} className="input-field" value={formData.social_accounts} onChange={handleChange} placeholder='{"x.com":"", "facebook.com":""}' />
              </div>

              <div className="form-group" style={{ gridColumn: 'span 2' }}>
                <label>Description HTML (Biografía en HTML)</label>
                <textarea name="description_html" rows={3} className="input-field" value={formData.description_html} onChange={handleChange} placeholder='Mario Mosca is a young Latino professional...' />
              </div>

              <div className="form-group">
                <label>Género</label>
                <select name="gender" className="input-field" value={formData.gender} onChange={handleChange}>
                  <option value="M">Masculino (M)</option>
                  <option value="F">Femenino (F)</option>
                  <option value="O">Otro (O)</option>
                </select>
              </div>

              <div className="form-group">
                <label>País ISO (3 letras)</label>
                <input type="text" className="input-field" name="pais_iso" maxLength={3} value={formData.pais_iso} onChange={handleChange} placeholder="ARG, MEX, ESP..." />
              </div>

              <div className="form-group" style={{ gridColumn: 'span 2' }}>
                <label>Fecha de Nacimiento</label>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '1rem' }}>
                  <div>
                    <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)', display: 'block', marginBottom: '0.2rem' }}>Día</span>
                    <input type="number" className="input-field" name="day_nac" min={1} max={31} value={formData.day_nac} onChange={handleChange} />
                  </div>
                  <div>
                    <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)', display: 'block', marginBottom: '0.2rem' }}>Mes</span>
                    <input type="number" className="input-field" name="mes_nac" min={1} max={12} value={formData.mes_nac} onChange={handleChange} />
                  </div>
                  <div>
                    <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)', display: 'block', marginBottom: '0.2rem' }}>Año</span>
                    <input type="number" className="input-field" name="year_nac" min={1900} max={2030} value={formData.year_nac} onChange={handleChange} />
                  </div>
                </div>
              </div>

              <div className="form-group">
                <label>Zona Horaria</label>
                <input type="text" className="input-field" name="time_zone" value={formData.time_zone} onChange={handleChange} />
              </div>

              <div className="form-group">
                <label>Biografía (Bio Simple)</label>
                <textarea name="bio" rows={2} className="input-field" value={formData.bio} onChange={handleChange} placeholder="Acerca de este perfil..." />
              </div>
            </div>
          )}

          {/* TAB 3: EMPLEO */}
          {activeTab === 'empleo' && (
            <div className="card" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1.25rem' }}>
              <div className="form-group">
                <label>Position (Puesto / Cargo)</label>
                <input
                  type="text"
                  className="input-field"
                  placeholder="ej. Full Stack Programmer"
                  value={empleo.position}
                  onChange={(e) => setEmpleo({ ...empleo, position: e.target.value })}
                />
              </div>

              <div className="form-group">
                <label>Company / Organization (Empresa / Organización)</label>
                <input
                  type="text"
                  className="input-field"
                  placeholder="ej. Coca Cola"
                  value={empleo.company}
                  onChange={(e) => setEmpleo({ ...empleo, company: e.target.value })}
                />
              </div>

              <div className="form-group">
                <label>Start Year (Año de Inicio)</label>
                <input
                  type="text"
                  className="input-field"
                  placeholder="ej. 2018"
                  value={empleo.start_year}
                  onChange={(e) => setEmpleo({ ...empleo, start_year: e.target.value })}
                />
              </div>

              <div className="form-group">
                <label>End Year (Año de Fin)</label>
                <input
                  type="text"
                  className="input-field"
                  placeholder="ej. 2023 o Present"
                  value={empleo.end_year}
                  onChange={(e) => setEmpleo({ ...empleo, end_year: e.target.value })}
                  disabled={empleo.currently_work_here}
                />
              </div>

              <div className="form-group" style={{ gridColumn: 'span 2', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <input
                  type="checkbox"
                  id="currently_work_here"
                  checked={empleo.currently_work_here}
                  onChange={(e) => setEmpleo({ ...empleo, currently_work_here: e.target.checked })}
                />
                <label htmlFor="currently_work_here" style={{ margin: 0, cursor: 'pointer' }}>I currently work here (Trabajo aquí actualmente)</label>
              </div>
            </div>
          )}

          {/* TAB 4: EDUCACIÓN */}
          {activeTab === 'educacion' && (
            <div className="card" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1.25rem' }}>
              <div className="form-group" style={{ gridColumn: 'span 2' }}>
                <label>School / University (Escuela o Universidad)</label>
                <input
                  type="text"
                  className="input-field"
                  placeholder="ej. Universidad Nacional Autónoma de México"
                  value={educacion.school}
                  onChange={(e) => setEducacion({ ...educacion, school: e.target.value })}
                />
              </div>

              <div className="form-group">
                <label>Primary Major (Carrera Principal / Especialidad)</label>
                <input
                  type="text"
                  className="input-field"
                  placeholder="ej. Computer Science"
                  value={educacion.primary_major}
                  onChange={(e) => setEducacion({ ...educacion, primary_major: e.target.value })}
                />
              </div>

              <div className="form-group">
                <label>Secondary Major (Carrera Secundaria)</label>
                <input
                  type="text"
                  className="input-field"
                  placeholder="ej. Mathematics"
                  value={educacion.secondary_major}
                  onChange={(e) => setEducacion({ ...educacion, secondary_major: e.target.value })}
                />
              </div>

              <div className="form-group">
                <label>Degree Type (Tipo de Grado / Titulación)</label>
                <input
                  type="text"
                  className="input-field"
                  placeholder="ej. Bachelor of Science"
                  value={educacion.degree_type}
                  onChange={(e) => setEducacion({ ...educacion, degree_type: e.target.value })}
                />
              </div>

              <div className="form-group">
                <label>Graduation Year (Año de Graduación)</label>
                <input
                  type="text"
                  className="input-field"
                  placeholder="ej. 2021"
                  value={educacion.graduation_year}
                  onChange={(e) => setEducacion({ ...educacion, graduation_year: e.target.value })}
                />
              </div>
            </div>
          )}

          {/* TAB 5: UBICACIÓN */}
          {activeTab === 'ubicacion' && (
            <div className="card" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1.25rem' }}>
              <div className="form-group" style={{ gridColumn: 'span 2' }}>
                <label>Location (Ciudad, Estado, País)</label>
                <input
                  type="text"
                  className="input-field"
                  placeholder="ej. Austin, TX"
                  value={ubicacion.location}
                  onChange={(e) => setUbicacion({ ...ubicacion, location: e.target.value })}
                />
              </div>

              <div className="form-group">
                <label>Start Year (Año de Inicio de Residencia)</label>
                <input
                  type="text"
                  className="input-field"
                  placeholder="ej. 2015"
                  value={ubicacion.start_year}
                  onChange={(e) => setUbicacion({ ...ubicacion, start_year: e.target.value })}
                />
              </div>

              <div className="form-group">
                <label>End Year (Año de Fin de Residencia)</label>
                <input
                  type="text"
                  className="input-field"
                  placeholder="ej. 2022 o Present"
                  value={ubicacion.end_year}
                  onChange={(e) => setUbicacion({ ...ubicacion, end_year: e.target.value })}
                  disabled={ubicacion.currently_live_here}
                />
              </div>

              <div className="form-group" style={{ gridColumn: 'span 2', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <input
                  type="checkbox"
                  id="currently_live_here"
                  checked={ubicacion.currently_live_here}
                  onChange={(e) => setUbicacion({ ...ubicacion, currently_live_here: e.target.checked })}
                />
                <label htmlFor="currently_live_here" style={{ margin: 0, cursor: 'pointer' }}>I currently live here (Vivo aquí actualmente)</label>
              </div>
            </div>
          )}

          {/* BOTONES DE ACCIÓN */}
          <div style={{ marginTop: '1.5rem', display: 'flex', gap: '1rem', justifyContent: 'flex-end' }}>
            <Link to="/profiles" className="btn btn-secondary">
              Cancelar
            </Link>
            <button type="submit" className="btn btn-primary" disabled={saving} style={{ display: 'inline-flex', alignItems: 'center', gap: '0.5rem' }}>
              <Save size={18} /> {saving ? 'Guardando...' : 'Guardar Cambios'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default EditProfile;
