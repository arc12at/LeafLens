import React, { useEffect, useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { io } from 'socket.io-client';
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { CloudRain, Droplets, Flame, Leaf, Radio, Sprout, Thermometer, Wind } from 'lucide-react';
import { useTranslation } from 'react-i18next';

const API_BASE = process.env.REACT_APP_API_BASE || 'http://localhost:8000';

const sensorKeys = ['temperature', 'humidity', 'mq135', 'mq2', 'rain', 'soil'];

function sensorStatus(key, value) {
  if (!Number.isFinite(value)) return 'moderate';
  if (key === 'temperature') return value > 36 ? 'critical' : value > 31 ? 'moderate' : 'good';
  if (key === 'humidity') return value > 82 ? 'critical' : value > 70 ? 'moderate' : 'good';
  if (key === 'mq135') return value > 650 ? 'critical' : value > 420 ? 'moderate' : 'good';
  if (key === 'mq2') return value > 500 ? 'critical' : value > 280 ? 'moderate' : 'good';
  if (key === 'rain') return value < 320 ? 'critical' : value < 620 ? 'moderate' : 'good';
  if (key === 'soil') return value < 330 ? 'critical' : value < 560 ? 'moderate' : 'good';
  return 'good';
}

function normalizeSensors(payload = {}) {
  const normalized = {};
  for (const key of sensorKeys) {
    const value = Number(payload[key]);
    if (!Number.isFinite(value)) return null;
    if (key === 'mq135') normalized[key] = Math.round(value / 3);
    else if (key === 'mq2') normalized[key] = Math.round(value / 5);
    else if (key === 'rain' || key === 'soil') normalized[key] = Number((value / 100).toFixed(1));
    else normalized[key] = value;
  }
  return normalized;
}

function SensorCard({ item, value }) {
  const { t } = useTranslation();
  const status = sensorStatus(item.key, value);
  const Icon = item.icon;

  return (
    <motion.article
      className={`iot-card ${status}`}
      whileHover={{ y: -6, scale: 1.01 }}
      transition={{ type: 'spring', stiffness: 260, damping: 20 }}
    >
      <div className="iot-card-top">
        <span className="iot-icon"><Icon size={22} /></span>
        <span className="live-status">
          <span />
          {t(status)}
        </span>
      </div>
      <p>{t(item.labelKey)}</p>
      <strong>{Number.isFinite(value) ? `${value}${item.unit}` : '--'}</strong>
      <small>{item.source}</small>
    </motion.article>
  );
}

function TrendChart({ title, dataKey, data, color }) {
  const { t } = useTranslation();

  return (
    <section className="chart-card">
      <div className="chart-title">
        <h3>{t(title)}</h3>
        <span>{t('live')}</span>
      </div>
      <ResponsiveContainer width="100%" height={220}>
        <AreaChart data={data}>
          <defs>
            <linearGradient id={`${dataKey}Gradient`} x1="0" x2="0" y1="0" y2="1">
              <stop offset="5%" stopColor={color} stopOpacity={0.34} />
              <stop offset="95%" stopColor={color} stopOpacity={0.02} />
            </linearGradient>
          </defs>
          <CartesianGrid stroke="#dcefe5" strokeDasharray="4 6" vertical={false} />
          <XAxis dataKey="time" tick={{ fill: '#64748b', fontSize: 12 }} tickLine={false} axisLine={false} />
          <YAxis tick={{ fill: '#64748b', fontSize: 12 }} tickLine={false} axisLine={false} width={34} />
          <Tooltip contentStyle={{ borderRadius: 16, border: '1px solid #cdeedb' }} />
          <Area type="monotone" dataKey={dataKey} stroke={color} strokeWidth={3} fill={`url(#${dataKey}Gradient)`} />
        </AreaChart>
      </ResponsiveContainer>
    </section>
  );
}

function EnviroSense() {
  const { t } = useTranslation();
  const [sensors, setSensors] = useState(null);
  const [history, setHistory] = useState([]);
  const [connected, setConnected] = useState(false);

  const cards = useMemo(() => [
    { key: 'temperature', labelKey: 'temperature', unit: '°C', icon: Thermometer, source: 'DHT11' },
    { key: 'humidity', labelKey: 'humidity', unit: '%', icon: Droplets, source: 'DHT11' },
    { key: 'mq135', labelKey: 'airQuality', unit: '', icon: Wind, source: 'MQ135' },
    { key: 'mq2', labelKey: 'gasDetection', unit: '', icon: Flame, source: 'MQ2' },
    { key: 'rain', labelKey: 'rainDetection', unit: '', icon: CloudRain, source: t('rainSensor') },
    { key: 'soil', labelKey: 'soilMoisture', unit: '', icon: Sprout, source: t('soilSensor') },
  ], [t]);

  useEffect(() => {
    const pushHistory = (nextSensors) => {
      setHistory((items) => {
        const point = {
          time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }),
          ...nextSensors,
        };
        return [...items.slice(-14), point];
      });
    };

    const applySensors = (payload) => {
      const next = normalizeSensors(payload);
      if (!next) return;
      setSensors(next);
      pushHistory(next);
    };

    fetch(`${API_BASE}/api/sensors`)
      .then((response) => response.ok ? response.json() : Promise.reject(new Error('offline')))
      .then((data) => {
        setConnected(true);
        applySensors(data);
      })
      .catch(() => {
        setConnected(false);
      });

    const socket = io(API_BASE, {
      transports: ['websocket', 'polling'],
      reconnection: true,
      timeout: 2000,
    });

    socket.on('connect', () => setConnected(true));
    socket.on('sensor_update', applySensors);
    socket.on('connect_error', () => setConnected(false));

    return () => {
      socket.disconnect();
    };
  }, []);

  return (
    <div className="feature-page">
      <section className="page-hero compact">
        <div>
          <span className="live-pill">
            <Radio size={16} />
            {connected ? t('hardwareConnected') : t('demoTelemetry')}
          </span>
          <h1>{t('enviroHeader')}</h1>
          <p>{t('enviroSubtext')}</p>
        </div>
        <div className="mini-orb">
          <Leaf size={48} />
        </div>
      </section>

      <section className="iot-grid">
        {cards.map((item, index) => (
          <motion.div
            key={item.key}
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: index * 0.05 }}
          >
            <SensorCard item={item} value={sensors?.[item.key]} />
          </motion.div>
        ))}
      </section>

      <section className="charts-grid">
        <TrendChart title="temperatureHistory" dataKey="temperature" data={history} color="#ef8a42" />
        <TrendChart title="humidityHistory" dataKey="humidity" data={history} color="#4389f5" />
        <TrendChart title="soilMoistureTrends" dataKey="soil" data={history} color="#2BB673" />
        <TrendChart title="airQualityTrends" dataKey="mq135" data={history} color="#8B5CF6" />
      </section>
    </div>
  );
}

export default EnviroSense;
