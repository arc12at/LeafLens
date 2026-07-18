import React, { useEffect } from 'react';
import { BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import './i18n';
import './App.css';
import LeafLensShell from './components/LeafLensShell';
import SurveillanceDashboard from './pages/SurveillanceDashboard';
import EnviroSense from './pages/EnviroSense';
import CropSense from './pages/CropSense';
import HistoryMongo from './pages/HistoryMongo';

function TitleSync() {
  const { t } = useTranslation();
  const location = useLocation();

  useEffect(() => {
    const titleByPath = {
      '/': t('dashboard'),
      '/envirosense': t('enviroSense'),
      '/cropsense': t('cropSense'),
      '/history': t('reports'),
    };

    document.title = `${titleByPath[location.pathname] || t('dashboard')} | ${t('shortName')}`;
  }, [location.pathname, t]);

  return null;
}

function App() {
  return (
    <BrowserRouter>
      <TitleSync />
      <LeafLensShell>
        <Routes>
          <Route path="/" element={<SurveillanceDashboard />} />
          <Route path="/envirosense" element={<EnviroSense />} />
          <Route path="/cropsense" element={<CropSense />} />
          <Route path="/history" element={<HistoryMongo />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </LeafLensShell>
    </BrowserRouter>
  );
}

export default App;
