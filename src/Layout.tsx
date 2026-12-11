import React, { useState, useEffect } from 'react';
import { NavLink, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from './AuthContext';
import { useLanguage } from './LanguageContext';
import { Home, UserCheck, Server, User, LogOut, Bot, Globe, Users, Menu, X, Link as LinkIcon, PlayCircle, Languages, MapPin, Archive, Tag, Layers, Calendar, CalendarDays, Skull, LayoutGrid, Boxes, Star, Eye, ChevronDown, BookOpen, ShoppingBag, BarChart3, TableProperties } from 'lucide-react';

const Layout: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { logout, isAdmin } = useAuth();
  const { language, setLanguage, t } = useLanguage();
  const navigate = useNavigate();
  const location = useLocation();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const catalogRoutes = ['/tags', '/lotes', '/locations', '/linked-profiles', '/automations'];
  const isCatalogActive = catalogRoutes.some(route => location.pathname.startsWith(route));
  const [catalogsOpen, setCatalogsOpen] = useState(isCatalogActive);

  useEffect(() => {
    if (isCatalogActive) {
      setCatalogsOpen(true);
    }
  }, [isCatalogActive]);

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const closeSidebar = () => setSidebarOpen(false);

  return (
    <div className="layout">
      {/* Mobile menu button */}
      <button
        className="mobile-menu-btn"
        onClick={() => setSidebarOpen(!sidebarOpen)}
        aria-label="Toggle menu"
      >
        {sidebarOpen ? <X size={22} /> : <Menu size={22} />}
      </button>

      {/* Sidebar overlay for mobile */}
      <div
        className={`sidebar-overlay ${sidebarOpen ? 'open' : ''}`}
        onClick={closeSidebar}
      />

      <aside className={`sidebar ${sidebarOpen ? 'open' : ''}`}>
        <div className="sidebar-logo" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.75rem' }}>
          <Bot size={24} style={{ color: 'var(--primary)' }} />
          <span>MoshiAdmin</span>
        </div>

        {/* Language Switcher */}
        <div style={{ padding: '0 1rem 1rem 1rem', display: 'flex', gap: '0.5rem', justifyContent: 'center' }}>
          <button
            type="button"
            onClick={() => setLanguage('es')}
            style={{
              flex: 1,
              padding: '0.35rem 0.5rem',
              borderRadius: '0.375rem',
              border: '1px solid rgba(255, 255, 255, 0.12)',
              background: language === 'es' ? 'var(--primary)' : 'transparent',
              color: language === 'es' ? 'white' : '#94a3af',
              fontSize: '0.75rem',
              fontWeight: 600,
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '0.25rem',
            }}
          >
            <Languages size={14} /> ES
          </button>
          <button
            type="button"
            onClick={() => setLanguage('en')}
            style={{
              flex: 1,
              padding: '0.35rem 0.5rem',
              borderRadius: '0.375rem',
              border: '1px solid rgba(255, 255, 255, 0.12)',
              background: language === 'en' ? 'var(--primary)' : 'transparent',
              color: language === 'en' ? 'white' : '#94a3af',
              fontSize: '0.75rem',
              fontWeight: 600,
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '0.25rem',
            }}
          >
            <Languages size={14} /> EN
          </button>
        </div>

        <nav className="sidebar-nav">
          <NavLink to="/dashboard" className={({ isActive }) => `sidebar-link ${isActive ? 'active' : ''}`} onClick={closeSidebar} end>
            <Home size={18} /> {t('nav_dashboard')}
          </NavLink>
          <NavLink to="/profiles" className={({ isActive }) => `sidebar-link ${isActive ? 'active' : ''}`} onClick={closeSidebar} end>
            <UserCheck size={18} /> {t('nav_profiles')}
          </NavLink>
          <NavLink to="/profiles/board" className={({ isActive }) => `sidebar-link ${isActive ? 'active' : ''}`} onClick={closeSidebar}>
            <LayoutGrid size={18} /> {t('nav_profiles_board') || 'Tablero Perfiles'}
          </NavLink>
          <NavLink to="/profiles/panel" className={({ isActive }) => `sidebar-link ${isActive ? 'active' : ''}`} onClick={closeSidebar}>
            <TableProperties size={18} /> Panel de Perfiles
          </NavLink>
          <NavLink to="/profiles/observation" className={({ isActive }) => `sidebar-link ${isActive ? 'active' : ''}`} onClick={closeSidebar}>
            <Eye size={18} style={{ color: '#f97316' }} /> {t('nav_observation_profiles') || 'Perfiles en Observación'}
          </NavLink>
          <NavLink to="/profiles/archived" className={({ isActive }) => `sidebar-link ${isActive ? 'active' : ''}`} onClick={closeSidebar}>
            <Archive size={18} /> {t('nav_archived_profiles')}
          </NavLink>
          <NavLink to="/profiles/zombie" className={({ isActive }) => `sidebar-link ${isActive ? 'active' : ''}`} onClick={closeSidebar}>
            <Skull size={18} style={{ color: '#ec4899' }} /> {t('nav_zombie_profiles')}
          </NavLink>
          <NavLink to="/proxies" className={({ isActive }) => `sidebar-link ${isActive ? 'active' : ''}`} onClick={closeSidebar}>
            <Server size={18} /> {t('nav_proxies')}
          </NavLink>
          <NavLink to="/schedules" className={({ isActive }) => `sidebar-link ${isActive ? 'active' : ''}`} onClick={closeSidebar}>
            <Calendar size={18} /> {t('nav_schedules') || 'Agenda'}
          </NavLink>
          <NavLink to="/bulk-operations" className={({ isActive }) => `sidebar-link ${isActive ? 'active' : ''}`} onClick={closeSidebar}>
            <Layers size={18} /> {t('nav_bulk_operations')}
          </NavLink>
          <NavLink to="/gmaps-reviews" className={({ isActive }) => `sidebar-link ${isActive ? 'active' : ''}`} onClick={closeSidebar}>
            <Star size={18} /> {t('nav_gmaps_reviews') || 'Reseñas Globales'}
          </NavLink>
          <NavLink to="/gmaps-reviews-report" className={({ isActive }) => `sidebar-link ${isActive ? 'active' : ''}`} onClick={closeSidebar}>
            <BarChart3 size={18} /> Reporte de Reseñas
          </NavLink>
          <NavLink to="/customers" className={({ isActive }) => `sidebar-link ${isActive ? 'active' : ''}`} onClick={closeSidebar}>
            <Users size={18} /> Clientes
          </NavLink>
          <NavLink to="/orders" className={({ isActive }) => `sidebar-link ${isActive ? 'active' : ''}`} onClick={closeSidebar}>
            <ShoppingBag size={18} /> Órdenes
          </NavLink>
          <NavLink to="/orders-calendar" className={({ isActive }) => `sidebar-link ${isActive ? 'active' : ''}`} onClick={closeSidebar}>
            <CalendarDays size={18} /> Calendario
          </NavLink>

          {/* Catálogos Accordion Submenu */}
          <div className="sidebar-group">
            <button
              type="button"
              className={`sidebar-link sidebar-dropdown-btn ${isCatalogActive ? 'active-parent' : ''}`}
              onClick={() => setCatalogsOpen(!catalogsOpen)}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                <BookOpen size={18} style={{ color: isCatalogActive ? 'var(--primary)' : undefined }} />
                <span>{t('nav_catalogs') || 'Catálogos'}</span>
              </div>
              <ChevronDown
                size={16}
                style={{
                  transition: 'transform 0.2s ease',
                  transform: catalogsOpen ? 'rotate(180deg)' : 'rotate(0deg)',
                  color: isCatalogActive ? 'var(--primary)' : '#94a3af',
                }}
              />
            </button>
            {catalogsOpen && (
              <div className="sidebar-submenu">
                <NavLink to="/tags" className={({ isActive }) => `sidebar-link sidebar-sublink ${isActive ? 'active' : ''}`} onClick={closeSidebar}>
                  <Tag size={16} /> {t('nav_tags')}
                </NavLink>
                <NavLink to="/lotes" className={({ isActive }) => `sidebar-link sidebar-sublink ${isActive ? 'active' : ''}`} onClick={closeSidebar}>
                  <Boxes size={16} /> {t('nav_lotes') || 'Lotes'}
                </NavLink>
                <NavLink to="/locations" className={({ isActive }) => `sidebar-link sidebar-sublink ${isActive ? 'active' : ''}`} onClick={closeSidebar}>
                  <MapPin size={16} /> {t('nav_locations') || 'Ubicaciones'}
                </NavLink>
                <NavLink to="/linked-profiles" className={({ isActive }) => `sidebar-link sidebar-sublink ${isActive ? 'active' : ''}`} onClick={closeSidebar}>
                  <LinkIcon size={16} /> {t('nav_linked')}
                </NavLink>
                <NavLink to="/automations" className={({ isActive }) => `sidebar-link sidebar-sublink ${isActive ? 'active' : ''}`} onClick={closeSidebar}>
                  <PlayCircle size={16} /> {t('nav_automations')}
                </NavLink>
              </div>
            )}
          </div>
          {isAdmin && (
            <NavLink to="/websites" className={({ isActive }) => `sidebar-link ${isActive ? 'active' : ''}`} onClick={closeSidebar}>
              <Globe size={18} /> {t('nav_websites')}
            </NavLink>
          )}
          <NavLink to="/profile" className={({ isActive }) => `sidebar-link ${isActive ? 'active' : ''}`} onClick={closeSidebar}>
            <User size={18} /> {t('tab_basic').replace(' *', '')}
          </NavLink>

          {isAdmin && (
            <NavLink to="/users" className={({ isActive }) => `sidebar-link ${isActive ? 'active' : ''}`} onClick={closeSidebar}>
              <Users size={18} /> Usuarios
            </NavLink>
          )}
        </nav>
        <button className="sidebar-link logout-btn" onClick={handleLogout} style={{ border: 'none', background: 'transparent', cursor: 'pointer', width: '100%', textAlign: 'left', color: 'var(--error)' }}>
          <LogOut size={18} /> {t('logout')}
        </button>
      </aside>

      <main className="main-content">
        {children}
      </main>
    </div>
  );
};

export default Layout;
