/* p34: استيراد سجل المنشآت بصيغة سجل بنها (يصلح لباقي الفروع بنفس الشكل)
   - الكود: كود الفرع/الرقم (مثل 1/14 = الفرع 1، المنشأة 14)
   - عناوين الأعمدة قد تمتد على صفين (تاريخ المعاينة في الصف الذي تحت العناوين)
   - التاريخ بصيغة شهر/يوم/سنة أو يوم/شهر/سنة: يُحدَّد من الملف نفسه، والمستحيل في إحدى الصيغتين يُفسَّر بالأخرى
   - يُنشأ تقرير معاينة أولي لكل منشأة جديدة، وإن لم يوجد تاريخ يُسجَّل التقرير بلا تاريخ (غير مسجل)
   - الأكواد المكررة داخل الملف والكود الفارغ يُعطَيان كوداً جديداً (والمستنتَج من الترتيب إن أمكن)، وصفوف بلا اسم والصفوف الفاصلة تُتخطى
   - تقرير ملاحظات يُنزَّل بعد الاستيراد بكل ما يحتاج مراجعة */
(function(){
  const pad=n=>String(n).padStart(2,'0');
  const validYMD=(y,m,d)=>{if(y<2000||y>new Date().getFullYear()+1||m<1||m>12||d<1)return false;return d<=new Date(y,m,0).getDate()};

  /* ---- عمود الترقيم (م / مسلسل / #) لا يُعتبر كوداً أبداً، والأولوية لعنوان الكود الصريح ---- */
  const SEQH=new Set(['م','مسلسل','ترقيم','الترقيم','#','ترتيب','الترتيب','no','n']);
  window.mapHeaders=function(row,defs){const R=row.map(norm),m={},used=new Set(),isSeq=h=>SEQH.has(h);
    for(const k in defs){const alts=defs[k].map(norm).filter(a=>!(k==='code'&&isSeq(a)));let i=-1;
      for(const a of alts){const j=R.findIndex((h,ix)=>h===a&&!used.has(ix));if(j>=0){i=j;break}}
      if(i<0&&k!=='code')i=R.findIndex((h,ix)=>h&&!used.has(ix)&&!isSeq(h)&&h.length>=3&&alts.some(a=>a.length>=3&&h.includes(a)));
      if(i>=0){m[k]=i;used.add(i)}}
    return m};
  HDR.fac.crm=['مصدر التسجيل','قناة التحصيل','التحصيل عبر القطاع التجاري','القطاع التجاري','crm'];

  /* ---- التليفون: عشرة أرقام بلا صفر (أو رقم أرضي بنها 13...) يُضاف له صفر ---- */
  const fixPhone=raw=>{let d=String(raw??'').replace(/\D/g,'');if(d.length===10&&d[0]!=='0')d='0'+d;else if(d.length===9&&d.startsWith('13'))d='0'+d;return d};
  /* ---- التصنيف: مصنع/شركة ← صناعية، مغسلة ← أخرى، وغير ذلك ← تجارية (فئة الصناعي والأخرى رسمها واحد) ---- */
  const autoClass=n=>{n=String(n||'');if(/(مصنع|شركة|شركه)/.test(n))return'صناعية';if(/مغسل/.test(n))return'أخرى';return'تجارية'};
  const clsAmbiguous=n=>{n=String(n||'');return /(مصنع|شركة|شركه|مغسل)/.test(n)&&!/^\s*(مصنع|شركة|شركه|الشركة|الشركه|مغسل)/.test(n)};
  window.autoClass=autoClass;

  /* ---- التاريخ ---- */
  function dateOrder(vals){let md=0,dm=0;vals.forEach(v=>{const s=String(v??'').replace(/\/{2,}/g,'/').trim(),m=s.match(/^(\d{1,2})[-\/.](\d{1,2})[-\/.](\d{2,4})$/);if(m){const a=+m[1],b=+m[2];if(b>12&&a<=12)md++;else if(a>12&&b<=12)dm++}});return md>dm?'md':'dm'}
  function toISOo(v,ord){
    if(v==null||v==='')return null;
    if(v instanceof Date&&!isNaN(v))return v.toISOString().slice(0,10);
    if(typeof v==='number'&&v>20000&&v<80000)return new Date(Math.round((v-25569)*864e5)).toISOString().slice(0,10);
    const s=String(v).trim().replace(/\s+/g,'').replace(/\/{2,}/g,'/');
    let a=s.match(/^(\d{4})[-\/.](\d{1,2})[-\/.](\d{1,2})$/);if(a){const y=+a[1],m=+a[2],d=+a[3];return validYMD(y,m,d)?`${y}-${pad(m)}-${pad(d)}`:null}
    let b=s.match(/^(\d{1,2})[-\/.](\d{1,2})[-\/.](\d{2}|\d{4})$/);
    if(b){const x=+b[1],z=+b[2];let y=+b[3];if(b[3].length===2)y+=2000;let m,d;
      if(z>12&&x<=12){m=x;d=z}else if(x>12&&z<=12){d=x;m=z}else if(x<=12&&z<=12){if(ord==='md'){m=x;d=z}else{d=x;m=z}}else return null;
      return validYMD(y,m,d)?`${y}-${pad(m)}-${pad(d)}`:null}
    return null}
  window.toISOo=toISOo;

  /* ---- كود الفرع/الرقم ---- */
  const seqOf=c=>{const m=String(c||'').match(/^(\d+)\/(\d+)$/);return m?{b:+m[1],s:+m[2]}:null};
  window.normCode=function(c,br){c=String(c??'').trim().replace(/\s+/g,'');if(!c)return'';if(/^\d+$/.test(c))return br?br.code+'/'+c:c;const m=c.match(/^(\d+)[\/\\-](\d+)$/);return m?m[1]+'/'+m[2]:c};

  /* ---- قراءة الصفوف (عناوين على صفين، تواريخ، صفوف فاصلة) ---- */
  const isCls=c=>['تجارية','صناعية','أخرى'].includes(c);
  window.parseRows=function(type,rows,fileBranch){
    const defs=HDR[type];let hi=-1,map={};
    for(let i=0;i<Math.min(rows.length,15);i++){const m=mapHeaders(rows[i]||[],defs);if(Object.keys(m).length>Object.keys(map).length){map=m;hi=i}}
    if(hi<0||Object.keys(map).length<2)return{error:'لم أتعرف على صف العناوين. تأكد أن الصف الأول يحوي عناوين الأعمدة (مثل: كود المنشأة، اسم المنشأة، العنوان، الفرع).',map:{},items:[],skipped:[]};
    let start=hi+1;
    for(let k=0;k<2;k++){const r=rows[start]||[];if(!r.some(x=>String(x??'').trim()))break;const m2=mapHeaders(r,defs),keyCols=['code','name','fcode','fname'].map(c=>map[c]).filter(x=>x!==undefined);
      if(keyCols.some(ci=>String(r[ci]??'').trim()!==''))break;const add=Object.keys(m2).filter(c=>map[c]===undefined&&!Object.values(map).includes(m2[c]));if(!add.length)break;add.forEach(c=>map[c]=m2[c]);start++}
    const BM=brByName(),items=[],skipped=[],ord=map.date!==undefined?dateOrder(rows.slice(start).map(r=>r&&r[map.date])):'dm';
    for(let i=start;i<rows.length;i++){const r=rows[i];if(!r||r.every(x=>x===''||x==null))continue;const o={_r:i+1},g=k=>map[k]===undefined?'':r[map[k]];
      for(const k in map)o[k]=typeof g(k)==='string'?g(k).trim():g(k);
      if(type==='fac'){const cd=String(o.code??'').trim(),nm=String(o.name??'').trim();
        if(!nm){skipped.push({r:i+1,code:cd,detail:cd&&!/^\d+([\/\\-]\d+)?$/.test(cd)?'صف فاصل/عنوان فرعي: '+cd:'بلا اسم منشأة'+(o.address?' (العنوان: '+o.address+')':'')});continue}}
      const rawDate=g('date');o.date=toISOo(rawDate,ord);o.notes=[];
      const crmTxt=/^crm$/i.test(String(rawDate??'').trim());o.crm=crmTxt||(map.crm!==undefined&&/crm|تجار|^نعم$|^1$|true|yes/i.test(String(g('crm')??'').trim()));
      if(map.date!==undefined&&rawDate!==''&&rawDate!=null&&!o.date&&!crmTxt){o.dateBad=String(rawDate).trim();o.notes.push('تاريخ المعاينة بالسجل القديم: '+o.dateBad)}
      if(map.phone!==undefined){const raw=String(g('phone')??'').trim();o.phone=fixPhone(raw);if(raw&&!/\d/.test(raw))o.notes.push('خانة التليفون: '+raw);else if(o.phone&&![10,11].includes(o.phone.replace(/\D/g,'').length))o.phoneOdd=true}
      if(map.nid!==undefined){o.nid=normNid(g('nid'));o.nidBad=!!o.nid&&o.nid.length!==14}
      if(map.contract!==undefined)o.contract=normContract(g('contract'));
      const b=map.branch!==undefined&&g('branch')!==''?BM[norm(g('branch'))]||BM[String(g('branch')).trim()]:fileBranch?BM[fileBranch]:null;o.br=b||null;o.brRaw=map.branch!==undefined?g('branch'):'';items.push(o)}
    return{map,items,skipped,ord}};

  /* ---- ملاحظة قبل الاستيراد (في المعاينة) ---- */
  const impBody0=window.impBody;
  window.impBody=function(){let h=impBody0();if(IMP.type!=='fac'||!IMP.files.length)return h.replace(/<tr>#(<th>)/,'<tr><th>#</th>$1');
    let sk=0,bad=0,und=0,tot=0,crm=0;IMP.files.forEach(f=>{sk+=(f.skipped||[]).length;(f.items||[]).forEach(o=>{tot++;if(o.crm)crm++;else if(!o.date)und++;if(o.dateBad)bad++})});
    const line=`<p class="m">سيُتخطى <b>${sk}</b> صف (بلا اسم أو فاصل) · منشآت CRM (تحصيل عبر القطاع التجاري، بلا تقرير معاينة): <b>${crm}</b> · بلا تاريخ معاينة صالح: <b>${und}</b> (منها ${bad} تاريخ غير صالح) — يُنشأ لها تقرير بلا تاريخ. ${IMP.files.map(f=>f.ord?'ترتيب التاريخ في '+esc(f.name)+': '+(f.ord==='md'?'شهر/يوم/سنة':'يوم/شهر/سنة'):'').filter(Boolean).join(' · ')}</p>`;
    h=h.replace(/<tr>#(<th>)/,'<tr><th>#</th>$1');
    return h.replace('<h4>معاينة أول 8 صفوف</h4>',line+'<h4>معاينة أول 8 صفوف</h4>')};

  /* ---- الاستيراد ---- */
  const impRun0=window.impRun;
  window.impReport=function(){const X=IMP.report||[];if(!X.length)return alert('لا توجد ملاحظات');exportXlsx('ملاحظات-استيراد-المنشآت',{'الملاحظات':[['النوع','الصف في الملف','الكود','الاسم','التفاصيل'],...X.map(x=>[x.kind,x.r||'',x.code||'',x.name||'',x.detail||''])]})};
  window.impRun=async function(){
    if(IMP.type!=='fac')return impRun0.apply(this,arguments);
    if(IMP.busy)return;if(!cap('import_data'))return alert('ليست لديك صلاحية الاستيراد');
    const all=impAll().filter(o=>o.br);if(!all.length)return alert('لا توجد صفوف صالحة');if(!confirm('بدء استيراد '+all.length+' صف؟'))return;
    IMP.busy=true;impRender();const errs=[],X=[];let ok=0,upd=0,skip=0,undated=0,nidbad=0,recoded=0,blankContract=0,crmN=0;const byCls={};
    IMP.files.forEach(f=>(f.skipped||[]).forEach(s=>X.push({kind:'صف مُتخطّى',r:s.r,code:s.code,name:'',detail:s.detail})));
    try{
      const ex=await pagedAll('facilities','id,code'),have=new Map(ex.map(f=>[f.code,f.id])),maxSeq={};
      ex.forEach(f=>{const p=seqOf(f.code);if(p)maxSeq[p.b]=Math.max(maxSeq[p.b]||0,p.s)});
      const codes=all.map(o=>normCode(o.code,o.br));codes.forEach((c,i)=>{const p=seqOf(c);if(p&&p.b===+all[i].br.code)maxSeq[p.b]=Math.max(maxSeq[p.b]||0,p.s)});
      const alloc=o=>{const k=+o.br.code;maxSeq[k]=(maxSeq[k]||0)+1;return k+'/'+maxSeq[k]},used=new Set(codes.filter(Boolean)),seen=new Set(),fresh=[];
      for(let i=0;i<all.length;i++){const o=all[i];let code=codes[i];
        if(code&&have.has(code)){
          if(IMP.dup==='update'){const p={};if(o.name)p.name=o.name;if(o.address)p.address=o.address;if(o.owner)p.owner_name=o.owner;if(o.tenant)p.tenant_name=o.tenant;if(o.activity)p.activity=o.activity;if(o.phone)p.contact_phone=o.phone;if(o.nid)p.national_id=o.nid;if(o.contract)p.contract_status=o.contract;if(isCls(o.cls))p.classification=o.cls;
            if(Object.keys(p).length){const{error}=await sb.from('facilities').update(p).eq('id',have.get(code));if(error)errs.push(`${o._f} صف ${o._r}: ${error.message}`);else upd++}else skip++}else skip++;continue}
        if(code&&seen.has(code)){const nc=alloc(o);X.push({kind:'كود مكرر داخل الملف — أُعطيت كوداً جديداً',r:o._r,code:code,name:o.name,detail:'الكود الجديد: '+nc});code=nc;used.add(nc);recoded++}
        else if(!code){let nc=null;const pv=all[i-1]&&all[i-1]._f===o._f?seqOf(codes[i-1]):null,nx=all[i+1]&&all[i+1]._f===o._f?seqOf(codes[i+1]):null;
          if(pv&&nx&&pv.b===+o.br.code&&nx.b===pv.b&&nx.s===pv.s+2&&!used.has(pv.b+'/'+(pv.s+1)))nc=pv.b+'/'+(pv.s+1);if(!nc)nc=alloc(o);used.add(nc);code=nc;recoded++;
          X.push({kind:'كود فارغ — أُعطي كوداً',r:o._r,code:'',name:o.name,detail:'الكود المُعطى: '+code+(code===nc&&pv&&nx&&nx.s===pv.s+2?' (استُنتج من ترتيب السجل)':'')})}
        const sq=seqOf(code);if(sq&&sq.b!==+o.br.code)X.push({kind:'الكود لا يطابق كود الفرع',r:o._r,code:code,name:o.name,detail:'كود فرع '+o.br.name+' هو '+o.br.code});
        seen.add(code);fresh.push({o,code})}
      let done=0;
      for(const part of chunk(fresh,200)){const rows=[];
        for(const{o,code}of part){const r={code,branch_id:o.br.id,name:o.name,address:o.address||null,owner_name:o.owner||null,tenant_name:o.tenant||null,activity:o.activity||null,contact_phone:o.phone||null,national_id:o.nid||null,classification:isCls(o.cls)?o.cls:autoClass(o.name),channel:o.crm?'commercial':'direct'};
          if(o.date)r.registered_at=o.date+'T00:00:00Z';if(['متعاقد','غير متعاقد'].includes(o.contract))r.contract_status=o.contract;else blankContract++;
          byCls[r.classification]=(byCls[r.classification]||0)+1;if(o.crm)crmN++;
          if(!isCls(o.cls)&&clsAmbiguous(o.name))X.push({kind:'تصنيف تلقائي — راجع',r:o._r,code,name:o.name,detail:'صُنّفت «'+r.classification+'» لأن الاسم يحوي كلمة (مصنع/شركة/مغسلة) في غير بدايته'});
          if(!o.date&&!o.crm){undated++;if(o.dateBad)X.push({kind:'تاريخ معاينة غير صالح',r:o._r,code,name:o.name,detail:'القيمة في الملف: '+o.dateBad});}
          if(o.nidBad){nidbad++;X.push({kind:'رقم قومي ليس 14 رقماً',r:o._r,code,name:o.name,detail:o.nid})}
          if(o.phoneOdd)X.push({kind:'رقم تليفون غير مألوف الطول',r:o._r,code,name:o.name,detail:o.phone});
          rows.push({r,o})}
        const{data,error}=await sb.from('facilities').insert(rows.map(x=>x.r)).select('id,code');if(error){errs.push('دفعة فشلت: '+error.message);continue}
        const idBy=Object.fromEntries((data||[]).map(f=>[f.code,f.id])),visits=rows.filter(x=>idBy[x.r.code]&&!x.o.crm).map(x=>{const o=x.o,nt=['تقرير معاينة أولي مستورد من السجل القديم'];if(!o.date)nt.push('تاريخ المعاينة غير مسجل بالسجل القديم');(o.notes||[]).forEach(n=>nt.push(n));
          return{facility_id:idBy[x.r.code],reason:'مسح',inspected_on:o.date||null,branch_id:o.br.id,status:'approved',notes:nt.join(' — '),snapshot:{imported:true,rs:'مسح',md:o.date||'',br:String(o.br.id),code:x.r.code,nm:o.name||'',ad:o.address||'',ow:o.owner||'',tn:o.tenant||'',cl:x.r.classification||'',ac:o.activity||'',mp:o.phone||'',ni:o.nid||'',cs:o.contract||''}}});
        if(visits.length){const{error:e2}=await sb.from('inspections').insert(visits);if(e2)errs.push('تعذر تسجيل تقارير المعاينة: '+e2.message)}
        ok+=(data||[]).length;done+=part.length;impLog(`<p class="m">جارٍ الاستيراد… ${done} من ${fresh.length}</p>`)}
      try{await sb.rpc('sync_facility_counters')}catch(e){}
    }catch(e){errs.push(String(e.message||e))}
    IMP.busy=false;IMP.report=X;impRender();
    impLog(`<div class="c" style="margin-top:12px"><h3>نتيجة الاستيراد</h3><div class="chips"><span>✅ جديد: <b>${ok}</b></span><span>♻ محدَّث: <b>${upd}</b></span><span>⏭ متخطّى (موجود): <b>${skip}</b></span><span style="color:var(--er)">⚠ أخطاء: <b>${errs.length}</b></span></div>
<p class="m">أُنشئ تقرير معاينة أولي لكل منشأة جديدة (${ok-crmN}) بالبيانات المتاحة في الملف.${crmN?'<br><b>'+crmN+'</b> منشأة CRM (لا مانع من التوصيل عبر ERP القطاع التجاري): سُجّلت بقناة «القطاع التجاري» بلا تقرير معاينة.':''}<br>التصنيف: ${Object.entries(byCls).map(([k,v])=>k+' '+v).join(' · ')}.${undated?'<br>منها <b>'+undated+'</b> بلا تاريخ معاينة صالح (التقرير بلا تاريخ: «غير مسجل»).':''}${recoded?'<br><b>'+recoded+'</b> كود جديد أُعطي لصفوف مكررة أو بلا كود.':''}${blankContract?'<br><b>'+blankContract+'</b> منشأة بلا حالة تعاقد في الملف (سُجّلت «غير متعاقد»).':''}${nidbad?'<br>'+nidbad+' رقم قومي ليس من 14 رقماً.':''}</p>
${X.length?`<button class="btn s" onclick="impReport()">⬇ تحميل تقرير الملاحظات (${X.length}) لمراجعتها</button>`:''}
${errs.length?`<div style="max-height:220px;overflow:auto;margin-top:8px">${errs.slice(0,100).map(x=>`<div class="row m">${esc(x)}</div>`).join('')}</div>`:''}</div>`)};

  /* ---- شرح الأعمدة ونموذج الملف بصيغة سجل بنها ---- */
  IMPL.fac=['الكود','اسم المنشأة','العنوان','اسم صاحب المنشأة','تاريخ المعاينه','تليفون','حالة التعاقد (نعم / لا )','التصنيف','مصدر التسجيل'];
  window.impTemplate=function(){const t=IMP.type;
    if(t!=='fac'){return exportXlsx('نموذج-استيراد-العينات',{'العينات':[IMPL.samp,['','1/1','مصنع النيل للغزل','بنها','2025-03-16','معمل 1','بسيطة','','300','700','200','40','7.2']]})}
    exportXlsx('نموذج-استيراد-المنشآت',{'المنشآت':[IMPL.fac,['1/1','مصنع النيل للغزل','المنطقة الصناعية - بنها','أحمد محمد','2025-03-15','01012345678','نعم','صناعية',''],['1/2','محل الأمل','شارع الجمهورية','','','1012345678','لا','تجارية',''],['1/3','محل عبد الله','شارع المحطة','عبد الله','','','نعم','تجارية','CRM']]})};
  const imp0=R.imp;
  R.imp=async function(){let h=await imp0.apply(this,arguments);
    return h.replace(/الكود رقماً \(مثل 3\) يتحوّل إلى 3\/كود الفرع أو بصيغة 3\/1\./,'الكود بصيغة كود الفرع/الرقم (مثل 1/14 = الفرع 1، المنشأة 14)، وإن كُتب رقماً فقط (مثل 14) يتحوّل إلى 1/14. عمود الترقيم (م) يُتجاهل. يمكن أن يمتد صف العناوين على صفين (تاريخ المعاينة تحت العناوين). التصنيف (تجارية/صناعية/أخرى) إن لم يُكتب يُحدَّد من الاسم: مصنع أو شركة ← صناعية، مغسلة ← أخرى، وغير ذلك ← تجارية. عشرة أرقام تليفون بلا صفر يُضاف لها صفر. المنشآت المعلَّمة CRM (في خانة التاريخ أو عمود «مصدر التسجيل») أخذت لا مانع عبر ERP القطاع التجاري: تُسجَّل بقناة القطاع التجاري بلا تقرير معاينة. التاريخ: شهر/يوم/سنة أو يوم/شهر/سنة (يُحدَّد من الملف). الكود المكرر أو الفارغ يُعطى كوداً جديداً، والصفوف بلا اسم تُتخطى، ويُنشأ تقرير معاينة لكل منشأة حتى بلا تاريخ.')};
  (window.PARTS=window.PARTS||[]).push('p34');
})();
