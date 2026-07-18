import React, { useState } from 'react';
import { Link, NavLink } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import {
  Bell,
  ChevronDown,
  Languages,
  Leaf,
  Menu,
  Sprout,
  UserCircle,
  X,
} from 'lucide-react';

const navItems = [
  { key: 'dashboard', path: '/' },
  { key: 'enviroSense', path: '/envirosense' },
  { key: 'cropSense', path: '/cropsense' },
  { key: 'alertTitle', path: '/#alerts' },
  { key: 'reports', path: '/history' },
];

function NotificationPanel({ notifications, onClearAll }) {
  const { t } = useTranslation();

  return (
    <div className="notification-panel">
      <div className="notification-header">
        <div>
          <p className="panel-eyebrow">{t('recentNotifications')}</p>
          <h3>{t('notifications')}</h3>
        </div>
        <button className="soft-link" onClick={onClearAll} type="button">
          {t('clearAll')}
        </button>
      </div>
      <div className="notification-list">
        {notifications.length === 0 ? (
          <div className="empty-state">{t('noRecentNotifications')}</div>
        ) : (
          notifications.map((item) => (
            <div className={`notification-item ${item.unread ? 'is-unread' : ''}`} key={item.id}>
              <span className="notification-dot" />
              <div>
                <p>{t(item.messageKey)}</p>
                <small>{t(item.timeKey, { count: item.count })}</small>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}

function LeafLensShell({ children }) {
  const { t, i18n } = useTranslation();
  const [menuOpen, setMenuOpen] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [notifications, setNotifications] = useState([
    { id: 1, messageKey: 'highGasLevel', timeKey: 'minutesAgo', count: 4, unread: true },
    { id: 2, messageKey: 'lowSoilMoisture', timeKey: 'minutesAgo', count: 12, unread: true },
    { id: 3, messageKey: 'newPredictionCompleted', timeKey: 'hourAgo', count: 1, unread: false },
  ]);

  const unreadCount = notifications.filter((item) => item.unread).length;

  const changeLanguage = (lang) => {
    i18n.changeLanguage(lang);
    localStorage.setItem('preferredLanguage', lang);
  };

  const renderNav = (mobile = false) => (
    <>
      {navItems.map((item) => (
        <NavLink
          className={({ isActive }) => `nav-link ${isActive && item.path !== '/#alerts' && item.path !== '/#reports' ? 'is-active' : ''}`}
          key={item.key}
          to={item.path}
          onClick={() => mobile && setMenuOpen(false)}
        >
          {t(item.key)}
        </NavLink>
      ))}
    </>
  );

  return (
    <div className="surveillance-app">
      <header className="top-navbar">
        <div className="nav-inner">
          <Link className="brand" to="/" aria-label={t('projectName')}>
            <span className="brand-mark">
              <Leaf size={22} />
            </span>
            <span>{t('shortName')}</span>
          </Link>

          <nav className="desktop-nav">{renderNav()}</nav>

          <div className="nav-actions">
            <div className="notification-wrap">
              <button
                className="icon-button"
                type="button"
                aria-label={t('notifications')}
                onClick={() => setNotificationsOpen((open) => !open)}
              >
                <Bell size={20} />
                {unreadCount > 0 && <span className="badge">{unreadCount}</span>}
              </button>
              {notificationsOpen && (
                <NotificationPanel notifications={notifications} onClearAll={() => setNotifications([])} />
              )}
            </div>

            <label className="language-select">
              <Languages size={17} />
              <select value={i18n.language} onChange={(event) => changeLanguage(event.target.value)} aria-label={t('language')}>
                <option value="en">{t('english')}</option>
                <option value="hi">{t('hindi')}</option>
              </select>
              <ChevronDown size={16} />
            </label>

            <button className="avatar-button" type="button" aria-label={t('profile')}>
              <UserCircle size={25} />
            </button>

            <button className="mobile-menu-button" type="button" onClick={() => setMenuOpen((open) => !open)} aria-label={menuOpen ? t('closeMenu') : t('menu')}>
              {menuOpen ? <X size={22} /> : <Menu size={22} />}
            </button>
          </div>
        </div>

        {menuOpen && <nav className="mobile-nav">{renderNav(true)}</nav>}
      </header>

      <main>{children}</main>

      <footer className="app-footer">
        <div>
          <span className="footer-mark"><Sprout size={18} /></span>
          <strong>{t('shortName')}</strong>
        </div>
        <p>{t('footerText')}</p>
      </footer>
    </div>
  );
}

export default LeafLensShell;
