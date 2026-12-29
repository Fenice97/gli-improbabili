import {firebaseConfig} from './config.js';
const $=s=>document.querySelector(s),main=$('#main'),nav=$('#nav'),status=$('#status');
const people={'emIOI8fxHuhNMgVQIRa5KwROT8L2':'Nicoletta','kpZHpPsgTsPxD1qXnM93S7Xve6F3':'Matteo'},C={Matteo:'#3284ff',Nicoletta:'#ff408c',Insieme:'#00f060'};
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
let now=new Date(),y=now.getFullYear(),m=now.getMonth(),d=now.getDate(),tab='Calendario',back=tab,settingsBack=tab,filter='Tutti',draft=null,events=[],items=[],user=null,db,auth,api,stop=[],busy=false,ready=false,signatureImage="";
const paths={calendar:'<rect x="3" y="5" width="18" height="16" rx="3"/><path d="M7 2v6m10-6v6M3 11h18"/>',agenda:'<path d="M3 5h2m3 0h13M3 12h2m3 0h13M3 19h2m3 0h13"/>',cart:'<path d="M2 3h3l3 13h12l2-10H6"/><circle cx="9" cy="21" r="1"/><circle cx="19" cy="21" r="1"/>',sun:'<circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5"/>',moon:'<path d="M20 15A9 9 0 0 1 9 4a9 9 0 1 0 11 11Z" fill="currentColor"/>',gear:'<path d="m10 2-.7 3-2 .9-2.7-1.5-2.1 3.6 2.3 2v3l-2.3 2 2.1 3.6 2.7-1.5 2 .9.7 3h4l.7-3 2-.9 2.7 1.5 2.1-3.6-2.3-2v-3l2.3-2-2.1-3.6-2.7 1.5-2-.9L14 2Z"/><circle cx="12" cy="12" r="3"/>',clock:'<circle cx="12" cy="12" r="9"/><path d="M12 6v6l4 2"/>',edit:'<path d="m4 16-1 5 5-1L20 8l-4-4L4 16ZM14 6l4 4"/>',x:'<path d="m6 6 12 12M18 6 6 18"/>',bell:'<path d="M5 17h14l-2-4V9a5 5 0 0 0-10 0v4l-2 4Zm5 3h4"/>',user:'<circle cx="12" cy="7" r="4"/><path d="M4 21v-2a8 8 0 0 1 16 0v2"/>',heart:'<path d="M12 21 3.5 12.5A5.5 5.5 0 0 1 12 5a5.5 5.5 0 0 1 8.5 7.5Z"/>',back:'<path d="m15 5-7 7 7 7"/>'};
const icon=(n,c='currentColor',s=22)=>`<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="${c}" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${paths[n]||''}</svg>`;
const btn=(t,a,v='',style='',cls='')=>`<button type="button" data-a="${a}" data-v="${esc(v)}" style="${style}" class="${cls}">${t}</button>`;
const dark=()=>document.documentElement.dataset.theme==='dark',neutral=()=>dark()?'#fff':'#000',red=()=>dark()?'#ff4545':'#c51d25';
const ink=p=>dark()?C[p]:{Matteo:'#0049b7',Nicoletta:'#b50050',Insieme:'#006b30'}[p],bg=p=>dark()?{Matteo:'#102e54',Nicoletta:'#4a142c',Insieme:'#084326'}[p]:{Matteo:'#d7e5fc',Nicoletta:'#ffd0e3',Insieme:'#bff5d3'}[p];
const iso=n=>`${y}-${String(m+1).padStart(2,'0')}-${String(n).padStart(2,'0')}`,fmt=s=>String(s||'').split('-').reverse().join('/');
function theme(){let t=localStorage.theme||'Automatico';document.documentElement.dataset.theme=t==='Scuro'||t==='Automatico'&&matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light'}
function motion(el,x=0,z=0){if(el?.animate&&!matchMedia('(prefers-reduced-motion: reduce)').matches)el.animate([{opacity:.25,transform:`translate(${x}px,${z}px)`},{opacity:1,transform:'translate(0,0)'}],{duration:280,easing:'ease-out'})}
function navState(){nav.classList.toggle('hidden',!user||scrollY>8||!['Calendario','Agenda','Spesa'].includes(tab))}addEventListener('scroll',navState,{passive:true});
function go(t){let order=['Calendario','Agenda','Spesa','Impostazioni','Evento'],dir=order.indexOf(t)>=order.indexOf(tab)?1:-1;if(t==='Impostazioni')settingsBack=tab;tab=t;render();scrollTo(0,0);navState();motion(main,dir*35)}
function render(){theme();$('#head').innerHTML=`<b>Gli improbabili <span style="color:#ff408c">♥</span></b>${btn(icon(dark()?'sun':'moon',dark()?'#ffbd00':'#000',25),'toggle')}${user?btn(icon('gear',dark()?'#d1d5db':'#151515',24),'go','Impostazioni'):''}`;nav.innerHTML=[['Calendario','calendar','#3284ff'],['Agenda','agenda','#a879ff'],['Spesa','cart','#00b84b']].map(([n,i,c])=>btn(icon(i,c,25)+n,'go',n,`background:${tab===n?c+'25':'transparent'}`)).join('');navState();if(!user){main.innerHTML=ready?'<h2>Accedi</h2><form id="login" class="panel"><input name="email" type="email" placeholder="Email" required autocomplete="username"><input name="password" type="password" placeholder="Password" required autocomplete="current-password"><button class="primary wide">Accedi</button></form>':'<p>Connessione…</p>';return}if(tab==='Calendario'||tab==='Agenda')calendar();else if(tab==='Evento')form();else if(tab==='Spesa')shopping();else settings()}
function calendar(){let first=(new Date(y,m,1).getDay()+6)%7,count=new Date(y,m+1,0).getDate(),prev=new Date(y,m,0).getDate(),list=events.filter(e=>filter==='Tutti'||e.p===filter);main.innerHTML=`<div class="row month">${btn('‹','month',-1)}${new Date(y,m,1).toLocaleDateString('it-IT',{month:'long',year:'numeric'})}${btn('›','month',1)}</div><div id="monthbody">${tab==='Calendario'?'<div class="cal">'+['Lun','Mar','Mer','Gio','Ven','Sab','Dom'].map(w=>`<div class="weekday">${w}</div>`).join('')+Array.from({length:Math.ceil((first+count)/7)*7},(_,i)=>{let n=i-first+1;if(n<1||n>count)return `<div class="day" style="opacity:.5">${n<1?prev+n:n-count}</div>`;return btn(n+[...new Set(list.filter(e=>e.s<=iso(n)&&e.e>=iso(n)).map(e=>e.p))].map(p=>`<span class="bar" style="background:${C[p]}"></span>`).join(''),'day',n,'','day '+(n===d?'sel':''))}).join('')+'</div>':''}</div><div class="filters">${['Tutti',...Object.keys(C)].map(p=>btn(p,'filter',p,`color:${ink(p)||neutral()}`,p===filter?'active':'')).join('')}</div><div id="eventlist"></div>`;cards()}
function cards(){let last=new Date(y,m+1,0).getDate(),list=events.filter(e=>(filter==='Tutti'||e.p===filter)&&(tab==='Agenda'?e.s<=iso(last)&&e.e>=iso(1):e.s<=iso(d)&&e.e>=iso(d))).sort((a,b)=>(a.s+a.f).localeCompare(b.s+b.f));$('#eventlist').innerHTML=`<div class="row"><div><b style="text-transform:capitalize">${tab==='Agenda'?'Agenda del mese':new Date(y,m,d).toLocaleDateString('it-IT',{weekday:'long',day:'numeric',month:'long'})}</b><div class="muted">${list.length} appuntamenti</div></div>${btn('＋ Evento','new','','','primary')}</div>`+list.map((e,i)=>`<div class="event" style="background:${bg(e.p)};border-left:4px solid ${C[e.p]};animation-delay:${i*35}ms"><div class="row" style="color:${ink(e.p)};font-size:12px;font-weight:600">${e.p}${e.p==='Insieme'?icon('bell',neutral(),18):''}</div><strong>${esc(e.n)}</strong><div class="row"><span class="muted">${icon(e.mode==='Ore'?'clock':'calendar',ink(e.p),15)} ${e.mode==='Ore'?(tab==='Agenda'?fmt(e.s)+' · ':'')+esc(e.f)+' – '+esc(e.t):e.s===e.e?'Tutto il giorno':fmt(e.s)+' – '+fmt(e.e)}</span><div class="actions">${btn(icon('edit',neutral(),20),'edit',e.id)}${btn(icon('x',red(),24),'delete',e.id)}</div></div></div>`).join('')+(!list.length?'<p class="muted" style="text-align:center;padding:20px">Nessun appuntamento</p>':'')}
function form(){let e=draft;main.innerHTML=`<h3 class="target-title">${btn(icon('back'),'back')} ${e.id?'Modifica evento':'Nuovo evento'}</h3><div class="panel"><b>Nome evento</b><input data-field="n" placeholder="Inserisci un titolo" maxlength="120" value="${esc(e.n)}"></div><div class="panel"><b>Partecipanti</b><div class="choices">${Object.keys(C).map(p=>btn(icon(p==='Insieme'?'heart':'user',e.p===p?'#000':ink(p),25)+p,'owner',p,`background:${e.p===p?C[p]:bg(p)};color:${e.p===p?'#000':ink(p)}`)).join('')}</div></div><div class="panel"><b>Durata evento</b><div class="choices">${['Ore','Giorni'].map(t=>btn(icon(t==='Ore'?'clock':'calendar','currentColor',25)+t,'mode',t,`background:${e.mode===t?C[e.p]:'var(--surface)'};color:${e.mode===t?'#000':neutral()}`)).join('')}</div><div id="duration" style="margin-top:14px"><label class="muted">${e.mode==='Ore'?'Data evento':'Dal giorno'}</label><input type="date" data-field="s" value="${esc(e.s)}">${e.mode==='Ore'?`<div class="two"><div><label class="muted">Dalle ore</label><input type="time" data-field="f" value="${esc(e.f)}"></div><div><label class="muted">Alle ore</label><input type="time" data-field="t" value="${esc(e.t)}"></div></div>`:`<label class="muted">Al giorno</label><input type="date" data-field="e" min="${esc(e.s)}" value="${esc(e.e)}">`}</div></div><div class="muted summary-label">RIEPILOGO EVENTO</div><div class="panel" id="summary"></div>${btn('✓ Salva evento','save','',`background:${C[e.p]};color:#000;font-weight:650`,'wide')}${btn('Annulla','back','','','wide')}`;summary()}
function summary(){let el=$('#summary');if(!el||!draft)return;let e=draft;el.style.background=bg(e.p);el.innerHTML=`<span style="color:${ink(e.p)}">${e.p}</span><h3 style="margin:7px 0">${esc(e.n||'Nuovo evento')}</h3><p>${esc(fmt(e.s))}${e.mode==='Giorni'&&e.e!==e.s?' – '+esc(fmt(e.e)):''}</p><span class="muted">${e.mode==='Ore'?esc(e.f)+' – '+esc(e.t):'Tutto il giorno'}</span>`}
function shopping(){let n=$('#product')?.value||'',q=$('#qty')?.value||'';main.innerHTML=`<h2 class="target-title">Lista della spesa</h2><div class="panel"><div class="row">Prodotti acquistati <b style="color:${ink('Insieme')}">${items.filter(i=>i.done).length}/${items.length}</b></div><div style="background:var(--line);border-radius:8px;height:7px;margin-top:12px;overflow:hidden"><div style="background:#00f060;height:100%;width:${items.length?100*items.filter(i=>i.done).length/items.length:0}%;transform-origin:left;animation:grow .35s"></div></div></div><div class="panel"><input id="product" placeholder="Nome prodotto" maxlength="120" value="${esc(n)}"><input id="qty" placeholder="Quantità (facoltativa)" maxlength="120" value="${esc(q)}">${btn('＋ Aggiungi','add','','','primary wide')}</div>`+[false,true].map(done=>`<h3 class="target-title">${done?'Acquistati':'Da acquistare'}</h3>`+items.filter(i=>!!i.done===done).map(i=>`<div class="entry"><input type="checkbox" aria-label="Acquistato" data-item="${esc(i.id)}" ${done?'checked':''}><span style="${done?'text-decoration:line-through':''}">${esc(i.title)}<small class="muted" style="display:block">${esc(i.qty)}</small></span>${btn(icon('x',red(),24),'removeItem',i.id)}</div>`).join('')).join('')}
function settings(){main.innerHTML=`<h3>${btn(icon('back'),'settingsBack')} Impostazioni</h3><div class="panel"><b>Aspetto</b>${['Chiaro','Scuro','Automatico'].map(t=>btn(t+((localStorage.theme||'Automatico')===t?' ✓':'')+(t==='Automatico'?'<small class="muted" style="display:block;margin-top:5px">Segui il tema di sistema</small>':''),'theme',t,(localStorage.theme||'Automatico')===t?'box-shadow:inset 0 0 0 1px #3284ff':'','themeChoice')).join('')}</div>${btn("Esci dall'account",'logout','','background:#ff454520;color:'+red(),'wide')}<div class="signature"><b style="font-size:17px">Gli improbabili <span style="color:#ff408c">♥</span></b><p>Versione 2.0</p><div style="width:100px;height:100px;border-radius:50%;background:var(--panel);margin:15px auto;display:grid;place-items:center">${signatureImage?`<img alt="Matteo" src="${esc(signatureImage)}" style="width:100px;height:100px;border-radius:50%;object-fit:cover">`:icon('user','currentColor',45)}</div><p>Ovvio che mi firmo, ma se ho fatto questo è anche per te.</p><p style="margin-top:28px">Ti amo</p></div>`}
async function write(fn){if(busy)return false;busy=true;try{await fn();status.textContent='';return true}catch(e){status.textContent='Operazione non riuscita: '+e.message;return false}finally{busy=false}}
document.addEventListener('submit',async e=>{if(e.target.id!=='login')return;e.preventDefault();await write(()=>api.signInWithEmailAndPassword(auth,e.target.email.value,e.target.password.value))});
document.addEventListener('input',e=>{let k=e.target.dataset.field;if(k&&draft){draft[k]=e.target.value;if(k==='s'&&draft.e<draft.s)draft.e=draft.s;summary()}});
document.addEventListener('change',async e=>{if(e.target.dataset.item){let ok=await write(()=>api.updateDoc(api.doc(db,'items',e.target.dataset.item),{done:e.target.checked}));if(!ok)shopping()}else if(e.target.dataset.field==='s')form()});
document.addEventListener('click',async ev=>{let b=ev.target.closest('button[data-a]');if(!b)return;let a=b.dataset.a,v=b.dataset.v;if(a==='toggle'){localStorage.theme=dark()?'Chiaro':'Scuro';render();return}if(!user)return;switch(a){case 'go':go(v);break;case 'theme':localStorage.theme=v;render();break;case 'settingsBack':go(settingsBack);break;case 'back':go(back);break;case 'month':{let t=new Date(y,m+Number(v),1);y=t.getFullYear();m=t.getMonth();d=1;calendar();motion($('#monthbody'),Number(v)*40);break}case 'day':d=+v;calendar();motion($('#eventlist'),0,10);break;case 'filter':filter=v;calendar();motion($('#eventlist'),0,10);break;case 'new':case 'edit':back=tab;draft=a==='edit'?{...events.find(e=>e.id===v)}:{n:'',p:people[user.uid],s:iso(d),e:iso(d),mode:'Ore',f:'18:00',t:'19:00'};go('Evento');break;case 'owner':draft.p=v;form();motion($('#summary'),0,8);break;case 'mode':draft.mode=v;form();motion($('#duration'),v==='Ore'?-20:20);break;case 'save':{let e=draft;if(!e.n.trim()||!e.s||(e.mode==='Ore'?(!e.f||!e.t||e.t<=e.f):(!e.e||e.e<e.s))){status.textContent='Controlla nome, date e orari.';break}let {id,...data}=e;data={...data,n:e.n.trim(),e:e.mode==='Ore'?e.s:e.e};if(await write(()=>id?api.updateDoc(api.doc(db,'events',id),data):api.addDoc(api.collection(db,'events'),data))){y=+e.s.slice(0,4);m=+e.s.slice(5,7)-1;d=+e.s.slice(8);go(back)}break}case 'delete':if(confirm('Eliminare questo evento?'))await write(()=>api.deleteDoc(api.doc(db,'events',v)));break;case 'add':{let n=$('#product').value.trim(),q=$('#qty').value.trim();if(n&&await write(()=>api.addDoc(api.collection(db,'items'),{title:n,qty:q,done:false,addedBy:people[user.uid]}))){if($('#product'))$('#product').value='';if($('#qty'))$('#qty').value=''}break}case 'removeItem':await write(()=>api.deleteDoc(api.doc(db,'items',v)));break;case 'logout':if(confirm("Vuoi uscire dall'account?"))await write(()=>api.signOut(auth));break}});
matchMedia('(prefers-color-scheme: dark)').addEventListener('change',()=>render());render();
  try{
    let [a,b,c,ac]=await Promise.all(
      ['firebase-app','firebase-auth','firebase-firestore','firebase-app-check'].map(n=>import(`https://www.gstatic.com/firebasejs/10.14.1/${n}.js`))
    );
    api={...b,...c};
    let app=a.initializeApp(firebaseConfig);

    ac.initializeAppCheck(app,{
      provider:new ac.ReCaptchaEnterpriseProvider('6LegDVQuAAAAAIImeex2QHrWfHA39mxWKWsczRGc'),
      isTokenAutoRefreshEnabled:true
    });

    auth=b.getAuth(app);
    db=c.getFirestore(app);

    b.onAuthStateChanged(auth,u=>{
      stop.forEach(f=>f());
      stop=[];
      user=u&&people[u.uid]?u:null;
      events=[];
      items=[];
      signatureImage="";
      if(u&&!user){
        b.signOut(auth);
        status.textContent='Account non autorizzato';
        return
      }
      ready=true;tab='Calendario';draft=null;status.textContent='';
      render();
      if(user){
        const currentUser=user;
        c.getDocFromServer(c.doc(db,'assets','firma')).then(snapshot=>{
          if(user!==currentUser)return;
          const image=snapshot.data()?.image;
          if(typeof image==='string' && /^data:image\/webp;base64,[A-Za-z0-9+/=]+$/.test(image.trim())){
            signatureImage=image.trim();
            if(tab==='Impostazioni')settings();
          }
        }).catch(e=>{if(user===currentUser)console.warn('Firma non disponibile',e.code);});
      }
      if(user)for(let k of ['events','items'])
        stop.push(c.onSnapshot(c.collection(db,k),s=>{
          let list=s.docs.map(x=>({...x.data(),id:x.id}));
          if(k==='events')events=list.filter(x=>x.n&&C[x.p]&&x.s&&x.e); 
          else items=list;
          status.textContent=s.metadata.fromCache?'Dati in cache':'';
          if(tab!=='Evento'&&tab!=='Impostazioni')render()
        },e=>status.textContent=e.message))
    })
  }catch(e){
    status.textContent=e.message
  }
if('serviceWorker'in navigator)
  navigator.serviceWorker.register('./sw.js').catch(()=>{});
