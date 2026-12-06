import React, { useState, useEffect, useMemo } from 'react';
import { api } from './api';
import { Link } from 'react-router-dom';
import {
  Calendar as CalendarIcon,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  MapPin,
  User,
  Building2,
  ExternalLink,
  List,
} from 'lucide-react';

interface ActiveOrderOption {
  id: number;
  status: number;
  total_reviews: number;
  customer?: { id: number; name: string } | null;
}

interface CalendarReviewItem {
  id: number;
  order_id: number;
  listing_id?: number | null;
  review: string;
  review_url?: string | null;
  gmaps_url?: string | null;
  client?: string | null;
  status: number;
  applied_at: string;
  notes?: string | null;
  order?: {
    id: number;
    status: number;
    customer?: { id: number; name: string } | null;
  } | null;
  listing?: {
    id: number;
    business_name: string;
    gmaps_url?: string | null;
    frequency: number;
  } | null;
  location?: { id: number; state: string; location: string } | null;
  profile?: { id: number; name: string; lastname: string; gmail?: string | null } | null;
}

const WEEKDAYS = ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'];

const MONTHS_ES = [
  'Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio',
  'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre',
];

function toIsoDate(year: number, monthIndex: number, day: number): string {
  const m = String(monthIndex + 1).padStart(2, '0');
  const d = String(day).padStart(2, '0');
  return `${year}-${m}-${d}`;
}

function getTodayIso(): string {
  const now = new Date();
  return toIsoDate(now.getFullYear(), now.getMonth(), now.getDate());
}

function shiftIsoDate(iso: string, deltaDays: number): string {
  const [y, m, d] = iso.split('-').map((n) => parseInt(n, 10));
  const dt = new Date(Date.UTC(y, m - 1, d + deltaDays));
  return dt.toISOString().slice(0, 10);
}

function formatDayLabel(iso: string): string {
  const [y, m, d] = iso.split('-').map((n) => parseInt(n, 10));
  const dt = new Date(y, m - 1, d);
  return dt.toLocaleDateString('es-MX', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });
}

const OrdersCalendar: React.FC = () => {
  const todayIso = useMemo(() => getTodayIso(), []);
  const [viewMode, setViewMode] = useState<'calendar' | 'day'>('calendar');
  const [selectedOrderId, setSelectedOrderId] = useState<string>('all');
  const [selectedDate, setSelectedDate] = useState<string>(todayIso);

  const [currentYear, setCurrentYear] = useState<number>(() => new Date().getFullYear());
  const [currentMonth, setCurrentMonth] = useState<number>(() => new Date().getMonth());

  const [activeOrders, setActiveOrders] = useState<ActiveOrderOption[]>([]);
  const [items, setItems] = useState<CalendarReviewItem[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchCalendarData = async (orderFilter: string) => {
    setLoading(true);
    try {
      const qs = orderFilter && orderFilter !== 'all' ? `?order_id=${orderFilter}` : '';
      const res = await api.get(`/orders/calendar${qs}`);
      setActiveOrders(res.data?.activeOrders || []);
      setItems(res.data?.items || []);
    } catch (err) {
      console.error('Error fetching calendar reviews:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCalendarData(selectedOrderId);
  }, [selectedOrderId]);

  const itemsByDate = useMemo(() => {
    const map: Record<string, CalendarReviewItem[]> = {};
    for (const item of items) {
      const key = (item.applied_at || '').trim();
      if (!key) continue;
      if (!map[key]) map[key] = [];
      map[key].push(item);
    }
    return map;
  }, [items]);

  const calendarCells = useMemo(() => {
    const firstDay = new Date(currentYear, currentMonth, 1);
    const daysInMonth = new Date(currentYear, currentMonth + 1, 0).getDate();
    // Convert JS Sunday=0..Saturday=6 to Monday=0..Sunday=6
    const startOffset = (firstDay.getDay() + 6) % 7;

    const cells: Array<{ iso: string | null; day: number | null }> = [];
    for (let i = 0; i < startOffset; i++) {
      cells.push({ iso: null, day: null });
    }
    for (let d = 1; d <= daysInMonth; d++) {
      cells.push({ iso: toIsoDate(currentYear, currentMonth, d), day: d });
    }
    while (cells.length % 7 !== 0) {
      cells.push({ iso: null, day: null });
    }
    return cells;
  }, [currentYear, currentMonth]);

  const goPrevMonth = () => {
    if (currentMonth === 0) {
      setCurrentMonth(11);
      setCurrentYear((y) => y - 1);
    } else {
      setCurrentMonth((m) => m - 1);
    }
  };

  const goNextMonth = () => {
    if (currentMonth === 11) {
      setCurrentMonth(0);
      setCurrentYear((y) => y + 1);
    } else {
      setCurrentMonth((m) => m + 1);
    }
  };

  const goToday = () => {
    const now = new Date();
    setCurrentYear(now.getFullYear());
    setCurrentMonth(now.getMonth());
    setSelectedDate(todayIso);
  };

  const openDayView = (iso: string) => {
    setSelectedDate(iso);
    const [y, m] = iso.split('-').map((n) => parseInt(n, 10));
    setCurrentYear(y);
    setCurrentMonth(m - 1);
    setViewMode('day');
  };

  const selectedDayItems = itemsByDate[selectedDate] || [];

  return (
    <div className="dashboard">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem', marginBottom: '1.5rem' }}>
        <div>
          <h1 style={{ margin: 0, display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
            <CalendarDays size={26} color="var(--primary)" />
            Calendario de Reseñas
          </h1>
          <p style={{ margin: '0.3rem 0 0 0', color: 'var(--text-muted)', fontSize: '0.9rem' }}>
            Reseñas pendientes asignadas por día (órdenes activas)
          </p>
        </div>

        <div style={{ display: 'flex', gap: '0.75rem', alignItems: 'center', flexWrap: 'wrap' }}>
          <select
            value={selectedOrderId}
            onChange={(e) => setSelectedOrderId(e.target.value)}
            style={{
              padding: '0.55rem 0.85rem',
              borderRadius: '0.5rem',
              border: '1px solid var(--border-color, rgba(255,255,255,0.15))',
              background: 'var(--bg-input, rgba(255,255,255,0.05))',
              color: 'inherit',
              minWidth: '230px',
            }}
          >
            <option value="all">Todas las órdenes (solo activas)</option>
            {activeOrders.map((ord) => (
              <option key={ord.id} value={String(ord.id)}>
                Orden #{ord.id} — {ord.customer?.name || 'Cliente'}
              </option>
            ))}
          </select>

          <div style={{ display: 'flex', borderRadius: '0.5rem', overflow: 'hidden', border: '1px solid var(--border-color, rgba(255,255,255,0.15))' }}>
            <button
              type="button"
              onClick={() => setViewMode('calendar')}
              style={{
                width: 'auto',
                margin: 0,
                borderRadius: 0,
                padding: '0.5rem 0.9rem',
                display: 'flex',
                alignItems: 'center',
                gap: '0.4rem',
                background: viewMode === 'calendar' ? 'var(--primary)' : 'transparent',
                color: viewMode === 'calendar' ? '#fff' : 'inherit',
              }}
            >
              <CalendarIcon size={16} /> Calendario
            </button>
            <button
              type="button"
              onClick={() => setViewMode('day')}
              style={{
                width: 'auto',
                margin: 0,
                borderRadius: 0,
                padding: '0.5rem 0.9rem',
                display: 'flex',
                alignItems: 'center',
                gap: '0.4rem',
                background: viewMode === 'day' ? 'var(--primary)' : 'transparent',
                color: viewMode === 'day' ? '#fff' : 'inherit',
              }}
            >
              <List size={16} /> Día
            </button>
          </div>
        </div>
      </div>

      {/* Navigation bar */}
      <div className="item-card" style={{ marginBottom: '1.25rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.75rem' }}>
        {viewMode === 'calendar' ? (
          <>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <button type="button" className="edit-btn" onClick={goPrevMonth} style={{ width: 'auto', margin: 0, padding: '0.45rem 0.65rem' }}>
                <ChevronLeft size={18} />
              </button>
              <h2 style={{ margin: '0 0.5rem', fontSize: '1.2rem', minWidth: '170px', textAlign: 'center' }}>
                {MONTHS_ES[currentMonth]} {currentYear}
              </h2>
              <button type="button" className="edit-btn" onClick={goNextMonth} style={{ width: 'auto', margin: 0, padding: '0.45rem 0.65rem' }}>
                <ChevronRight size={18} />
              </button>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
              <span style={{ fontSize: '0.88rem', color: 'var(--text-muted)' }}>
                Total pendientes con fecha: <strong>{items.length}</strong>
              </span>
              <button type="button" className="edit-btn" onClick={goToday} style={{ width: 'auto', margin: 0 }}>
                Hoy
              </button>
            </div>
          </>
        ) : (
          <>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
              <button
                type="button"
                className="edit-btn"
                onClick={() => openDayView(shiftIsoDate(selectedDate, -1))}
                style={{ width: 'auto', margin: 0, padding: '0.45rem 0.65rem' }}
              >
                <ChevronLeft size={18} />
              </button>
              <h2 style={{ margin: '0 0.5rem', fontSize: '1.1rem', textTransform: 'capitalize' }}>
                {formatDayLabel(selectedDate)}
              </h2>
              <button
                type="button"
                className="edit-btn"
                onClick={() => openDayView(shiftIsoDate(selectedDate, 1))}
                style={{ width: 'auto', margin: 0, padding: '0.45rem 0.65rem' }}
              >
                <ChevronRight size={18} />
              </button>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', flexWrap: 'wrap' }}>
              <input
                type="date"
                value={selectedDate}
                onChange={(e) => e.target.value && openDayView(e.target.value)}
                style={{ width: 'auto', margin: 0 }}
              />
              <button type="button" className="edit-btn" onClick={() => openDayView(todayIso)} style={{ width: 'auto', margin: 0 }}>
                Hoy
              </button>
            </div>
          </>
        )}
      </div>

      {loading ? (
        <div style={{ padding: '3rem', textAlign: 'center', color: 'var(--text-muted)' }}>Cargando...</div>
      ) : viewMode === 'calendar' ? (
        <div className="item-card" style={{ padding: '1rem', overflowX: 'auto' }}>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, minmax(120px, 1fr))', gap: '0.5rem', marginBottom: '0.5rem' }}>
            {WEEKDAYS.map((wd) => (
              <div key={wd} style={{ textAlign: 'center', fontWeight: 600, fontSize: '0.82rem', color: 'var(--text-muted)', padding: '0.35rem 0' }}>
                {wd}
              </div>
            ))}
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, minmax(120px, 1fr))', gap: '0.5rem' }}>
            {calendarCells.map((cell, idx) => {
              if (!cell.iso || !cell.day) {
                return (
                  <div
                    key={`empty-${idx}`}
                    style={{
                      minHeight: '110px',
                      borderRadius: '0.5rem',
                      background: 'rgba(255,255,255,0.015)',
                      border: '1px dashed rgba(255,255,255,0.05)',
                    }}
                  />
                );
              }

              const dayItems = itemsByDate[cell.iso] || [];
              const isToday = cell.iso === todayIso;
              const isSelected = cell.iso === selectedDate;

              return (
                <div
                  key={cell.iso}
                  onClick={() => openDayView(cell.iso!)}
                  style={{
                    minHeight: '110px',
                    borderRadius: '0.5rem',
                    padding: '0.5rem',
                    cursor: 'pointer',
                    background: isSelected
                      ? 'rgba(249, 115, 22, 0.08)'
                      : 'rgba(255,255,255,0.025)',
                    border: isToday
                      ? '1px solid var(--primary)'
                      : '1px solid rgba(255,255,255,0.08)',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '0.3rem',
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <span
                      style={{
                        fontWeight: 700,
                        fontSize: '0.85rem',
                        color: isToday ? 'var(--primary)' : 'inherit',
                      }}
                    >
                      {cell.day}
                    </span>
                    {dayItems.length > 0 && (
                      <span
                        className="badge"
                        style={{
                          fontSize: '0.72rem',
                          padding: '0.1rem 0.45rem',
                          borderRadius: '9999px',
                          background: 'rgba(245, 158, 11, 0.18)',
                          color: '#f59e0b',
                          border: '1px solid rgba(245, 158, 11, 0.35)',
                        }}
                      >
                        {dayItems.length}
                      </span>
                    )}
                  </div>

                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.25rem' }}>
                    {dayItems.slice(0, 3).map((item) => (
                      <div
                        key={item.id}
                        title={item.review}
                        style={{
                          fontSize: '0.74rem',
                          padding: '0.2rem 0.4rem',
                          borderRadius: '0.3rem',
                          background: 'rgba(59, 130, 246, 0.14)',
                          borderLeft: '2px solid #3b82f6',
                          whiteSpace: 'nowrap',
                          overflow: 'hidden',
                          textOverflow: 'ellipsis',
                        }}
                      >
                        {item.listing?.business_name || item.client || `Reseña #${item.id}`}
                      </div>
                    ))}
                    {dayItems.length > 3 && (
                      <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', paddingLeft: '0.2rem' }}>
                        +{dayItems.length - 3} más
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      ) : selectedDayItems.length === 0 ? (
        <div className="item-card" style={{ textAlign: 'center', padding: '3rem', color: 'var(--text-muted)' }}>
          No hay reseñas pendientes programadas para este día.
        </div>
      ) : (
        <div className="list-container">
          {selectedDayItems.map((item) => {
            const gmapsUrl = item.listing?.gmaps_url || item.gmaps_url;
            return (
              <div key={item.id} className="item-card">
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '0.5rem', flexWrap: 'wrap', marginBottom: '0.5rem' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
                      <Building2 size={17} color="var(--primary)" />
                      <strong>{item.listing?.business_name || item.client || 'Ficha sin nombre'}</strong>
                      <span style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>
                        (Reseña #{item.id})
                      </span>
                    </div>
                    <span
                      className="badge"
                      style={{
                        background: 'rgba(245, 158, 11, 0.15)',
                        color: '#f59e0b',
                        border: '1px solid rgba(245, 158, 11, 0.4)',
                        borderRadius: '9999px',
                      }}
                    >
                      Pendiente
                    </span>
                  </div>

                  {item.order?.customer && (
                    <p style={{ margin: '0.3rem 0', fontSize: '0.85rem', color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
                      <User size={13} />
                      <span>
                        Cliente: <strong>{item.order.customer.name}</strong> ·{' '}
                        <Link to={`/orders/${item.order_id}`} style={{ color: 'var(--primary)' }}>
                          Orden #{item.order_id}
                        </Link>
                        {item.listing_id ? (
                          <>
                            {' · '}
                            <Link to={`/orders/${item.order_id}/listings/${item.listing_id}`} style={{ color: 'var(--primary)' }}>
                              Ver Ficha
                            </Link>
                          </>
                        ) : null}
                      </span>
                    </p>
                  )}

                  <p style={{ margin: '0.5rem 0', fontSize: '0.95rem', whiteSpace: 'pre-wrap' }}>
                    {item.review}
                  </p>

                  <div style={{ display: 'flex', gap: '0.85rem', flexWrap: 'wrap', alignItems: 'center', marginTop: '0.45rem', fontSize: '0.83rem', color: 'var(--text-muted)' }}>
                    {item.location && (
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.25rem' }}>
                        <MapPin size={13} /> {item.location.location} ({item.location.state})
                      </span>
                    )}
                    {item.profile && (
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.25rem' }}>
                        <User size={13} /> #{item.profile.id} - {item.profile.name} {item.profile.lastname}
                      </span>
                    )}
                    {gmapsUrl && (
                      <a href={gmapsUrl} target="_blank" rel="noreferrer" style={{ color: 'var(--primary)', display: 'inline-flex', alignItems: 'center', gap: '0.25rem' }}>
                        Google Maps <ExternalLink size={12} />
                      </a>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default OrdersCalendar;
