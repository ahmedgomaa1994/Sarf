/* p30: مطالبة تكلفة تحليل عينة (نموذج الإكسيل) + الترحيل التراكمي للمستحقات السابقة
   + إصدار مطالبة رسوم المعاينة تلقائياً بعد إدخال نتيجة العينة (مرة واحدة لكل منشأة)
   - المبالغ كلها معطيات قابلة للتعديل: رسوم أخذ العينة، تكاليف التحليل، المستحقات السابقة
   - العمليات ثابتة: المصاريف الإدارية = نسبة × رسوم أخذ العينة، الضريبة = نسبة × (رسوم العينة+الإدارية+التحليل) فقط،
     الخانة = المستحقات السابقة المرحَّلة، الإجمالي = الخانة + المجموع قبل الضريبة + الضريبة */
(function(){
  const CO='شركة مياه الشرب والصرف الصحى بالقليوبية',DEPT='الادارة العامة للتحكم فى الصرف الصناعى';
  const n2=x=>(+x||0).toLocaleString('en-US',{minimumFractionDigits:2,maximumFractionDigits:2});
  const dmy=d=>{const m=String(d||'').slice(0,10).match(/^(\d{4})-(\d{2})-(\d{2})$/);return m?m[3]+' / '+m[2]+' / '+m[1]:'&nbsp;&nbsp;&nbsp;/&nbsp;&nbsp;&nbsp;/&nbsp;&nbsp;&nbsp;'};
  const dts=s=>String(s||'').split(/[،,\s]+/).filter(Boolean).map(x=>/^\d{4}-\d{2}-\d{2}$/.test(x)?dmy(x):esc(x)).join(' ، ');
  /* الأسعار من الإعدادات (قابلة للتغيير) وبقيم افتراضية إن لم تُسجَّل بعد */
  const FS=()=>+(FEE.sample_fee!=null?FEE.sample_fee:250),FA=()=>+(FEE.analysis_fee!=null?FEE.analysis_fee:310),AP=()=>+(FEE.admin_pct!=null?FEE.admin_pct:20),VP=()=>+(FEE.vat_pct!=null?FEE.vat_pct:14);
  const adm=(fs,ap)=>r2(fs*ap/100);
  /* بنود العينة الواحدة (موسومة ليعرف النموذج أنواعها) */
  const sLines=(code,d,fs,fa,ap)=>[
    {description:'رسوم أخذ العينة '+code+(d?' (جمع '+d+')':''),amount:r2(fs),extra:{k:'sample_fee',code,d}},
    {description:'مصاريف إدارية '+ap+'% على رسوم أخذ العينة '+code,amount:adm(fs,ap),extra:{k:'admin',code}},
    {description:'تكاليف تحليل العينة '+code,amount:r2(fa),extra:{k:'analysis',code,d}}];
  /* العمليات الثابتة */
  const calc=(n,fs,fa,ap,vp,prev)=>{const S=r2(n*fs),A=r2(n*adm(fs,ap)),N=r2(n*fa),sub=r2(S+A+N),vat=r2(sub*vp/100),box=r2(prev);
    return{n,S,A,N,SA:r2(S+A),sub,vat,total:r2(sub+vat),prev:r2(prev),box,grand:r2(box+sub+vat),ap,vp}};

  if(!document.getElementById('an30css')){const s=document.createElement('style');s.id='an30css';s.textContent=
  '.an30{font-family:Tahoma,Arial,"Segoe UI",sans-serif;color:#000;background:#fff;line-height:1.8;font-size:14px;text-align:right}'+
  '.an30.scr{border:1px solid #cdd6e3;border-radius:8px;padding:16px;max-width:794px;margin:8px auto;overflow-x:auto}'+
  '.an30.prn{font-size:12.5pt;line-height:1.55;padding:0}'+
  '.an30 p{margin:0}.an30 .tt{text-align:center;font-size:1.15em;font-weight:700;text-decoration:underline;margin:.8em 0 .9em}'+
  '.an30 .rs{margin:.9em 0 .7em;display:flex;justify-content:space-between;gap:10px}'+
  '.an30 .fr{display:flex;justify-content:space-between;gap:10px;margin:.15em 0}'+
  '.an30 .ip{text-align:justify;margin:.8em 0}.an30 .nt{font-weight:700;text-decoration:underline;margin:.9em 0}'+
  '.an30 .cl{text-align:center;margin:.9em 0 1.2em}.an30 .sg{display:flex;justify-content:space-between;font-weight:700;font-size:1.1em;margin-top:.5em}'+
  '.an30 .ad{text-align:center;font-size:.85em;margin-top:1.6em}';
  document.head.appendChild(s)}

  function docHTML(d,k,cls){return `<div class="an30 ${cls}" dir="rtl">
<p>${CO}</p><p>${DEPT}</p>
<h3 class="tt">مطالبة تكلفة تحليل عينة</h3>
<p>التاريخ : ${dmy(d.issued_on)}</p>
<p>كود المنشاه : ${esc(d.code)}</p>
<p>اسم المنشاه : <b>${esc(d.name)}</b></p>
<p>العنوان : ${esc(d.address)}</p>
<p>تاريخ أخذ العينة: ${dts(d.sdate)}</p>
<p class="rs"><span>نتيجة التحليل : <b>${esc(d.result)}</b></span><span>(معايير القرار الوزارى 44 لسنة 2000)</span></p>
<div class="fr"><span>رسوم أخذ العينة: <b>${n2(k.S)}</b> جنيها</span><span>يضاف ${k.ap}% مصاريف إدارية ليصبح المبلغ <b>${n2(k.SA)}</b> جنيها</span></div>
<div class="fr"><span>تكاليف تحليل العينة: <b>${n2(k.N)}</b> جنيها</span></div>
<p class="ip">وحيث أن مستحقات ${CO} لدى المنشاه مبلغ <b>${n2(k.box)}</b> جنيهاً بالاضافة إلى مبلغ <b>${n2(k.vat)}</b> جنيهاً قيمة ${k.vp}% ضريبة القيمة المضافة ليصبح إجمالى مستحقات ${CO} لدى المنشاة مبلغ <b>${n2(k.grand)}</b> جنيهاً</p>
<p class="ip">برجاء التكرم من سيادتكم بسداد مبلغ <b>${n2(k.grand)}</b> جنيهاً فقط مبلغ وقدره ( <b>${Math.floor(k.grand+1e-9)}</b> جنيها و <b>${Math.round((k.grand-Math.floor(k.grand+1e-9))*100)}</b> قرشا ) لا غير وذلك بشيك مقبول الدفع ومستوفى الدمغة بإسم ${CO} أو نقداً بخزينة الشركة وذلك خلال خمسة عشر يوماً من تاريخه على أن يتم تسليم الشيك بمقر ${DEPT} .</p>
<p class="nt">ملحوظة:- سداد قيمة المطالبة لا يسقط اى مستحقات سابقه</p>
<p class="cl">وتفضلوا بقبول وافر الاحترام والتقدير......</p>
<div class="sg"><span>تحريراً فى: ${dmy(d.issued_on)}</span><span>مدير عام</span></div>
<div class="sg" style="margin-top:1em"><span>روجع:- ${esc(d.reviewer)}</span><span>${DEPT}</span></div>
<div class="sg" style="justify-content:flex-end;margin-top:.8em"><span>التوقيع / </span></div>
<p class="ad">بنها- شارع امن الدولة - مديرية الاسكان - مركز الصيانه الرئيسى - ${DEPT}</p></div>`}

  /* ---- المستحقات السابقة المرحَّلة (تراكمية): المتبقي من المطالبات الأسبق للمنشأة نفسها ---- */
  async function prevOf(c){try{
    const{data:C}=await sb.from('claims').select('id,type,serial,total,status,created_at').eq('facility_id',c.facility_id).in('status',['draft','review','approved','print_ready']).neq('type','compliance_notice').is('deleted_at',null).is('cancelled_on',null).lt('created_at',c.created_at).neq('id',c.id);
    const A=C||[];if(!A.length)return{list:[],sum:0};
    const{data:P}=await sb.from('payments').select('claim_id,amount').in('claim_id',A.map(x=>x.id)),pm={};(P||[]).forEach(x=>pm[x.claim_id]=(pm[x.claim_id]||0)+ +x.amount);
    const list=A.map(x=>({type:x.type,serial:x.serial,status:x.status,rem:r2(x.total-(pm[x.id]||0))})).filter(x=>x.rem>0);
    return{list,sum:r2(list.reduce((a,x)=>a+x.rem,0))}}catch(e){return{list:[],sum:0}}}

  window.prevDuesOf=prevOf;   // تستخدمها نماذج أخرى (الأحمال الهيدروليكية ...)

  /* ---- نتيجة التحليل ومواعيد وأكواد العينات ---- */
  async function sampleInfo(c,L){
    let S=[];
    if(c.inspection_id)S=(await sb.from('samples').select('id,code,collected_on,lab_results(*)').eq('inspection_id',c.inspection_id)).data||[];
    else if(c.sample_id)S=(await sb.from('samples').select('id,code,collected_on,lab_results(*)').eq('id',c.sample_id)).data||[];
    const ev=S.map(x=>lastRes(x)).filter(Boolean);let result='';
    if(ev.length){const bad=new Set();ev.forEach(r=>evalV({bod:r.bod,cod:r.cod,tss:r.tss,og:r.og,ph:r.ph}).forEach(p=>bad.add(p)));result=bad.size?'غير مطابقة ('+[...bad].join('، ')+')':'مطابقة'}
    const dates=[...new Set(S.map(x=>x.collected_on).concat(L.filter(x=>x.extra&&x.extra.d).map(x=>x.extra.d)).filter(Boolean))].sort();
    return{result,dates};
  }

  /* ---- بيانات النموذج: من المحفوظ (form) وإلا من البنود الموسومة وبيانات المنشأة ---- */
  function dataOf(c,f,L,si,pv){
    const sn=c.settings_snapshot||{},F=sn.form||{},fees=sn.fees||{},by=k=>L.filter(x=>x.extra&&x.extra.k===k),tagged=L.some(x=>x.extra&&x.extra.k);
    const ap=F.ap!=null?+F.ap:(fees.admin_pct!=null?+fees.admin_pct:AP()),vp=F.vp!=null?+F.vp:(fees.vat_pct!=null?+fees.vat_pct:VP());
    let n,fs,fa;
    if(tagged){n=by('analysis').length||by('sample_fee').length||1;const sf=by('sample_fee').reduce((a,x)=>a+ +x.amount,0),an=by('analysis').reduce((a,x)=>a+ +x.amount,0);fs=sf/n;fa=an/n}
    else{n=L.length||1;fs=0;fa=L.reduce((a,x)=>a+ +x.amount,0)/n}   // مطالبات قديمة بلا تفصيل: كل المبلغ تكلفة تحليل
    if(F.fs!=null)fs=+F.fs;if(F.fa!=null)fa=+F.fa;
    const codes=[...new Set(L.filter(x=>x.extra&&x.extra.code).map(x=>x.extra.code))];
    return{n,fs:r2(fs),fa:r2(fa),ap,vp,codes,prevAuto:pv.sum,prevManual:F.prev!=null,prev:F.prev!=null?+F.prev:pv.sum,
      name:F.name!=null?F.name:f.name,address:F.address!=null?F.address:(f.address||''),code:F.code!=null?F.code:(f.code||''),
      sdate:F.sdate!=null?F.sdate:si.dates.join('،'),result:F.result!=null?F.result:si.result,
      issued_on:F.issued_on||String(c.created_at||'').slice(0,10),reviewer:F.reviewer||''};
  }
  async function loadCtx(c){
    const{data:f}=await sb.from('facilities').select('id,name,code,address,classification,branch_id').eq('id',c.facility_id).single();
    const{data:L}=await sb.from('claim_lines').select('*').eq('claim_id',c.id).order('id');
    const si=await sampleInfo(c,L||[]),pv=await prevOf(c),d=dataOf(c,f||{},L||[],si,pv);
    return{f:f||{},L:L||[],d,pv,k:calc(d.n,d.fs,d.fa,d.ap,d.vp,d.prev)};
  }

  /* ---- تفاصيل المطالبة: محرر المعطيات + نفس شكل الطباعة ---- */
  const cd30=R.cd;
  R.cd=async function(id){
    const h=await cd30.call(this,id);
    const{data:c}=await sb.from('claims').select('*').eq('id',id).single();
    if(!c||c.type!=='analysis_cost')return h;
    const X=await loadCtx(c),paid=(await paidOf(id))>0,gm=me.role==='gm';
    const issuer=c.created_by===me.id||isIssuerOf(c.branch_id,c.type);
    const canEdit=!paid&&(gm||(['draft','review'].includes(c.status)&&(cap('claims_issue')||issuer)));
    const d=X.d,k=X.k;window.__an={n:d.n,ap:d.ap,vp:d.vp,auto:X.pv.sum,manual:d.prevManual};
    const inp=(i,l,v,t,ev)=>`<div><label>${l}</label><input id="${i}" type="${t||'text'}"${t==='number'?' step="any"':''} value="${esc(v)}" oninput="${ev||'anLive()'}"></div>`;
    const pvList=X.pv.list.length?X.pv.list.map(x=>`<div class="m">• ${TL[x.type]||x.type} #${x.serial} <span class="tag ${CST[x.status]?CST[x.status][1]:''}">${CST[x.status]?CST[x.status][0]:x.status}</span> — المتبقي ${n2(x.rem)} جنيه</div>`).join(''):'<div class="m">لا توجد مستحقات سابقة غير مسددة.</div>';
    const ed=canEdit?`<div class="c"><h3>بيانات المطالبة <span class="m">(قابلة للتعديل — الحساب آلي)</span></h3>
<div class="g">${inp('an_fs','رسوم أخذ العينة (للعينة الواحدة)',d.fs,'number')}${inp('an_fa','تكاليف تحليل العينة (للعينة الواحدة)',d.fa,'number')}</div>
<p class="m">عدد العينات: <b>${d.n}</b> — المصاريف الإدارية ${d.ap}% والضريبة ${d.vp}% تُحسبان آلياً. الضريبة على تكلفة العينة فقط، والمستحقات السابقة تُضاف كما هي.</p>
<label>المستحقات السابقة المرحَّلة (جنيه)</label><div class="g"><input id="an_prev" type="number" step="any" value="${d.prev}" oninput="window.__an.manual=true;anLive()"><button class="btn s" onclick="anPrevAuto()">إعادة الحساب التلقائي</button></div>
<div style="margin:6px 0">${pvList}</div>
<div class="g">${inp('an_code','كود المنشأة',d.code)}${inp('an_dt','تاريخ التحرير',d.issued_on,'date')}</div>
${inp('an_name','اسم المنشأة',d.name)}${inp('an_addr','العنوان',d.address)}${inp('an_sd','تاريخ أخذ العينة',d.sdate)}${inp('an_res','نتيجة التحليل',d.result)}${inp('an_rev','روجع (اسم المراجع)',d.reviewer)}
<div class="row" id="an_calc"></div><button class="btn" onclick="anSave('${id}')">حفظ التعديلات</button></div>`:
      (paid?'<div class="c m">🔒 عليها تحصيل: لا يمكن تعديل بياناتها.</div>':'');
    const head=`<div class="c"><h3>${TL[c.type]} #${c.serial} <span class="tag ${CST[c.status][1]}">${CST[c.status][0]}</span></h3><span class="m">${esc(X.f.name||'')}${X.f.code?'، كود '+esc(X.f.code):''}</span></div>`;
    const block=head+ed+`<div id="an_prev_doc">${docHTML(d,k,'scr')}</div>`;
    const a=h.indexOf('<div class="c"><h3>'),b=a<0?-1:h.indexOf('</span></div></div>',a);
    const out=b<0?h+block:h.slice(0,a)+block+h.slice(b+'</span></div></div>'.length);
    setTimeout(()=>{try{anLive()}catch(e){}},0);
    return out;
  };
  const rd=()=>{const g=i=>{const e=document.getElementById(i);return e?e.value:''};
    return{fs:g('an_fs'),fa:g('an_fa'),prev:g('an_prev'),code:g('an_code'),issued_on:g('an_dt'),name:g('an_name'),address:g('an_addr'),sdate:g('an_sd'),result:g('an_res'),reviewer:g('an_rev')}};
  window.anLive=function(){const e=document.getElementById('an_prev_doc');if(!e||!document.getElementById('an_fs')||!window.__an)return;
    const v=rd(),A=window.__an,k=calc(A.n,+v.fs||0,+v.fa||0,A.ap,A.vp,+v.prev||0);
    e.innerHTML=docHTML({...v},k,'scr');
    const c=document.getElementById('an_calc');if(c)c.innerHTML=`المجموع قبل الضريبة: <b>${n2(k.sub)}</b> &nbsp;|&nbsp; الضريبة (${k.vp}%): <b>${n2(k.vat)}</b> &nbsp;|&nbsp; إجمالي هذه المطالبة: <b>${n2(k.total)}</b><br>الإجمالي بعد المستحقات السابقة: <b>${n2(k.grand)}</b> جنيه <span class="m">— محسوب آلياً</span>`};
  window.anPrevAuto=function(){const i=document.getElementById('an_prev');if(i&&window.__an){i.value=window.__an.auto;window.__an.manual=false;anLive()}};

  window.anSave=async function(id){try{
    if((await paidOf(id))>0){alert('عليها تحصيل: لا يمكن تعديلها');return go('cd',id)}
    const v=rd();if(v.fs===''||!(+v.fs>=0)||v.fa===''||!(+v.fa>=0))return alert('أدخل رسوم أخذ العينة وتكاليف التحليل');if(!(+v.prev>=0||v.prev===''))return alert('المستحقات السابقة غير صحيحة');if(!v.name.trim())return alert('اسم المنشأة مطلوب');
    const{data:c,error:e0}=await sb.from('claims').select('settings_snapshot,created_at,facility_id').eq('id',id).single();if(e0)throw e0;
    const sn=c.settings_snapshot||{},old=sn.form||{},A=window.__an||{},{data:L}=await sb.from('claim_lines').select('*').eq('claim_id',id).order('id');
    const smp=[];(L||[]).filter(x=>x.extra&&x.extra.code).forEach(x=>{if(!smp.find(s=>s.code===x.extra.code))smp.push({code:x.extra.code,d:x.extra.d||''})});
    const n=A.n||1;while(smp.length<n)smp.push({code:'عينة '+(smp.length+1),d:''});
    const fs=+v.fs,fa=+v.fa,ap=A.ap!=null?A.ap:AP(),vp=A.vp!=null?A.vp:VP(),k=calc(n,fs,fa,ap,vp,0);
    const form={...old,fs,fa,ap,vp,name:v.name.trim(),address:v.address.trim(),code:v.code.trim(),sdate:v.sdate.trim(),result:v.result.trim(),issued_on:v.issued_on,reviewer:v.reviewer.trim()};
    if(A.manual)form.prev=+v.prev||0;else delete form.prev;
    const rows=[];smp.slice(0,n).forEach(s=>sLines(s.code,s.d,fs,fa,ap).forEach(l=>rows.push({claim_id:id,...l})));
    const oldIds=(L||[]).map(x=>x.id);
    const{error:e1}=await sb.from('claim_lines').insert(rows);if(e1)throw e1;
    if(oldIds.length){const{error:e3}=await sb.from('claim_lines').delete().in('id',oldIds);if(e3)throw e3}
    const{error:e2}=await sb.from('claims').update({subtotal:k.sub,vat:k.vat,total:k.total,settings_snapshot:{...sn,form,vat_applied:true}}).eq('id',id);if(e2)throw e2;
    go('cd',id)}catch(e){err(e)}};

  /* ---- تثبيت المستحقات السابقة عند الاعتماد حتى لا يتغير المستند المعتمد لاحقاً ---- */
  const adv30=window.adv;
  window.adv=async function(id,st){try{const n=NX[st];if(n&&n[0]==='approved'){
      const{data:c}=await sb.from('claims').select('*').eq('id',id).single();
      if(c&&['analysis_cost','groundwater'].includes(c.type)){const sn=c.settings_snapshot||{},F=sn.form||{};if(F.prev==null){const pv=await prevOf(c);
        const{error}=await sb.from('claims').update({settings_snapshot:{...sn,form:{...F,prev:pv.sum}}}).eq('id',id);if(error)console.warn('freeze prev',error.message)}}}}catch(e){console.warn('adv30',e)}
    return adv30.apply(this,arguments)};

  /* ---- الطباعة: نفس شكل ملف الإكسيل ---- */
  const prt30=window.prt;
  window.prt=async function(id){try{
    const{data:c}=await sb.from('claims').select('*').eq('id',id).single();
    if(!c||c.type!=='analysis_cost')return prt30.call(this,id);
    const X=await loadCtx(c);
    let v=document.getElementById('pv');if(!v){v=document.createElement('div');v.id='pv';document.body.appendChild(v)}
    v.innerHTML='<style>@page{size:A4;margin:15mm 20mm}@media print{#pv{position:static!important;overflow:visible!important;padding:0!important}html,body{background:#fff!important;padding:0!important;margin:0!important;min-height:0!important;height:auto!important}}</style><div class="np g"><button class="btn" onclick="window.print()">طباعة / حفظ PDF</button><button class="btn s" onclick="this.closest(\'#pv\').remove()">إغلاق</button></div>'+docHTML(X.d,X.k,'prn');
  }catch(e){err(e)}};

  /* ---- التسعير الجديد للمسودات التلقائية واليدوية: رسوم أخذ العينة + إدارية + تحليل ---- */
  const plan30=window.planClaims;
  window.planClaims=async function(sid){
    const o1=FEE.analysis_for_fail,o2=FEE.analysis_cost;FEE.analysis_for_fail=1;if(!(+FEE.analysis_cost>0))FEE.analysis_cost=r2(FA()+FS()*(1+AP()/100));
    let P;try{P=await plan30.apply(this,arguments)}finally{FEE.analysis_for_fail=o1;FEE.analysis_cost=o2}
    try{(P.items||[]).forEach(it=>{if(it.type!=='analysis_cost')return;const rows=[];
      it.lines.forEach(l=>{const m=String(l.description).match(/تحليل عينة\s+(\S+)\s+\(جمع\s+([^)]*)\)/);rows.push(...sLines(m?m[1]:'عينة',m?m[2]:'',FS(),FA(),AP()))});
      if(rows.length)it.lines=rows})}catch(e){console.warn('plan30',e)}
    return P};
  const mf30=R.mf;
  R.mf=async function(k){const h=await mf30.apply(this,arguments);if(k!=='an')return h;
    return h.replace(/<label>تكلفة تحليل العينة \(جنيه\)<\/label><input id="mc"[^>]*>/,`<p class="m">رسوم أخذ العينة ${n2(FS())} + ${AP()}% إدارية + تحليل ${n2(FA())} للعينة، والضريبة ${VP()}% تُضاف آلياً. تُعدَّل الأسعار من الإعدادات أو من المطالبة بعد إصدارها.</p>`)};
  const mfDo30=window.mfDo;
  window.mfDo=async function(k){if(k!=='an')return mfDo30.apply(this,arguments);
    try{if(!MF.f)return alert('اختر المنشأة');const ids=[...document.querySelectorAll('.sk:checked')];if(!ids.length)return alert('اختر عينة واحدة على الأقل');
      const rows=[];ids.forEach(e=>rows.push(...sLines(e.dataset.code,e.dataset.d,FS(),FA(),AP())));
      const id=await mkClaim('analysis_cost',MF.f,rows,{});go('cd',id)}catch(e){err(e)}};

  /* ---- إصدار مطالبة رسوم المعاينة تلقائياً بعد إدخال نتيجة العينة (مرة واحدة لكل منشأة) ---- */
  const inspFee=cls=>+(cls==='تجارية'?FEE.inspection_commercial:FEE.inspection_other)||0;
  window.autoInspClaim=async function(sid){try{
    const{data:s}=await sb.from('samples').select('id,inspection_id,facility_id,collected_on,facilities(id,name,address,classification,branch_id)').eq('id',sid).single();
    if(!s||!s.facilities)return null;const f=s.facilities;
    if(typeof inspClaimOf==='function'&&await inspClaimOf(f.id))return null;     // صدرت من قبل: لا تتكرر
    let d=s.collected_on;if(s.inspection_id){const{data:i}=await sb.from('inspections').select('inspected_on').eq('id',s.inspection_id).maybeSingle();if(i&&i.inspected_on)d=i.inspected_on}
    const cls=f.classification||'صناعية',fee=inspFee(cls),pct=VP();if(!(fee>0))return null;
    const form={cls,fee,vat_pct:pct,name:f.name,address:f.address||'',inspected_on:d,attach:'صورة تقرير المعاينة',issued_on:today(),reviewer:''};
    const lines=[{description:'رسوم معاينة وانتقال منشأة '+cls+(d?' بتاريخ '+d:''),amount:fee}],snap={fees:FEE,vat_applied:true,auto:true,form};
    let id=null;const{data,error}=await sb.rpc('create_auto_claim',{p_type:'inspection',p_facility:f.id,p_sample:null,p_inspection:s.inspection_id||null,p_lines:lines,p_snapshot:snap});
    if(error){if(/غير مسموح|function|schema cache|42883|PGRST202/i.test(error.message)&&cap('claims_issue')&&await canMk(f.branch_id))id=await mkClaim('inspection',{id:f.id,branch_id:f.branch_id},lines,{inspection_id:s.inspection_id||null,settings_snapshot:snap});else{console.warn('auto inspection claim',error.message);return null}}else id=data;
    if(id)await notifyIssuers(f.branch_id,'📄 أُنشئت مسودة مطالبة رسوم المعاينة والانتقال تلقائياً: '+f.name,'cd:'+id);
    return id}catch(e){console.warn('autoInspClaim',e);return null}};
  const ac30=window.autoClaims;   // تُصدر مطالبة المعاينة أولاً ليُرحَّل مستحقها إلى مطالبة التحليل
  window.autoClaims=async function(sid){try{await autoInspClaim(sid)}catch(e){}return ac30.apply(this,arguments)};
  (window.PARTS=window.PARTS||[]).push('p30');
})();
