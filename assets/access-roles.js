(()=>{'use strict';
const section=document.getElementById('espace-creatif-access-admin');
if(!section)return;
const status=document.getElementById('creative-access-status'),members=document.getElementById('creative-access-members'),form=document.getElementById('creative-access-invite');
const client=()=>window.MON_UNIVERS_CENTRAL;
const labels={admin:'Administrateur',user:'Client',viewer:'Invité'};
const say=(value,error=false)=>{status.textContent=value;status.style.color=error?'#ffb8c5':'';};
async function call(action,extra={}){const db=client();if(!db)throw new Error('Connexion centrale indisponible.');const {data,error}=await db.functions.invoke('manage-espace-creatif-access',{body:{action,...extra}});if(error)throw error;if(data?.error)throw new Error(data.error);return data;}
function element(tag,value){const node=document.createElement(tag);if(value)node.textContent=value;return node;}
async function load(){
 members.replaceChildren();say('Chargement des comptes…');
 const data=await call('list');
 for(const member of data.members||[]){
  const row=element('article');row.className='feature-card';row.style.cssText='display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:12px;margin:10px 0;padding:16px;text-align:left';
  const details=element('div');const name=element('strong',member.email);const meta=element('small',(labels[member.access_level]||member.access_level)+(member.is_owner?' · Propriétaire':''));details.append(name,meta);
  row.append(details);
  if(!member.is_owner){
   const actions=element('div');actions.style.cssText='display:flex;gap:8px;flex-wrap:wrap;align-items:center';
   const select=element('select');select.setAttribute('aria-label','Rôle de '+member.email);
   for(const role of ['admin','user','viewer']){const option=element('option',labels[role]);option.value=role;option.selected=member.access_level===role;select.append(option);}
   const save=element('button','Modifier le rôle');save.type='button';save.className='btn';save.addEventListener('click',async()=>{save.disabled=true;try{await call('update',{user_id:member.user_id,role:select.value});say('Rôle mis à jour pour '+member.email+'.');await load();}catch(e){say(e.message,true);}finally{save.disabled=false;}});
   const remove=element('button','Retirer l’accès');remove.type='button';remove.className='btn';remove.style.background='#6d344d';remove.addEventListener('click',async()=>{remove.disabled=true;try{await call('revoke',{user_id:member.user_id});say('Accès retiré pour '+member.email+'.');await load();}catch(e){say(e.message,true);remove.disabled=false;}});
   actions.append(select,save,remove);row.append(actions);
  }
  members.append(row);
 }
 if(!data.members?.length)members.append(element('p','Aucun compte invité pour le moment.'));
 say('Gestion des accès synchronisée avec Mon Univers.');
}
form.addEventListener('submit',async event=>{event.preventDefault();const button=form.querySelector('button[type="submit"]');const email=form.elements.email.value.trim(),role=form.elements.role.value;button.disabled=true;say('Envoi de l’invitation…');try{const result=await call('invite',{email,role});form.reset();say('Invitation envoyée à '+result.email+'. Le rôle « '+labels[result.role]+' » est attribué.');await load();}catch(e){say(e.message,true);}finally{button.disabled=false;}});
async function boot(){
 const db=client();if(!db)return;
 try{const {data,error}=await db.auth.getUser();if(error||!data.user)return;
 const {data:access,error:accessError}=await db.from('app_access').select('access_level,managed_apps!inner(slug)').eq('user_id',data.user.id).eq('managed_apps.slug','espace-creatif').maybeSingle();
 if(accessError)throw accessError;
 if(access?.access_level==='admin'){section.hidden=false;await load();}
 }catch(e){say('Gestion des accès indisponible : '+e.message,true);}
}
window.addEventListener('mon-univers-ready',boot);boot();
})();