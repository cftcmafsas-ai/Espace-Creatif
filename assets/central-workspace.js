(()=>{'use strict';
const client=window.MON_UNIVERS_CENTRAL;
const section=document.getElementById('espace-creatif-central');
if(!client||!section)return;
const status=section.querySelector('[data-status]');
const form=section.querySelector('form');
const list=section.querySelector('[data-list]');
const title=section.querySelector('[name="title"]');
const summary=section.querySelector('[name="summary"]');
const body=section.querySelector('[name="body"]');
let owner=null,access=false,accessLevel='viewer';
const say=message=>{status.textContent=message;};
function el(tag,text){const node=document.createElement(tag);if(text)node.textContent=text;return node;}
async function authorized(){
 const {data,error}=await client.auth.getUser();if(error)throw error;if(!data.user)return false;
 const a=await client.from('app_access').select('access_level,managed_apps!inner(slug)').eq('user_id',data.user.id).eq('managed_apps.slug','espace-creatif').maybeSingle();
 if(a.error)throw a.error;if(!a.data||!['admin','user','viewer'].includes(a.data.access_level))return false;
 owner=data.user;access=true;accessLevel=a.data.access_level;section.hidden=false;form.hidden=accessLevel==='viewer';if(accessLevel==='viewer')say('Mode invité : consultation uniquement.');await load();return true;
}
async function load(){
 list.replaceChildren();const {data,error}=await client.from('app_records').select('id,record_key,payload,updated_at').eq('owner_id',owner.id).eq('app_slug','espace-creatif').eq('module_key','creations').order('updated_at',{ascending:false});
 if(error)throw error;
 for(const row of data||[]){
  const card=el('article');card.className='card';const h=el('h3',row.payload?.title||'Création sans titre');const p=el('p',row.payload?.summary||'');const text=el('p',row.payload?.body||'');const meta=el('small','Enregistré dans Mon Univers · '+new Date(row.updated_at).toLocaleString('fr-FR'));
  const actions=el('div');actions.className='creative-central-actions';
  if(accessLevel!=='viewer'){const edit=el('button','Modifier');edit.type='button';edit.onclick=()=>{title.value=row.payload?.title||'';summary.value=row.payload?.summary||'';body.value=row.payload?.body||'';form.dataset.editId=row.record_key;title.focus();};
  const del=el('button','Supprimer');del.type='button';del.onclick=async()=>{if(!confirm('Supprimer cette création de Mon Univers ?'))return;del.disabled=true;try{const result=await client.from('app_records').delete().eq('owner_id',owner.id).eq('app_slug','espace-creatif').eq('module_key','creations').eq('record_key',row.record_key);if(result.error)throw result.error;await load();say('Création supprimée de Mon Univers.');}catch(e){say('Suppression non confirmée : '+e.message);del.disabled=false;}};
  actions.append(edit,del);card.append(h,meta,p,text,actions);}else{card.append(h,meta,p,text);}list.append(card);
 }
 if(!data?.length)list.append(el('p','Aucune création enregistrée pour le moment.'));
}
form.addEventListener('submit',async event=>{
 event.preventDefault();if(!owner||!access){say('Connecte-toi depuis Mon Univers pour enregistrer.');return;}
 const save=form.querySelector('button[type="submit"]');save.disabled=true;
 try{
  const id=form.dataset.editId||crypto.randomUUID();
  const payload={title:title.value.trim(),summary:summary.value.trim(),body:body.value.trim(),updated_at:new Date().toISOString()};
  if(!payload.title)throw new Error('Ajoute un titre.');
  const result=await client.from('app_records').upsert({owner_id:owner.id,app_slug:'espace-creatif',module_key:'creations',record_key:id,payload},{onConflict:'owner_id,app_slug,module_key,record_key'});
  if(result.error)throw result.error;
  const verify=await client.from('app_records').select('id').eq('owner_id',owner.id).eq('app_slug','espace-creatif').eq('module_key','creations').eq('record_key',id).single();
  if(verify.error||!verify.data)throw verify.error||new Error('Enregistrement central non confirmé.');
  form.reset();delete form.dataset.editId;await load();say('Création enregistrée et vérifiée dans Mon Univers.');
 }catch(e){say('Enregistrement impossible : '+e.message);}finally{save.disabled=false;}
});
window.addEventListener('mon-univers-ready',()=>authorized().catch(e=>say('Espace central indisponible : '+e.message)));
authorized().catch(e=>{say('Connexion à Mon Univers non disponible : '+e.message);});
})();