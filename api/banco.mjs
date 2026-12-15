import courts from '../public/catalogo.js';

const endpoint='https://vosqovuuvtneskqndlht.supabase.co';
const cookie='__Host-marca';
const sports=['Futebol','Futsal','Vôlei','Basquete'];
const periods=['Manhã','Tarde','Noite'];
const uuid=/^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/i;

export default async function handler(req,res) {
  res.setHeader('Cache-Control','private, no-store, max-age=0');
  res.setHeader('Vercel-CDN-Cache-Control','no-store');
  res.setHeader('Content-Type','application/json; charset=utf-8');
  res.setHeader('X-Content-Type-Options','nosniff');
  const reply=(status,data)=>{res.statusCode=status;res.end(JSON.stringify(data));};
  const deny=(code,error)=>reply(code,{error});
  const writeCookie=(value,ttl)=>res.setHeader('Set-Cookie',
    cookie+'='+value+'; HttpOnly; Secure; SameSite=Strict; Path=/; Max-Age='+ttl);
  // A prévia não pode ativar o banco de teste ao ser promovida ou copiada.
  if(process.env.VERCEL_ENV!=='preview' || process.env.VERCEL_GIT_COMMIT_REF!=='work/web-https')
    return deny(503,'Serviço exclusivo da prévia.');
  const host=req.headers.host;
  if(req.headers['x-forwarded-proto']!=='https' || !host ||
     ![process.env.VERCEL_URL,process.env.VERCEL_BRANCH_URL].includes(host))
    return deny(403,'Endereço inválido.');
  const op=new URL(req.url,'https://'+host).searchParams.get('op');
  if(!['login','logout','state','create','join'].includes(op)) return deny(404,'Ação indisponível.');
  if(req.method!==(op==='state'?'GET':'POST')) return deny(405,'Método inválido.');
  if(req.method==='POST' && (req.headers.origin!=='https://'+host ||
      req.headers['content-type']!=='application/json')) return deny(403,'Origem inválida.');
  const readOnly=process.env.MARCA_ALLOW_TEST_INSERT!=='YES';
  const guest={provider:'supabase',readOnly,handle:null};
  const key=process.env.MARCA_TEST_PUBLISHABLE_KEY;
  const ids=(process.env.MARCA_TEST_USER_IDS||'').split(',').map(s=>s.trim());
  const enabled=process.env.MARCA_TEST_REF==='vosqovuuvtneskqndlht' &&
    /^sb_publishable_[\w-]+$/.test(key||'') && ids.length===2 && new Set(ids).size===2 && ids.every(id=>uuid.test(id));
  const token=req.headers.cookie?.match(/(?:^|; *)__Host-marca=([a-zA-Z0-9_.-]{20,3800})(?:;|$)/)?.[1];
  async function upstream(path,jwt,body) {
    return fetch(endpoint+path,{method:body?'POST':'GET',headers:{
      apikey:key,'Content-Type':'application/json',...(jwt?{Authorization:'Bearer '+jwt}:{})
    },body:body?JSON.stringify(body):undefined,redirect:'error',signal:AbortSignal.timeout(10000)});
  }
  if(op==='logout') {
    writeCookie('',0);
    if(enabled && token) await upstream('/auth/v1/logout?scope=local',token,{}).catch(()=>{});
    return reply(200,{});
  }
  if(!enabled) return deny(503,'Teste privado indisponível. O mapa continua disponível.');
  try {
    if(op==='state' && !token) return reply(200,guest);
    if(op==='login') {
      const {handle,password}=req.body||{};
      if(typeof handle!=='string'||handle.length>254||typeof password!=='string'||!password||password.length>128)
        return deny(400,'Confira os dados.');
      const auth=await upstream('/auth/v1/token?grant_type=password',null,{email:handle.trim(),password});
      if(!auth.ok) return deny(401,'Acesso de teste indisponível.');
      const session=await auth.json();
      if(!ids.includes(session.user?.id)||!session.user.email_confirmed_at||
         !/^[\w.-]{20,3800}$/.test(session.access_token)) return deny(403,'Acesso de teste indisponível.');
      writeCookie(session.access_token,Math.min(3600,session.expires_in||900));
      return reply(200,{});
    }
    if(!token) return deny(401,'Entre novamente.');
    const check=await upstream('/auth/v1/user',token);
    if(!check.ok || !ids.includes((await check.json()).id)) {
      writeCookie('',0);
      return op==='state'?reply(200,guest):deny(401,'Entre novamente.');
    }
    if(op==='state') {
      const r=await upstream('/rest/v1/rpc/marca_listar',token,{});
      if(!r.ok) return deny(502,'Lista indisponível.');
      const meetings=(await r.json()).map(({id,court,sport,day,period,total,joined})=>
        ({id,court,sport,day,period,total,joined}));
      return reply(200,{...guest,handle:'teste',meetings,courts,sports,periods});
    }
    if(readOnly) return deny(403,'Somente leitura.');
    const {id,court,sport,day,period}=req.body||{};
    if(op==='join' && !uuid.test(id)) return deny(400,'Encontro inválido.');
    if(op==='create' && (!courts.some(c=>c.id===court)||!sports.includes(sport)||
      !periods.includes(period)||!/^\d{4}-\d{2}-\d{2}$/.test(day))) return deny(400,'Confira o encontro.');
    const r=op==='join'?await upstream('/rest/v1/rpc/marca_entrar',token,{alvo:id})
      :await upstream('/rest/v1/rpc/marca_criar',token,{quadra:court,esporte:sport,dia:day,periodo:period});
    if(!r.ok) return deny(400,'Não foi possível atualizar o encontro.');
    return reply(200,op==='join'?{added:await r.json()}:{id:await r.json()});
  } catch {return deny(502,'Serviço temporariamente indisponível.');}
}
