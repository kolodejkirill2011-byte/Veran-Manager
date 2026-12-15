days.push({date:d,label:d.toLocaleDateString('ru-RU',{weekday:'short'}),value:leads.filter(x=>{const t=new Date(x.created_at);return t.toDateString()===d.toDateString();}).length});
  }
  const max=Math.max(1,...days.map(x=>x.value));
  $('weekTotal').textContent=days.reduce((a,x)=>a+x.value,0);
  ￼{x.value}</b><div class="bar" style="height:￼{x.label}</small></div>`).join('');
}

function renderServices(leads){
  const map={};
  leads.forEach(x=>{
    const k=String(x.service||'Другое').trim()||'Другое';
    map[k]=(map[k]||0)+1;
  });
  const arr=Object.entries(map).sort((a,b)=>b[1]-a[1]).slice(0,5);
  const max=Math.max(1,...arr.map(x=>x[1]));
  ￼{esc(name)}</span><b>￼{n/max*100}%"></i></div></div>`).join(''):'<p class="empty">Статистика появится после первых заявок.</p>';
}

$('app').addEventListener('click',async e=>{
  const id=e.target?.dataset?.saveLead;
  if(!id)return;
  const select=document.querySelector(`[data-lead="${CSS.escape(id)}"]`);
  const btn=e.target;
  btn.disabled=true;
  try {
    await api('PATCH',{kind:'lead',id,status:select.value});
    await load();
  } catch(err) {
    appMsg.textContent=err.message;
  } finally {
    btn.disabled=false;
  }
});

function esc(v){return String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));}
function date(v){return v?new Date(v).toLocaleString('ru-RU'):'—';}
function statusName(v){return (statuses.find(x=>x[0]===v)||statuses[0])[1];}
function authMessage(err){
  const m=String(err?.message||'Не удалось войти');
  if(/invalid login credentials/i.test(m))return 'Неверный email или пароль. Проверь учётную запись Supabase.';
  if(/email not confirmed/i.test(m))return 'Подтверди email администратора в Supabase Auth.';
  return m;
}

sb.auth.getSession().then(({data,error})=>{
  if(error)throw error;
  if(data.session)load();
}).catch(err=>showFatal(err.message));
} catch(err) {
showFatal(err.message||'Не удалось запустить панель.');
}
})();
