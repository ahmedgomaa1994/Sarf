/* p32: مطالبة أعباء التنقية + نموذج (10) توفيق أوضاع + سلسلة المطالبات + التظلم
   قواعد الأعباء:
   - كمية المياه = المصدر الحكومي (فاتورة × نسبة المنصرف) + الجوفي (تقدير يومي × أيام التشغيل، أو من العداد)
   - المضاعف = أقصر مهلة توفيق أوضاع بين بنود المخالفة، وأي مهلة أقل من شهر تُحسب شهراً
   - تُخفَّض قيمة COD بنسبة (40%) عند مخالفة COD وBOD معاً فقط
   - الإجمالي = الأعباء + المستحقات السابقة المرحَّلة + الضريبة (على الأعباء فقط)
   التظلم: على العينة الدورية فقط، خلال شهر من تسليم نموذج توفيق الأوضاع، ويُلغي أعباء تلك العينة؛
   والعينة التالية "عينة تظلم" نهائية لا تُقبل فيها تظلمات. */
(function(){
  const CO='شركة مياه الشرب والصرف الصحى بالقليوبية',HOLD='الشركة القابضة لمياه الشرب والصرف الصحى',DEPT='الادارة العامة للتحكم فى الصرف الصناعى';
  const n2=x=>(+x||0).toLocaleString('en-US',{minimumFractionDigits:2,maximumFractionDigits:2});
  const dmy=d=>{const m=String(d||'').slice(0,10).match(/^(\d{4})-(\d{2})-(\d{2})$/);return m?m[3]+' / '+m[2]+' / '+m[1]:'&nbsp;&nbsp;&nbsp;/&nbsp;&nbsp;&nbsp;/&nbsp;&nbsp;&nbsp;'};
  const words=x=>{try{return tafq(x).replace(/\s*لا غير\s*$/,'')}catch(e){return''}};
  const PN=['BOD','TSS','pH','COD','OG'],KEY={BOD:'bod',TSS:'tss',pH:'ph',COD:'cod',OG:'og'};
  const NAME={BOD:'الحمل العضوى(BOD)',TSS:'المواد الصلبة العالقة (T.S.S)',pH:'الاس الهيدروجينى (PH)',COD:'الاكسجين الكيميائى (COD)',OG:'الزيوت و الشحوم (O&G)'};
  const LBL={BOD:'B.O.D',TSS:'T.S.S',pH:'PH',COD:'C.O.D',OG:'( O&G)'};
  const MKEY={BOD:'bod',TSS:'tss',COD:'cod',OG:'og',pH:'ph'};
  const num=v=>(v===''||v==null||isNaN(+v))?null:+v;

  /* ---- الشرائح: فئة الإزالة والمهلة لكل بند ---- */
  const tierOf=(P,v)=>TIERS.find(t=>t.param===P&&v>+t.from_value&&(t.to_value==null||v<=+t.to_value));
  const phIll=v=>LIM.pH&&(v>+LIM.pH.max_value||v<+LIM.pH.min_value);
  const rateOf=(P,v)=>{v=num(v);if(v==null)return 0;
    if(P==='pH'){if(!phIll(v))return 0;const hi=+(FEE.ph_rate_high!=null?FEE.ph_rate_high:60),mid=+(FEE.ph_rate_mid!=null?FEE.ph_rate_mid:30);return(v>12||v<2)?hi:mid}
    const t=tierOf(P,v);return t?+t.rate:0};
  const graceOf=(P,v)=>{v=num(v);if(v==null)return 1;if(P==='pH')return(v<2||v>12)?.25:.5;const t=tierOf(P,v);return t?(t.grace_unit==='month'?+t.grace_value:+t.grace_value/4):1};
  const gtxt=m=>m<=.3?'أسبوع':m<=.6?'أسبوعين':m===1?'شهر':m===2?'شهرين':(Number.isInteger(m)?m:(+m).toFixed(1))+' شهور';
  const illOf=vals=>new Set(evalV({bod:vals.bod,cod:vals.cod,tss:vals.tss,og:vals.og,ph:vals.ph}));
  const plantOf=P=>{if(P==='pH')return LIM.pH?LIM.pH.max_value+'>PH>'+LIM.pH.min_value:'';
    const pi=TIERS.filter(t=>t.param===P&&t.kind==='plant_input').sort((a,b)=>a.from_value-b.from_value)[0];if(pi)return String(+pi.from_value);return LIM[P]&&LIM[P].max_value!=null?String(LIM[P].max_value):''};

  /* ---- العمليات الثابتة لحساب الأعباء ---- */
  function calcB(d){
    const ill=illOf(d.vals),rows=PN.map(P=>{const v=d.vals[KEY[P]],ov=d.rates&&d.rates[P];const rate=(ov!==''&&ov!=null&&!isNaN(+ov))?+ov:rateOf(P,v);
      return{P,v:num(v),rate,ill:ill.has(P),grace:graceOf(P,v)}});
    const ch=rows.filter(r=>r.rate>0),ills=ch.filter(r=>r.ill),base=ills.length?ills:ch,minG=base.length?Math.min(...base.map(r=>r.grace)):1,mult=Math.max(1,minG);
    const water=r2((+d.gov||0)+(+d.gwm||0));
    rows.forEach(r=>{r.cost=r.rate>0?r2(water*mult*r.rate):0});
    const both=ill.has('BOD')&&ill.has('COD'),cod=rows.find(r=>r.P==='COD'),disc=both?r2(cod.cost*(+d.disc||0)/100):0;cod.adj=r2(cod.cost-disc);rows.forEach(r=>{if(r.P!=='COD')r.adj=r.cost});
    const total=r2(rows.reduce((a,r)=>a+r.adj,0)),vat=d.vatOn?r2(total*d.vp/100):0,prev=r2(+d.prev||0);
    return{rows,water,mult,minG,both,disc,total,vat,prev,grand:r2(total+vat+prev),vp:d.vp}}

  /* ---- كميات المياه للمنشأة (كل المصادر) ---- */
  async function waterOf(fid){
    const{data:f}=await sb.from('facilities').select('id,water_source,monthly_water_m3,govt_water_m3,branch_id').eq('id',fid).single();
    const src=(f&&f.water_source)||'',hasGw=/جوفي/.test(src),hasGov=!src||/حكومي/.test(src),pct=+(FEE.discharge_pct||80);
    const bill=!f?0:(src==='حكومي وجوفي'?(+f.govt_water_m3||0):(hasGov?(+f.monthly_water_m3||0):0));
    let daily=0,days=0,meter=false,gwm=0;
    if(hasGw){const{data:r}=await sb.from('groundwater_reports').select('daily_m3,operating_days,method').eq('facility_id',fid).order('created_at',{ascending:false}).limit(1);
      const g=r&&r[0];if(g&&g.method==='meter'){meter=true;
        const{data:C}=await sb.from('claims').select('settings_snapshot').eq('facility_id',fid).eq('type','groundwater').is('deleted_at',null).is('cancelled_on',null).order('created_at',{ascending:false});
        const m=(C||[]).map(c=>c.settings_snapshot&&c.settings_snapshot.form).find(F=>F&&F.method==='meter'&&F.r2!=null&&F.r2!=='');
        if(m){const q=r2(Math.max(0,(+m.r2||0)-(+m.r1||0))*(+m.mp||80)/100);gwm=r2(q/(+m.months||2))}}
      else if(g){daily=+g.daily_m3||0;days=+g.operating_days||0;gwm=r2(daily*days)}}
    return{src,hasGw,hasGov,bill,gov:r2(bill*pct/100),daily,days,gwm,meter,pct,branch_id:f&&f.branch_id}}

  /* ---- مسودات الأعباء من نتيجة العينة بالقواعد الجديدة ---- */
  const plan32=window.planClaims;
  window.planClaims=async function(sid){
    const P=await plan32.apply(this,arguments);
    try{if(!P.f||P.conf===null||!P.ev)return P;
      const vals={};['bod','cod','tss','og'].forEach(k=>{P.ev.forEach(x=>{const v=x.r[k];if(v!=null&&(vals[k]==null||+v>+vals[k]))vals[k]=+v})});
      let phd=-1;P.ev.forEach(x=>{const p=x.r.ph;if(p==null)return;const dv=Math.max(+LIM.pH.min_value-p,p-+LIM.pH.max_value);if(dv>phd||vals.ph==null){phd=dv;vals.ph=+p}});
      const W=await waterOf(P.f.id),x0=(P.items[0]&&P.items[0].extra)||{inspection_id:P.s.inspection_id||null,sample_id:P.s.id};
      const codes=P.ev.map(x=>x.code).join('، '),sdate=P.ev.map(x=>x.d).filter(Boolean).sort()[0]||'';
      const C=calcB({vals,gov:W.gov,gwm:W.gwm,disc:+FEE.cod_discount_pct||0,vatOn:+FEE.vat_on_treatment===1,vp:+FEE.vat_pct||14,prev:0,rates:{}});
      P.items=P.items.filter(i=>i.type!=='treatment_burden');P.warn=P.warn.filter(w=>!/استهلاك مسجل/.test(w));
      if(C.total>0){const lines=C.rows.filter(r=>r.rate>0).map(r=>({description:r.P+' — عينة '+codes,measured:r.v,rate:r.rate,months:C.mult,amount:r.cost,
          extra:{k:'burden',p:r.P,ill:r.ill,grace:r.grace,w:C.water,gov:W.gov,gwm:W.gwm,days:W.days,daily:W.daily,meter:W.meter,src:W.src,sdate,vals}}));
        if(C.disc>0)lines.push({description:'خصم COD '+FEE.cod_discount_pct+'%',measured:null,rate:null,months:null,amount:-C.disc,extra:{k:'burden_disc'}});
        const it={type:'treatment_burden',lines,extra:x0,total:C.total};
        let eq=sb.from('claims').select('id,status,type').eq('type','treatment_burden').is('deleted_at',null).is('cancelled_on',null);eq=P.s.inspection_id?eq.eq('inspection_id',P.s.inspection_id):eq.eq('sample_id',sid);
        const{data:E}=await eq;it.exist=(E&&E[0])||null;it.sum=r2(lines.reduce((a,l)=>a+ +l.amount,0));P.items.push(it)}
      else if(W.bill===0&&W.gwm===0)P.warn.push('لا توجد كمية مياه مسجلة (حكومي/جوفي): لا تُنشأ مسودة أعباء (تنبيه لمسؤول الفرع)');
      /* بنود توفيق الأوضاع: تثبيت المهلة لكل بند وقت الإصدار */
      P.items.forEach(i=>{if(i.type==='compliance_notice')i.lines.forEach(l=>{const P_=l.description,v=l.measured,g=graceOf(P_,v);l.extra={...(l.extra||{}),grace:g,gtext:gtxt(g)}})});
    }catch(e){console.warn('plan32',e)}
    return P};

  /* ---- سلسلة الإصدار: معاينة ← تحليل ← أحمال هيدروليكية (إن وُجدت) ← أعباء ← توفيق أوضاع ---- */
  async function ensureGw(P){try{
    if(typeof gwIssue!=='function')return;const W=await waterOf(P.f.id);if(!W.hasGw)return;
    const br=BR.find(x=>x.id===+P.f.branch_id);if(!br||!br.groundwater_billing_enabled)return;
    const d=new Date(P.s.collected_on||today()),cy=Math.floor(d.getMonth()/2),yr=d.getFullYear();
    await gwIssue(P.f.branch_id,cy,yr,true,P.f.id)}catch(e){console.warn('ensureGw',e)}}
  window.autoClaims=async function(sid){try{
    try{await autoInspClaim(sid)}catch(e){}
    const P=await planClaims(sid);if(!P.f||P.conf===null)return 0;const made=[];
    for(const key of['analysis_cost','__gw','treatment_burden','compliance_notice']){
      if(key==='__gw'){await ensureGw(P);continue}
      const it=P.items.find(i=>i.type===key);if(!it||it.exist)continue;let id=null;
      const{data,error}=await sb.rpc('create_auto_claim',{p_type:it.type,p_facility:P.f.id,p_sample:it.extra.sample_id,p_inspection:it.extra.inspection_id,p_lines:it.lines,p_snapshot:{fees:FEE,vat_applied:it.type==='analysis_cost'||(it.type==='treatment_burden'&&+FEE.vat_on_treatment===1),auto:true}});
      if(error){if(/function|schema cache|42883|PGRST202/i.test(error.message)&&await canMk(P.f.branch_id))id=await mkClaim(it.type,{id:P.f.id,branch_id:P.f.branch_id},it.lines,it.extra);else{console.warn('auto claim',error.message);continue}}else id=data;
      if(id)made.push({type:it.type,id})}
    for(const m of made)await notifyIssuers(P.f.branch_id,'📄 أُنشئت مسودة '+TL[m.type]+' تلقائياً من نتيجة العينة: '+P.f.name,'cd:'+m.id);
    if(P.warn.length)await notifyIssuers(P.f.branch_id,'⚠ '+P.f.name+': '+P.warn.join('، '),'rv:'+sid);
    return made.length}catch(e){console.warn('autoClaims',e);return 0}};

  if(!document.getElementById('bn32css')){const s=document.createElement('style');s.id='bn32css';s.textContent=
  '.bn32{font-family:Tahoma,Arial,"Segoe UI",sans-serif;color:#000;background:#fff;line-height:1.6;font-size:13px;text-align:right}'+
  '.bn32.scr{border:1px solid #cdd6e3;border-radius:8px;padding:16px;max-width:794px;margin:8px auto;overflow-x:auto}'+
  '.bn32.prn{font-size:10.5pt;line-height:1.38;padding:0}'+
  '.bn32 b{unicode-bidi:isolate}.bn32 p{margin:0}.bn32 .t2{text-align:center;font-weight:700;font-size:1.12em;text-decoration:underline;margin:.5em 0 .6em}'+
  '.bn32 .rw{margin:.28em 0}.bn32 table{width:100%;border-collapse:collapse;margin:.5em 0}.bn32 td,.bn32 th{border:1px solid #000;padding:2px 5px;text-align:center;font-size:.95em}'+
  '.bn32 .ip{text-align:justify;margin:.6em 0}.bn32 .nt{font-weight:700;text-decoration:underline;margin:.6em 0}.bn32 .cl{text-align:center;margin:.6em 0 .8em}'+
  '.bn32 .sg{display:flex;justify-content:space-between;font-weight:700;margin-top:.4em}.bn32 .sm{font-size:.92em}.bn32 .ad{text-align:center;font-size:.82em;margin-top:.8em}'+
  '.bn32 .nt10{font-size:1.15em;font-weight:700;text-align:center;margin:.9em 0 .2em}.bn32 .pg{margin:.6em 0;text-align:justify}';
  document.head.appendChild(s)}

  /* ---- بيانات مطالبة الأعباء: المحفوظ (form) وإلا من بنود المطالبة وبيانات المنشأة ---- */
  async function loadB(c){
    const{data:f}=await sb.from('facilities').select('id,name,code,address,branch_id,water_source').eq('id',c.facility_id).single();
    const{data:L}=await sb.from('claim_lines').select('*').eq('claim_id',c.id).order('id');
    const pv=window.prevDuesOf?await prevDuesOf(c):{list:[],sum:0};let S=null;
    if(c.sample_id){S=(await sb.from('samples').select('id,code,collected_on,kind').eq('id',c.sample_id).maybeSingle()).data}
    const sn=c.settings_snapshot||{},F=sn.form||{},fees=sn.fees||{},tg=(L||[]).filter(x=>x.extra&&x.extra.k==='burden'),e0=tg[0]&&tg[0].extra||{};
    const vals={};if(F.vals)Object.assign(vals,F.vals);else if(e0.vals)Object.assign(vals,e0.vals);else(L||[]).forEach(l=>{const p=String(l.description).split(' —')[0].trim();if(MKEY[p]&&l.measured!=null)vals[MKEY[p]]=+l.measured});
    const rates={};if(F.rates)Object.assign(rates,F.rates);else tg.forEach(x=>rates[x.extra.p]=+x.rate);
    let gov=F.gov!=null?+F.gov:(e0.gov!=null?+e0.gov:null),gwm=F.gwm!=null?+F.gwm:(e0.gwm!=null?+e0.gwm:null),days=F.days!=null?+F.days:(e0.days!=null?+e0.days:null),daily=F.daily!=null?+F.daily:(e0.daily!=null?+e0.daily:null);
    if(gov==null&&gwm==null){const W=await waterOf(c.facility_id);gov=W.gov;gwm=W.gwm;days=W.days;daily=W.daily}
    const d={vals,rates,gov:gov||0,gwm:gwm||0,days:days||0,daily:daily||0,disc:+(fees.cod_discount_pct!=null?fees.cod_discount_pct:(FEE.cod_discount_pct||0)),
      vatOn:sn.vat_applied!==undefined?!!sn.vat_applied:(+FEE.vat_on_treatment===1),vp:F.vp!=null?+F.vp:(fees.vat_pct!=null?+fees.vat_pct:(+FEE.vat_pct||14)),
      prevAuto:pv.sum,prevManual:F.prev!=null,prev:F.prev!=null?+F.prev:pv.sum,
      name:F.name!=null?F.name:(f||{}).name,address:F.address!=null?F.address:((f||{}).address||''),code:F.code!=null?F.code:((f||{}).code||''),
      sdate:F.sdate!=null?F.sdate:(e0.sdate||(S&&S.collected_on)||''),issued_on:F.issued_on||String(c.created_at||'').slice(0,10),reviewer:F.reviewer||'',
      src:(f||{}).water_source||'',kind:S&&S.kind,
      mid:{gwmeter:!!(F.gwmeter!=null?F.gwmeter:e0.meter)}};
    return{f:f||{},L:L||[],pv,d,k:calcB(d),S}}

  function srcText(s){return /حكومي/.test(s)&&/جوفي/.test(s)?'حكومى / جوفى':/جوفي/.test(s)?'جوفى':'حكومى'}
  function docB(d,k,cls){
    const meter=d.mid&&d.mid.gwmeter;
    const tr=k.rows.map(r=>`<tr><td>${NAME[r.P]}</td><td>${r.v==null?'':'<b>'+esc(String(r.v))+'</b> '+(r.P==='pH'?'':'ملجرام / لتر')}</td><td>${plantOf(r.P)}${r.P==='pH'?'':' ملجرام / لتر'}</td><td><b>${n2(r.rate)}</b> جنيه / م3</td></tr>`).join('');
    const cost=k.rows.map(r=>`<p class="rw">تكلفة إزالة ${LBL[r.P]} = <b>${n2(k.mult)}</b> X <b>${n2(k.water)}</b> X <b>${n2(r.rate)}</b> = <b>${n2(r.cost)}</b> جنيهاً</p>`).join('');
    return `<div class="bn32 ${cls}" dir="rtl">
<p>${HOLD}</p><p>${CO}</p><p>${DEPT}</p>
<p class="t2">مطالبة أعباء تنقية وإزالة مسببات الضرر</p>
<p>التاريخ : ${dmy(d.issued_on)}</p><p>كود المنشاه : ${esc(d.code)}</p><p>اسم المنشاه : <b>${esc(d.name)}</b></p><p>العنوان : ${esc(d.address)}</p>
<p class="rw" style="margin-top:.4em">نوعية المياه المستخدمه : <b>${srcText(d.src)}</b> &nbsp;&nbsp; عدد أيام التشغيل فى الشهر : <b>${meter?'-':n2(d.days)}</b> يوم / شهر</p>
<p class="rw">كمية المياه المنصرفة على الشبكه شهرياً (مصدر حكومى) : <b>${n2(d.gov)}</b> م3 / شهر <span class="sm">(حسب فاتورة شركة المياه)</span></p>
${meter?`<p class="rw">كمية المياه المنصرفة على الشبكه شهرياً (مصدر جوفى - عداد) : <b>${n2(d.gwm)}</b> م3 / شهر</p>`:`<p class="rw">كمية المياه المنصرفة على الشبكه يومياً (مصدر جوفى / نيلى ) : <b>${n2(d.daily)}</b> م3 / يوم</p><p class="rw">كمية المياه المنصرفة على الشبكه شهرياً (مصدر جوفى / نيلى ) : <b>${n2(d.gwm)}</b> م3 / شهر</p>`}
<p class="rw">اجمالى كمية المياه المنصرفة على الشبكه شهرياً ( مصدر حكومى / مصدر جوفى /نيلى) : <b>${n2(k.water)}</b> م3 / شهر</p>
<p class="rw">تاريخ جمع العينه : ${dmy(d.sdate)}</p>
<table><tr><th>بند التحاليل</th><th>تحاليل العينة</th><th>متوسط الاستهلاك</th><th>تكلفة الازالة</th></tr>${tr}</table>
${cost}
<p class="rw sm">C.O.D = <b>${n2(k.rows.find(r=>r.P==='COD').adj)}</b> &nbsp; يتم خصم ${d.disc} % من اجمالى من قيمة C.O.D عند مخالفة (C.O.D / B.O.D) مجتمعين ${k.both?'<b>(تم الخصم)</b>':''}</p>
<p class="rw" style="font-weight:700">إجمالى تكلفة أعباء التنقيه = <b>${n2(k.rows.find(r=>r.P==='BOD').adj)}</b> + <b>${n2(k.rows.find(r=>r.P==='TSS').adj)}</b> + <b>${n2(k.rows.find(r=>r.P==='pH').adj)}</b> + <b>${n2(k.rows.find(r=>r.P==='COD').adj)}</b> + <b>${n2(k.rows.find(r=>r.P==='OG').adj)}</b> = <b>${n2(k.total)}</b> جنيهاً</p>
<p class="ip">وحيث أن مستحقات ${CO} لدى المنشاه مبلغ <b>${n2(k.prev)}</b> جنيهاً بالاضافة الى مبلغ <b>${n2(k.vat)}</b> جنيهاً قيمة ${k.vp}% ضريبة القيمة المضافة ليصبح إجمالى مستحقات ${CO} لدى المنشاه مبلغ <b>${n2(k.grand)}</b> جنيهاً</p>
<p class="ip">برجاء التكرم من سيادتكم بسداد مبلغ <b>${n2(k.grand)}</b> جنيهاً فقط مبلغ وقدره ( ${esc(words(k.grand))} ) لا غير بشيك مقبول الدفع و مستوفى الدمغة باسم ${CO} او نقداً بخزينة الشركة وذلك خلال خمسة عشر يوماً من تاريخه على ان يتم تسليم الشيك بمقر ${DEPT}.</p>
<p class="nt">ملحوظة:- سداد قيمة المطالبة لا يسقط اى مستحقات سابقه</p>
<p class="cl">وتفضلوا بقبول وافر الاحترام والتقدير......</p>
<div class="sg"><span>تحريراً فى: ${dmy(d.issued_on)}</span><span>مدير عام</span></div>
<div class="sg"><span>روجع:- ${esc(d.reviewer)}</span><span>${DEPT}</span></div><div class="sg" style="justify-content:flex-end"><span>التوقيع / </span></div></div>`}

  /* ---- مطالبة الأعباء: المحرر + المعاينة ---- */
  const cd32=R.cd;
  R.cd=async function(id){
    const h=await cd32.call(this,id);
    const{data:c}=await sb.from('claims').select('*').eq('id',id).single();
    if(!c||(c.type!=='treatment_burden'&&c.type!=='compliance_notice'))return h;
    return c.type==='treatment_burden'?await burdenView(c,h):await noticeView(c,h)};

  async function burdenView(c,h){
    const id=c.id,X=await loadB(c),paid=(await paidOf(id))>0,gm=me.role==='gm';
    const issuer=c.created_by===me.id||isIssuerOf(c.branch_id,c.type);
    const canEdit=!paid&&(gm||(['draft','review'].includes(c.status)&&(cap('claims_issue')||issuer)));
    const d=X.d,k=X.k;window.__bn={disc:d.disc,vatOn:d.vatOn,vp:d.vp,auto:X.pv.sum,manual:d.prevManual,meter:d.mid.gwmeter,src:d.src};
    const inp=(i,l,v,t)=>`<div><label>${l}</label><input id="${i}" type="${t||'text'}"${t==='number'?' step="any"':''} value="${esc(v==null?'':v)}" oninput="bnLive()"></div>`;
    const pvList=X.pv.list.length?X.pv.list.map(x=>`<div class="m">• ${TL[x.type]||x.type} #${x.serial} <span class="tag ${CST[x.status]?CST[x.status][1]:''}">${CST[x.status]?CST[x.status][0]:x.status}</span> — المتبقي ${n2(x.rem)} جنيه</div>`).join(''):'<div class="m">لا توجد مستحقات سابقة غير مسددة.</div>';
    const ed=canEdit?`<div class="c"><h3>بيانات المطالبة <span class="m">(قابلة للتعديل — الحساب آلي)</span></h3>
<p class="m">المضاعف = أقصر مهلة توفيق أوضاع بين بنود المخالفة (لا تقل عن شهر)، ويُحسب آلياً.</p>
<div class="g">${inp('bn_gov','المياه المنصرفة شهرياً — حكومي (م³)',d.gov,'number')}${d.mid.gwmeter?inp('bn_gwm','المياه المنصرفة شهرياً — جوفي (عداد) (م³)',d.gwm,'number'):inp('bn_dly','الكمية اليومية — جوفي (م³/يوم)',d.daily,'number')}</div>
${d.mid.gwmeter?'':`<div class="g">${inp('bn_days','عدد أيام التشغيل في الشهر',d.days,'number')}<div></div></div>`}
<label>نتائج التحليل وفئة الإزالة (جنيه/م³)</label>
${PN.map(P=>{const r=k.rows.find(x=>x.P===P);return`<div class="g">${inp('bn_v_'+P,NAME[P]+' — النتيجة',r.v==null?'':r.v,'number')}${inp('bn_r_'+P,'فئة الإزالة',r.rate,'number')}</div>`}).join('')}
<label>المستحقات السابقة المرحَّلة (جنيه)</label><div class="g"><input id="bn_pv" type="number" step="any" value="${d.prev}" oninput="window.__bn.manual=true;bnLive()"><button class="btn s" onclick="bnPrevAuto()">إعادة الحساب التلقائي</button></div>
<div style="margin:6px 0">${pvList}</div>
<div class="g">${inp('bn_cd','كود المنشأة',d.code)}${inp('bn_dt','تاريخ التحرير',d.issued_on,'date')}</div>
${inp('bn_nm','اسم المنشأة',d.name)}${inp('bn_ad','العنوان',d.address)}${inp('bn_sd','تاريخ جمع العينة',d.sdate,'date')}${inp('bn_rv','روجع (اسم المراجع)',d.reviewer)}
<div class="row" id="bn_calc"></div><button class="btn" onclick="bnSave('${id}')">حفظ التعديلات</button></div>`:(paid?'<div class="c m">🔒 عليها تحصيل: لا يمكن تعديل بياناتها.</div>':'');
    const kindTag=d.kind==='grievance'?' <span class="tag e">عينة تظلم — نهائية</span>':'';
    const head=`<div class="c"><h3>${TL[c.type]} #${c.serial} <span class="tag ${CST[c.status][1]}">${CST[c.status][0]}</span>${kindTag}</h3><span class="m">${esc(X.f.name||'')}${X.f.code?'، كود '+esc(X.f.code):''}</span></div>`;
    const block=head+ed+`<div id="bn_doc">${docB(d,k,'scr')}</div>`;
    const a=h.indexOf('<div class="c"><h3>'),b=a<0?-1:h.indexOf('</span></div></div>',a);
    const out=b<0?h+block:h.slice(0,a)+block+h.slice(b+'</span></div></div>'.length);
    setTimeout(()=>{try{bnLive()}catch(e){}},0);return out}
  const bnRead=()=>{const g=i=>{const e=document.getElementById(i);return e?e.value:''},A=window.__bn||{};
    const vals={},rates={};PN.forEach(P=>{vals[KEY[P]]=g('bn_v_'+P);rates[P]=g('bn_r_'+P)});
    return{vals,rates,gov:+g('bn_gov')||0,daily:+g('bn_dly')||0,days:+g('bn_days')||0,gwm:A.meter?(+g('bn_gwm')||0):r2((+g('bn_dly')||0)*(+g('bn_days')||0)),disc:A.disc,vatOn:A.vatOn,vp:A.vp,prev:+g('bn_pv')||0,
      code:g('bn_cd'),issued_on:g('bn_dt'),name:g('bn_nm'),address:g('bn_ad'),sdate:g('bn_sd'),reviewer:g('bn_rv'),src:A.src,mid:{gwmeter:!!A.meter}}};
  window.bnLive=function(){const e=document.getElementById('bn_doc');if(!e||!document.getElementById('bn_gov')||!window.__bn)return;
    const d=bnRead(),k=calcB(d);e.innerHTML=docB(d,k,'scr');
    const c=document.getElementById('bn_calc');if(c)c.innerHTML=`المضاعف: <b>${k.mult}</b> شهر &nbsp;|&nbsp; إجمالي المياه: <b>${n2(k.water)}</b> م³ &nbsp;|&nbsp; الأعباء: <b>${n2(k.total)}</b> &nbsp;|&nbsp; الضريبة: <b>${n2(k.vat)}</b><br>الإجمالي بعد المستحقات السابقة: <b>${n2(k.grand)}</b> جنيه <span class="m">— محسوب آلياً</span>`};
  window.bnPrevAuto=function(){const i=document.getElementById('bn_pv');if(i&&window.__bn){i.value=window.__bn.auto;window.__bn.manual=false;bnLive()}};
  window.bnSave=async function(id){try{
    if((await paidOf(id))>0){alert('عليها تحصيل: لا يمكن تعديلها');return go('cd',id)}
    const d=bnRead(),k=calcB({...d,prev:0});if(!d.name.trim())return alert('اسم المنشأة مطلوب');
    const{data:c,error:e0}=await sb.from('claims').select('settings_snapshot').eq('id',id).single();if(e0)throw e0;const sn=c.settings_snapshot||{},old=sn.form||{},A=window.__bn||{};
    const{data:L}=await sb.from('claim_lines').select('id,description').eq('claim_id',id).order('id');const code=((L||[]).map(l=>String(l.description).split('عينة')[1]).find(Boolean)||'').trim();
    const rows=k.rows.filter(r=>r.rate>0).map(r=>({claim_id:id,description:r.P+(code?' — عينة '+code:''),measured:r.v,rate:r.rate,months:k.mult,amount:r.cost,extra:{k:'burden',p:r.P,ill:r.ill,grace:r.grace,w:k.water,gov:d.gov,gwm:d.gwm,days:d.days,daily:d.daily,meter:!!A.meter,sdate:d.sdate,vals:d.vals}}));
    if(k.disc>0)rows.push({claim_id:id,description:'خصم COD '+d.disc+'%',measured:null,rate:null,months:null,amount:-k.disc,extra:{k:'burden_disc'}});
    const form={...old,vals:d.vals,rates:d.rates,gov:d.gov,gwm:d.gwm,days:d.days,daily:d.daily,gwmeter:!!A.meter,vp:A.vp,name:d.name.trim(),address:d.address.trim(),code:d.code.trim(),sdate:d.sdate,issued_on:d.issued_on,reviewer:d.reviewer.trim()};
    if(A.manual)form.prev=d.prev;else delete form.prev;
    if(rows.length){const{error:e1}=await sb.from('claim_lines').insert(rows);if(e1)throw e1}
    if(L&&L.length){const{error:e3}=await sb.from('claim_lines').delete().in('id',L.map(x=>x.id));if(e3)throw e3}
    const{error:e2}=await sb.from('claims').update({subtotal:k.total,vat:k.vat,total:r2(k.total+k.vat),settings_snapshot:{...sn,form}}).eq('id',id);if(e2)throw e2;
    go('cd',id)}catch(e){err(e)}};

  /* ---- نموذج (10) توفيق أوضاع ---- */
  async function loadN(c){
    const{data:f}=await sb.from('facilities').select('id,name,code,address').eq('id',c.facility_id).single();
    const{data:L}=await sb.from('claim_lines').select('*').eq('claim_id',c.id).order('id');
    let S=null;if(c.sample_id)S=(await sb.from('samples').select('id,code,collected_on,kind').eq('id',c.sample_id).maybeSingle()).data;
    const sn=c.settings_snapshot||{},F=sn.form||{},fr=F.rows||{};
    const rows=(L||[]).map(l=>{const P=l.description,e=l.extra||{},g=e.grace!=null?+e.grace:graceOf(P,l.measured),o=fr[P]||{};
      return{P,name:NAME[P]||P,unit:P==='pH'?'':'ملجرام / لتر',res:l.measured,limit:P==='pH'?(LIM.pH?LIM.pH.max_value+'>PH>'+LIM.pH.min_value:''):(e.limit!=null?e.limit:(LIM[P]?LIM[P].max_value:'')),grace:g,gtext:o.gtext!=null?o.gtext:(e.gtext||gtxt(g)),notes:o.notes||''}});
    return{f:f||{},rows,S,d:{name:F.name!=null?F.name:(f||{}).name,address:F.address!=null?F.address:((f||{}).address||''),code:F.code!=null?F.code:((f||{}).code||''),sdate:F.sdate!=null?F.sdate:((S&&S.collected_on)||''),issued_on:F.issued_on||String(c.created_at||'').slice(0,10)}}}
  function docN(d,rows,cls){
    const pad=Math.max(0,5-rows.length),tr=rows.map((r,i)=>`<tr><td>${i+1}</td><td>${esc(r.name)}</td><td>${esc(r.unit)}</td><td><b>${esc(String(r.res==null?'':r.res))}</b></td><td>${esc(String(r.limit))}</td><td>${esc(r.gtext)}</td><td>${esc(r.notes)}</td></tr>`).join('')+Array.from({length:pad},(_,i)=>`<tr><td>${rows.length+i+1}</td><td>&nbsp;</td><td></td><td></td><td></td><td></td><td></td></tr>`).join('');
    return `<div class="bn32 ${cls}" dir="rtl" style="line-height:1.7">
<p>${HOLD}</p><p>${CO}</p><p>${DEPT}</p>
<p class="nt10">نموذج(10) توفيق أوضاع</p><p style="text-align:center;font-weight:700">(صرف صناعى)</p>
<p style="margin-top:.8em">التاريخ : ${dmy(d.issued_on)}</p><p>كود المنشاه : ${esc(d.code)}</p><p>اسم المنشاه : <b>${esc(d.name)}</b></p><p>العنوان : ${esc(d.address)}</p>
<p style="text-align:center;margin:.8em 0">تحية طيبة..............وبعد،،،،</p>
<p class="pg">برجاء الإحاطة بأن نتائج تحاليل العينة المأخوذة من الصرف النهائى للمنشأة بتاريخ ${dmy(d.sdate)} مخالفة لمعايير القرار الوزارى رقم 44 لسنة 2000 بتعديل اللائحة الـتنفيذية للقانون رقم 93 لسنة 1962 فى شأن صرف المخلفات السائلة.</p>
<p class="pg">برجاء التنبيه باللازم بسرعة توفيق أوضاع الصرف النهائى للمنشأة من حيث تعديل :-</p>
<table><tr><th>م</th><th>العنصر</th><th>وحدة القياس</th><th>نتيجة التحليل</th><th>الحد الأقصى</th><th>مهلة توفيق الأوضاع</th><th>ملاحظات</th></tr>${tr}</table>
<p>وذلك لإستمرار الترخيص بصرف المخلفات السائلة على الشبكة العامة.</p>
<p style="text-align:center;margin:1.4em 0">وتفضلوا بقبول فائق الإحترام،،،،،</p>
<p style="font-weight:700;font-size:1.1em;margin-top:1.6em">المدير العام</p></div>`}
  async function noticeView(c,h){
    const id=c.id,X=await loadN(c),gm=me.role==='gm',issuer=c.created_by===me.id||isIssuerOf(c.branch_id,c.type);
    const canEdit=gm||(['draft','review'].includes(c.status)&&(cap('claims_issue')||issuer));
    const inp=(i,l,v,t)=>`<div><label>${l}</label><input id="${i}" type="${t||'text'}" value="${esc(v==null?'':v)}" oninput="ntLive()"></div>`;
    const ed=canEdit?`<div class="c"><h3>بيانات النموذج <span class="m">(قابلة للتعديل)</span></h3>
<div class="g">${inp('nt_cd','كود المنشأة',X.d.code)}${inp('nt_dt','تاريخ التحرير',X.d.issued_on,'date')}</div>${inp('nt_nm','اسم المنشأة',X.d.name)}${inp('nt_ad','العنوان',X.d.address)}${inp('nt_sd','تاريخ أخذ العينة',X.d.sdate,'date')}
<label>مهلة توفيق الأوضاع والملاحظات لكل بند (تُكتب المهلة أمام كل بند كما هي)</label>
${X.rows.map((r,i)=>`<div class="g">${inp('nt_g'+i,r.name+' — المهلة',r.gtext)}${inp('nt_n'+i,'ملاحظات',r.notes)}</div>`).join('')}
<button class="btn" onclick="ntSave('${id}')">حفظ التعديلات</button></div>`:'';
    const kindTag=X.S&&X.S.kind==='grievance'?' <span class="tag e">عينة تظلم — نهائية</span>':'';
    const head=`<div class="c"><h3>${TL[c.type]} #${c.serial} <span class="tag ${CST[c.status][1]}">${CST[c.status][0]}</span>${kindTag}</h3><span class="m">${esc(X.f.name||'')}${X.f.code?'، كود '+esc(X.f.code):''}</span></div>`;
    window.__nt={rows:X.rows};
    const block=head+ed+`<div id="nt_doc">${docN(X.d,X.rows,'scr')}</div>`;
    const a=h.indexOf('<div class="c"><h3>'),mm=a<0?null:h.slice(a).match(/<\/div>\s*<\/div>/);
    let out=!mm?h+block:h.slice(0,a)+block+h.slice(a+mm.index+mm[0].length);
    if(X.S&&X.S.kind==='grievance')out=out.replace(/<div class="c"><h3>تسجيل تظلم<\/h3>[\s\S]*?<\/button><\/div>/,'<div class="c m">عينة تظلم: نتيجتها نهائية ولا يجوز التظلم عليها.</div>');
    setTimeout(()=>{try{ntLive()}catch(e){}},0);return out}
  const ntRead=()=>{const g=i=>{const e=document.getElementById(i);return e?e.value:''},R0=(window.__nt&&window.__nt.rows)||[];
    return{d:{code:g('nt_cd'),issued_on:g('nt_dt'),name:g('nt_nm'),address:g('nt_ad'),sdate:g('nt_sd')},rows:R0.map((r,i)=>({...r,gtext:document.getElementById('nt_g'+i)?g('nt_g'+i):r.gtext,notes:document.getElementById('nt_n'+i)?g('nt_n'+i):r.notes}))}};
  window.ntLive=function(){const e=document.getElementById('nt_doc');if(!e||!document.getElementById('nt_cd'))return;const v=ntRead();e.innerHTML=docN(v.d,v.rows,'scr')};
  window.ntSave=async function(id){try{const v=ntRead();if(!v.d.name.trim())return alert('اسم المنشأة مطلوب');
    const{data:c,error:e0}=await sb.from('claims').select('settings_snapshot').eq('id',id).single();if(e0)throw e0;const sn=c.settings_snapshot||{};
    const rows={};v.rows.forEach(r=>rows[r.P]={gtext:r.gtext,notes:r.notes});
    const{error}=await sb.from('claims').update({settings_snapshot:{...sn,form:{...(sn.form||{}),name:v.d.name.trim(),address:v.d.address.trim(),code:v.d.code.trim(),sdate:v.d.sdate,issued_on:v.d.issued_on,rows}}}).eq('id',id);if(error)throw error;go('cd',id)}catch(e){err(e)}};

  /* ---- الطباعة ---- */
  const prt32=window.prt;
  window.prt=async function(id){try{
    const{data:c}=await sb.from('claims').select('*').eq('id',id).single();
    if(!c||(c.type!=='treatment_burden'&&c.type!=='compliance_notice'))return prt32.call(this,id);
    let html;if(c.type==='treatment_burden'){const X=await loadB(c);html=docB(X.d,X.k,'prn')}else{const X=await loadN(c);html=docN(X.d,X.rows,'prn')}
    let v=document.getElementById('pv');if(!v){v=document.createElement('div');v.id='pv';document.body.appendChild(v)}
    v.innerHTML='<style>@page{size:A4;margin:10mm 16mm}@media print{#pv{position:static!important;overflow:visible!important;padding:0!important}html,body{background:#fff!important;padding:0!important;margin:0!important;min-height:0!important;height:auto!important}}</style><div class="np g"><button class="btn" onclick="window.print()">طباعة / حفظ PDF</button><button class="btn s" onclick="this.closest(\'#pv\').remove()">إغلاق</button></div>'+html;
  }catch(e){err(e)}};

  /* ---- التظلم: على العينة الدورية فقط، خلال المدة من تسليم النموذج، ويُلغي أعباء العينة ---- */
  window.regGriev=async function(id){try{
    const{data:n}=await sb.from('claims').select('facility_id,branch_id,sample_id,delivered_on').eq('id',id).single(),d=document.getElementById('gv').value;if(!d)return alert('حدد تاريخ التظلم');
    if(!n.delivered_on)return alert('سجّل تسليم نموذج توفيق الأوضاع أولاً');
    if(n.sample_id){const{data:s}=await sb.from('samples').select('kind').eq('id',n.sample_id).maybeSingle();if(s&&s.kind==='grievance')return alert('هذه عينة تظلم: نتيجتها نهائية ولا يجوز التظلم عليها')}
    const days=+(FEE.grievance_days||30);
    if(d<n.delivered_on||d>addDays(n.delivered_on,days))return alert('التظلم يُقبل خلال '+days+' يوماً من تسليم النموذج ('+n.delivered_on+') فقط');
    let q=sb.from('claims').select('id,serial,total').eq('facility_id',n.facility_id).eq('type','treatment_burden').is('cancelled_on',null).is('deleted_at',null);q=n.sample_id?q.eq('sample_id',n.sample_id):q.lte('created_at',n.delivered_on+'T23:59:59');const{data:B}=await q;
    if(!B||!B.length)return alert('لا توجد مطالبة أعباء تنقية مرتبطة لإلغائها');
    const{data:P}=await sb.from('payments').select('claim_id').in('claim_id',B.map(x=>x.id)),paid=new Set((P||[]).map(x=>x.claim_id)),free=B.filter(x=>!paid.has(x.id));
    if(!confirm('ستُلغى أعباء التنقية لهذه العينة فقط: '+free.map(x=>'#'+x.serial+' ('+fm(x.total)+')').join('، ')+(paid.size?'\nلن تُلغى مطالبات عليها تحصيل ('+paid.size+')، راجعها يدوياً.':'')+'\nوتُدرج عينة التظلم في خطة الشهر التالي، والعينة الجديدة نهائية ولا يجوز التظلم عليها. متابعة؟'))return;
    if(free.length){const{error}=await sb.from('claims').update({cancelled_on:d,cancel_reason:'تظلم خلال شهر من تسليم توفيق الأوضاع'}).in('id',free.map(x=>x.id));if(error)throw error}
    const{error:e2}=await sb.from('claims').update({grievance_on:d}).eq('id',id);if(e2)throw e2;
    /* خطة عينة التظلم: تُدرج في خطة الشهر التالي لتاريخ التظلم بغض النظر عن أي مهلة توفيق أوضاع، ويُشال بند متابعة المهلة القديم */
    try{const[y,m]=d.slice(0,7).split('-').map(Number),nm0=(m===12?y+1:y)+'-'+String(m===12?1:m+1).padStart(2,'0')+'-01',nm=window.firstWorkDay?await firstWorkDay(nm0):nm0;
      const{data:old}=await sb.from('plan_items').select('id').eq('facility_id',n.facility_id).like('reason','متابعة توفيق أوضاع%').eq('status','مجدول');
      if(old&&old.length){const{data:dl}=await sb.from('plan_items').delete().in('id',old.map(x=>x.id)).select('id'),gone=new Set((dl||[]).map(x=>x.id)),rest=old.filter(x=>!gone.has(x.id));
        if(rest.length)await sb.from('plan_items').update({status:'مؤجل'}).in('id',rest.map(x=>x.id))}
      await sb.from('plan_items').insert({plan_date:nm,facility_id:n.facility_id,branch_id:n.branch_id,priority:'قصوى',task:'sampling',reason:'عينة تظلم (نهائية — لا تظلم عليها) — خطة شهر '+nm.slice(0,7)});
      if(window.linkMonthPlan)await linkMonthPlan(nm0)}catch(e){console.warn('plan grievance',e)}
    go('cd',id)}catch(e){err(e)}};
  window.calcBurden=calcB;window.graceText=gtxt;
  (window.PARTS=window.PARTS||[]).push('p32');
})();
