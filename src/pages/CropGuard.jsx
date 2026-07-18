// CropSense.jsx — Legacy AI scanner kept for compatibility
// Fixes: demo mode fallback saves to Supabase, ML backend auto-detected

import React, { useState, useRef, useEffect, useCallback } from 'react';
import { ShieldCheck, Upload, X, AlertTriangle, CheckCircle, Loader, Leaf, Wifi, WifiOff } from 'lucide-react';
import { PieChart, Pie, Cell, Tooltip, ResponsiveContainer, Legend } from 'recharts';
import { useAuth } from '../context/AuthContext';
import supabase from '../supabaseClient';

// ─── Mock results used when ML backend is offline ─────────────────────────────
const mockResults = [
  { disease:'Tomato - Healthy',                confidence:96, severity:'None',   status:'healthy', crop:'Tomato', treatments:['Continue regular watering','Monitor weekly','Maintain fertilizer schedule'], top3:[{disease:'Tomato - Healthy',confidence:96},{disease:'Tomato - Early Blight',confidence:2},{disease:'Tomato - Leaf Mold',confidence:1}] },
  { disease:'Tomato - Early Blight',           confidence:89, severity:'Medium', status:'medium',  crop:'Tomato', treatments:['Apply chlorothalonil fungicide','Remove lower infected leaves','Mulch around plants','Water in the morning'], top3:[{disease:'Tomato - Early Blight',confidence:89},{disease:'Tomato - Target Spot',confidence:6},{disease:'Tomato - Septoria Leaf Spot',confidence:3}] },
  { disease:'Tomato - Late Blight',            confidence:91, severity:'High',   status:'high',    crop:'Tomato', treatments:['Apply mancozeb IMMEDIATELY','Remove infected plants','Burn infected material','Apply fungicide on nearby plants'], top3:[{disease:'Tomato - Late Blight',confidence:91},{disease:'Tomato - Early Blight',confidence:5},{disease:'Tomato - Leaf Mold',confidence:2}] },
  { disease:'Tomato - Septoria Leaf Spot',     confidence:85, severity:'Low',    status:'low',     crop:'Tomato', treatments:['Apply chlorothalonil fungicide','Remove infected lower leaves','Avoid working with plants when wet','Rotate crops next season'], top3:[{disease:'Tomato - Septoria Leaf Spot',confidence:85},{disease:'Tomato - Early Blight',confidence:8},{disease:'Tomato - Bacterial Spot',confidence:4}] },
  { disease:'Grape - Black Rot',               confidence:88, severity:'High',   status:'high',    crop:'Grape',  treatments:['Apply mancozeb fungicide immediately','Remove infected berries and leaves','Prune vines for air circulation','Apply fungicide every 7-10 days'], top3:[{disease:'Grape - Black Rot',confidence:88},{disease:'Grape - Leaf Blight',confidence:7},{disease:'Grape - Esca Disease',confidence:3}] },
  { disease:'Grape - Healthy',                 confidence:94, severity:'None',   status:'healthy', crop:'Grape',  treatments:['Continue monitoring weekly','Maintain pruning schedule','Apply preventive fungicide before rainy season'], top3:[{disease:'Grape - Healthy',confidence:94},{disease:'Grape - Leaf Blight',confidence:4},{disease:'Grape - Black Rot',confidence:1}] },
  { disease:'Tomato - Yellow Leaf Curl Virus', confidence:93, severity:'High',   status:'high',    crop:'Tomato', treatments:['Remove infected plants immediately','Control whitefly with insecticide','Use reflective silver mulch','Plant resistant varieties next season'], top3:[{disease:'Tomato - Yellow Leaf Curl Virus',confidence:93},{disease:'Tomato - Mosaic Virus',confidence:4},{disease:'Tomato - Healthy',confidence:1}] },
  { disease:'Grape - Leaf Blight',             confidence:82, severity:'Medium', status:'medium',  crop:'Grape',  treatments:['Apply copper-based fungicide','Remove infected leaves','Improve drainage','Avoid wetting leaves when watering'], top3:[{disease:'Grape - Leaf Blight',confidence:82},{disease:'Grape - Black Rot',confidence:10},{disease:'Grape - Esca Disease',confidence:5}] },
];

// ─── Status styles ────────────────────────────────────────────────────────────
const resultStyles = {
  healthy: { border:'border-green-500/40',  bg:'bg-green-500/10',  text:'text-green-400',  badge:'bg-green-500/20 text-green-300 border-green-500/30',  bar:'bg-green-500',  icon:CheckCircle,   pieColor:'#22c55e' },
  low:     { border:'border-yellow-500/40', bg:'bg-yellow-500/10', text:'text-yellow-400', badge:'bg-yellow-500/20 text-yellow-300 border-yellow-500/30', bar:'bg-yellow-500', icon:AlertTriangle, pieColor:'#eab308' },
  medium:  { border:'border-orange-500/40', bg:'bg-orange-500/10', text:'text-orange-400', badge:'bg-orange-500/20 text-orange-300 border-orange-500/30', bar:'bg-orange-500', icon:AlertTriangle, pieColor:'#f97316' },
  high:    { border:'border-red-500/40',    bg:'bg-red-500/10',    text:'text-red-400',    badge:'bg-red-500/20 text-red-300 border-red-500/30',          bar:'bg-red-500',    icon:AlertTriangle, pieColor:'#ef4444' },
};
const cropStyle = {
  Tomato:'bg-red-500/20 text-red-300 border-red-500/30',
  Grape: 'bg-purple-500/20 text-purple-300 border-purple-500/30',
};

// ─── Pixel analysis + heatmap drawing ────────────────────────────────────────
const analyzeAndDraw = (canvas, imageUrl, status, onDone) => {
  const ctx = canvas.getContext('2d');
  const img = new Image();
  img.onload = () => {
    const W=360, H=270;
    canvas.width=W; canvas.height=H;
    ctx.drawImage(img,0,0,W,H);
    if (status==='healthy') { if(onDone) onDone(0,[]); return; }

    const imageData    = ctx.getImageData(0,0,W,H);
    const pixels       = imageData.data;
    const infectedMask = new Uint8Array(W*H);
    let   totalLeaf=0;

    for (let i=0; i<pixels.length; i+=4) {
      const r=pixels[i], g=pixels[i+1], b=pixels[i+2];
      const brightness=(r+g+b)/3;
      const pidx=i/4;
      if (brightness<40) continue;
      if (r<80&&g<60&&b<50) continue;
      if (brightness<70&&Math.max(r,g,b)-Math.min(r,g,b)<20) continue;
      if (r>200&&g>200&&b>200) continue;
      if (b>r+20&&b>g+20&&brightness>100) continue;
      if (r>60&&g>50&&b<40&&brightness<90&&g<r) continue;
      const isGreenLeaf=(g>60&&g>b*1.1);
      const couldBeOnLeaf=(brightness>60&&brightness<200&&g>35);
      if (!isGreenLeaf&&!couldBeOnLeaf) continue;
      totalLeaf++;
      const isHealthyGreen=g>r*1.12&&g>b*1.15&&g>65;
      const isBrown   =!isHealthyGreen&&r>85 &&g>45 &&b<85 &&r>b*1.8&&g>b*1.2&&Math.abs(r-g)<90;
      const isYellow  =!isHealthyGreen&&r>130&&g>110&&b<95 &&r>b*1.6&&g>b*1.3&&r-b>50;
      const isNecrotic=!isHealthyGreen&&brightness>30&&brightness<80&&r>g*0.8&&b<70;
      const isTan     =!isHealthyGreen&&r>120&&g>95 &&b>70 &&r>b*1.3&&g>b*1.1&&r-b>40&&Math.abs(r-g)<50;
      const isPowdery =!isHealthyGreen&&r>175&&g>175&&b>160&&Math.abs(r-g)<15&&brightness>175;
      if (isBrown||isYellow||isNecrotic||isTan||isPowdery) infectedMask[pidx]=1;
    }

    // Noise removal
    const cleanMask=new Uint8Array(W*H);
    for (let y=1;y<H-1;y++) for (let x=1;x<W-1;x++) {
      const pidx=y*W+x;
      if (infectedMask[pidx]!==1) continue;
      let n=0;
      for (let dy=-1;dy<=1;dy++) for (let dx=-1;dx<=1;dx++)
        if (!(dx===0&&dy===0)&&infectedMask[(y+dy)*W+(x+dx)]===1) n++;
      if (n>=2) cleanMask[pidx]=1;
    }
    let cleanCount=0;
    for (let i=0;i<cleanMask.length;i++) if(cleanMask[i]===1) cleanCount++;

    // Paint red
    for (let i=0;i<pixels.length;i+=4) {
      if (cleanMask[i/4]===1) {
        pixels[i]  =Math.round(pixels[i]  *0.2+215*0.8);
        pixels[i+1]=Math.round(pixels[i+1]*0.2+20 *0.8);
        pixels[i+2]=Math.round(pixels[i+2]*0.2+20 *0.8);
      }
    }
    ctx.putImageData(imageData,0,0);

    // Flood fill clusters
    const visited=new Uint8Array(W*H), clusters=[];
    for (let y=0;y<H;y++) for (let x=0;x<W;x++) {
      const idx=y*W+x;
      if (cleanMask[idx]!==1||visited[idx]) continue;
      const queue=[[x,y]];
      let minX=x,maxX=x,minY=y,maxY=y,size=0;
      visited[idx]=1;
      while (queue.length>0) {
        const [cx,cy]=queue.shift(); size++;
        if(cx<minX)minX=cx; if(cx>maxX)maxX=cx;
        if(cy<minY)minY=cy; if(cy>maxY)maxY=cy;
        for (const [nx,ny] of [[cx-1,cy],[cx+1,cy],[cx,cy-1],[cx,cy+1]]) {
          if(nx<0||nx>=W||ny<0||ny>=H) continue;
          const nidx=ny*W+nx;
          if(cleanMask[nidx]===1&&!visited[nidx]){visited[nidx]=1;queue.push([nx,ny]);}
        }
      }
      if (size>=80) {
        const pad=12;
        clusters.push({x:Math.max(0,minX-pad),y:Math.max(0,minY-pad),x2:Math.min(W-1,maxX+pad),y2:Math.min(H-1,maxY+pad),size});
      }
    }

    // Merge
    const merged=[],used=new Array(clusters.length).fill(false);
    for (let i=0;i<clusters.length;i++) {
      if(used[i]) continue;
      let c={...clusters[i]};
      for (let j=i+1;j<clusters.length;j++) {
        if(used[j]) continue;
        if(c.x<clusters[j].x2&&c.x2>clusters[j].x&&c.y<clusters[j].y2&&c.y2>clusters[j].y) {
          c.x=Math.min(c.x,clusters[j].x); c.y=Math.min(c.y,clusters[j].y);
          c.x2=Math.max(c.x2,clusters[j].x2); c.y2=Math.max(c.y2,clusters[j].y2);
          c.size+=clusters[j].size; used[j]=true;
        }
      }
      merged.push(c);
    }

    // Draw dotted ellipses
    merged.forEach(({x,y,x2,y2})=>{
      const cx=(x+x2)/2, cy=(y+y2)/2;
      const rx=Math.max((x2-x)/2+6,14), ry=Math.max((y2-y)/2+6,14);
      ctx.beginPath(); ctx.setLineDash([6,4]); ctx.lineWidth=2.5;
      ctx.strokeStyle='rgba(255,40,40,1)';
      ctx.ellipse(cx,cy,rx,ry,0,0,Math.PI*2); ctx.stroke();
      ctx.beginPath(); ctx.setLineDash([]); ctx.lineWidth=1;
      ctx.strokeStyle='rgba(255,120,120,0.6)';
      ctx.ellipse(cx,cy,Math.max(rx-6,8),Math.max(ry-6,8),0,0,Math.PI*2); ctx.stroke();
      ctx.setLineDash([]);
    });

    const realPct=totalLeaf>0?Math.min(Math.round((cleanCount/totalLeaf)*100),95):0;
    if(onDone) onDone(realPct,merged);
  };
  img.crossOrigin='anonymous';
  img.src=imageUrl;
};

const CustomPieLabel=({cx,cy,midAngle,innerRadius,outerRadius,value})=>{
  const RADIAN=Math.PI/180;
  const r=innerRadius+(outerRadius-innerRadius)*0.5;
  const x=cx+r*Math.cos(-midAngle*RADIAN);
  const y=cy+r*Math.sin(-midAngle*RADIAN);
  if(value<5) return null;
  return <text x={x} y={y} fill="white" textAnchor="middle" dominantBaseline="central" fontSize={13} fontWeight={600}>{`${value}%`}</text>;
};

// ─── Main Component ───────────────────────────────────────────────────────────
function CropSenseLegacy() {
  const { user }                              = useAuth();
  const [image, setImage]                     = useState(null);
  const [imageFile, setImageFile]             = useState(null);
  const [result, setResult]                   = useState(null);
  const [loading, setLoading]                 = useState(false);
  const [dragging, setDragging]               = useState(false);
  const [activeTab, setActiveTab]             = useState('heatmap');
  const [realInfectedPct, setRealInfectedPct] = useState(null);
  const [heatmapDataUrl, setHeatmapDataUrl]   = useState(null);
  const [mlOnline, setMlOnline]               = useState(null); // null=unknown, true, false
  const [saveStatus, setSaveStatus]           = useState('');   // ''|'saving'|'saved'|'error'
  const fileInputRef                          = useRef(null);

  // ── Check if ML backend is online when component loads ───────────────────
  useEffect(() => {
    const checkBackend = async () => {
      try {
        const res = await fetch('http://localhost:8000/', { signal: AbortSignal.timeout(3000) });
        setMlOnline(res.ok);
      } catch {
        setMlOnline(false);
      }
    };
    checkBackend();
  }, []);

  // ── Save scan to Supabase ─────────────────────────────────────────────────
  const saveScanToSupabase = async (prediction) => {
    if (!user) { setSaveStatus('error'); return; }
    setSaveStatus('saving');
    try {
      const { error } = await supabase.from('crop_scans').insert({
        user_id:    user.id,
        disease:    prediction.disease,
        confidence: prediction.confidence,
        severity:   prediction.severity,
        status:     prediction.status,
        crop:       prediction.crop,
        treatments: prediction.treatments,
      });
      if (error) throw error;
      setSaveStatus('saved');
    } catch (err) {
      console.error('Supabase save error:', err.message);
      setSaveStatus('error');
    }
  };

  // ── Heatmap generation → saved as dataURL ────────────────────────────────
  const runHeatmap = useCallback(() => {
    if (!result||!image) return;
    const offscreen=document.createElement('canvas');
    analyzeAndDraw(offscreen, image, result.status, (pct)=>{
      setRealInfectedPct(pct);
      setHeatmapDataUrl(offscreen.toDataURL('image/png'));
    });
  },[result,image]);

  useEffect(()=>{
    if(result&&image){ setHeatmapDataUrl(null); runHeatmap(); }
  },[result,image,runHeatmap]);

  // ── File handlers ─────────────────────────────────────────────────────────
  const handleFile=(file)=>{
    if(!file||!file.type.startsWith('image/')) return;
    setImage(URL.createObjectURL(file));
    setImageFile(file);
    setResult(null); setRealInfectedPct(null);
    setHeatmapDataUrl(null); setSaveStatus('');
  };
  const handleDrop=(e)=>{ e.preventDefault(); setDragging(false); handleFile(e.dataTransfer.files[0]); };

  // ── Main analyze function ─────────────────────────────────────────────────
  const analyzeImage = async () => {
    if (!image||!imageFile) return;
    setLoading(true); setResult(null);
    setRealInfectedPct(null); setHeatmapDataUrl(null); setSaveStatus('');

    let prediction = null;

    try {
      // Try real ML backend first
      const formData=new FormData();
      formData.append('file', imageFile);
      if (user) formData.append('user_id', user.id);

      const response = await fetch('http://localhost:8000/predict', {
        method:'POST', body:formData,
        signal: AbortSignal.timeout(10000), // 10 second timeout
      });
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      prediction = await response.json();
      setMlOnline(true);

    } catch (err) {
      // ── Backend offline → use demo data ──────────────────────────────────
      console.warn('ML backend unavailable:', err.message);
      setMlOnline(false);
      // Wait 1.5s so loading animation feels real
      await new Promise(r=>setTimeout(r,1500));
      prediction = mockResults[Math.floor(Math.random()*mockResults.length)];
    }

    setResult(prediction);

    // ── Always try to save to Supabase (real or demo result) ─────────────
    await saveScanToSupabase(prediction);

    setLoading(false);
    setActiveTab('heatmap');
  };

  const reset=()=>{
    setImage(null); setImageFile(null); setResult(null);
    setLoading(false); setRealInfectedPct(null);
    setHeatmapDataUrl(null); setSaveStatus('');
  };

  // ── Pie data ──────────────────────────────────────────────────────────────
  const getPieData=()=>{
    if(!result) return [];
    if(result.status==='healthy'||realInfectedPct===0)
      return [{name:'Healthy Area',value:100,color:'#22c55e'}];
    const infected=realInfectedPct!==null?realInfectedPct
      :result.status==='high'  ?Math.round(30+(result.confidence-70)*0.8)
      :result.status==='medium'?Math.round(15+(result.confidence-70)*0.5)
      :                          Math.round(5 +(result.confidence-70)*0.3);
    const c=Math.min(Math.max(infected,3),90);
    return [
      {name:'Infected Area',value:c,      color:resultStyles[result.status]?.pieColor??'#ef4444'},
      {name:'Healthy Area', value:100-c,  color:'#22c55e'},
    ];
  };

  const style=result?resultStyles[result.status]:null;
  const ResultIcon=style?.icon;
  const pieData=getPieData();

  const imgBoxStyle={height:'280px',display:'flex',alignItems:'center',justifyContent:'center',backgroundColor:'#111827',padding:'12px'};
  const imgStyle={maxWidth:'100%',maxHeight:'256px',width:'auto',height:'auto',objectFit:'contain',borderRadius:'10px',display:'block'};

  return (
    <div className="h-full overflow-y-auto bg-gray-950 p-6">

      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-white">CropSense</h1>
          <p className="text-gray-400 text-sm mt-0.5">Tomato & Grape disease detection — PlantVillage dataset</p>
        </div>
        <div className="flex items-center gap-2">
          {/* ML backend status indicator */}
          {mlOnline !== null && (
            <span className={`text-xs px-2.5 py-1.5 rounded-full border flex items-center gap-1.5 font-medium
              ${mlOnline
                ? 'bg-green-500/20 text-green-300 border-green-500/30'
                : 'bg-yellow-500/20 text-yellow-300 border-yellow-500/30'}`}>
              {mlOnline ? <Wifi size={11}/> : <WifiOff size={11}/>}
              {mlOnline ? 'ML Online' : 'Demo Mode'}
            </span>
          )}
          <span className="text-xs px-3 py-1.5 rounded-full border bg-red-500/20 text-red-300 border-red-500/30 font-medium">🍅 Tomato</span>
          <span className="text-xs px-3 py-1.5 rounded-full border bg-purple-500/20 text-purple-300 border-purple-500/30 font-medium">🍇 Grape</span>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">

        {/* ── LEFT ── */}
        <div className="flex flex-col gap-4">

          {!image ? (
            <div
              onDragOver={(e)=>{e.preventDefault();setDragging(true);}}
              onDragLeave={()=>setDragging(false)}
              onDrop={handleDrop}
              onClick={()=>fileInputRef.current.click()}
              className={`border-2 border-dashed rounded-2xl flex flex-col items-center
                justify-center gap-4 cursor-pointer transition-all min-h-64 p-10
                ${dragging?'border-green-400 bg-green-500/10':'border-gray-700 hover:border-gray-500 bg-gray-900/50'}`}
            >
              <div className="w-16 h-16 rounded-2xl bg-gray-800 flex items-center justify-center">
                <Upload size={28} className="text-gray-400"/>
              </div>
              <div className="text-center">
                <p className="text-white font-medium">Drop your plant leaf image here</p>
                <p className="text-gray-500 text-sm mt-1">or click to browse</p>
                <p className="text-gray-600 text-xs mt-3">Best results: tomato or grape leaf photos</p>
              </div>
              <input ref={fileInputRef} type="file" accept="image/*" className="hidden"
                onChange={(e)=>handleFile(e.target.files[0])}/>
            </div>
          ) : (
            <div className="flex flex-col gap-3">

              {/* Tabs */}
              {result && (
                <div className="flex gap-2">
                  <button onClick={()=>setActiveTab('heatmap')}
                    className={`flex-1 py-2 rounded-xl text-sm font-medium transition-all
                      ${activeTab==='heatmap'?'bg-red-500/20 text-red-300 border border-red-500/30':'bg-gray-900 text-gray-500 border border-gray-800 hover:text-gray-300'}`}>
                    🔴 Infection Heatmap
                  </button>
                  <button onClick={()=>setActiveTab('chart')}
                    className={`flex-1 py-2 rounded-xl text-sm font-medium transition-all
                      ${activeTab==='chart'?'bg-green-500/20 text-green-300 border border-green-500/30':'bg-gray-900 text-gray-500 border border-gray-800 hover:text-gray-300'}`}>
                    🥧 Infection Chart
                  </button>
                </div>
              )}

              {/* Heatmap panel — always mounted, hidden on chart tab */}
              <div className={`rounded-2xl overflow-hidden border border-gray-800 bg-gray-900 ${result&&activeTab==='chart'?'hidden':'block'}`}>
                {!result && (
                  <div style={imgBoxStyle}>
                    <img src={image} alt="uploaded leaf" style={imgStyle}/>
                  </div>
                )}
                {result && (
                  <div style={imgBoxStyle}>
                    {heatmapDataUrl
                      ? <img src={heatmapDataUrl} alt="infection heatmap" style={imgStyle}/>
                      : <div className="flex flex-col items-center gap-2">
                          <Loader size={24} className="text-green-400 animate-spin"/>
                          <p className="text-gray-500 text-xs">Generating heatmap...</p>
                        </div>
                    }
                  </div>
                )}
                <div className="px-4 py-2 border-t border-gray-800 flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    {result
                      ? <><span className="w-2 h-2 rounded-full bg-red-500"/><p className="text-xs text-red-400">Red = infected · Dotted circles = zones</p></>
                      : <p className="text-xs text-gray-500">✓ Image loaded — click Analyze</p>
                    }
                  </div>
                  <div className="flex items-center gap-2">
                    {result&&realInfectedPct!==null&&(
                      <p className="text-xs font-semibold text-red-300">{realInfectedPct}% infected</p>
                    )}
                    <button onClick={reset}
                      className="w-7 h-7 bg-gray-800 hover:bg-red-500/80 rounded-full flex items-center justify-center transition-colors">
                      <X size={14} className="text-white"/>
                    </button>
                  </div>
                </div>
              </div>

              {/* Chart panel */}
              {result&&activeTab==='chart'&&(
                <div className="bg-gray-900 border border-gray-800 rounded-2xl p-4">
                  <p className="text-white font-semibold text-sm mb-0.5">Leaf Infection Analysis</p>
                  <p className="text-gray-500 text-xs mb-3">Based on real pixel color analysis</p>
                  <ResponsiveContainer width="100%" height={200}>
                    <PieChart>
                      <Pie data={pieData} cx="50%" cy="50%" outerRadius={80} innerRadius={38}
                        dataKey="value" labelLine={false} label={CustomPieLabel}
                        strokeWidth={0} animationBegin={0} animationDuration={600}>
                        {pieData.map((e,i)=><Cell key={i} fill={e.color}/>)}
                      </Pie>
                      <Tooltip formatter={(v)=>[`${v}%`,'']}
                        contentStyle={{backgroundColor:'#111827',border:'1px solid #374151',borderRadius:'12px',color:'#fff',fontSize:'13px'}}/>
                      <Legend formatter={(v)=><span style={{color:'#9ca3af',fontSize:'12px'}}>{v}</span>}/>
                    </PieChart>
                  </ResponsiveContainer>
                  <div className="flex justify-around mt-1 border-t border-gray-800 pt-3">
                    {pieData.map((d)=>(
                      <div key={d.name} className="text-center">
                        <div className="w-3 h-3 rounded-full mx-auto mb-1" style={{backgroundColor:d.color}}/>
                        <p className="text-white font-bold text-xl">{d.value}%</p>
                        <p className="text-gray-500 text-xs mt-0.5">{d.name}</p>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Analyze button */}
          <button onClick={analyzeImage} disabled={!image||loading}
            className={`w-full py-3.5 rounded-2xl font-semibold text-white flex items-center justify-center gap-2 transition-all
              ${image&&!loading?'bg-green-500 hover:bg-green-400 shadow-lg shadow-green-500/20':'bg-gray-800 text-gray-600 cursor-not-allowed'}`}>
            {loading?<><Loader size={18} className="animate-spin"/>Analyzing with AI...</>:<><ShieldCheck size={18}/>Analyze Plant Disease</>}
          </button>

          {/* Save status */}
          {saveStatus==='saving' && <p className="text-center text-gray-500 text-xs flex items-center justify-center gap-1"><Loader size={10} className="animate-spin"/>Saving to your history...</p>}
          {saveStatus==='saved'  && <p className="text-center text-green-400 text-xs">✓ Saved to your personal history</p>}
          {saveStatus==='error'  && <p className="text-center text-red-400 text-xs">⚠ Could not save — check Supabase table setup</p>}

          {/* Loading steps */}
          {loading&&(
            <div className="bg-gray-900 border border-gray-800 rounded-2xl p-4 space-y-2">
              {['Preprocessing image (224×224)','Running MobileNetV2 inference',
                'Matching PlantVillage classes','Scanning pixels for infection zones',
                'Saving to your personal history'].map((step)=>(
                <div key={step} className="flex items-center gap-2">
                  <div className="w-1.5 h-1.5 rounded-full bg-green-400 animate-pulse"/>
                  <p className="text-gray-500 text-xs">{step}</p>
                </div>
              ))}
            </div>
          )}

          {/* Demo mode info — not an error, just info */}
          {!loading && mlOnline===false && (
            <div className="bg-gray-900 border border-gray-800 rounded-2xl p-3 flex items-start gap-2">
              <WifiOff size={14} className="text-yellow-400 shrink-0 mt-0.5"/>
              <div>
                <p className="text-yellow-300 text-xs font-medium">Demo Mode Active</p>
                <p className="text-gray-500 text-xs mt-0.5">
                  Python ML server is offline. Results are simulated but still saved to your history.
                  Run <span className="font-mono text-gray-400">python main.py</span> to enable real detection.
                </p>
              </div>
            </div>
          )}
        </div>

        {/* ── RIGHT: Results ── */}
        <div className="flex flex-col gap-4">

          {!result&&!loading&&(
            <div className="h-full min-h-64 flex flex-col items-center justify-center gap-3 bg-gray-900/50 rounded-2xl border border-gray-800">
              <Leaf size={32} className="text-gray-700"/>
              <p className="text-gray-500 text-sm">Upload a leaf image to detect disease</p>
              <p className="text-gray-600 text-xs">Results saved to your personal history</p>
            </div>
          )}

          {result&&style&&(
            <>
              <div className={`rounded-2xl border ${style.border} ${style.bg} p-5`}>
                <div className="flex items-start gap-3 mb-4">
                  <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${style.bg} border ${style.border}`}>
                    <ResultIcon size={20} className={style.text}/>
                  </div>
                  <div className="flex-1">
                    <p className="text-white font-semibold text-lg leading-tight">{result.disease}</p>
                    <div className="flex gap-2 mt-1 flex-wrap">
                      <span className={`text-xs px-2 py-0.5 rounded-full border font-medium ${style.badge}`}>
                        {result.severity==='None'?'✓ Healthy':`⚠ ${result.severity} Severity`}
                      </span>
                      {result.crop&&(
                        <span className={`text-xs px-2 py-0.5 rounded-full border font-medium ${cropStyle[result.crop]}`}>
                          {result.crop==='Tomato'?'🍅':'🍇'} {result.crop}
                        </span>
                      )}
                      {/* Show if result is from demo */}
                      {mlOnline===false&&(
                        <span className="text-xs px-2 py-0.5 rounded-full border font-medium bg-yellow-500/20 text-yellow-300 border-yellow-500/30">
                          Demo result
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                <div>
                  <div className="flex justify-between text-xs mb-1.5">
                    <span className="text-gray-400">Model confidence</span>
                    <span className={`font-bold ${style.text}`}>{result.confidence}%</span>
                  </div>
                  <div className="h-2 bg-gray-800 rounded-full overflow-hidden">
                    <div className={`h-full rounded-full transition-all duration-1000 ${style.bar}`} style={{width:`${result.confidence}%`}}/>
                  </div>
                </div>

                {result.status!=='healthy'&&realInfectedPct!==null&&(
                  <div className="mt-4 pt-3 border-t border-gray-800">
                    <div className="flex justify-between items-center mb-1.5">
                      <span className="text-gray-400 text-sm">Infected leaf area</span>
                      <span className={`font-bold text-lg ${style.text}`}>{realInfectedPct}%</span>
                    </div>
                    <div className="h-2 bg-gray-800 rounded-full overflow-hidden">
                      <div className={`h-full rounded-full transition-all duration-1000 ${style.bar}`} style={{width:`${realInfectedPct}%`}}/>
                    </div>
                    <p className="text-gray-600 text-xs mt-1">From pixel color analysis</p>
                  </div>
                )}

                {result.top3&&(
                  <div className="mt-3 pt-3 border-t border-gray-800">
                    <p className="text-gray-500 text-xs mb-2">Top 3 predictions</p>
                    {result.top3.map((item,i)=>(
                      <div key={i} className="flex justify-between text-xs py-1">
                        <span className={i===0?'text-white font-medium':'text-gray-600'}>
                          {i===0?'→ ':'    '}{item.disease}
                        </span>
                        <span className={i===0?style.text:'text-gray-700'}>{item.confidence}%</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="bg-gray-900 border border-gray-800 rounded-2xl p-5">
                <h3 className="text-white font-semibold mb-3 flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full bg-green-400"/>
                  Recommended Treatment
                </h3>
                <ul className="space-y-2">
                  {(result.treatments||[]).map((tip,i)=>(
                    <li key={i} className="flex items-start gap-2 text-sm text-gray-400">
                      <span className="text-green-500 mt-0.5 shrink-0 font-bold">{i+1}.</span>
                      {tip}
                    </li>
                  ))}
                </ul>
              </div>

              <div className="bg-gray-900/50 border border-gray-800 rounded-xl p-3 flex justify-between">
                <span className="text-gray-600 text-xs">Model: MobileNetV2</span>
                <span className="text-gray-600 text-xs">Dataset: PlantVillage</span>
              </div>

              <button onClick={reset}
                className="w-full py-3 rounded-2xl border border-gray-700 text-gray-400 hover:text-white hover:border-gray-500 transition-colors text-sm">
                Analyze another image
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

export default CropSenseLegacy;
