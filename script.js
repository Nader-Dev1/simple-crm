const STORAGE_KEY = 'yawmiya_v2';
let state = { days: {} };
let activeDate = '';
let activeTab = 'appt';
const dayNames = ['الأحد','الاثنين','الثلاثاء','الأربعاء','الخميس','الجمعة','السبت'];
const monthNames = ['يناير','فبراير','مارس','أبريل','مايو','يونيو','يوليو','أغسطس','سبتمبر','أكتوبر','نوفمبر','ديسمبر'];

function todayStr() {
  const d = new Date(); 
  return d.toISOString().split('T')[0];
}
function fmtDate(iso) {
  const d = new Date(iso+'T00:00:00');
  return `${dayNames[d.getDay()]} ${d.getDate()} ${monthNames[d.getMonth()]} ${d.getFullYear()}`;
}
function fmt(n) { return (parseFloat(n)||0).toLocaleString('ar-SA',{minimumFractionDigits:0,maximumFractionDigits:2}); }

function getDay(date) {
  if(!state.days[date]) state.days[date] = {appt:[],exp:[],inc:[],inv:[]};
  return state.days[date];
}
function saveState() { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); }
function loadState() {
  try { const s=localStorage.getItem(STORAGE_KEY); if(s) state=JSON.parse(s); } catch(e){}
}

// ─── INIT ─────────────────────────────────────────────────
window.addEventListener('DOMContentLoaded', () => {
  loadState();
  const dp = document.getElementById('active-date');
  activeDate = todayStr();
  dp.value = activeDate;
  dp.addEventListener('change', e => { activeDate = e.target.value; renderAll(); });
  renderAll();
});

function renderAll() {
  renderTables();
  renderCounts();
  renderSidebar();
  renderReport();
  renderHistory();
}

// ─── TABS ─────────────────────────────────────────────────
function switchTab(tab) {
  document.querySelectorAll('.tab-panel').forEach(p=>p.classList.remove('active'));
  document.querySelectorAll('.tab-btn').forEach(b=>b.classList.remove('active'));
  document.getElementById('panel-'+tab).classList.add('active');
  document.getElementById('tab-'+tab).classList.add('active');
  activeTab = tab;
  if(tab==='report') renderReport();
  if(tab==='history') renderHistory();
}

// ─── ADD ROW ──────────────────────────────────────────────
function addRow(type) {
  const d = getDay(activeDate);
  if(type==='appt') {
    const client=v('a-client'),service=v('a-service');
    if(!client||!service){toast('❌ الاسم ونوع الخدمة مطلوبان');return;}
    d.appt.push({id:uid(),client,phone:v('a-phone'),loc:v('a-loc'),service,status:v('a-status'),amount:parseFloat(v('a-amount'))||0,pay:v('a-pay'),note:v('a-note')});
    clearF(['a-client','a-phone','a-loc','a-service','a-amount','a-note']);
  } else if(type==='exp') {
    const name=v('e-name'),amount=parseFloat(v('e-amount'));
    if(!name||!amount){toast('❌ البيان والمبلغ مطلوبان');return;}
    d.exp.push({id:uid(),name,company:v('e-company'),amount,type:v('e-type'),pay:v('e-pay'),note:v('e-note')});
    clearF(['e-name','e-company','e-amount','e-note']);
  } else if(type==='inc') {
    const name=v('i-name'),amount=parseFloat(v('i-amount'));
    if(!name||!amount){toast('❌ البيان والمبلغ مطلوبان');return;}
    d.inc.push({id:uid(),name,client:v('i-client'),amount,type:v('i-type'),pay:v('i-pay'),note:v('i-note')});
    clearF(['i-name','i-client','i-amount','i-note']);
  } else if(type==='inv') {
    const name=v('v-name'),qty=parseInt(v('v-qty'));
    if(!name||!qty){toast('❌ اسم المنتج والكمية مطلوبان');return;}
    const rem=parseInt(v('v-rem'))||qty;
    d.inv.push({id:uid(),name,qty,rem,unit:v('v-unit'),supplier:v('v-sup'),note:v('v-note')});
    clearF(['v-name','v-qty','v-rem','v-unit','v-sup','v-note']);
  }
  saveState();
  renderAll();
  toast('✅ تم الإضافة');
}

function delRow(type,id) {
  const d=getDay(activeDate);
  d[type]=d[type].filter(r=>r.id!==id);
  saveState();renderAll();
}

// ─── RENDER TABLES ────────────────────────────────────────
function renderTables() {
  const d=getDay(activeDate);
  // Appointments
  const at=document.getElementById('appt-table');
  let expTotal=0;
  if(!d.appt.length){at.innerHTML=`<tr><td colspan="10" class="empty"><div class="e-icon">📅</div><p>لا توجد مواعيد بعد</p></td></tr>`}
  else{
    at.innerHTML=d.appt.map((r,i)=>{
      const sc=r.status.includes('تنفيذ')?'badge-green':r.status.includes('قيد')?'badge-yellow':'badge-red';
      expTotal+=(r.amount||0);
      return `<tr><td>${i+1}</td><td><b>${r.client}</b></td><td dir="ltr">${r.phone||'—'}</td><td>${r.loc||'—'}</td><td>${r.service}</td>
      <td><span class="badge ${sc}">${r.status}</span></td>
      <td>${r.amount?fmt(r.amount)+' ر.س':'—'}</td><td>${r.pay}</td><td>${r.note||'—'}</td>
      <td><button class="btn btn-red btn-sm" onclick="delRow('appt','${r.id}')">✕</button></td></tr>`;
    }).join('');
    document.getElementById('appt-total-badge').textContent=`إجمالي: ${fmt(expTotal)} ر.س`;
  }
  // Expenses
  const et=document.getElementById('exp-table');let etot=0;
  if(!d.exp.length){et.innerHTML=`<tr><td colspan="8" class="empty"><div class="e-icon">📤</div><p>لا توجد مصروفات</p></td></tr>`}
  else{et.innerHTML=d.exp.map((r,i)=>{etot+=r.amount;return`<tr><td>${i+1}</td><td><b>${r.name}</b></td><td>${r.company||'—'}</td><td>${r.type}</td><td style="color:var(--red);font-weight:700">${fmt(r.amount)} ر.س</td><td>${r.pay}</td><td>${r.note||'—'}</td><td><button class="btn btn-red btn-sm" onclick="delRow('exp','${r.id}')">✕</button></td></tr>`;}).join('');
    document.getElementById('exp-total-badge').textContent=`الإجمالي: ${fmt(etot)} ر.س`;}
  // Income
  const it=document.getElementById('inc-table');let itot=0;
  if(!d.inc.length){it.innerHTML=`<tr><td colspan="8" class="empty"><div class="e-icon">📥</div><p>لا توجد إيرادات</p></td></tr>`}
  else{it.innerHTML=d.inc.map((r,i)=>{itot+=r.amount;return`<tr><td>${i+1}</td><td><b>${r.name}</b></td><td>${r.client||'—'}</td><td>${r.type}</td><td style="color:var(--green);font-weight:700">${fmt(r.amount)} ر.س</td><td>${r.pay}</td><td>${r.note||'—'}</td><td><button class="btn btn-red btn-sm" onclick="delRow('inc','${r.id}')">✕</button></td></tr>`;}).join('');
    document.getElementById('inc-total-badge').textContent=`الإجمالي: ${fmt(itot)} ر.س`;}
  // Inventory
  const vt=document.getElementById('inv-table');
  if(!d.inv.length){vt.innerHTML=`<tr><td colspan="8" class="empty"><div class="e-icon">📦</div><p>لا توجد أصناف</p></td></tr>`}
  else{vt.innerHTML=d.inv.map((r,i)=>`<tr><td>${i+1}</td><td><b>${r.name}</b></td><td>${r.qty}</td><td>${r.rem}</td><td>${r.unit||'—'}</td><td>${r.supplier||'—'}</td><td>${r.note||'—'}</td><td><button class="btn btn-red btn-sm" onclick="delRow('inv','${r.id}')">✕</button></td></tr>`).join('');}
}

function renderCounts() {
  const d=getDay(activeDate);
  document.getElementById('cnt-appt').textContent=d.appt.length;
  document.getElementById('cnt-exp').textContent=d.exp.length;
  document.getElementById('cnt-inc').textContent=d.inc.length;
  document.getElementById('cnt-inv').textContent=d.inv.length;
}

// ─── SIDEBAR ─────────────────────────────────────────────
function renderSidebar() {
  const sb=document.getElementById('sidebar-days');
  const keys=Object.keys(state.days).sort((a,b)=>b.localeCompare(a));
  if(!keys.length){sb.innerHTML='<p style="padding:16px;color:var(--muted);font-size:12px;text-align:center">لا توجد أيام محفوظة</p>';return;}
  sb.innerHTML=keys.map(k=>{
    const d=state.days[k];
    const exp=d.exp.reduce((s,r)=>s+r.amount,0),inc=d.inc.reduce((s,r)=>s+r.amount,0);
    const net=inc-exp;const active=k===activeDate?'active':'';
    return `<div class="day-item ${active}" onclick="loadDay('${k}')">
      <div>
        <div class="day-date">${fmtDate(k).split(' ').slice(0,2).join(' ')}</div>
        <div class="day-stats">${d.appt.length} موعد · ${net>=0?'+':''}${fmt(net)} ر.س</div>
      </div>
      <span class="day-del" onclick="event.stopPropagation();deleteDay('${k}')" title="حذف">✕</span>
    </div>`;
  }).join('');
}

function loadDay(date) {
  activeDate=date;
  document.getElementById('active-date').value=date;
  renderAll();
  toast('📅 '+fmtDate(date));
}
function deleteDay(date) {
  if(!confirm('حذف بيانات '+fmtDate(date)+'؟')) return;
  delete state.days[date]; saveState(); renderAll(); toast('🗑 تم الحذف');
}

// ─── SAVE ─────────────────────────────────────────────────
function saveCurrentDay() {
  getDay(activeDate);
  saveState();
  renderAll();
  toast('✅ تم الحفظ ليوم '+fmtDate(activeDate));
}

// ─── REPORT ──────────────────────────────────────────────
function renderReport() {
  const d=getDay(activeDate);
  document.getElementById('report-title').textContent='تقرير '+fmtDate(activeDate);
  const expTotal=d.exp.reduce((s,r)=>s+r.amount,0);
  const incTotal=d.inc.reduce((s,r)=>s+r.amount,0);
  const net=incTotal-expTotal;
  const done=d.appt.filter(r=>r.status.includes('تنفيذ')).length;
  document.getElementById('stat-row').innerHTML=`
    <div class="stat-box blue"><div class="s-label">المواعيد</div><div class="s-val">${d.appt.length}</div><div class="s-sub">${done} منجز</div></div>
    <div class="stat-box green"><div class="s-label">الإيرادات</div><div class="s-val">${fmt(incTotal)}</div><div class="s-sub">ر.س</div></div>
    <div class="stat-box red"><div class="s-label">المصروفات</div><div class="s-val">${fmt(expTotal)}</div><div class="s-sub">ر.س</div></div>
    <div class="stat-box ${net>=0?'green':'red'}"><div class="s-label">الصافي</div><div class="s-val" style="color:${net>=0?'var(--green)':'var(--red)'}">${net>=0?'+':''}${fmt(net)}</div><div class="s-sub">ر.س</div></div>`;
  document.getElementById('net-box-container').innerHTML=`
    <div class="net-box ${net>=0?'profit':'loss'}">
      <span class="n-label">${net>=0?'✅ ربح اليوم':'❌ خسارة اليوم'}</span>
      <span class="n-val" style="color:${net>=0?'var(--green)':'var(--red)'}">${net>=0?'+':''}${fmt(net)} ر.س</span>
    </div>`;
  const ra=document.getElementById('r-appt');
  ra.innerHTML=d.appt.length?d.appt.map((r,i)=>`<tr><td>${i+1}</td><td>${r.client}</td><td dir="ltr">${r.phone||'—'}</td><td>${r.loc||'—'}</td><td>${r.service}</td><td>${r.status}</td><td>${r.amount?fmt(r.amount)+' ر.س':'—'}</td><td>${r.pay}</td></tr>`).join(''):`<tr><td colspan="8" class="empty">لا توجد مواعيد</td></tr>`;
  const re=document.getElementById('r-exp');
  re.innerHTML=d.exp.length?d.exp.map(r=>`<tr><td>${r.name}${r.company?' ('+r.company+')':''}</td><td>${r.type}</td><td style="color:var(--red);font-weight:700">${fmt(r.amount)} ر.س</td></tr>`).join('')+`<tr style="font-weight:700;background:#fee2e2"><td colspan="2">الإجمالي</td><td style="color:var(--red)">${fmt(expTotal)} ر.س</td></tr>`:`<tr><td colspan="3" class="empty">لا توجد مصروفات</td></tr>`;
  const ri=document.getElementById('r-inc');
  ri.innerHTML=d.inc.length?d.inc.map(r=>`<tr><td>${r.name}${r.client?' ('+r.client+')':''}</td><td>${r.type}</td><td style="color:var(--green);font-weight:700">${fmt(r.amount)} ر.س</td></tr>`).join('')+`<tr style="font-weight:700;background:#d1fae5"><td colspan="2">الإجمالي</td><td style="color:var(--green)">${fmt(incTotal)} ر.س</td></tr>`:`<tr><td colspan="3" class="empty">لا توجد إيرادات</td></tr>`;
  const rv=document.getElementById('r-inv');
  rv.innerHTML=d.inv.length?d.inv.map(r=>`<tr><td>${r.name}</td><td>${r.qty}</td><td>${r.rem}</td><td>${r.unit||'—'}</td><td>${r.supplier||'—'}</td></tr>`).join(''):`<tr><td colspan="5" class="empty">لا توجد مخزون</td></tr>`;
}

// ─── HISTORY ─────────────────────────────────────────────
function renderHistory() {
  const hg=document.getElementById('history-grid');
  const keys=Object.keys(state.days).sort((a,b)=>b.localeCompare(a));
  if(!keys.length){hg.innerHTML=`<div class="empty" style="grid-column:1/-1"><div class="e-icon">🗂</div><p>لا توجد أيام محفوظة بعد</p></div>`;return;}
  hg.innerHTML=keys.map(k=>{
    const d=state.days[k];
    const exp=d.exp.reduce((s,r)=>s+r.amount,0),inc=d.inc.reduce((s,r)=>s+r.amount,0),net=inc-exp;
    return `<div class="hist-card" onclick="loadDay('${k}')">
      <div class="hc-date">📅 ${fmtDate(k)}</div>
      <div class="hc-stats">
        <span class="hc-stat" style="background:#dbeafe;color:#1e40af">${d.appt.length} موعد</span>
        <span class="hc-stat" style="background:#d1fae5;color:#065f46">↑ ${fmt(inc)} ر.س</span>
        <span class="hc-stat" style="background:#fee2e2;color:#991b1b">↓ ${fmt(exp)} ر.س</span>
        <span class="hc-stat" style="background:${net>=0?'#d1fae5':'#fee2e2'};color:${net>=0?'#065f46':'#991b1b'}">${net>=0?'+':''}${fmt(net)} ر.س</span>
      </div>
    </div>`;
  }).join('');
}


function buildWB(dates) {
  const wb = XLSX.utils.book_new();

  dates.forEach(date => {
    const d = getDay(date);
    const label = date.replace(/-/g,'');

    // ============================
    // SHEET DATA
    // ============================
    const rows = [];

    rows.push(['نظام اليومية']);
    rows.push([`تقرير يوم ${fmtDate(date)}`]);
    rows.push([]);

    // الإيرادات
    rows.push(['الإيرادات']);
    rows.push(['البيان','العميل','النوع','المبلغ']);

    d.inc.forEach(r=>{
      rows.push([
        r.name,
        r.client || '-',
        r.type,
        r.amount
      ]);
    });

    const incTotal = d.inc.reduce((s,r)=>s+r.amount,0);

    rows.push(['','','الإجمالي',incTotal]);
    rows.push([]);

    // المصروفات
    rows.push(['المصروفات']);
    rows.push(['البيان','المورد','النوع','المبلغ']);

    d.exp.forEach(r=>{
      rows.push([
        r.name,
        r.company || '-',
        r.type,
        r.amount
      ]);
    });

    const expTotal = d.exp.reduce((s,r)=>s+r.amount,0);

    rows.push(['','','الإجمالي',expTotal]);
    rows.push([]);

    // الصافي
    const net = incTotal - expTotal;

    rows.push(['صافي اليوم', '', '', net]);

    // ============================
    // CREATE SHEET
    // ============================
    const ws = XLSX.utils.aoa_to_sheet(rows);

    // دمج خلايا العنوان
    ws['!merges'] = [
      XLSX.utils.decode_range('A1:D1'),
      XLSX.utils.decode_range('A2:D2')
    ];

    // عرض الأعمدة
    ws['!cols'] = [
      { wch: 35 },
      { wch: 25 },
      { wch: 20 },
      { wch: 18 }
    ];

    // تنسيق احترافي
    const range = XLSX.utils.decode_range(ws['!ref']);

    for(let R = range.s.r; R <= range.e.r; ++R) {
      for(let C = range.s.c; C <= range.e.c; ++C) {

        const cellRef = XLSX.utils.encode_cell({r:R,c:C});

        if(!ws[cellRef]) continue;

        ws[cellRef].s = {
          font: {
            name: 'Arial',
            sz: 12
          },
          alignment: {
            horizontal: 'center',
            vertical: 'center'
          },
          border: {
            top: {style:'thin', color:{rgb:'CCCCCC'}},
            bottom: {style:'thin', color:{rgb:'CCCCCC'}},
            left: {style:'thin', color:{rgb:'CCCCCC'}},
            right: {style:'thin', color:{rgb:'CCCCCC'}}
          }
        };

        // العنوان الرئيسي
        if(R === 0) {
          ws[cellRef].s.font = {
            bold: true,
            sz: 18,
            color: { rgb: 'FFFFFF' }
          };

          ws[cellRef].s.fill = {
            fgColor: { rgb: '0F2027' }
          };
        }

        // عنوان التقرير
        if(R === 1) {
          ws[cellRef].s.font = {
            bold: true,
            sz: 13,
            color: { rgb: 'FFFFFF' }
          };

          ws[cellRef].s.fill = {
            fgColor: { rgb: '1B6CA8' }
          };
        }

        // رؤوس الجداول
        if(
          R === 4 ||
          R === 11
        ) {
          ws[cellRef].s.font = {
            bold: true,
            color: { rgb: 'FFFFFF' }
          };

          ws[cellRef].s.fill = {
            fgColor: { rgb: '1A7A4A' }
          };
        }
      }
    }

    XLSX.utils.book_append_sheet(wb, ws, `تقرير_${label}`);
  });

  return wb;
}



function exportExcel() {
  const wb=buildWB([activeDate]);
  XLSX.writeFile(wb, `يومية_${activeDate}.xlsx`);
  toast('✅ تم تصدير Excel');
}
function exportAllExcel() {
  const keys=Object.keys(state.days).sort();
  if(!keys.length){toast('❌ لا توجد بيانات');return;}
  const wb=buildWB(keys);
  XLSX.writeFile(wb, `يومية_كامل_${todayStr()}.xlsx`);
  toast('✅ تم تصدير الكل');
}

// ─── EXPORT PDF (print-based) ─────────────────────────────
function exportPDF() {
  const d=getDay(activeDate);
  const expTotal=d.exp.reduce((s,r)=>s+r.amount,0);
  const incTotal=d.inc.reduce((s,r)=>s+r.amount,0);
  const net=incTotal-expTotal;
  const win=window.open('','_blank');
  win.document.write(`<!DOCTYPE html><html lang="ar" dir="rtl"><head><meta charset="UTF-8">
  <style>
    @import url('https://fonts.googleapis.com/css2?family=IBM+Plex+Sans+Arabic:wght@400;600;700&display=swap');
    body{font-family:'IBM Plex Sans Arabic',sans-serif;margin:0;padding:20px;color:#1a1a2e;font-size:12px}
    h1{font-size:18px;margin-bottom:4px} .sub{color:#6b7280;font-size:12px;margin-bottom:16px}
    .stat-row{display:grid;grid-template-columns:repeat(4,1fr);gap:10px;margin-bottom:14px}
    .stat{border:1px solid #e2e8f0;border-radius:8px;padding:10px;text-align:center}
    .stat .lbl{font-size:10px;color:#6b7280} .stat .val{font-size:16px;font-weight:700}
    table{width:100%;border-collapse:collapse;margin-bottom:14px;font-size:11px}
    th{background:#f1f5f9;padding:6px 8px;text-align:right;font-weight:600;border:1px solid #e2e8f0}
    td{padding:5px 8px;border:1px solid #e2e8f0}
    h2{font-size:13px;margin:12px 0 6px;color:#0f2027}
    .net{padding:10px 14px;border-radius:8px;display:flex;justify-content:space-between;margin-bottom:14px;font-weight:700}
    .profit{background:#d1fae5} .loss{background:#fee2e2}
    @media print{body{padding:10px}}
  </style></head><body>
  <h1>📋 التقرير اليومي</h1>
  <div class="sub">${fmtDate(activeDate)}</div>
  <div class="stat-row">
    <div class="stat"><div class="lbl">المواعيد</div><div class="val">${d.appt.length}</div></div>
    <div class="stat"><div class="lbl">الإيرادات</div><div class="val" style="color:green">${fmt(incTotal)} ر.س</div></div>
    <div class="stat"><div class="lbl">المصروفات</div><div class="val" style="color:red">${fmt(expTotal)} ر.س</div></div>
    <div class="stat"><div class="lbl">الصافي</div><div class="val" style="color:${net>=0?'green':'red'}">${net>=0?'+':''}${fmt(net)} ر.س</div></div>
  </div>
  <div class="net ${net>=0?'profit':'loss'}"><span>${net>=0?'✅ ربح اليوم':'❌ خسارة اليوم'}</span><span>${net>=0?'+':''}${fmt(net)} ر.س</span></div>
  <h2>📅 المواعيد</h2>
  <table><tr><th>#</th><th>العميل</th><th>الموقع</th><th>الخدمة</th><th>الحالة</th><th>المبلغ</th><th>الدفع</th></tr>
  ${d.appt.map((r,i)=>`<tr><td>${i+1}</td><td>${r.client}</td><td>${r.loc||'—'}</td><td>${r.service}</td><td>${r.status}</td><td>${r.amount?fmt(r.amount)+' ر.س':'—'}</td><td>${r.pay}</td></tr>`).join('')||'<tr><td colspan="7" style="text-align:center;color:#999">لا توجد مواعيد</td></tr>'}
  </table>
  <div style="display:grid;grid-template-columns:1fr 1fr;gap:12px">
    <div>
      <h2>📤 المصروفات</h2>
      <table><tr><th>البيان</th><th>المورد</th><th>المبلغ</th></tr>
      ${d.exp.map(r=>`<tr><td>${r.name}</td><td>${r.company||'—'}</td><td style="color:red;font-weight:700">${fmt(r.amount)} ر.س</td></tr>`).join('')||'<tr><td colspan="3" style="text-align:center;color:#999">لا يوجد</td></tr>'}
      ${d.exp.length?`<tr style="font-weight:700;background:#fee2e2"><td colspan="2">الإجمالي</td><td style="color:red">${fmt(expTotal)} ر.س</td></tr>`:''}
      </table>
    </div>
    <div>
      <h2>📥 الإيرادات</h2>
      <table><tr><th>البيان</th><th>العميل</th><th>المبلغ</th></tr>
      ${d.inc.map(r=>`<tr><td>${r.name}</td><td>${r.client||'—'}</td><td style="color:green;font-weight:700">${fmt(r.amount)} ر.س</td></tr>`).join('')||'<tr><td colspan="3" style="text-align:center;color:#999">لا يوجد</td></tr>'}
      ${d.inc.length?`<tr style="font-weight:700;background:#d1fae5"><td colspan="2">الإجمالي</td><td style="color:green">${fmt(incTotal)} ر.س</td></tr>`:''}
      </table>
    </div>
  </div>
  <h2>📦 المخزون المستلم</h2>
  <table><tr><th>#</th><th>المنتج</th><th>الكمية</th><th>المتبقي</th><th>الوحدة</th><th>المورد</th></tr>
  ${d.inv.map((r,i)=>`<tr><td>${i+1}</td><td>${r.name}</td><td>${r.qty}</td><td>${r.rem}</td><td>${r.unit||'—'}</td><td>${r.supplier||'—'}</td></tr>`).join('')||'<tr><td colspan="6" style="text-align:center;color:#999">لا توجد أصناف</td></tr>'}
  </table>
  <script>window.onload=()=>{window.print();}<\/script>
  </body></html>`);
  win.document.close();
}

function printReport() { exportPDF(); }

function clearAll() {
  if(!confirm('مسح كل البيانات نهائياً؟')) return;
  state={days:{}}; saveState(); renderAll(); toast('🗑 تم المسح');
}

// ─── UTILS ───────────────────────────────────────────────
function uid() { return Math.random().toString(36).slice(2,9); }
function v(id) { return document.getElementById(id)?.value?.trim()||''; }
function clearF(ids) { ids.forEach(id=>{ const el=document.getElementById(id); if(el) el.value=''; }); }
function toast(msg) {
  const t=document.getElementById('toast');
  t.textContent=msg; t.classList.add('show');
  setTimeout(()=>t.classList.remove('show'),2200);
}