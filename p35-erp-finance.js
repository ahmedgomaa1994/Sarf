/* p35: ERP — النواة المالية (قيد مزدوج تلقائي)
   - القيود تتولّد في الداتابيز نفسها من اعتماد المطالبات والتحصيل (مدين العملاء / دائن الإيراد والضريبة، ثم مدين الخزينة أو البنك / دائن العملاء)
   - التقارير: ملخص، ميزان مراجعة، الإيرادات الشهرية، أعمار الديون، التحصيل حسب الطريقة والقناة، دفتر اليومية
   */
(function(){
  const n2=x=>(+x||0).toLocaleString('en-US',{minimumFractionDigits:2,maximumFractionDigits:2});
  CAPS.finance_view=['finance','view',['gm','rq','col','acct']];
  if(!MODS.find(m=>m[0]==='finance'))MODS.push(['finance','المالية (ERP)']);
  try{N17.fin=['المالية','💹',()=>'fin',()=>cap('finance_view')];if(typeof GROUP17==='object')GROUP17.fin=['fin']}catch(e){}

  /* ---- الفترة الافتراضية: من بداية السنة المالية (1 يوليو) إلى اليوم ---- */
  const fyStart=()=>{const d=new Date(),y=d.getMonth()>=6?d.getFullYear():d.getFullYear()-1;return y+'-07-01'};
  const FIN={tab:'sum',from:fyStart(),to:today(),br:''};
  const brName=id=>((BR||[]).find(b=>b.id===id)||{}).name||'';
  const TABS=[['sum','الملخص'],['tb','ميزان المراجعة'],['rev','الإيرادات'],['ar','أعمار الديون'],['col','التحصيل'],['jr','دفتر اليومية']];
  const rpc=async(fn,args)=>{const{data,error}=await sb.rpc(fn,args);if(error)throw error;return data||[]};
  const A=()=>({p_from:FIN.from,p_to:FIN.to,p_branch:FIN.br?+FIN.br:null});

  window.finGo=function(){const g=i=>document.getElementById(i);FIN.from=g('fn_from').value||FIN.from;FIN.to=g('fn_to').value||FIN.to;FIN.br=g('fn_br').value;go('fin',FIN.tab)};
  window.finTab=t=>{FIN.tab=t;go('fin',t)};
  window.finExport=function(){const d=FIN.rows;if(!d||!d.length)return alert('لا توجد بيانات');exportXlsx('مالية-'+FIN.tab+'-'+FIN.to,{[FIN.sheet||'بيانات']:[FIN.cols,...d]})};

  const table=(cols,rows,tot)=>`<div style="overflow-x:auto"><table><tr>${cols.map(c=>`<th>${c}</th>`).join('')}</tr>${rows.map(r=>`<tr>${r.map((c,i)=>`<td style="text-align:${i===0?'start':'center'}">${c}</td>`).join('')}</tr>`).join('')}${tot?`<tr style="font-weight:700;background:#eef3f9">${tot.map((c,i)=>`<td style="text-align:${i===0?'start':'center'}">${c}</td>`).join('')}</tr>`:''}</table></div>`;
  const kpi=(n,l,c)=>`<div class="c" style="margin:0 0 10px"><b style="font-size:22px;color:${c||'var(--p)'}">${n}</b><br><span class="m">${l}</span></div>`;

  R.fin=async function(tab){
    if(!cap('finance_view'))return'<div class="c m">ليست لديك صلاحية المالية.</div>';
    tab=tab||FIN.tab||'sum';FIN.tab=tab;FIN.rows=null;
    const head=`<div class="c"><h3>💹 المالية (ERP)</h3>
<div class="g"><div><label>من</label><input id="fn_from" type="date" value="${FIN.from}"></div><div><label>إلى</label><input id="fn_to" type="date" value="${FIN.to}"></div></div>
<label>الفرع</label><select id="fn_br"><option value="">كل الفروع</option>${(BR||[]).map(b=>`<option value="${b.id}"${String(b.id)===String(FIN.br)?' selected':''}>${esc(b.name)}</option>`).join('')}</select>
<div class="g"><button class="btn" onclick="finGo()">تحديث</button><button class="btn s" onclick="finExport()">⬇ تصدير Excel</button></div>
<div class="chips">${TABS.map(([k,l])=>`<span onclick="finTab('${k}')" style="cursor:pointer;${k===tab?'background:var(--pr);color:#fff':''}">${l}</span>`).join('')}</div>
<p class="m">السنة المالية تبدأ 1 يوليو. القيود تُولَّد آلياً عند اعتماد المطالبة وتسجيل التحصيل.</p></div>`;
    try{
      let body='';
      if(tab==='tb'){const d=await rpc('fin_trial_balance',A());let D=0,C=0;
        const rows=d.filter(x=>+x.debit||+x.credit).map(x=>{D+=+x.debit;C+=+x.credit;return[esc(x.code+' — '+x.name),n2(x.debit),n2(x.credit),n2(x.balance)]});
        FIN.cols=['الحساب','مدين','دائن','الرصيد (مدين − دائن)'];FIN.rows=rows.map(r=>r.map(c=>String(c).replace(/<[^>]*>/g,'')));FIN.sheet='ميزان المراجعة';
        body=`<div class="c"><h3>ميزان المراجعة</h3>${rows.length?table(FIN.cols,rows,['الإجمالي',n2(D),n2(C),n2(D-C)]):'<p class="m">لا قيود في الفترة.</p>'}<p class="m">${Math.abs(D-C)<0.005?'✅ الميزان متوازن (مدين = دائن).':'⚠ الميزان غير متوازن!'}</p></div>`}
      else if(tab==='rev'){const d=await rpc('fin_revenue_monthly',A()),months=[...new Set(d.map(x=>x.ym))].sort(),accs=[...new Map(d.map(x=>[x.code,x.name])).entries()].sort((a,b)=>a[0]<b[0]?-1:1);
        const cell=(m,c)=>d.filter(x=>x.ym===m&&x.code===c).reduce((a,x)=>a+ +x.amount,0);
        const rows=months.map(m=>[m,...accs.map(([c])=>n2(cell(m,c))),n2(accs.reduce((a,[c])=>a+cell(m,c),0))]),tot=['الإجمالي',...accs.map(([c])=>n2(months.reduce((a,m)=>a+cell(m,c),0))),n2(d.reduce((a,x)=>a+ +x.amount,0))];
        FIN.cols=['الشهر',...accs.map(([c,n])=>c+' '+n),'الإجمالي'];FIN.rows=[...rows,tot];FIN.sheet='الإيرادات';
        const byBr={};d.forEach(x=>{const k=brName(x.branch_id)||'—';byBr[k]=(byBr[k]||0)+ +x.amount});
        body=`<div class="c"><h3>الإيرادات حسب الشهر والبند (بدون الضريبة)</h3>${rows.length?table(FIN.cols,rows,tot):'<p class="m">لا إيرادات في الفترة.</p>'}</div>${Object.keys(byBr).length?`<div class="c"><h3>الإيرادات حسب الفرع</h3>${table(['الفرع','الإيراد'],Object.entries(byBr).sort((a,b)=>b[1]-a[1]).map(([k,v])=>[esc(k),n2(v)]))}</div>`:''}`}
      else if(tab==='ar'){const d=await rpc('fin_receivables',{p_asof:FIN.to,p_branch:FIN.br?+FIN.br:null});let T=[0,0,0,0,0];
        const rows=d.map(x=>{[+x.due,+x.d0_30,+x.d31_60,+x.d61_90,+x.d90p].forEach((v,i)=>T[i]+=v);return[`<a onclick="go('fd','${x.facility_id}')" style="cursor:pointer;color:var(--pr)">${esc(x.name)}</a> <span class="m">${esc(x.code||'')}</span>`,esc(brName(x.branch_id)),n2(x.due),n2(x.d0_30),n2(x.d31_60),n2(x.d61_90),n2(x.d90p)]});
        FIN.cols=['المنشأة','الفرع','إجمالي المتبقي','0–30 يوم','31–60','61–90','أكثر من 90'];FIN.rows=d.map(x=>[x.name,brName(x.branch_id),+x.due,+x.d0_30,+x.d31_60,+x.d61_90,+x.d90p]);FIN.sheet='أعمار الديون';
        body=`<div class="c"><h3>أعمار الديون حتى ${FIN.to}</h3>${rows.length?table(FIN.cols,rows,['الإجمالي ('+d.length+' منشأة)','',...T.map(n2)]):'<p class="m">لا ديون مستحقة. 🎉</p>'}<p class="m">العمر من تاريخ اعتماد المطالبة.</p></div>`}
      else if(tab==='col'){const d=await rpc('fin_collections',A());let T=0;
        const rows=d.map(x=>{T+=+x.amount;return[x.ym,esc(x.method),x.n,n2(x.amount)]});
        FIN.cols=['الشهر','طريقة التحصيل','عدد','المبلغ'];FIN.rows=d.map(x=>[x.ym,x.method,+x.n,+x.amount]);FIN.sheet='التحصيل';
        body=`<div class="c"><h3>التحصيل حسب الطريقة</h3>${rows.length?table(FIN.cols,rows,['الإجمالي','','',n2(T)]):'<p class="m">لا تحصيلات في الفترة.</p>'}</div>`}
      else if(tab==='jr'){const d=await rpc('fin_journal',{...A(),p_limit:150}),es=new Map();d.forEach(x=>{if(!es.has(x.entry_no))es.set(x.entry_no,{...x,lines:[]});es.get(x.entry_no).lines.push(x)});
        FIN.cols=['رقم القيد','التاريخ','النوع','البيان','المنشأة','الحساب','مدين','دائن'];FIN.rows=d.map(x=>[+x.entry_no,x.entry_date,x.kind==='claim'?'اعتماد مطالبة':x.kind==='payment'?'تحصيل':x.kind==='reversal'?'عكس قيد':'يدوي',x.memo,x.facility||'',x.account,+x.debit,+x.credit]);FIN.sheet='دفتر اليومية';
        const kind=k=>k==='claim'?'اعتماد مطالبة':k==='payment'?'تحصيل':k==='reversal'?'عكس قيد':'يدوي';
        body=`<div class="c"><h3>دفتر اليومية (آخر ${es.size} قيد)</h3>${[...es.values()].map(e=>`<div class="row" style="display:block"><b>#${e.entry_no}</b> · ${e.entry_date} · <span class="tag">${kind(e.kind)}</span> ${esc(e.memo||'')}${e.facility?' — '+esc(e.facility):''}${e.lines.map(l=>`<div class="m" style="padding-inline-start:14px">${+l.debit?'مدين':'دائن'} ${esc(l.account)}: <b>${n2(+l.debit||+l.credit)}</b></div>`).join('')}</div>`).join('')||'<p class="m">لا قيود في الفترة.</p>'}</div>`}
      else{ // الملخص
        const[rev,col,ar,tb,ig]=await Promise.all([rpc('fin_revenue_monthly',A()),rpc('fin_collections',A()),rpc('fin_receivables',{p_asof:FIN.to,p_branch:FIN.br?+FIN.br:null}),rpc('fin_trial_balance',A()),rpc('fin_integrity',{})]);
        const R_=rev.reduce((a,x)=>a+ +x.amount,0),C_=col.reduce((a,x)=>a+ +x.amount,0),D_=ar.reduce((a,x)=>a+ +x.due,0),vat=(tb.find(x=>x.code==='2100')||{}),bad=ig.filter(x=>!x.ok);
        const byAcc={};rev.forEach(x=>byAcc[x.code+' '+x.name]=(byAcc[x.code+' '+x.name]||0)+ +x.amount);
        FIN.cols=['البند','المبلغ'];FIN.rows=Object.entries(byAcc).map(([k,v])=>[k,v]);FIN.sheet='ملخص الإيرادات';
        body=`<div class="g">${kpi(n2(R_),'الإيرادات (بدون الضريبة)')}${kpi(n2(C_),'المحصَّل في الفترة','#1a8a4a')}${kpi(n2(D_),'المتبقي على المنشآت حتى '+FIN.to,'#c0392b')}${kpi(n2(-(+vat.balance||0)),'ضريبة القيمة المضافة المستحقة')}</div>
<div class="c"><h3>الإيرادات حسب البند</h3>${Object.keys(byAcc).length?table(['البند','المبلغ'],Object.entries(byAcc).map(([k,v])=>[esc(k),n2(v)]),['الإجمالي',n2(R_)]):'<p class="m">لا إيرادات في الفترة.</p>'}</div>
<div class="c"><h3>سلامة الدفتر</h3>${ig.map(x=>`<div class="row"><span>${x.ok?'✅':'⚠'} ${esc(x.check_name)}</span><span class="m">${esc(x.detail)}</span></div>`).join('')}${bad.length&&me.role==='gm'?'<button class="btn s" onclick="finBackfill()">إعادة ترحيل المطالبات والتحصيلات غير المسجَّلة</button>':''}</div>`}
      return head+body;
    }catch(e){return head+`<div class="c bad">تعذر تحميل التقرير: ${esc(e.message||String(e))}</div>`}};

  window.finBackfill=async function(){try{if(me.role!=='gm')return;const r=await rpc('fin_backfill',{});alert('تم الترحيل: '+JSON.stringify(r));go('fin','sum')}catch(e){err(e)}};

  (window.PARTS=window.PARTS||[]).push('p35');
})();
