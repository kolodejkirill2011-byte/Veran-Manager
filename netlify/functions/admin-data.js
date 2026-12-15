const { createClient } = require('@supabase/supabase-js');
exports.handler = async (event) => {
  const headers = {'content-type':'application/json; charset=utf-8','cache-control':'no-store'};
  try {
    const token = (event.headers.authorization || '').replace(/^Bearer\s+/i,'');
    if (!token) return {statusCode:401,headers,body:JSON.stringify({error:'Требуется вход'})};
    const db = createClient(process.env.SUPABASE_URL,process.env.SUPABASE_SERVICE_ROLE_KEY,{auth:{persistSession:false}});
    const {data:{user},error:authError}=await db.auth.getUser(token);
    if(authError || !user || user.id !== process.env.ADMIN_USER_ID) return {statusCode:403,headers,body:JSON.stringify({error:'Нет доступа'})};
    if(event.httpMethod==='GET'){
      const [leads,projects]=await Promise.all([
        db.from('leads').select('*').order('created_at',{ascending:false}).limit(1000),
        db.from('projects').select('*').order('created_at',{ascending:false}).limit(1000)
      ]);
      if(leads.error) throw leads.error; if(projects.error) throw projects.error;
      return {statusCode:200,headers,body:JSON.stringify({leads:leads.data,projects:projects.data})};
    }
    if(event.httpMethod==='PATCH'){
      const b=JSON.parse(event.body||'{}');
      if(b.kind==='lead'){
        const allowed=['new','in_progress','completed','declined'];
        if(!allowed.includes(b.status)) return {statusCode:400,headers,body:JSON.stringify({error:'Некорректный статус'})};
        const {error}=await db.from('leads').update({status:b.status}).eq('id',b.id); if(error) throw error;
      } else if(b.kind==='project'){
        const progress=Math.max(0,Math.min(100,Number(b.progress)||0));
        const {error}=await db.from('projects').update({progress,current_stage:String(b.current_stage||'').slice(0,100),status:String(b.status||'in_progress')}).eq('id',b.id); if(error) throw error;
      } else return {statusCode:400,headers,body:JSON.stringify({error:'Некорректный запрос'})};
      return {statusCode:200,headers,body:JSON.stringify({ok:true})};
    }
    return {statusCode:405,headers,body:JSON.stringify({error:'Method not allowed'})};
  } catch(e) { console.error('admin-data:',e.message); return {statusCode:500,headers,body:JSON.stringify({error:'Ошибка сервера'})}; }
};
