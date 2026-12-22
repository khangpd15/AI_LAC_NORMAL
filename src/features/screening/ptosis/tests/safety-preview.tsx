import React, { useState } from 'react';
import { createRoot } from 'react-dom/client';
import '../../../../index.css';
import { ResultScreen } from '../components/result/ResultScreen';
import { MeasurementDetails } from '../components/result/MeasurementDetails';
import { QualityErrorModal } from '../components/common/QualityErrorModal';
import { useScreeningApi } from '../hooks/useScreeningApi';
import { validSafetyPayload } from './safety-fixture';
import type { MeasurementPayload, QualityRejection } from '../types/api-contracts';

// Development-only fixture page. Requests below are mocked in this tab; no photos are transmitted.
if (!import.meta.env.DEV) throw new Error('QA preview is development-only');
const realFetch=window.fetch.bind(window);
window.fetch=async (input, init) => {
  if(String(input).endsWith('/api/v1/screening/analyze') && init?.body instanceof FormData) {
    const name=(init.body.get('file') as File).name;
    const payload=validSafetyPayload();payload.session_id=name;
    await new Promise(resolve=>setTimeout(resolve,name==='slow.png'?300:20));
    if(name==='rejected.png') return new Response(JSON.stringify({error_code:'QUALITY_GATE_REJECTED',rejection_reason:'REFLEX_UNDETERMINED',rejection_message_vi:'Chưa xác định được phản quang; không có kết quả sàng lọc.'}),{status:422});
    if(name==='malformed.png') return new Response(JSON.stringify({triage_result:{tier:'TIER_C'}}),{status:200});
    return new Response(JSON.stringify(payload),{status:200});
  }
  return realFetch(input,init);
};

function Preview() {
  const [payload,setPayload]=useState<MeasurementPayload|null>(validSafetyPayload);
  const [detailsOnly,setDetailsOnly]=useState(false);
  const [rejection,setRejection]=useState<QualityRejection|null>(null);
  const [log,setLog]=useState('Sẵn sàng');
  const { analyzeImage }=useScreeningApi();
  const select=(mode:string)=>{
    const next=validSafetyPayload();setRejection(null);setDetailsOnly(mode==='unknown');
    if(mode==='missing'||mode==='unknown') {
      next.measurements.right_eye_od.mrd1_mm=null;next.measurements.left_eye_os.mrd1_mm=null;
      next.bilateral_comparison.delta_mrd1_mm=null;next.bilateral_comparison.delta_brow_px=null;
      next.triage_result!.tier='TIER_C';
    }
    if(mode==='brow') next.bilateral_comparison.delta_brow_px=null;
    setPayload(next);
  };
  const request=async(name:string)=>{
    setPayload(null);setDetailsOnly(false);setRejection(null);
    try {const result=await analyzeImage(new File(['qa'],name,{type:'image/png'}));setPayload(result);setLog('Hiển thị: '+result.session_id);}
    catch(error) { if((error as Error).name==='AbortError') return;setRejection((error as {rejection:QualityRejection}).rejection);setLog('Đã chặn kết quả không hợp lệ'); }
  };
  const overlap=async()=>{
    setRejection(null);setDetailsOnly(false);setLog('Đang thử request overlap');
    await Promise.all([request('slow.png'),request('fast.png')]);
  };
  return <main className="max-w-4xl mx-auto p-6 space-y-4 text-[#00545D]">
    <h1 className="text-2xl font-bold">QA giả lập — không dùng để sàng lọc</h1>
    <p>Trang kiểm tra local; không tải ảnh hoặc gửi dữ liệu tới backend.</p>
    <nav className="flex flex-wrap gap-2">{[
      ['valid','Payload hợp lệ'],['missing','MRD1 null + Tier C'],['brow','Thiếu cung mày'],['unknown','Comparison thiếu dữ liệu'],
    ].map(([mode,label])=><button className="border p-2 rounded" key={mode} onClick={()=>select(mode)}>{label}</button>)}
      <button className="border p-2 rounded" onClick={()=>request('rejected.png')}>HTTP 422</button>
      <button className="border p-2 rounded" onClick={()=>request('malformed.png')}>HTTP 200 sai schema</button>
      <button className="border p-2 rounded" onClick={overlap}>Request overlap</button>
    </nav>
    <p role="status">{log}</p>
    {rejection && <QualityErrorModal rejection={rejection} onRetry={()=>setRejection(null)} onClose={()=>setRejection(null)}/>}
    {payload && (detailsOnly?<MeasurementDetails payload={payload}/>:<ResultScreen payload={payload} selectedFile={null} onReset={()=>select('valid')}/>)}
  </main>;
}
const root=createRoot(document.getElementById('root')!);
root.render(<Preview/>);
if(import.meta.hot) import.meta.hot.dispose(()=>{
  root.unmount();
  window.fetch=realFetch;
});
