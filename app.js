import {firebaseConfig} from './config.js';
const $=s=>document.querySelector(s), main=$('#main'), nav=$('#nav'), status=$('#status');
let tab='Calendario', today=new Date(), y=today.getFullYear(),m=today.getMonth(),d=today.getDate(),filter='Tutti',events=[],items=[],user=null,db,auth,api,stop=[],demo=!firebaseConfig.projectId;
const people={'emIOI8fxHuhNMgVQIRa5KwROT8L2':'Nicoletta','kpZHpPsgTsPxD1qXnM93S7Xve6F3':'Matteo'};
const colors={Matteo:'#7499cb',Nicoletta:'#d39aaa',Insieme:'#80b29c'}, esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])), date=()=>`${y}-${String(m+1).padStart(2,'0')}-${String(d).padStart(2,'0')}`;
function theme(){let t=localStorage.theme||'Automatico';document.documentElement.dataset.theme=t==='Scuro'||t==='Automatico'&&matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light'}theme();matchMedia('(prefers-color-scheme: dark)').addEventListener('change',theme);
function render(){nav.innerHTML=['Calendario','Agenda','Spesa','Impostazioni'].map(t=>`<button data-tab="${t}" class="${tab===t?'active':''}">${t}</button>`).join('');nav.querySelectorAll('button').forEach(b=>b.onclick=()=>{tab=b.dataset.tab;render()});if(!demo&&!user){nav.innerHTML='';main.innerHTML='<h2>Accedi</h2><form id="login"><input name="email" type="email" placeholder="Email" required><input name="password" type="password" placeholder="Password" required><button class="primary">Accedi</button></form>';$('#login').onsubmit=async e=>{e.preventDefault();try{await api.signInWithEmailAndPassword(auth,e.target.email.value,e.target.password.value)}catch(err){status.textContent=err.message}};return}if(tab==='Impostazioni'){main.innerHTML=`<h2>Impostazioni</h2><label>Tema <select id="theme">${['Automatico','Chiaro','Scuro'].map(t=>`<option ${t===(localStorage.theme||'Automatico')?'selected':''}>${t}</option>`).join('')}</select></label><p>${demo?'Modalità dimostrativa locale':esc(people[user.uid]||user.email)}</p>${demo?'':'<button id="logout">Esci</button>'}`;$('#theme').onchange=e=>{localStorage.theme=e.target.value;theme()};if(!demo)$('#logout').onclick=()=>api.signOut(auth);return}
if(tab==='Spesa'){main.innerHTML=`<h2>Lista della spesa</h2><small>${items.filter(i=>i.done).length} di ${items.length} acquistati</small><form id="add"><input name="title" placeholder="Aggiungi prodotto" required maxlength="120"><input name="qty" placeholder="Quantità (facoltativa)"><button class="primary">Aggiungi</button></form>${[false,true].map(done=>`<h3>${done?'Acquistati':'Da acquistare'}</h3>`+items.filter(i=>!!i.done===done).map(i=>`<div class="entry row"><label><input type="checkbox" data-check="${esc(i.id)}" ${done?'checked':''}> <span style="${done?'text-decoration:line-through':''}">${esc(i.title)}</span> <small>${esc(i.qty)}</small></label><button data-del="${esc(i.id)}">×</button></div>`).join('')).join('')}`;$('#add').onsubmit=e=>{e.preventDefault();save('items',{title:e.target.title.value.trim(),qty:e.target.qty.value.trim(),done:false,addedBy:people[user?.uid]||'Matteo'});e.target.reset()};main.querySelectorAll('[data-check]').forEach(b=>b.onchange=()=>update('items',b.dataset.check,{done:b.checked}));bindDelete('items');return}
let prefix=date().slice(0,7), shown=events.filter(e=>e.date.startsWith(prefix)&&(filter==='Tutti'||e.owner===filter));let first=(new Date(y,m,1).getDay()+6)%7,days=new Date(y,m+1,0).getDate();main.innerHTML=`<div class="row"><h2>${new Date(y,m,1).toLocaleDateString('it',{month:'long',year:'numeric'})}</h2><div><button id="prev">‹</button> <button id="next">›</button></div></div>${tab==='Calendario'?`<div class="grid">${['L','M','M','G','V','S','D'].map(w=>`<small>${w}</small>`).join('')}${'<span></span>'.repeat(first)}${Array.from({length:days},(_,i)=>i+1).map(n=>`<button data-day="${n}" class="${n===d?'selected':''}">${n}<div class="dots">${[...new Set(shown.filter(e=>Number(e.date.slice(-2))===n).map(e=>e.owner))].map(p=>`<span class="dot" style="background:${colors[p]||'#888'}"></span>`).join('')}</div></button>`).join('')}</div>`:''}<p><select id="filter">${['Tutti',...Object.keys(colors)].map(p=>`<option ${p===filter?'selected':''}>${p}</option>`).join('')}</select></p><div class="row"><h3>${tab==='Agenda'?'Agenda del mese':d+' '+new Date(y,m,1).toLocaleDateString('it',{month:'long'})}</h3><button id="new">＋</button></div><div id="form"></div>${shown.filter(e=>tab==='Agenda'||e.date===date()).sort((a,b)=>(a.date+a.time).localeCompare(b.date+b.time)).map(e=>`<div class="entry row" style="border-left:3px solid ${colors[e.owner]||'#888'};padding-left:12px"><div>${esc(e.title)}<br><small>${esc(e.owner)} · ${esc(e.date)} ${esc(e.time)}</small></div><button data-del="${esc(e.id)}">×</button></div>`).join('')}`;$('#filter').onchange=e=>{filter=e.target.value;render()};for(let [id,n] of [['prev',-1],['next',1]])$('#'+id).onclick=()=>{let a=new Date(y,m+n,1);y=a.getFullYear();m=a.getMonth();d=1;render()};main.querySelectorAll('[data-day]').forEach(b=>b.onclick=()=>{d=+b.dataset.day;render()});$('#new').onclick=()=>{$('#form').innerHTML=`<form id="event"><input name="title" placeholder="Appuntamento" required maxlength="120"><input name="date" type="date" value="${date()}" required><input name="time" type="time" value="18:00" required><select name="owner">${Object.keys(colors).map(p=>`<option ${p===people[user?.uid]?'selected':''}>${p}</option>`).join('')}</select><button class="primary">Salva</button></form>`;$('#event').onsubmit=e=>{e.preventDefault();let f=new FormData(e.target);save('events',Object.fromEntries(f))}};bindDelete('events')}
function bindDelete(c){main.querySelectorAll('[data-del]').forEach(b=>b.onclick=()=>{if(confirm('Eliminare?'))remove(c,b.dataset.del)})}function local(c){return c==='events'?events:items}function persist(){localStorage.setItem('improbabili-demo',JSON.stringify({events,items}));render()}async function action(fn){try{await fn()}catch(e){status.textContent=e.message}}function save(c,data){if(demo){local(c).push({...data,id:crypto.randomUUID()});persist()}else action(()=>api.addDoc(api.collection(db,c),data))}function update(c,id,data){if(demo){Object.assign(local(c).find(i=>i.id===id),data);persist()}else action(()=>api.updateDoc(api.doc(db,c,id),data))}function remove(c,id){if(demo){let a=local(c);a.splice(a.findIndex(i=>i.id===id),1);persist()}else action(()=>api.deleteDoc(api.doc(db,c,id)))}
if(demo){
  try{
    ({events,items}=JSON.parse(localStorage.getItem('improbabili-demo'))||{events:[],items:[]})
  }catch{}
  status.textContent='Anteprima locale · non sincronizzata';
  render()
}else{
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
      if(u&&!user){
        b.signOut(auth);
        status.textContent='Account non autorizzato';
        return
      }
      status.textContent=user?'Connessione al database…':'Accesso privato';
      render();
      if(user)for(let k of ['events','items'])
        stop.push(c.onSnapshot(c.collection(db,k),s=>{
          let list=s.docs.map(x=>({...x.data(),id:x.id}));
          if(k==='events')events=list;
          else items=list;
          status.textContent=s.metadata.fromCache?'Dati in cache':'Connesso · '+people[user.uid];
          render()
        },e=>status.textContent=e.message))
    })
  }catch(e){
    status.textContent=e.message
  }
}
if('serviceWorker'in navigator)
  navigator.serviceWorker.register('./sw.js').catch(()=>{});
