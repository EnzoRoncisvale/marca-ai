async function iniciarBanco() {
  const badge = document.querySelector('.brand .badge');
  badge.textContent = window.webBanco?'TESTE PRIVADO':'TESTE LOCAL';
  document.title = 'Marca Aí! · Encontros de teste';
  document.querySelector('.aside .kicker').textContent = window.webBanco?'Ambiente privado de teste':'Banco de teste neste computador';
  const style = document.createElement('style');
  style.textContent = '.form select,.form input{width:100%;min-width:0;max-width:100%;padding:12px;border:1px solid #a9bfb3;border-radius:12px;background:white;color:#12382c;font:inherit}.form{grid-template-columns:minmax(0,1fr)}.panel{overflow-wrap:anywhere}.form label{font-weight:600}.nav{grid-template-columns:repeat(3,1fr)}.main h1{font-size:34px}.main .panel{margin-top:14px}.main button{min-height:44px}.main .cta{width:100%}';
  document.head.append(style);
  let state;
  let selected = new URLSearchParams(location.search).get('quadra');
  const action = (key,text,cls='sub') => '<button type="button" class="'+cls+'" data-local="'+key+'">'+text+'</button>';
  const options = values => values.map(v=>'<option>'+e(v)+'</option>').join('');
  async function request(path,data) {
    const response = await fetch('/encontros-api?op='+encodeURIComponent(path),data ? {method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data)} : {});
    if(!response.headers.get('content-type')?.includes('application/json'))
      throw Error('Reabra a prévia para confirmar o acesso.');
    const json = await response.json();
    if (window.webBanco && path==='state' && json.provider!=='supabase' && response.ok)
      throw Error('Serviço de teste indisponível.');
    if (!response.ok) {if(response.status===401 && path!=='login') account(); throw Error(json.error);}
    return json;
  }
  function account() {
    main.innerHTML=intro('Explorar · teste privado','Entre para jogar',
      'Use uma conta de teste confirmada. Os encontros desta prévia são fictícios.')+
      '<form class="panel form" data-local-form="login">'+
      '<label for="handle">E-mail de teste</label>'+
      '<input id="handle" type="email" name="handle" required autocomplete="username" maxlength="254">'+
      '<label for="password">Senha de teste</label>'+
      '<input id="password" name="password" type="password" autocomplete="current-password" required maxlength="128">'+
      '<button class="cta">Entrar</button></form>';
  }
  function feed() {
    main.innerHTML=intro('Explorar · @'+e(state.handle),'Quem tá a fim de jogar?','Encontros compartilhados neste banco de teste. Sem reserva de quadra.')+
      (state.readOnly?'<p>Verificação somente leitura</p>':action('create','Criar encontro','cta'))+action('refresh','Atualizar lista')+action('logout','Sair')+
      (state.meetings.map(m=>{
        const court=state.courts.find(c=>c.id===m.court);
        return '<article class="panel"><div class="kicker">'+e(m.sport)+' · '+e(m.period)+'</div><h2>'+e(court?.name || m.court)+'</h2><p>'+e(court?.region || '')+' · '+e(m.day.split('-').reverse().join('/'))+'</p><p>'+m.total+(m.total===1?' pessoa a fim':' pessoas a fim')+'</p>'+
          (m.joined?'<strong>Você está no encontro</strong>':state.readOnly?'':action('join:'+m.id,'Tô a fim também','cta'))+'</article>';
      }).join('') || '<p class="panel">Ainda não há encontros. Escolha uma quadra para começar.</p>');
  }
  function create() {
    const day = new Intl.DateTimeFormat('sv-SE',{timeZone:'America/Sao_Paulo'}).format(new Date());
    main.innerHTML=intro('Encontro de teste','Bora jogar?','Confirme o acesso e a estrutura no local. A modalidade é uma sugestão sua.')+
      '<form class="panel form" data-local-form="create"><label for="court">Quadra</label><select required id="court" name="court"><option value="">Escolha uma quadra</option>'+
      state.courts.map(c=>'<option value="'+e(c.id)+'" '+(selected===c.id?'selected':'')+'>'+e(c.region+' · '+c.name)+'</option>').join('')+
      '</select><label for="sport">Esporte</label><select id="sport" name="sport">'+options(state.sports)+'</select><label for="day">Dia</label><input type="date" required id="day" name="day" min="'+day+'" value="'+day+'"><label for="period">Período</label><select id="period" name="period">'+options(state.periods)+'</select><button class="cta">Salvar encontro</button>'+action('refresh','Cancelar')+'</form>';
    selected=null;
    history.replaceState(null,'','/explorar.html');
  }
  async function refresh() {
    state=await request('state');
    nav.innerHTML=action('refresh','Explorar')+action('map','Mapa')+action('demo','Ver demo');
    if (state.provider) {
      badge.textContent='TESTE PRIVADO';
      document.querySelector('.aside .kicker').textContent=badge.textContent;
    }
    if (!state.handle) account();
    else if (selected && !state.readOnly) create();
    else feed();
    window.scrollTo(0,0);
  }
  let busy=false;
  async function run(key,data) {
    if (busy) return;
    busy=true;
    live.textContent='';
    main.querySelector('.local-error')?.remove();
    try {
      if(key==='map') return location.replace('./index.html?visual=v2');
      if(key==='demo') { location.hash='demo'; return location.reload(); }
      if(!data && key==='create') return create();
      if(key.startsWith('join:')) await request('join',{id:key.slice(5)});
      else if(key!=='refresh') {
        const result=await request(key,data||{});
        if(result.confirm) {
          account();
          live.textContent='Confirme o e-mail de teste e depois entre.';
          return;
        }
      }
      if(key==='logout') account();
      await refresh();
    } catch(err) {
      if(!main.children.length || key==='refresh') main.innerHTML=action('refresh','Tentar novamente');
      const error=document.createElement('p');
      error.className='local-error';
      error.setAttribute('role','alert');
      error.textContent=err instanceof TypeError ? 'Não foi possível conectar. Confira a rede e tente de novo.' : err.message;
      (main.querySelector('form') || main).append(error);
    } finally {busy=false;}
  }
  document.addEventListener('click',ev=>{
    const b=ev.target.closest('[data-local]');
    if(b) run(b.dataset.local);
  });
  document.addEventListener('submit',ev=>{
    const f=ev.target;
    if(!f.dataset.localForm) return;
    ev.preventDefault();
    run(f.dataset.localForm,Object.fromEntries(new FormData(f)));
  });
  if(window.webBanco) nav.innerHTML=action('refresh','Explorar')+action('map','Mapa')+action('demo','Ver demo');
  window.addEventListener('pageshow',event=>{if(event.persisted) location.reload();});
  await run('refresh');
}
if(location.hash==='#demo') {
  const backLink=()=>{
    const link=document.createElement('a');
    link.href='/explorar.html';
    link.textContent=window.webBanco?'Voltar ao teste privado':'Voltar ao banco de teste';
    link.style.cssText='display:block;padding:12px;text-align:center;color:#12382c';
    document.querySelector('.brand').after(link);
  };
  if(document.readyState==='loading') document.addEventListener('DOMContentLoaded',backLink); else backLink();
}
