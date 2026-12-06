/* p33: خطة الشهر كامل + إدراج عينة التظلم في الشهر التالي
   - توزيع الشهر كاملاً يستخدم نفس دوال الجدول الأسبوعي (schedAuto + schedLinkPlan) فتبقى كل القواعد كما هي:
     أيام النزول، السيارتان، الأطقم (فنيان لسيارة المطالبات، فني + مهندس/كيميائي للعينات)، أقصى عدد بنود يومياً، دوران الفروع، بدون تكرار فرد في اليوم.
   - بنود "عينة تظلم" لا تُربط بالجدول قبل أول يوم من الشهر المحدد لها (تاريخ البند).
   - يُنفَّذ تلقائياً لخطة الشهر القادم ابتداءً من يوم 25 (يمكن إيقافه: auto_month_plan = 0) ويدوياً من شاشة جدول النزول. */
(function(){
  const nextMS=d=>{const[y,m]=String(d).slice(0,7).split('-').map(Number);return(m===12?y+1:y)+'-'+String(m===12?1:m+1).padStart(2,'0')+'-01'};
  const curMS=d=>String(d).slice(0,7)+'-01';
  const endOf=ms=>addDays(nextMS(ms),-1);
  const isGriev=p=>String(p.reason||'').startsWith('عينة تظلم');

  /* ربط بنود الخطة بأيام سيارة العينات: كما هو، مع منع ربط بنود التظلم قبل شهرها */
  window.schedLinkPlan=async function(ws){const cfg=await schedCfg(),MAXP=+cfg.maxPerDay||6;
    const[S,P,C]=await Promise.all([sb.from('field_schedule').select('work_date,car,branch_id,status').gte('work_date',ws).lt('work_date',addDays(ws,7)).eq('status','planned').order('work_date'),sb.from('plan_items').select('id,branch_id,priority,plan_date,task,car,facility_id,status,reason').eq('status','مجدول'),sb.from('claims').select('facility_id,branch_id,created_at').in('status',['approved','print_ready']).is('delivered_on',null).is('deleted_at',null).is('cancelled_on',null)]);
    if(S.error)throw S.error;if(P.error)throw new Error('شغّل p23-part2.sql أولاً (أعمدة نوع المهمة والسيارة في الخطة): '+P.error.message);
    const W={'قصوى':3,'عالية':2,'متوسطة':1},used=new Set();let n1=0,n2=0;
    for(const r of S.data||[]){
      if(r.car==='samples'){const L=(P.data||[]).filter(p=>p.branch_id===r.branch_id&&p.task!=='delivery'&&!used.has(p.id)&&!(isGriev(p)&&String(p.plan_date).slice(0,7)>String(r.work_date).slice(0,7))).sort((a,b)=>(W[b.priority]||1)-(W[a.priority]||1)||String(a.plan_date).localeCompare(String(b.plan_date))).slice(0,MAXP);
        if(L.length){L.forEach(p=>used.add(p.id));const{error}=await sb.from('plan_items').update({plan_date:r.work_date,car:'samples',task:'sampling'}).in('id',L.map(p=>p.id));if(error)throw error;n1+=L.length}}
      else{const byF={};(C.data||[]).filter(c=>c.branch_id===r.branch_id&&c.facility_id).forEach(c=>{const f=byF[c.facility_id]=byF[c.facility_id]||{n:0,old:0,fid:c.facility_id};f.n++;f.old=Math.max(f.old,(Date.now()-new Date(c.created_at))/864e5)});
        const fs=Object.values(byF).filter(f=>!used.has('d'+f.fid)).sort((a,b)=>b.old-a.old).slice(0,MAXP);
        for(const f of fs){used.add('d'+f.fid);const ex=(P.data||[]).find(p=>p.task==='delivery'&&p.facility_id===f.fid),row={plan_date:r.work_date,car:'claims',task:'delivery',reason:'تسليم مطالبات ('+f.n+')',priority:f.old>30?'عالية':'متوسطة'};
          if(ex){const{error}=await sb.from('plan_items').update(row).eq('id',ex.id);if(error)throw error}else{const{error}=await sb.from('plan_items').insert({...row,facility_id:f.fid,branch_id:r.branch_id,status:'مجدول'});if(error)throw error}n2++}}}
    return{samples:n1,delivery:n2}};

  /* أيام العمل: الجمعة والسبت إجازة (حسب إعداد أيام النزول). أي بند مؤقت يقع على إجازة يُنقل لأول يوم عمل بعده */
  window.nextWorkDay=async function(d,cfg){cfg=cfg||await schedCfg();let x=d;for(let i=0;i<14;i++){if(isWork(x,cfg))return x;x=addDays(x,1)}return d};
  window.firstWorkDay=async function(ms){return nextWorkDay(ms)};
  window.fixOffDays=async function(){try{const cfg=await schedCfg(),{data}=await sb.from('plan_items').select('id,plan_date,status').eq('status','مجدول').gte('plan_date',today());let n=0;
    for(const p of data||[]){if(!isWork(p.plan_date,cfg)){const nd=await nextWorkDay(p.plan_date,cfg),{error}=await sb.from('plan_items').update({plan_date:nd}).eq('id',p.id);if(!error)n++}}return n}catch(e){console.warn('fixOffDays',e);return 0}};

  /* ربط بنود الخطة لأسابيع شهر محدد (يُستخدم عند إضافة بند تظلم بعد توزيع الشهر) */
  window.linkMonthPlan=async function(ms){const e=endOf(ms);let ws=wkStart(ms),n=0;
    const{data:ex}=await sb.from('field_schedule').select('id').gte('work_date',ms).lte('work_date',e).limit(1);if(!ex||!ex.length)return 0;
    for(;ws<=e;ws=addDays(ws,7)){try{const r=await schedLinkPlan(ws);n+=r.samples}catch(x){console.warn('linkMonthPlan',x)}}return n};

  /* توزيع الشهر كاملاً: أسبوعاً بعد أسبوع بنفس القواعد، دون استبدال الخانات المخططة أو المنفّذة أو المتعطلة */
  window.schedMonth=async function(ms,fromDay){
    const e=endOf(ms),res={weeks:0,rows:0,samples:0,delivery:0,warn:[]};let lo=ms;if(fromDay&&fromDay>lo)lo=fromDay;
    for(let ws=wkStart(ms);ws<=e;ws=addDays(ws,7)){
      const from=lo>ws?lo:ws,{rows,warn}=await schedAuto(ws,from,false),inM=(rows||[]).filter(r=>r.work_date>=lo&&r.work_date<=e);
      if(inM.length){const{error}=await sb.from('field_schedule').upsert(inM,{onConflict:'work_date,car'});if(error)throw error;res.rows+=inM.length}
      (warn||[]).forEach(w=>{const d=String(w).slice(0,10);if(d>=lo&&d<=e)res.warn.push(w)});
      try{const lk=await schedLinkPlan(ws);res.samples+=lk.samples;res.delivery+=lk.delivery}catch(x){res.warn.push('تعذر ربط الخطة: '+(x.message||x))}
      res.weeks++}
    return res};

  window.schedMonthBtn=async function(which){try{if(!cap('schedule_manage'))return;
    const ms=which==='next'?nextMS(today()):curMS(today()),lo=which==='next'?ms:today();
    if(!confirm('سيتم توزيع الأطقم والسيارات وربط بنود الخطة لشهر '+ms.slice(0,7)+' كاملاً بنفس القواعد (أيام النزول والأطقم والسيارات). الخانات المنفّذة والمخططة والمتعطلة لن تتغير. متابعة؟'))return;
    const r=await schedMonth(ms,lo);await fixOffDays();try{await notifyMany(['insp'],'صدر جدول النزول لشهر '+ms.slice(0,7),'sched:'+ms)}catch(e){}
    alert('تم توزيع '+r.rows+' مهمة على '+r.weeks+' أسابيع.\nربط الخطة: '+r.samples+' بند معاينة/عينات + '+r.delivery+' بند تسليم مطالبات'+(r.warn.length?'\nتنبيهات:\n'+r.warn.slice(0,12).join('\n'):''));
    go('sched',wkStart(lo>today()?lo:today()))}catch(e){err(e)}};

  const sched33=R.sched;
  R.sched=async function(){const h=await sched33.apply(this,arguments);
    if(!cap('schedule_manage'))return h;
    const btn='<button class="btn" onclick="schedMonthBtn(\'next\')">📅 توزيع الشهر القادم كاملاً (أطقم + سيارات + بنود الخطة)</button><button class="btn s" onclick="schedMonthBtn(\'cur\')">📅 توزيع الشهر الحالي من اليوم</button>';
    const i=h.indexOf('<button class="btn s" onclick="prtSched()">');return i<0?h:h.slice(0,i)+btn+h.slice(i)};

  /* تلقائياً: ابتداءً من يوم 25 يُوزَّع الشهر القادم مرة واحدة إن لم يكن له جدول */
  window.autoMonthPlan=async function(force){try{
    if(!cap('schedule_manage'))return null;if(!force&&FEE.auto_month_plan!=null&&+FEE.auto_month_plan===0)return null;
    const t=today();if(!force&&+t.slice(8,10)<25)return null;const ms=nextMS(t),fk='mplan:'+ms.slice(0,7);
    if(!force&&sessionStorage.getItem(fk))return null;sessionStorage.setItem(fk,'1');
    const{data:ex}=await sb.from('field_schedule').select('id').gte('work_date',ms).lte('work_date',endOf(ms)).limit(1);if(ex&&ex.length&&!force)return null;
    const r=await schedMonth(ms,ms);await fixOffDays();try{await notifyMany(['insp'],'صدر جدول النزول لشهر '+ms.slice(0,7),'sched:'+ms)}catch(e){}
    try{await notify('gm','📅 أُنشئت خطة النزول لشهر '+ms.slice(0,7)+' آلياً: '+r.rows+' مهمة، وربط '+r.samples+' بند عينات و'+r.delivery+' تسليم مطالبات.','sched:'+ms)}catch(e){}
    return r}catch(e){console.warn('autoMonthPlan',e);return null}};
  const home33=R.home;
  R.home=async function(){const h=await home33.apply(this,arguments);setTimeout(()=>{try{autoMonthPlan()}catch(e){};if(cap('schedule_manage')){const k='offdays:'+today();if(!sessionStorage.getItem(k)){sessionStorage.setItem(k,'1');fixOffDays()}}},600);return h};
  (window.PARTS=window.PARTS||[]).push('p33');
})();
