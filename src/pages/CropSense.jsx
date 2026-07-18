import React, { useMemo, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import {
  AlertTriangle,
  Beaker,
  CheckCircle2,
  ChevronDown,
  ClipboardList,
  Droplets,
  FileImage,
  FlaskConical,
  Leaf,
  Loader,
  ShieldCheck,
  Sprout,
  UploadCloud,
  X,
} from 'lucide-react';
import { useTranslation } from 'react-i18next';

const API_BASE = process.env.REACT_APP_API_BASE || 'http://localhost:8000';

const asArray = (value) => (Array.isArray(value) ? value : []);

function normalizePrediction(data) {
  const disease = data.disease || 'Unknown disease';
  return {
    ...data,
    disease: disease.replace(/^Tomato - |^Grape - /, ''),
    confidence: typeof data.confidence === 'number' ? `${data.confidence}%` : (data.confidence || 'N/A'),
    crop: data.crop || data.crop_name || 'Unknown crop',
    severity: data.severity || 'Unknown',
    symptoms: asArray(data.symptoms),
    cause: data.cause || 'No cause returned by the model service.',
    spread_risk: data.spread_risk || data.spreadRisk || 'Unknown',
    medicines: asArray(data.medicines || data.treatments),
    organic_treatments: asArray(data.organic_treatments),
    chemical_treatments: asArray(data.chemical_treatments),
    precautions: asArray(data.precautions),
    irrigation: asArray(data.irrigation),
    fertilizer: asArray(data.fertilizer),
    mitigation_plan: asArray(data.mitigation_plan),
  };
}

function InfoTile({ icon: Icon, label, value, tone = 'green' }) {
  return (
    <article className={`analysis-tile ${tone}`}>
      <span><Icon size={20} /></span>
      <p>{label}</p>
      <strong>{value}</strong>
    </article>
  );
}

function CollapsibleCard({ title, icon: Icon, items, defaultOpen = false }) {
  const [open, setOpen] = useState(defaultOpen);

  return (
    <section className="collapsible-card">
      <button type="button" onClick={() => setOpen((value) => !value)}>
        <span><Icon size={19} /> {title}</span>
        <ChevronDown className={open ? 'rotate' : ''} size={18} />
      </button>
      {open && (
        <ul>
          {items.map((item) => <li key={item}>{item}</li>)}
        </ul>
      )}
    </section>
  );
}

function CropSense() {
  const { t } = useTranslation();
  const inputRef = useRef(null);
  const [dragging, setDragging] = useState(false);
  const [file, setFile] = useState(null);
  const [preview, setPreview] = useState('');
  const [prediction, setPrediction] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [metadata, setMetadata] = useState({ crop_name: 'Tomato', location: 'Pune' });

  const treatmentSections = useMemo(() => {
    if (!prediction) return [];
    return [
      { title: t('recommendedMedicines'), icon: Beaker, items: prediction.medicines, open: true },
      { title: t('organicTreatment'), icon: Leaf, items: prediction.organic_treatments },
      { title: t('chemicalTreatment'), icon: FlaskConical, items: prediction.chemical_treatments },
      { title: t('preventionMeasures'), icon: ShieldCheck, items: prediction.precautions },
      { title: t('irrigationSuggestions'), icon: Droplets, items: prediction.irrigation },
      { title: t('fertilizerSuggestions'), icon: Sprout, items: prediction.fertilizer },
    ];
  }, [prediction, t]);

  const handleFile = (selectedFile) => {
    if (!selectedFile) return;
    const valid = ['image/jpeg', 'image/jpg', 'image/png'].includes(selectedFile.type);
    if (!valid) {
      setError(t('unsupportedFile'));
      return;
    }
    setFile(selectedFile);
    setPreview(URL.createObjectURL(selectedFile));
    setPrediction(null);
    setError('');
  };

  const analyze = async () => {
    if (!file) {
      setError(t('uploadRequired'));
      return;
    }

    setLoading(true);
    setError('');
    const formData = new FormData();
    formData.append('file', file);
    formData.append('user_id', 'demo-user');
    formData.append('crop_name', metadata.crop_name || 'Tomato');
    formData.append('location', metadata.location || 'Pune');

    try {
      const response = await fetch(`${API_BASE}/api/detect-disease`, {
        method: 'POST',
        body: formData,
      });
      if (!response.ok) throw new Error('AI service unavailable');
      const data = await response.json();
      setPrediction(normalizePrediction(data));
    } catch (requestError) {
      console.error('Disease detection failed:', requestError);
      setPrediction(null);
      setError(requestError.message || 'AI service unavailable');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="feature-page">
      <section className="page-hero compact">
        <div>
          <span className="live-pill">
            <Leaf size={16} />
            {t('cropSense')}
          </span>
          <h1>{t('cropSenseHeader')}</h1>
          <p>{t('cropSenseSubtext')}</p>
        </div>
        <div className="mini-orb">
          <FileImage size={48} />
        </div>
      </section>

      <section className="cropsense-layout">
        <motion.div
          className={`upload-zone ${dragging ? 'is-dragging' : ''}`}
          onDragOver={(event) => { event.preventDefault(); setDragging(true); }}
          onDragLeave={() => setDragging(false)}
          onDrop={(event) => {
            event.preventDefault();
            setDragging(false);
            handleFile(event.dataTransfer.files[0]);
          }}
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
        >
          {preview ? (
            <div className="preview-wrap">
              <img src={preview} alt={t('leafPreview')} />
              <button type="button" onClick={() => { setFile(null); setPreview(''); setPrediction(null); }}>
                <X size={18} />
              </button>
            </div>
          ) : (
            <>
              <UploadCloud size={44} />
              <h2>{t('dropLeafImage')}</h2>
              <p>{t('supportedImages')}</p>
            </>
          )}
          <input ref={inputRef} type="file" accept=".jpg,.jpeg,.png,image/jpeg,image/png" onChange={(event) => handleFile(event.target.files[0])} hidden />
          <div className="scan-metadata">
            <label>
              {t('cropName')}
              <input
                value={metadata.crop_name}
                onChange={(event) => setMetadata({ ...metadata, crop_name: event.target.value })}
                placeholder={t('cropNamePlaceholder')}
              />
            </label>
            <label>
              {t('location')}
              <input
                value={metadata.location}
                onChange={(event) => setMetadata({ ...metadata, location: event.target.value })}
                placeholder="Pune"
              />
            </label>
          </div>
          <div className="upload-actions">
            <button className="secondary-button" type="button" onClick={() => inputRef.current?.click()}>
              <UploadCloud size={18} /> {t('uploadImageButton')}
            </button>
            <button className="primary-button" type="button" onClick={analyze} disabled={loading}>
              {loading ? <Loader className="spin" size={18} /> : <Leaf size={18} />}
              {loading ? t('analyzing') : t('analyzeDisease')}
            </button>
          </div>
          {error && <p className="form-error">{error}</p>}
        </motion.div>

        {prediction && (
          <motion.section className="prediction-panel" initial={{ opacity: 0, x: 18 }} animate={{ opacity: 1, x: 0 }}>
            <div className="section-heading">
              <span><CheckCircle2 size={18} /> {t('aiPrediction')}</span>
              <h2>{prediction.disease}</h2>
            </div>
            <div className="analysis-grid">
              <InfoTile icon={Leaf} label={t('cropType')} value={prediction.crop} />
              <InfoTile icon={AlertTriangle} label={t('severityLevel')} value={prediction.severity} tone="orange" />
              <InfoTile icon={ShieldCheck} label={t('spreadRisk')} value={prediction.spread_risk} tone="purple" />
            </div>
            <div className="disease-copy">
              <h3>{t('symptoms')}</h3>
              <ul>{prediction.symptoms.map((item) => <li key={item}>{item}</li>)}</ul>
              <h3>{t('causeOfDisease')}</h3>
              <p>{prediction.cause}</p>
            </div>
            {(prediction.grayscale_image || prediction.segmented_image) && (
              <div className="processed-images">
                {prediction.grayscale_image && (
                  <figure>
                    <img src={prediction.grayscale_image} alt={t('grayscaleImage')} />
                    <figcaption>{t('grayscaleImage')}</figcaption>
                  </figure>
                )}
                {prediction.segmented_image && (
                  <figure>
                    <img src={prediction.segmented_image} alt={t('segmentedImage')} />
                    <figcaption>{t('segmentedImage')}</figcaption>
                  </figure>
                )}
              </div>
            )}
          </motion.section>
        )}
      </section>

      {prediction && (
        <>
          <section className="treatment-grid">
            {treatmentSections.map((section) => (
              <CollapsibleCard
                key={section.title}
                title={section.title}
                icon={section.icon}
                items={section.items}
                defaultOpen={section.open}
              />
            ))}
          </section>

          <section className="mitigation-section">
            <div className="section-heading">
              <span><ClipboardList size={18} /> {t('mitigationPlan')}</span>
              <h2>{t('diseaseMitigationPlan')}</h2>
            </div>
            <div className="timeline">
              {prediction.mitigation_plan.map((step, index) => (
                <motion.article
                  className="timeline-step"
                  key={step}
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: index * 0.07 }}
                >
                  <span>{index + 1}</span>
                  <p>{step}</p>
                </motion.article>
              ))}
            </div>
          </section>
        </>
      )}
    </div>
  );
}

export default CropSense;
