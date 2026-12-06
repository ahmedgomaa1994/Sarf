/* p31: مطالبة الأحمال الهيدروليكية (المياه الجوفية) — نموذج الإكسيل
   - طريقتان لكمية المياه: (1) تقدير يومي من المدير العام × أيام التشغيل  (2) عداد على خرج الحمل الجوفي: فرق قراءتين × 80%
   - فئة المحاسبة (جنيه/م³) من الإعدادات بتاريخ سريان، وقابلة للتعديل في المطالبة
   - الإجمالي = تكلفة المدة + المستحقات السابقة المرحَّلة + الضريبة (الضريبة على تكلفة المدة فقط)
   - الإصدار كل دورة شهرين (يناير-فبراير، مارس-أبريل ...) للفروع المفعّلة فقط، آلياً ويدوياً */
(function(){
  const CO='شركة مياه الشرب والصرف الصحى بالقليوبية',HOLD='الشركة القابضة لمياه الشرب والصرف الصحى',DEPT='الادارة العامة للتحكم فى الصرف الصناعى';
  const n2=x=>(+x||0).toLocaleString('en-US',{minimumFractionDigits:2,maximumFractionDigits:2});
  const dmy=d=>{const m=String(d||'').slice(0,10).match(/^(\d{4})-(\d{2})-(\d{2})$/);return m?m[3]+' / '+m[2]+' / '+m[1]:'&nbsp;&nbsp;&nbsp;/&nbsp;&nbsp;&nbsp;/&nbsp;&nbsp;&nbsp;'};
  const RATE=()=>+(FEE.groundwater_rate!=null?FEE.groundwater_rate:0),MP=()=>+(FEE.gw_meter_pct!=null?FEE.gw_meter_pct:80),VP=()=>+(FEE.vat_pct!=null?FEE.vat_pct:14);
  const parseL=x=>{const m=String(x.description||'').match(/^(\S+)\s+(\d{4})\s*:\s*([\d.]+)\s*م³\/يوم\s*×\s*([\d.]+)\s*يوم/);return m?{mon:m[1],yr:m[2],daily:+m[3],days:+m[4],rate:+x.rate||0}:null};
  const words=x=>{try{return tafq(x).replace(/\s*لا غير\s*$/,'')}catch(e){return''}};

  /* ---- العمليات الثابتة ---- */
  const calc=d=>{let qm=null,cm=null,diff=null,qty=null,cost;
    if(d.method==='meter'){diff=r2(Math.max(0,(+d.r2||0)-(+d.r1||0)));qty=r2(diff*d.mp/100);cost=r2(qty*d.rate)}
    else{qm=r2((+d.daily||0)*(+d.days||0));cm=r2(qm*d.rate);cost=r2(cm*d.months)}
    const vat=r2(cost*d.vp/100),total=r2(cost+vat),prev=r2(+d.prev||0);
    return{qm,cm,diff,qty,cost,vat,total,prev,grand:r2(prev+total),vp:d.vp}};

  if(!document.getElementById('hy31css')){const s=document.createElement('style');s.id='hy31css';s.textContent=
  '.hy31{font-family:Tahoma,Arial,"Segoe UI",sans-serif;color:#000;background:#fff;line-height:1.75;font-size:14px;text-align:right}'+
  '.hy31.scr{border:1px solid #cdd6e3;border-radius:8px;padding:16px;max-width:794px;margin:8px auto;overflow-x:auto}'+
  '.hy31.prn{font-size:12pt;line-height:1.5;padding:0}'+
  '.hy31 b{unicode-bidi:isolate}.hy31 p{margin:0}.hy31 .t1{text-align:center;font-weight:700;font-size:1.1em;margin-top:.9em}.hy31 .t2{text-align:center;font-weight:700;font-size:1.15em;text-decoration:underline;margin:.1em 0 .8em}'+
  '.hy31 .rw{margin:.45em 0}.hy31 .ind{padding-inline-start:10mm}'+
  '.hy31 .ip{text-align:justify;margin:.75em 0}.hy31 .nt{font-weight:700;text-decoration:underline;margin:.8em 0}'+
  '.hy31 .cl{text-align:center;margin:.8em 0 1.1em}.hy31 .sg{display:flex;justify-content:space-between;font-weight:700;font-size:1.08em;margin-top:.6em}'+
  '.hy31 hr{border:0;border-top:1px solid #000;margin:1.1em 0 .6em}.hy31 .ad{text-align:center;font-size:.85em}';
  document.head.appendChild(s)}

  function docHTML(d,k,cls){
    const meter=d.method==='meter';
    const body=meter?`
<p class="rw">قراءة العداد الأولى : <b>${n2(d.r1)}</b> م3 بتاريخ ${dmy(d.d1)}</p>
<p class="rw">قراءة العداد الثانية : <b>${n2(d.r2)}</b> م3 بتاريخ ${dmy(d.d2)}</p>
<p class="rw">كمية المياه المنصرفة على الشبكة (${d.mp}% من فرق القراءتين) : <b>${n2(k.diff)}</b> x ${d.mp}% = <b>${n2(k.qty)}</b> م3</p>
<p class="rw">تكلفة الاحمال الهيدروليكية للمياه المنصرفة على الشبكة = <b>${n2(k.qty)}</b> x <b>${n2(d.rate)}</b> = <b>${n2(k.cost)}</b> جنيه</p>
<p class="rw">إجمالى تكلفة الاحمال الهيدروليكية عن مدة: ( ${esc(d.period)} ) = <b>${n2(k.cost)}</b> جنيه</p>`:`
<p class="rw">عدد أيام التشغيل فى الشهر : <b>${n2(d.days)}</b> يوم / شهر</p>
<p class="rw">كمية المياه المنصرفة على الشبكه يومياً (مصدر جوفى / نيلى ) : <b>${n2(d.daily)}</b> م3 / يوم</p>
<p class="rw">كمية المياه المنصرفة على الشبكه شهرياً(مصدر جوفى / نيلى ) : <b>${n2(k.qm)}</b> م3 / شهر</p>
<p class="rw">تكلفة الاحمال الهيدروليكية للمياه المنصرفة على الشبكة شهرياً = <b>${n2(k.qm)}</b> x <b>${n2(d.rate)}</b> = <b>${n2(k.cm)}</b> جنيه / شهر</p>
<p class="rw">إجمالى تكلفة الاحمال الهيدروليكية عن مدة: <b>${d.months}</b> شهر ( ${esc(d.period)} )</p>
<p class="rw ind"><b>${n2(k.cm)}</b> x <b>${d.months}</b> = <b>${n2(k.cost)}</b> جنيه</p>`;
    return `<div class="hy31 ${cls}" dir="rtl">
<p>${HOLD}</p><p>${CO}</p><p>${DEPT}</p>
<p class="t1">تنقية مياه صرف صحى</p><p class="t2">مطالبة أحمال هيدروليكية</p>
<p>التاريخ : ${dmy(d.issued_on)}</p>
<p>كود المنشاه : ${esc(d.code)}</p>
<p>اسم المنشاه : <b>${esc(d.name)}</b></p>
<p>العنوان : ${esc(d.address)}</p>
<p class="rw" style="margin-top:.7em">نوعية المياه المستخدمة : <b>جوفى</b>${meter?' (عداد على خرج الحمل الجوفى)':''}</p>${body}
<p class="ip">وحيث أن مستحقات ${CO} لدى المنشاه مبلغ <b>${n2(k.prev)}</b> جنيهاً بالاضافة إلى مبلغ <b>${n2(k.vat)}</b> جنيهاً قيمة ${k.vp}% ضريبة القيمة المضافة ليصبح إجمالى مستحقات ${CO} لدى المنشاة مبلغ <b>${n2(k.grand)}</b> جنيهاً</p>
<p class="ip">برجاء التكرم من سيادتكم بسداد مبلغ <b>${n2(k.grand)}</b> جنيهاً فقط مبلغ وقدره ( ${esc(words(k.grand))} ) لا غير بشيك مقبول الدفع ومستوفى الدمغة بإسم ${CO} أو نقداً بخزينة الشركة وذلك خلال خمسة عشر يوماً من تاريخه على أن يتم تسليم الشيك بمقر ${DEPT} .</p>
<p class="nt">ملحوظة:- سداد قيمة المطالبة لا يسقط اى مستحقات سابقه</p>
<p class="cl">وتفضلوا بقبول وافر الاحترام والتقدير......</p>
<div class="sg"><span>تحريراً فى: ${dmy(d.issued_on)}</span><span>مدير عام</span></div>
<div class="sg" style="margin-top:.8em"><span>روجع:- ${esc(d.reviewer)}</span><span>${DEPT}</span></div>
<div class="sg" style="justify-content:flex-end"><span>التوقيع / </span></div>
<hr><p class="ad">بنها- شارع امن الدولة - مديرية الاسكان - مركز الصيانه الرئيسى - ${DEPT}</p><p class="ad">فاكس / 0133237079</p></div>`}

  async function lastMeterOf(fid,exceptId){
    const{data}=await sb.from('claims').select('id,settings_snapshot,created_at').eq('facility_id',fid).eq('type','groundwater').is('deleted_at',null).is('cancelled_on',null).order('created_at',{ascending:false});
    const x=(data||[]).find(c=>c.id!==exceptId&&c.settings_snapshot&&c.settings_snapshot.form&&c.settings_snapshot.form.method==='meter'&&c.settings_snapshot.form.r2!=null&&c.settings_snapshot.form.r2!=='');
    return x?{r2:+x.settings_snapshot.form.r2,d2:x.settings_snapshot.form.d2||''}:null}

  function dataOf(c,f,L,pv,lm){
    const sn=c.settings_snapshot||{},F=sn.form||{},fees=sn.fees||{},est=L.map(parseL).filter(Boolean);
    const vp=F.vp!=null?+F.vp:(fees.vat_pct!=null?+fees.vat_pct:VP());
    const rate=F.rate!=null?+F.rate:(est[0]&&est[0].rate?est[0].rate:(fees.groundwater_rate!=null?+fees.groundwater_rate:RATE()));
    const mp=F.mp!=null?+F.mp:(fees.gw_meter_pct!=null?+fees.gw_meter_pct:MP());
    let mons=est.map(x=>({mon:x.mon,yr:x.yr}));const cyl=String(sn.cycle_label||'');
    if(!mons.length&&cyl){const m=cyl.match(/^(\S+)\s+و\s*(\S+)\s+(\d{4})$/);if(m)mons=[{mon:m[1],yr:m[3]},{mon:m[2],yr:m[3]}]}
    const months=F.months!=null?+F.months:(mons.length||2);
    const period=F.period!=null?F.period:(mons.length?`من أول ${mons[0].mon} حتى آخر ${mons[mons.length-1].mon} لسنة ${mons[0].yr}`:'');
    return{method:F.method||'est',vp,rate,mp,months,period,mons,
      daily:F.daily!=null?+F.daily:(est[0]?est[0].daily:0),days:F.days!=null?+F.days:(est[0]?est[0].days:0),
      r1:F.r1!=null?F.r1:(lm?lm.r2:''),d1:F.d1!=null?F.d1:(lm?lm.d2:''),r2:F.r2!=null?F.r2:'',d2:F.d2!=null?F.d2:'',
      prevAuto:pv.sum,prevManual:F.prev!=null,prev:F.prev!=null?+F.prev:pv.sum,
      name:F.name!=null?F.name:f.name,address:F.address!=null?F.address:(f.address||''),code:F.code!=null?F.code:(f.code||''),
      issued_on:F.issued_on||String(c.created_at||'').slice(0,10),reviewer:F.reviewer||''};
  }
  async function loadCtx(c){
    const{data:f}=await sb.from('facilities').select('id,name,code,address,branch_id,water_source').eq('id',c.facility_id).single();
    const{data:L}=await sb.from('claim_lines').select('*').eq('claim_id',c.id).order('id');
    const pv=window.prevDuesOf?await prevDuesOf(c):{list:[],sum:0},lm=await lastMeterOf(c.facility_id,c.id),d=dataOf(c,f||{},L||[],pv,lm);
    return{f:f||{},L:L||[],d,pv,k:calc(d)};
  }

  /* ---- تفاصيل المطالبة: محرر المعطيات + نفس شكل الطباعة ---- */
  const cd31=R.cd;
  R.cd=async function(id){
    const h=await cd31.call(this,id);
    const{data:c}=await sb.from('claims').select('*').eq('id',id).single();
    if(!c||c.type!=='groundwater')return h;
    const X=await loadCtx(c),paid=(await paidOf(id))>0,gm=me.role==='gm';
    const issuer=c.created_by===me.id||isIssuerOf(c.branch_id,c.type);
    const canEdit=!paid&&(gm||(['draft','review'].includes(c.status)&&(cap('claims_issue')||issuer)));
    const d=X.d,k=X.k;window.__hy={months:d.months,mons:d.mons,vp:d.vp,mp:d.mp,auto:X.pv.sum,manual:d.prevManual};
    const inp=(i,l,v,t,ev)=>`<div><label>${l}</label><input id="${i}" type="${t||'text'}"${t==='number'?' step="any"':''} value="${esc(v)}" oninput="${ev||'hyLive()'}"></div>`;
    const pvList=X.pv.list.length?X.pv.list.map(x=>`<div class="m">• ${TL[x.type]||x.type} #${x.serial} <span class="tag ${CST[x.status]?CST[x.status][1]:''}">${CST[x.status]?CST[x.status][0]:x.status}</span> — المتبقي ${n2(x.rem)} جنيه</div>`).join(''):'<div class="m">لا توجد مستحقات سابقة غير مسددة.</div>';
    const ed=canEdit?`<div class="c"><h3>بيانات المطالبة <span class="m">(قابلة للتعديل — الحساب آلي)</span></h3>
<label>طريقة حساب كمية المياه</label><select id="hy_m" onchange="hyLive()"><option value="est"${d.method==='est'?' selected':''}>تقدير يومي من المدير العام × أيام التشغيل</option><option value="meter"${d.method==='meter'?' selected':''}>عداد على خرج الحمل الجوفي (فرق قراءتين × ${d.mp}%)</option></select>
<div id="hy_est" class="g">${inp('hy_dl','الكمية اليومية (م³/يوم)',d.daily,'number')}${inp('hy_dy','عدد أيام التشغيل في الشهر',d.days,'number')}</div>
<div id="hy_mtr"><div class="g">${inp('hy_r1','قراءة العداد الأولى (م³)',d.r1,'number')}${inp('hy_d1','تاريخ القراءة الأولى',d.d1,'date')}</div><div class="g">${inp('hy_r2','قراءة العداد الثانية (م³)',d.r2,'number')}${inp('hy_d2','تاريخ القراءة الثانية',d.d2,'date')}</div></div>
<div class="g">${inp('hy_rt','فئة المحاسبة (جنيه/م³)',d.rate,'number')}<div><label>عدد الأشهر</label><input value="${d.months}" disabled></div></div>
${inp('hy_pd','المدة',d.period)}
<label>المستحقات السابقة المرحَّلة (جنيه)</label><div class="g"><input id="hy_pv" type="number" step="any" value="${d.prev}" oninput="window.__hy.manual=true;hyLive()"><button class="btn s" onclick="hyPrevAuto()">إعادة الحساب التلقائي</button></div>
<div style="margin:6px 0">${pvList}</div>
<div class="g">${inp('hy_cd','كود المنشأة',d.code)}${inp('hy_dt','تاريخ التحرير',d.issued_on,'date')}</div>
${inp('hy_nm','اسم المنشأة',d.name)}${inp('hy_ad','العنوان',d.address)}${inp('hy_rv','روجع (اسم المراجع)',d.reviewer)}
<div class="row" id="hy_calc"></div><button class="btn" onclick="hySave('${id}')">حفظ التعديلات</button></div>`:
      (paid?'<div class="c m">🔒 عليها تحصيل: لا يمكن تعديل بياناتها.</div>':'');
    const head=`<div class="c"><h3>${TL[c.type]} #${c.serial} <span class="tag ${CST[c.status][1]}">${CST[c.status][0]}</span></h3><span class="m">${esc(X.f.name||'')}${X.f.code?'، كود '+esc(X.f.code):''}</span></div>`;
    const block=head+ed+`<div id="hy_doc">${docHTML(d,k,'scr')}</div>`;
    const a=h.indexOf('<div class="c"><h3>'),b=a<0?-1:h.indexOf('</span></div></div>',a);
    const out=b<0?h+block:h.slice(0,a)+block+h.slice(b+'</span></div></div>'.length);
    setTimeout(()=>{try{hyLive()}catch(e){}},0);
    return out;
  };
  const hyRead=()=>{const g=i=>{const e=document.getElementById(i);return e?e.value:''},A=window.__hy||{};
    return{method:g('hy_m')||'est',daily:g('hy_dl'),days:g('hy_dy'),r1:g('hy_r1'),d1:g('hy_d1'),r2:g('hy_r2'),d2:g('hy_d2'),rate:g('hy_rt'),period:g('hy_pd'),prev:g('hy_pv'),
      code:g('hy_cd'),issued_on:g('hy_dt'),name:g('hy_nm'),address:g('hy_ad'),reviewer:g('hy_rv'),months:A.months,vp:A.vp,mp:A.mp}};
  window.hyLive=function(){const e=document.getElementById('hy_doc');if(!e||!document.getElementById('hy_m')||!window.__hy)return;
    const v=hyRead(),d={...v,daily:+v.daily||0,days:+v.days||0,rate:+v.rate||0,prev:+v.prev||0},k=calc(d);
    document.getElementById('hy_est').style.display=v.method==='est'?'':'none';document.getElementById('hy_mtr').style.display=v.method==='meter'?'':'none';
    e.innerHTML=docHTML(d,k,'scr');
    const c=document.getElementById('hy_calc');if(c)c.innerHTML=`تكلفة المدة: <b>${n2(k.cost)}</b> &nbsp;|&nbsp; الضريبة (${k.vp}%): <b>${n2(k.vat)}</b> &nbsp;|&nbsp; إجمالي هذه المطالبة: <b>${n2(k.total)}</b><br>الإجمالي بعد المستحقات السابقة: <b>${n2(k.grand)}</b> جنيه <span class="m">— محسوب آلياً</span>`};
  window.hyPrevAuto=function(){const i=document.getElementById('hy_pv');if(i&&window.__hy){i.value=window.__hy.auto;window.__hy.manual=false;hyLive()}};

  window.hySave=async function(id){try{
    if((await paidOf(id))>0){alert('عليها تحصيل: لا يمكن تعديلها');return go('cd',id)}
    const v=hyRead(),A=window.__hy||{};
    if(!(+v.rate>=0)||v.rate==='')return alert('أدخل فئة المحاسبة');if(!v.name.trim())return alert('اسم المنشأة مطلوب');if(v.prev!==''&&!(+v.prev>=0))return alert('المستحقات السابقة غير صحيحة');
    if(v.method==='est'){if(!(+v.daily>=0)||v.daily===''||!(+v.days>=0&&+v.days<=31)||v.days==='')return alert('أدخل الكمية اليومية وأيام التشغيل (حتى 31)')}
    else{if(v.r1===''||v.r2===''||!(+v.r2>=+v.r1))return alert('أدخل القراءتين، والثانية لا تقل عن الأولى')}
    const{data:c,error:e0}=await sb.from('claims').select('settings_snapshot').eq('id',id).single();if(e0)throw e0;
    const sn=c.settings_snapshot||{},old=sn.form||{},d={...v,daily:+v.daily||0,days:+v.days||0,rate:+v.rate,prev:0},k=calc(d);
    const form={...old,method:v.method,daily:d.daily,days:d.days,r1:v.r1,d1:v.d1,r2:v.r2,d2:v.d2,rate:d.rate,mp:A.mp,months:A.months,vp:A.vp,period:v.period.trim(),name:v.name.trim(),address:v.address.trim(),code:v.code.trim(),issued_on:v.issued_on,reviewer:v.reviewer.trim()};
    if(A.manual&&v.prev!=='')form.prev=+v.prev;else delete form.prev;
    const{data:L}=await sb.from('claim_lines').select('id').eq('claim_id',id).order('id');let rows;
    if(v.method==='meter')rows=[{claim_id:id,description:`قراءات عداد الجوفي: (${n2(v.r2)} − ${n2(v.r1)}) × ${A.mp}% = ${n2(k.qty)} م³ (من ${v.d1||'-'} إلى ${v.d2||'-'})`,measured:k.qty,rate:d.rate,amount:k.cost,extra:{k:'gw_meter'}}];
    else{const mons=(A.mons&&A.mons.length?A.mons:Array.from({length:A.months||2},(_,i)=>({mon:'شهر '+(i+1),yr:''})));
      rows=mons.map(m=>({claim_id:id,description:`${m.mon} ${m.yr}: ${d.daily} م³/يوم × ${d.days} يوم = ${k.qm} م³`.replace('  ',' '),measured:k.qm,rate:d.rate,amount:k.cm,extra:{k:'gw_est'}}))}
    const{error:e1}=await sb.from('claim_lines').insert(rows);if(e1)throw e1;
    if(L&&L.length){const{error:e3}=await sb.from('claim_lines').delete().in('id',L.map(x=>x.id));if(e3)throw e3}
    const{error:e2}=await sb.from('claims').update({subtotal:k.cost,vat:k.vat,total:k.total,settings_snapshot:{...sn,form,vat_applied:true}}).eq('id',id);if(e2)throw e2;
    go('cd',id)}catch(e){err(e)}};

  /* ---- الطباعة: نفس شكل ملف الإكسيل ---- */
  const prt31=window.prt;
  window.prt=async function(id){try{
    const{data:c}=await sb.from('claims').select('*').eq('id',id).single();
    if(!c||c.type!=='groundwater')return prt31.call(this,id);
    const X=await loadCtx(c);
    let v=document.getElementById('pv');if(!v){v=document.createElement('div');v.id='pv';document.body.appendChild(v)}
    v.innerHTML='<style>@page{size:A4;margin:12mm 18mm}@media print{#pv{position:static!important;overflow:visible!important;padding:0!important}html,body{background:#fff!important;padding:0!important;margin:0!important;min-height:0!important;height:auto!important}}</style><div class="np g"><button class="btn" onclick="window.print()">طباعة / حفظ PDF</button><button class="btn s" onclick="this.closest(\'#pv\').remove()">إغلاق</button></div>'+docHTML(X.d,X.k,'prn');
  }catch(e){err(e)}};

  /* ---- المنشآت: طريقة الحساب (تقدير / عداد) تُحدَّد للمنشأة من المدير العام ---- */
  const gwf31=R.gwf;
  R.gwf=async function(fid){const h=await gwf31.apply(this,arguments);
    try{const{data:r}=await sb.from('groundwater_reports').select('id,method').eq('facility_id',fid).order('created_at',{ascending:false}).limit(1);
      const m=(r&&r[0]&&r[0].method)||'est',isGm=cap('groundwater_report');
      const card=`<div class="c"><h3>طريقة حساب كمية المياه المنصرفة</h3><label>الطريقة المعتمدة لهذه المنشأة</label><select id="gm_m" ${isGm?'':'disabled'}><option value="est"${m==='est'?' selected':''}>تقدير يومي من المدير العام × أيام التشغيل</option><option value="meter"${m==='meter'?' selected':''}>عداد على خرج الحمل الجوفي (فرق قراءتين × ${MP()}%)</option></select>
${isGm?`<button class="btn" onclick="saveGwMethod('${fid}')">حفظ الطريقة</button>`:'<p class="m">التحديد للمدير العام فقط</p>'}<p class="m">طريقة العداد: تُدخل القراءتان في المطالبة، والقراءة الثانية تصبح أولى في المطالبة التالية.</p></div>`;
      const i=h.indexOf('<div class="c"><h3>تقرير المياه الجوفية');return i<0?h+card:h.slice(0,i)+card+h.slice(i)}catch(e){return h}};
  window.saveGwMethod=async function(fid){try{if(!cap('groundwater_report'))return alert('التحديد للمدير العام فقط');
    const m=document.getElementById('gm_m').value;const{data:r}=await sb.from('groundwater_reports').select('id').eq('facility_id',fid).order('created_at',{ascending:false}).limit(1);
    const res=r&&r[0]?await sb.from('groundwater_reports').update({method:m,approved_by:me.id}).eq('id',r[0].id):await sb.from('groundwater_reports').insert({facility_id:fid,method:m,approved_by:me.id,daily_m3:null,operating_days:null});
    if(res.error)throw res.error;alert('تم حفظ الطريقة');go('gwf',fid)}catch(e){err(e)}};

  /* ---- خطة الدورة والإصدار (يدوي وآلي): المنشآت المؤهلة في الفروع المفعّلة فقط ---- */
  async function planFor(F,rep,b,key){
    const{data:E}=await sb.from('claims').select('facility_id').eq('type','groundwater').is('deleted_at',null).is('cancelled_on',null).eq('settings_snapshot->>cycle',key);
    const done=new Set((E||[]).map(x=>x.facility_id)),rate=RATE(),ok=[],missing=[],issued=[];
    F.filter(f=>f.branch_id===b).forEach(f=>{const r=rep[f.id];if(done.has(f.id))return issued.push(f);
      if(!r||!r.approved_by)return missing.push(f);
      if(r.method==='meter')return ok.push({f,r,meter:true,q:0,sub:0});
      if(!(+r.daily_m3>0&&+r.operating_days>0))return missing.push(f);
      const q=+r.daily_m3*+r.operating_days;ok.push({f,r,q,sub:r2(q*2*rate)})});
    return{F,rep,ok,missing,issued,key}}
  window.gwPlan=async function(){const{F,rep}=await gwData();return planFor(F,rep,+GC.br,gwKey())};
  async function gwIssue(b,cy,yr,auto,only){
    const br=BR.find(x=>x.id===+b);if(!br||!br.groundwater_billing_enabled)return{n:0,off:true,missing:[]};
    const{F:F0,rep}=await gwData(),F=only?F0.filter(f=>f.id===only):F0,key=yr+'-'+cy,P=await planFor(F,rep,+b,key);if(!P.ok.length)return{n:0,missing:P.missing};
    const m=CY[cy],rate=RATE();let n=0;
    for(const x of P.ok){let lines,form;
      if(x.meter){const lm=await lastMeterOf(x.f.id);lines=[{description:'قراءات عداد الجوفي: بانتظار إدخال القراءة الثانية',measured:0,rate,amount:0,extra:{k:'gw_meter'}}];form={method:'meter',...(lm?{r1:lm.r2,d1:lm.d2}:{})}}
      else{const d=+x.r.daily_m3,days=+x.r.operating_days,qm=r2(d*days);lines=m.map(mn=>({description:`${mn} ${yr}: ${d} م³/يوم × ${days} يوم = ${qm} م³`,measured:qm,rate,amount:r2(qm*rate),extra:{k:'gw_est'}}));form={method:'est'}}
      try{await mkClaim('groundwater',{id:x.f.id,branch_id:x.f.branch_id},lines,{settings_snapshot:{fees:FEE,vat_applied:true,cycle:key,cycle_label:m.join(' و')+' '+yr,auto:!!auto,form}});n++}
      catch(e){if(!/duplicate|unique|23505/i.test(String((e&&e.message)||e)))console.warn('gw issue',e)}}
    return{n,missing:P.missing}}
  window.gwIssue=gwIssue;
  window.issueCycle=async function(){try{if(!cap('groundwater_issue'))return alert('الإصدار لمدير التحكم أو المدير العام');if(!GC.br)return alert('اختر الفرع');
    const br=BR.find(x=>x.id===+GC.br);if(!br.groundwater_billing_enabled)return alert('تحصيل الجوفي غير مفعّل لهذا الفرع (الإعدادات ثم الفروع)');
    const P=await gwPlan();if(!P.ok.length)return alert('لا توجد منشآت مؤهلة بتقرير معتمد');
    if(!confirm('إصدار '+P.ok.length+' مسودة مطالبة أحمال هيدروليكية للدورة؟'))return;
    const R_=await gwIssue(GC.br,GC.cy,GC.yr,false);
    alert('أُنشئت '+R_.n+' مسودة'+(R_.missing&&R_.missing.length?'. بلا تقدير/طريقة معتمدة: '+R_.missing.map(f=>f.name).join('، '):''));go('cl')}catch(e){err(e)}};
  /* إصدار آلي للدورة المنتهية لكل الفروع المفعّلة (يُنفَّذ مرة لكل دورة لكل جلسة، ويمكن إيقافه من الإعدادات: auto_gw_cycle = 0) */
  window.autoGwCycle=async function(force){try{
    if(!cap('groundwater_issue'))return null;if(!force&&FEE.auto_gw_cycle!=null&&+FEE.auto_gw_cycle===0)return null;
    const now=new Date();let cy=Math.floor(now.getMonth()/2)-1,yr=now.getFullYear();if(cy<0){cy=5;yr-=1}
    const fk='gwauto:'+yr+'-'+cy+':'+me.id;if(!force&&sessionStorage.getItem(fk))return null;sessionStorage.setItem(fk,'1');
    let total=0;const miss=[];
    for(const b of BR.filter(x=>x.groundwater_billing_enabled)){const r=await gwIssue(b.id,cy,yr,true);total+=r.n;(r.missing||[]).forEach(f=>miss.push(f.name))}
    /* التنبيه بالمنشآت بلا تقدير يُرسل مرة واحدة لكل دورة (لا يتكرر مع كل جلسة) */
    let mk='';try{mk='gwmiss:'+yr+'-'+cy;if(miss.length&&localStorage.getItem(mk)){miss.length=0}}catch(e){}
    if(total||miss.length){const txt=(total?'📄 أُنشئت '+total+' مسودة مطالبة أحمال هيدروليكية لدورة '+CY[cy].join(' و')+' '+yr+'.':'')+(miss.length?' بلا تقدير أو طريقة معتمدة من المدير العام: '+miss.slice(0,8).join('، ')+(miss.length>8?'...':''):'');
      await notify('gm',txt,'gw');await notify('ctl',txt,'gw');if(miss.length){try{localStorage.setItem(mk,'1')}catch(e){}}}
    return{total,miss}}catch(e){console.warn('autoGwCycle',e);return null}};
  const home31=R.home;
  R.home=async function(){const h=await home31.apply(this,arguments);setTimeout(()=>{try{autoGwCycle()}catch(e){}},300);return h};

  /* ---- شاشة المياه الجوفية: تعرض طريقة كل منشأة وزر الإصدار الآلي ---- */
  const gw31=R.gw;
  R.gw=async function(){let h=await gw31.apply(this,arguments);
    try{const{F,rep}=await gwData();
      F.forEach(f=>{const r=rep[f.id];if(r&&r.method==='meter'){const re=new RegExp('(<div class="row" onclick="go\\(\'gwf\',\''+f.id+'\'\\)">[\\s\\S]*?<span class="m">)[\\s\\S]*?(</span></div>)');h=h.replace(re,'$1عداد على خرج الحمل الجوفي (فرق قراءتين × '+MP()+'%)$2')}});
      if(cap('groundwater_issue')){const i=h.indexOf('<div class="c"><h3>المنشآت ذات المصدر الجوفي');
        const btn=`<div class="c"><h3>الإصدار الآلي</h3><p class="m">يُصدَر آلياً بعد انتهاء كل دورة (يناير-فبراير، مارس-أبريل ...) للفروع المفعّلة فقط، وبتقدير أو طريقة معتمدة من المدير العام.</p><button class="btn s" onclick="autoGwCycle(true).then(r=>{alert(r?('أُنشئت '+r.total+' مسودة'):'تعذر الإصدار');go('gw')})">إصدار الدورة السابقة لكل الفروع المفعّلة الآن</button></div>`;
        h=i<0?h+btn:h.slice(0,i)+btn+h.slice(i)}}catch(e){}
    return h};
  (window.PARTS=window.PARTS||[]).push('p31');
})();
