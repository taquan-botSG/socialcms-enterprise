import React, { useState, useEffect, useCallback } from 'react';
import { scheduledApi } from '../../services/api';
import { getPlatform } from '../../utils/platforms';
import toast from 'react-hot-toast';
import './CalendarTool.css';

const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const MONTHS = ['January','February','March','April','May','June','July','August','September','October','November','December'];

function getDaysInMonth(year, month) {
  return new Date(year, month + 1, 0).getDate();
}

function getFirstDayOfMonth(year, month) {
  return new Date(year, month, 1).getDay();
}

export default function CalendarTool({ platform }) {
  const [today] = useState(new Date());
  const [viewDate, setViewDate] = useState(new Date());
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(false);
  const [selectedDay, setSelectedDay] = useState(null);
  const [showModal, setShowModal] = useState(false);
  const [newEvent, setNewEvent] = useState({ title: '', content: '', platforms: [platform], scheduled_at: '' });

  const year = viewDate.getFullYear();
  const month = viewDate.getMonth();

  const loadEvents = useCallback(async () => {
    setLoading(true);
    try {
      const start = new Date(year, month, 1).toISOString();
      const end = new Date(year, month + 1, 0, 23, 59, 59).toISOString();
      const { data } = await scheduledApi.calendar({ start, end });
      setEvents(data.events || []);
    } catch {
      // silent fail
    } finally {
      setLoading(false);
    }
  }, [year, month]);

  useEffect(() => { loadEvents(); }, [loadEvents]);

  const prevMonth = () => setViewDate(new Date(year, month - 1, 1));
  const nextMonth = () => setViewDate(new Date(year, month + 1, 1));

  const getEventsForDay = (day) => {
    return events.filter((e) => {
      const d = new Date(e.scheduled_at);
      return d.getFullYear() === year && d.getMonth() === month && d.getDate() === day;
    });
  };

  const openNewEvent = (day) => {
    const dt = new Date(year, month, day, 12, 0);
    const iso = new Date(dt.getTime() - dt.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
    setNewEvent({ title: '', content: '', platforms: [platform], scheduled_at: iso });
    setSelectedDay(day);
    setShowModal(true);
  };

  const submitEvent = async (e) => {
    e.preventDefault();
    try {
      await scheduledApi.create({
        ...newEvent,
        scheduled_at: new Date(newEvent.scheduled_at).toISOString(),
      });
      toast.success('Post scheduled!');
      setShowModal(false);
      loadEvents();
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to schedule');
    }
  };

  const daysInMonth = getDaysInMonth(year, month);
  const firstDay = getFirstDayOfMonth(year, month);
  const cells = Array.from({ length: firstDay + daysInMonth }, (_, i) =>
    i < firstDay ? null : i - firstDay + 1
  );

  return (
    <div className="calendar-tool">
      <div className="calendar-tool__header">
        <h2 className="calendar-tool__title">📅 Content Planning Calendar</h2>
        <div className="calendar-nav">
          <button className="calendar-nav__btn" onClick={prevMonth}>‹</button>
          <span className="calendar-nav__label">{MONTHS[month]} {year}</span>
          <button className="calendar-nav__btn" onClick={nextMonth}>›</button>
        </div>
      </div>

      <div className="calendar-grid">
        {/* Header */}
        {DAYS.map((d) => (
          <div key={d} className="calendar-grid__day-header">{d}</div>
        ))}

        {/* Cells */}
        {cells.map((day, i) => {
          if (!day) return <div key={`empty-${i}`} className="calendar-cell empty" />;

          const dayEvents = getEventsForDay(day);
          const isToday =
            today.getFullYear() === year &&
            today.getMonth() === month &&
            today.getDate() === day;

          return (
            <div
              key={day}
              className={`calendar-cell ${isToday ? 'today' : ''} ${dayEvents.length > 0 ? 'has-events' : ''}`}
              onClick={() => openNewEvent(day)}
            >
              <span className={`calendar-cell__day ${isToday ? 'today' : ''}`}>{day}</span>
              <div className="calendar-cell__events">
                {dayEvents.slice(0, 3).map((evt) => {
                  const info = getPlatform(evt.platforms?.[0] || 'twitter');
                  return (
                    <div
                      key={evt.id}
                      className="calendar-event"
                      style={{ backgroundColor: info.bgColor, borderLeft: `3px solid ${info.color}` }}
                      onClick={(e) => { e.stopPropagation(); }}
                      title={evt.title || evt.content?.slice(0, 50)}
                    >
                      <span className="calendar-event__icon">{info.icon}</span>
                      <span className="calendar-event__text">
                        {evt.title || evt.content?.slice(0, 20) || 'Untitled'}
                      </span>
                    </div>
                  );
                })}
                {dayEvents.length > 3 && (
                  <div className="calendar-event-more">+{dayEvents.length - 3} more</div>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {loading && (
        <div className="calendar-loading">Loading calendar events...</div>
      )}

      {/* New Event Modal */}
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal__header">
              <h3>Schedule Post for {MONTHS[month]} {selectedDay}</h3>
              <button className="modal__close" onClick={() => setShowModal(false)}>✕</button>
            </div>
            <form onSubmit={submitEvent} className="modal__body">
              <div className="form-group">
                <label>Title (optional)</label>
                <input
                  type="text"
                  placeholder="Post title..."
                  value={newEvent.title}
                  onChange={(e) => setNewEvent((n) => ({ ...n, title: e.target.value }))}
                />
              </div>
              <div className="form-group">
                <label>Content *</label>
                <textarea
                  rows={4}
                  className="textarea"
                  placeholder="What do you want to post?"
                  value={newEvent.content}
                  onChange={(e) => setNewEvent((n) => ({ ...n, content: e.target.value }))}
                  required
                />
              </div>
              <div className="form-group">
                <label>Schedule Time *</label>
                <input
                  type="datetime-local"
                  value={newEvent.scheduled_at}
                  onChange={(e) => setNewEvent((n) => ({ ...n, scheduled_at: e.target.value }))}
                  required
                />
              </div>
              <div className="modal__actions">
                <button type="button" className="btn btn--outline" onClick={() => setShowModal(false)}>Cancel</button>
                <button type="submit" className="btn btn--primary">Schedule</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
