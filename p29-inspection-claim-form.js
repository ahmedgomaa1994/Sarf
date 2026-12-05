/* p29: مطالبة رسوم المعاينة والانتقال — نموذج (11) صرف صناعي
   - المعطيات قابلة للتعديل (النوع/الرسوم/الاسم/العنوان/التواريخ/المرفقات/رقم الصادر/المراجع)
   - العمليات ثابتة ومحسوبة آلياً: الضريبة = الرسوم × نسبة الضريبة، الإجمالي = الرسوم + الضريبة
   - نفس الشكل يظهر في تفاصيل المطالبة وفي الطباعة */
(function(){
  const CO='شركة مياه الشرب و الصرف الصحى بالقليوبية';
  const CLS=['تجارية','صناعية','أخرى'];
  const n2=x=>(+x||0).toLocaleString('en-US',{minimumFractionDigits:2,maximumFractionDigits:2});
  const dmy=d=>{const m=String(d||'').slice(0,10).match(/^(\d{4})-(\d{2})-(\d{2})$/);return m?m[3]+' / '+m[2]+' / '+m[1]:'&nbsp;&nbsp;&nbsp;/&nbsp;&nbsp;&nbsp;/&nbsp;&nbsp;&nbsp;'};
  const feeOf=cls=>+(cls==='تجارية'?FEE.inspection_commercial:FEE.inspection_other)||0;   // تجاري 100 — صناعي/أخرى 300 (من الإعدادات)
  const calc=(fee,pct)=>{const sub=r2(+fee||0),vat=r2(sub*(+pct||0)/100);return{sub,vat,total:r2(sub+vat),pct:+pct||0}};   // العملية ثابتة
  const lineDesc=(cls,d)=>'رسوم معاينة وانتقال منشأة '+cls+(d?' بتاريخ '+d:'');

  /* ---- الأنماط (شاشة + طباعة) ---- */
  if(!document.getElementById('insp11css')){const s=document.createElement('style');s.id='insp11css';s.textContent=
  '.insp11{font-family:Tahoma,Arial,"Segoe UI",sans-serif;color:#000;background:#fff;line-height:1.85;font-size:14px;text-align:right}'+
  '.insp11.scr{border:1px solid #cdd6e3;border-radius:8px;padding:16px;max-width:794px;margin:8px auto;overflow-x:auto}'+
  '.insp11.prn{font-size:14pt;line-height:1.5;padding:0}'+
  '.insp11 .ih,.insp11 .il{margin:0}'+
  '.insp11 .it{text-align:center;font-size:1.2em;font-weight:700;margin:.9em 0 1em}'+
  '.insp11 .ib{padding-inline-start:12.7mm;margin:0 0 .35em}'+
  '.insp11 .ip{text-indent:12.7mm;text-align:justify;margin:.7em 0}'+
  '.insp11 .is{text-align:center;font-weight:700;margin:1em 0}'+
  '.insp11 .ig{font-weight:700;font-size:1.3em;padding-inline-start:12.7mm;margin-top:1.6em;display:flex;justify-content:space-between;gap:12px}'+
  '.insp11 .ig2{font-weight:700;font-size:1.3em;padding-inline-start:12.7mm;margin-top:.6em}';
  document.head.appendChild(s)}

  /* ---- نص النموذج (مطابق لملف Word) ---- */
  function docHTML(d,k,cls){return `<div class="insp11 ${cls}" dir="rtl">
<p class="ih">${CO}<br>الإدارة العامة للتحكم فى الصرف الصناعى<br>نموذج (11) صرف صناعى<br>${d.ref?esc(d.ref):'......................'}</p>
<p class="il" style="margin-top:.6em">التاريخ : ${dmy(d.issued_on)}</p>
<p class="il">المرفقات : ${esc(d.attach)}</p>
<h3 class="it">مطالبة رسوم معاينة و إنتقال</h3>
<p class="ib">اسم المنشأة : <b>${esc(d.name)}</b></p>
<p class="ib">العنـــــوان : ${esc(d.address)}</p>
<p class="ib">تاريخ المعاينة : ${dmy(d.inspected_on)}</p>
<p class="ib">تكاليف رسوم المعاينة : <b>${n2(k.sub)}</b> جنيها"</p>
<p class="ip">وحيث ان مستحقات ${CO} لدى المنشأة مبلغ <b>${n2(k.sub)}</b> جنيه بالإضافة إلى مبلغ <b>${n2(k.vat)}</b> جنيها" قيمة${k.pct} %( ضريبة القيمة المضافه ) ليصبح اجمالى مستحقات ${CO} لدى المنشأة مبلغ <b>${n2(k.total)}</b> جنيه</p>
<p class="ip">يرجى التكرم بسداد مبلغ <b>${n2(k.total)}</b> جنيها فقط وذلك بشيك مقبول الدفع ومستوفى الدمغة باسم ${CO} أو نقدا" بخزينة ${CO} وذلك خلال خمسة عشر يوما" من تاريخه على أن يتم تسليم الشيك بمقر الإدارة العامة للتحكم فى الصرف الصناعى.</p>
<p class="is">وتفضلوا بقبول فائق الإحترام ،،،،</p>
<div class="ig"><span>تحريرا" فى : ${dmy(d.issued_on)}</span><span>المديرالعام</span></div>
<div class="ig2">روجع ’’’’’ م/ ${esc(d.reviewer)}</div></div>`}

  /* ---- بيانات النموذج: من الحقول المحفوظة، وإلا من بيانات المنشأة وتقرير المعاينة ---- */
  function dataOf(c,f,ins,L){
    const sn=c.settings_snapshot||{},s=sn.form||{};
    const cls=s.cls||f.classification||'صناعية';
    const fee=s.fee!=null?+s.fee:(c.subtotal!=null&&+c.subtotal>0?+c.subtotal:feeOf(cls));
    const pct=s.vat_pct!=null?+s.vat_pct:((sn.fees&&+sn.fees.vat_pct)||+FEE.vat_pct||14);
    return{cls,fee,pct,name:s.name!=null?s.name:f.name,address:s.address!=null?s.address:(f.address||''),
      inspected_on:s.inspected_on||(ins&&ins.inspected_on)||'',attach:s.attach!=null?s.attach:(c.inspection_id?'صورة تقرير المعاينة':''),
      ref:s.ref!=null?s.ref:String(c.serial),issued_on:s.issued_on||String(c.created_at||'').slice(0,10),reviewer:s.reviewer||''};
  }
  async function loadCtx(c){
    const{data:f}=await sb.from('facilities').select('id,name,code,address,classification,branch_id').eq('id',c.facility_id).single();
    let ins=null;if(c.inspection_id){ins=(await sb.from('inspections').select('id,inspected_on,reason').eq('id',c.inspection_id).maybeSingle()).data}
    const{data:L}=await sb.from('claim_lines').select('*').eq('claim_id',c.id).order('id');
    const d=dataOf(c,f||{},ins,L||[]);return{f:f||{},ins,L:L||[],d,k:calc(d.fee,d.pct)};
  }

  /* ---- تفاصيل المطالبة: محرر المعطيات + المعاينة بنفس شكل الطباعة ---- */
  const cd29=R.cd;
  R.cd=async function(id){
    const h=await cd29.call(this,id);
    const{data:c}=await sb.from('claims').select('*').eq('id',id).single();
    if(!c||c.type!=='inspection')return h;
    const X=await loadCtx(c),paid=(await paidOf(id))>0,gm=me.role==='gm';
    const issuer=c.created_by===me.id||isIssuerOf(c.branch_id,c.type);
    const canEdit=!paid&&(gm||(['draft','review'].includes(c.status)&&(cap('claims_issue')||issuer)));
    const d=X.d,k=X.k;window.__inspPct=d.pct;
    const inp=(i,l,v,t)=>`<div><label>${l}</label><input id="${i}" type="${t||'text'}" value="${esc(v)}" oninput="inspLive()"></div>`;
    const ed=canEdit?`<div class="c"><h3>بيانات المطالبة <span class="m">(قابلة للتعديل — الحساب آلي)</span></h3>
<label>نوع المنشأة</label><select id="ip_cls" onchange="inspCls()">${CLS.map(x=>`<option${x===d.cls?' selected':''}>${x}</option>`).join('')}</select>
<div class="g">${inp('ip_fee','رسوم المعاينة والانتقال (جنيه)',d.fee,'number')}${inp('ip_idt','تاريخ المعاينة',d.inspected_on,'date')}</div>
${inp('ip_name','اسم المنشأة',d.name)}${inp('ip_addr','العنوان',d.address)}${inp('ip_att','المرفقات',d.attach)}
<div class="g">${inp('ip_ref','رقم الصادر',d.ref)}${inp('ip_dt','تاريخ التحرير',d.issued_on,'date')}</div>${inp('ip_rev','روجع (م/)',d.reviewer)}
<div class="row" id="ip_calc"></div><button class="btn" onclick="inspSave('${id}')">حفظ التعديلات</button></div>`:
      (paid?'<div class="c m">🔒 عليها تحصيل: لا يمكن تعديل بياناتها.</div>':'');
    const head=`<div class="c"><h3>${TL[c.type]} #${c.serial} <span class="tag ${CST[c.status][1]}">${CST[c.status][0]}</span></h3><span class="m">${esc(X.f.name||'')}${X.f.code?'، كود '+esc(X.f.code):''}</span></div>`;
    const block=head+ed+`<div id="ip_prev">${docHTML(d,k,'scr')}</div>`;
    const a=h.indexOf('<div class="c"><h3>'),b=a<0?-1:h.indexOf('</span></div></div>',a);
    const out=b<0?h+block:h.slice(0,a)+block+h.slice(b+'</span></div></div>'.length);
    setTimeout(()=>{try{inspLive()}catch(e){}},0);
    return out;
  };
  window.inspRead=function(){const g=i=>{const e=document.getElementById(i);return e?e.value:''};
    return{cls:g('ip_cls'),fee:g('ip_fee'),name:g('ip_name'),address:g('ip_addr'),inspected_on:g('ip_idt'),attach:g('ip_att'),ref:g('ip_ref'),issued_on:g('ip_dt'),reviewer:g('ip_rev')}};
  window.inspLive=function(){const e=document.getElementById('ip_prev');if(!e||!document.getElementById('ip_fee'))return;
    const v=inspRead(),pct=window.__inspPct!=null?window.__inspPct:(+FEE.vat_pct||0),k=calc(v.fee,pct);
    e.innerHTML=docHTML({...v,pct},k,'scr');
    const c=document.getElementById('ip_calc');if(c)c.innerHTML=`الضريبة (${k.pct}%): <b>${n2(k.vat)}</b> &nbsp;|&nbsp; الإجمالي: <b>${n2(k.total)}</b> جنيه <span class="m">— محسوب آلياً</span>`};
  window.inspCls=function(){const c=document.getElementById('ip_cls'),f=document.getElementById('ip_fee');if(c&&f)f.value=feeOf(c.value);inspLive()};
  window.inspSave=async function(id){try{
    if((await paidOf(id))>0){alert('عليها تحصيل: لا يمكن تعديلها');return go('cd',id)}
    const v=inspRead();if(!(+v.fee>=0)||v.fee==='')return alert('أدخل رسوم المعاينة');if(!v.name.trim())return alert('اسم المنشأة مطلوب');
    const{data:c,error:e0}=await sb.from('claims').select('settings_snapshot').eq('id',id).single();if(e0)throw e0;
    const sn=c.settings_snapshot||{},old=sn.form||{},pct=old.vat_pct!=null?+old.vat_pct:((sn.fees&&+sn.fees.vat_pct)||+FEE.vat_pct||0),k=calc(v.fee,pct);
    const form={...old,cls:v.cls,fee:k.sub,vat_pct:pct,name:v.name.trim(),address:v.address.trim(),inspected_on:v.inspected_on,attach:v.attach.trim(),ref:v.ref.trim(),issued_on:v.issued_on,reviewer:v.reviewer.trim()};
    const{data:L}=await sb.from('claim_lines').select('id').eq('claim_id',id).order('id');
    if(L&&L.length){const{error}=await sb.from('claim_lines').update({description:lineDesc(v.cls,v.inspected_on),amount:k.sub}).eq('id',L[0].id);if(error)throw error;
      if(L.length>1){const{error:e3}=await sb.from('claim_lines').delete().in('id',L.slice(1).map(x=>x.id));if(e3)throw e3}}
    else{const{error}=await sb.from('claim_lines').insert({claim_id:id,description:lineDesc(v.cls,v.inspected_on),amount:k.sub});if(error)throw error}
    const{error:e2}=await sb.from('claims').update({subtotal:k.sub,vat:k.vat,total:k.total,settings_snapshot:{...sn,form,vat_applied:true}}).eq('id',id);if(e2)throw e2;
    go('cd',id)}catch(e){err(e)}};

  /* ---- الطباعة: نفس شكل نموذج Word بالضبط (A4) ---- */
  const prt29=window.prt;
  window.prt=async function(id){try{
    const{data:c}=await sb.from('claims').select('*').eq('id',id).single();
    if(!c||c.type!=='inspection')return prt29.call(this,id);
    const X=await loadCtx(c);
    let v=document.getElementById('pv');if(!v){v=document.createElement('div');v.id='pv';document.body.appendChild(v)}
    v.innerHTML='<style>@page{size:A4;margin:20mm 25mm}@media print{#pv{position:static!important;overflow:visible!important;padding:0!important}html,body{background:#fff!important;padding:0!important;margin:0!important;min-height:0!important;height:auto!important}}</style><div class="np g"><button class="btn" onclick="window.print()">طباعة / حفظ PDF</button><button class="btn s" onclick="this.closest(\'#pv\').remove()">إغلاق</button></div>'+docHTML(X.d,X.k,'prn');
  }catch(e){err(e)}};

  /* مطالبة رسوم المعاينة تُصدر مرة واحدة فقط لكل منشأة؛ تقارير المعاينة اللاحقة تُحفظ كزيارات في سجل المنشأة بلا رسوم جديدة */
  window.inspClaimOf=async function(fid){const{data}=await sb.from('claims').select('id,serial,status').eq('type','inspection').eq('facility_id',fid).is('deleted_at',null).is('cancelled_on',null).limit(1);return data&&data[0]||null};
  /* ---- الإصدار اليدوي: يُحسب آلياً من المنشأة وتقرير المعاينة المعتمد ---- */
  const mf29=R.mf;
  R.mf=async function(k){const h=await mf29.apply(this,arguments);if(k!=='ins'||!MF.f)return h;
    const ex=await inspClaimOf(MF.f.id);
    if(ex)return h.replace(/<button[^>]*mfDo\('ins'\)[^>]*>[^<]*<\/button>/,`<div class="c" style="border-color:var(--wn)"><b>صدرت مطالبة رسوم المعاينة لهذه المنشأة من قبل (#${ex.serial}).</b><p class="m">الرسوم تُحصَّل مرة واحدة فقط؛ تقارير المعاينة اللاحقة تُسجَّل كزيارات في سجل المنشأة بلا رسوم جديدة.</p><button class="btn" onclick="go('cd','${ex.id}')">فتح المطالبة</button></div>`);
    const{data:I}=await sb.from('inspections').select('id,inspected_on,reason').eq('facility_id',MF.f.id).eq('status','approved').is('deleted_at',null).order('inspected_on',{ascending:false});
    const opts=(I||[]).map(i=>`<option value="${i.id}" data-d="${i.inspected_on}">معاينة ${i.inspected_on}${i.reason?' — '+esc(i.reason):''}</option>`).join('');
    const sel=`<label>تقرير المعاينة (تُؤخذ منه البيانات)</label><select id="mi" onchange="var o=this.selectedOptions[0];if(o&&o.dataset.d)document.getElementById('md').value=o.dataset.d">${opts}<option value="">بدون ربط بتقرير</option></select><label>تاريخ المعاينة</label><input id="md" type="date" value="${(I&&I[0]&&I[0].inspected_on)||today()}">`;
    return h.replace(/<label>تاريخ المعاينة<\/label><input id="md"[^>]*>/,sel).replace(/<label>رسوم الانتقال \(جنيه\)<\/label><input id="mt"[^>]*>/,'<p class="m">الرسوم تشمل الانتقال، والضريبة تُضاف آلياً. يمكن تعديل البيانات بعد الإصدار.</p>')};
  const mfDo29=window.mfDo;
  window.mfDo=async function(k){if(k!=='ins')return mfDo29.apply(this,arguments);
    try{const g=i=>document.getElementById(i)&&document.getElementById(i).value;
      if(!MF.f)return alert('اختر المنشأة');
      const ex=await inspClaimOf(MF.f.id);if(ex){alert('صدرت مطالبة رسوم المعاينة لهذه المنشأة من قبل (#'+ex.serial+'). تُصدر مرة واحدة فقط.');return go('cd',ex.id)}
      const{data:f,error:e0}=await sb.from('facilities').select('id,name,code,address,classification,branch_id').eq('id',MF.f.id).single();if(e0)throw e0;
      const cls=f.classification||'صناعية',d=g('md')||today(),insId=g('mi')||null,fee=feeOf(cls),pct=+FEE.vat_pct||0;
      const form={cls,fee,vat_pct:pct,name:f.name,address:f.address||'',inspected_on:d,attach:insId?'صورة تقرير المعاينة':'',issued_on:today(),reviewer:''};
      const id=await mkClaim('inspection',f,[{description:lineDesc(cls,d),amount:fee}],{inspection_id:insId,settings_snapshot:{fees:FEE,vat_applied:true,form}});
      go('cd',id)}catch(e){err(e)}};
  (window.PARTS=window.PARTS||[]).push('p29');
})();
