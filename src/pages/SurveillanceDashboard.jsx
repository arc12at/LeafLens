import React from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import {
  Activity,
  AlertTriangle,
  Bell,
  Bug,
  CheckCircle2,
  FileText,
  ScanLine,
  ShieldAlert,
  Sprout,
} from 'lucide-react';

function FarmerIllustration() {
  return (
    <div className="hero-visual" aria-hidden="true">
      <div className="hero-orbit hero-orbit-left">
        <Sprout size={34} />
      </div>
      <div className="hero-orbit hero-orbit-top">
        <ShieldAlert size={34} />
      </div>

      <svg className="farmer-svg" viewBox="0 0 520 420" role="img">
        <defs>
          <linearGradient id="leafGradient" x1="0" x2="1">
            <stop offset="0%" stopColor="#2BB673" />
            <stop offset="100%" stopColor="#8FDDB6" />
          </linearGradient>
          <linearGradient id="shirtGradient" x1="0" x2="1">
            <stop offset="0%" stopColor="#82B7F5" />
            <stop offset="100%" stopColor="#CBDDFF" />
          </linearGradient>
        </defs>
        <path d="M111 337c12-99 92-177 190-179 96-2 176 70 195 166 4 21-12 40-33 40H145c-21 0-37-13-34-27z" fill="#F8D990" />
        <path d="M304 111c-21-22-12-55 18-64 21-6 46 6 55 27 22-1 42 16 42 40 0 25-22 44-47 40l-68-43z" fill="#F3B233" />
        <path d="M309 88c8-24 30-35 58-33-17-16-48-18-65 0-11 12-13 25-8 38l15-5z" fill="#D99414" />
        <path d="M300 142c-5 37 19 70 54 73 35 4 66-23 71-60 4-37-20-69-55-73-35-4-66 23-70 60z" fill="#FFE6D7" />
        <path d="M401 159c16 0 27 13 24 29-3 16-17 27-32 24l8-53z" fill="#FFD4C1" />
        <path d="M341 137c-17-8-25-27-18-45 31-16 77 0 89 37-22-7-48-6-71 8z" fill="#F2B436" />
        <path d="M327 156c8 0 13 5 17 12m46 6c-7 6-16 7-25 2" fill="none" stroke="#1F3B64" strokeWidth="5" strokeLinecap="round" />
        <path d="M337 214c39 18 79 22 113 3 13 39 15 93 7 147H277c-11-47-5-98 18-135 9-15 24-21 42-15z" fill="url(#shirtGradient)" />
        <path d="M291 246c-38 24-67 56-89 95l48 23c19-32 43-55 76-71l-35-47z" fill="#7DA8E9" />
        <path d="M421 240c24 27 40 64 47 112l-49 12c-6-38-16-65-34-85l36-39z" fill="#8DBAF3" />
        <rect x="181" y="225" width="132" height="120" rx="18" fill="#F7B84E" />
        <path d="M205 229c-23-45-64-53-105-36 14 40 50 58 105 36z" fill="#75B35A" />
        <path d="M236 218c-6-57 22-88 73-99 13 48-10 83-73 99z" fill="#678C3E" />
        <path d="M231 226c-3-48-30-75-79-81-6 49 21 76 79 81z" fill="url(#leafGradient)" />
        <path d="M121 201c27 8 54 17 84 28m-44-78c29 24 51 45 70 75m75-101c-23 31-44 62-70 94" fill="none" stroke="#496A31" strokeWidth="4" strokeLinecap="round" />
        <circle cx="153" cy="197" r="8" fill="#7B4A22" opacity=".55" />
        <circle cx="182" cy="211" r="6" fill="#7B4A22" opacity=".5" />
        <circle cx="270" cy="167" r="7" fill="#7B4A22" opacity=".55" />
        <path d="M285 269c30-7 51 17 39 45-9 22-40 31-60 13m-48-56c-29 8-45 36-31 60 13 21 44 25 62 6" fill="none" stroke="#FFE6D7" strokeWidth="20" strokeLinecap="round" />
      </svg>
    </div>
  );
}

function StatCards() {
  const { t } = useTranslation();
  const cards = [
    { key: 'activeDiseaseAlerts', value: '18', meta: t('critical'), icon: AlertTriangle, tone: 'danger' },
    { key: 'pestDetectionCount', value: '247', meta: t('thisWeek'), icon: Bug, tone: 'purple' },
    { key: 'healthyCrops', value: '86%', meta: t('stable'), icon: CheckCircle2, tone: 'green' },
    { key: 'aiScanAccuracy', value: '94.8%', meta: t('verified'), icon: ScanLine, tone: 'mint' },
    { key: 'recentSurveillanceReports', value: '42', meta: t('thisWeek'), icon: FileText, tone: 'blue' },
  ];

  return (
    <section className="stats-grid" id="dashboard">
      {cards.map(({ key, value, meta, icon: Icon, tone }) => (
        <article className={`stat-card ${tone}`} key={key}>
          <div className="stat-icon">
            <Icon size={22} />
          </div>
          <p>{t(key)}</p>
          <div className="stat-row">
            <strong>{value}</strong>
            <span>{meta}</span>
          </div>
        </article>
      ))}
    </section>
  );
}

function PriorityAlerts() {
  const { t } = useTranslation();
  const alerts = [
    { level: 'alertHigh', text: 'alertOne' },
    { level: 'alertMedium', text: 'alertTwo' },
    { level: 'alertLow', text: 'alertThree' },
  ];

  return (
    <section className="alerts-panel" id="alerts">
      <div className="section-heading">
        <span><Bell size={18} /> {t('alerts')}</span>
        <h2>{t('alertTitle')}</h2>
      </div>
      {alerts.map((alert) => (
        <article className="alert-item" key={alert.text}>
          <span>{t(alert.level)}</span>
          <p>{t(alert.text)}</p>
        </article>
      ))}
    </section>
  );
}

function SurveillanceDashboard() {
  const { t } = useTranslation();

  return (
    <>
      <div>
        <section className="hero-section">
          <div className="hero-copy">
            <div className="live-pill">
              <Activity size={16} />
              {t('liveSystem')}
            </div>
            <h1>{t('heroHeading')}</h1>
            <p>{t('heroSubheading')}</p>
            <div className="hero-actions">
              <Link className="primary-button" to="/cropsense">
                <ScanLine size={19} /> {t('scanCrop')}
              </Link>
              <Link className="secondary-button" to="/history">
                <FileText size={18} /> {t('viewReports')}
              </Link>
            </div>
          </div>

          <div className="hero-art">
            <FarmerIllustration />
            <div className="floating-card top-card">
              <ShieldAlert size={20} />
              <div>
                <span>{t('diseaseRisk')}</span>
                <strong>{t('needsReview')}</strong>
              </div>
            </div>
            <div className="floating-card bottom-card">
              <Bug size={20} />
              <div>
                <span>{t('pestActivity')}</span>
                <strong>{t('zone3')}</strong>
              </div>
            </div>
          </div>
        </section>

        <StatCards />

        <section className="dashboard-layout" id="cropMonitoring">
          <PriorityAlerts />
        </section>
      </div>
    </>
  );
}

export default SurveillanceDashboard;
