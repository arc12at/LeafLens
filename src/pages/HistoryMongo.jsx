import React, { useEffect, useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { AlertTriangle, CalendarClock, Filter, History, Leaf, MapPin, Search, ShieldCheck } from 'lucide-react';
import { useTranslation } from 'react-i18next';

const API_BASE = process.env.REACT_APP_API_BASE || 'http://localhost:8000';

const fallbackHistory = [
  {
    _id: 'demo-1',
    crop_name: 'Tomato',
    disease: 'Early Blight',
    confidence: 96.42,
    severity: 'Moderate',
    timestamp: new Date().toISOString(),
    location: 'Pune',
    medicines: ['Copper Fungicide', 'Mancozeb'],
    precautions: ['Avoid overwatering', 'Remove infected leaves'],
    mitigation_plan: ['Monitor field daily', 'Apply fungicide weekly', 'Improve airflow'],
    environmental_data: { temperature: 29, humidity: 67, soil: 520, rain: 2 },
  },
];

function formatConfidence(value) {
  if (typeof value === 'number') return `${value.toFixed(2)}%`;
  if (!value) return '0%';
  return String(value).includes('%') ? value : `${value}%`;
}

function HistoryMongo() {
  const { t } = useTranslation();
  const [history, setHistory] = useState([]);
  const [query, setQuery] = useState('');
  const [severity, setSeverity] = useState('all');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const params = new URLSearchParams();
    if (query) params.set('search', query);

    setLoading(true);
    fetch(`${API_BASE}/api/history?${params.toString()}`)
      .then((response) => response.ok ? response.json() : Promise.reject(new Error('history unavailable')))
      .then((data) => setHistory(data.history || []))
      .catch(() => setHistory(fallbackHistory))
      .finally(() => setLoading(false));
  }, [query]);

  const filtered = useMemo(() => {
    if (severity === 'all') return history;
    return history.filter((item) => String(item.severity).toLowerCase() === severity);
  }, [history, severity]);

  return (
    <div className="feature-page">
      <section className="page-hero compact">
        <div>
          <span className="live-pill">
            <History size={16} />
            {t('mongoHistory')}
          </span>
          <h1>{t('historyHeader')}</h1>
          <p>{t('historySubtext')}</p>
        </div>
        <div className="mini-orb">
          <CalendarClock size={48} />
        </div>
      </section>

      <section className="history-toolbar">
        <label>
          <Search size={18} />
          <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder={t('searchHistory')} />
        </label>
        <label>
          <Filter size={18} />
          <select value={severity} onChange={(event) => setSeverity(event.target.value)}>
            <option value="all">{t('allSeverities')}</option>
            <option value="none">{t('none')}</option>
            <option value="low">{t('alertLow')}</option>
            <option value="moderate">{t('moderate')}</option>
            <option value="critical">{t('critical')}</option>
          </select>
        </label>
      </section>

      <section className="history-timeline">
        {loading && <div className="empty-state">{t('loadingHistory')}</div>}
        {!loading && filtered.length === 0 && <div className="empty-state">{t('noHistoryFound')}</div>}
        {filtered.map((item, index) => (
          <motion.article
            className="history-card"
            key={item._id || `${item.crop_name}-${index}`}
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: index * 0.04 }}
          >
            <div className="history-pin">{index + 1}</div>
            <div className="history-content">
              <div className="history-card-head">
                <div>
                  <span><Leaf size={16} /> {item.crop_name}</span>
                  <h2>{item.disease}</h2>
                </div>
                <strong className={`severity-chip ${String(item.severity).toLowerCase()}`}>
                  {item.severity}
                </strong>
              </div>
              <div className="history-meta">
                <span><ShieldCheck size={16} /> {formatConfidence(item.confidence)}</span>
                <span><MapPin size={16} /> {item.location || 'Pune'}</span>
                <span><CalendarClock size={16} /> {item.timestamp ? new Date(item.timestamp).toLocaleString() : '-'}</span>
              </div>
              <div className="history-details">
                <div>
                  <h3>{t('environmentalData')}</h3>
                  <p>{t('temperature')}: {item.environmental_data?.temperature ?? '-'}°C</p>
                  <p>{t('humidity')}: {item.environmental_data?.humidity ?? '-'}%</p>
                  <p>{t('soilMoisture')}: {item.environmental_data?.soil ?? '-'}</p>
                </div>
                <div>
                  <h3>{t('mitigationPlan')}</h3>
                  <ul>
                    {(item.mitigation_plan || []).slice(0, 3).map((step) => <li key={step}>{step}</li>)}
                  </ul>
                </div>
              </div>
              {String(item.severity).toLowerCase() === 'critical' && (
                <p className="history-alert"><AlertTriangle size={16} /> {t('criticalAlertStored')}</p>
              )}
            </div>
          </motion.article>
        ))}
      </section>
    </div>
  );
}

export default HistoryMongo;
