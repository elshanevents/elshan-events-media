import { createClient } from "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm";
const supabase=createClient("https://fzjbinygaoutnoflqhil.supabase.co","sb_publishable_mDriyhrXvHib-dDlH9lKHQ_g3meTBun");
const $=s=>document.querySelector(s);
const loginPanel=$("#login-panel"),recoveryPanel=$("#recovery-panel"),dashboard=$("#dashboard");
const recoveryMode=new URLSearchParams(location.search).get("mode")==="recovery";
function message(selector,text){$(selector).textContent=text}
async function showDashboard(session){
  const {data:isAdmin,error}=await supabase.rpc("is_elshan_admin");
  if(error||!isAdmin){await supabase.auth.signOut();message("#login-status","This account is not authorised for the admin dashboard.");return}
  loginPanel.hidden=true;recoveryPanel.hidden=true;dashboard.hidden=false;await Promise.all([loadEnquiries(),loadGallery(),loadSettings()]);
}
if(recoveryMode){
  loginPanel.hidden=true;recoveryPanel.hidden=false;
}
$("#forgot-password").addEventListener("click",async e=>{
  e.preventDefault();
  const email=$("#login-form").elements.email.value.trim();
  if(!email){message("#login-status","Enter your email address first.");return}
  message("#login-status","Sending password reset email…");
  const redirectTo=new URL("admin.html?mode=recovery",location.href).href;
  const {error}=await supabase.auth.resetPasswordForEmail(email,{redirectTo});
  message("#login-status",error?error.message:"If the account exists, a password reset email has been sent. Check your inbox and spam folder.");
});
$("#recovery-form").addEventListener("submit",async e=>{
  e.preventDefault();
  const f=new FormData(e.currentTarget),password=String(f.get("password")),confirm=String(f.get("confirm"));
  if(password.length<12){message("#recovery-status","Use at least 12 characters.");return}
  if(password!==confirm){message("#recovery-status","The passwords do not match.");return}
  const {data:{session},error:sessionError}=await supabase.auth.getSession();
  if(sessionError||!session){message("#recovery-status","This reset link has no active recovery session. Please request a new link and open it in the same browser where you requested it.");return}
  message("#recovery-status","Saving new password…");
  const {error}=await supabase.auth.updateUser({password});
  if(error){message("#recovery-status",error.message);return}
  message("#recovery-status","Password updated. You can now sign in with your new password.");
  await supabase.auth.signOut();
  history.replaceState(null,"",new URL("admin.html",location.href).pathname);
  recoveryPanel.hidden=true;loginPanel.hidden=false;
});
$("#login-form").addEventListener("submit",async e=>{e.preventDefault();const f=new FormData(e.currentTarget);message("#login-status","Signing in…");const {data,error}=await supabase.auth.signInWithPassword({email:f.get("email"),password:f.get("password")});if(error){message("#login-status",error.message);return}await showDashboard(data.session)});
$("#signout").addEventListener("click",async()=>{await supabase.auth.signOut();location.reload()});
$("#refresh").addEventListener("click",loadEnquiries);
async function loadEnquiries(){
 const box=$("#enquiries");box.textContent="Loading…";
 const {data,error}=await supabase.from("enquiries").select("*").order("created_at",{ascending:false});
 if(error){box.textContent=error.message;return}
 $("#total-count").textContent=data.length;$("#new-count").textContent=data.filter(x=>x.status==="new").length;
 if(!data.length){box.textContent="No enquiries received yet.";return}
 box.replaceChildren();
 data.forEach(item=>{
  const article=document.createElement("article");article.className="enquiry";
  const title=document.createElement("h3");title.textContent=item.name+" · "+item.service;
  const details=document.createElement("p");details.textContent=[item.email,item.phone,item.event_date?"Event date: "+item.event_date:null,item.event_location?"Location: "+item.event_location:null,item.guest_count?"Guests: "+item.guest_count:null,item.message].filter(Boolean).join(" · ");
  const meta=document.createElement("div");meta.className="enquiry-meta";
  const date=document.createElement("small");date.textContent=new Date(item.created_at).toLocaleString();
  const select=document.createElement("select");
  ["new","contacted","quoted","confirmed","completed","cancelled"].forEach(v=>{const o=document.createElement("option");o.value=v;o.textContent=v;o.selected=item.status===v;select.append(o)});
  select.addEventListener("change",async()=>{const {error}=await supabase.from("enquiries").update({status:select.value}).eq("id",item.id);if(error){alert(error.message);select.value=item.status}else{item.status=select.value;$("#new-count").textContent=data.filter(x=>x.status==="new").length}});
  meta.append(date,select);article.append(title,details,meta);box.append(article);
 });
}
async function loadGallery(){
 const {data,error}=await supabase.from("gallery_items").select("*").order("created_at",{ascending:false}).limit(30);
 const box=$("#gallery-list");box.replaceChildren();if(error){box.textContent=error.message;return}
 data.forEach(item=>{const img=document.createElement(item.media_type==="video"?"video":"img");img.src=item.media_url;if(item.media_type==="video")img.controls=true;img.alt=item.title;box.append(img)});
}
$("#upload-form").addEventListener("submit",async e=>{
 e.preventDefault();const f=new FormData(e.currentTarget),file=f.get("media");const status=$("#upload-status");const btn=e.currentTarget.querySelector("button");btn.disabled=true;status.textContent="Uploading…";
 const safeName=file.name.replace(/[^a-zA-Z0-9._-]/g,"-");const path=crypto.randomUUID()+"-"+safeName;
 const {error:upErr}=await supabase.storage.from("portfolio-assets").upload(path,file,{upsert:false});
 if(upErr){status.textContent=upErr.message;btn.disabled=false;return}
 const {data:url}=supabase.storage.from("portfolio-assets").getPublicUrl(path);
 const media_type=file.type.startsWith("video/")?"video":"image";
 const {error}=await supabase.from("gallery_items").insert({title:f.get("title"),category:f.get("category")||null,media_url:url.publicUrl,media_type});
 if(error){status.textContent="File uploaded but gallery record failed: "+error.message}else{status.textContent="Media uploaded successfully.";e.currentTarget.reset();await loadGallery()}
 btn.disabled=false;
});
async function loadSettings(){
 const {data,error}=await supabase.from("site_settings").select("*").eq("id",1).single();if(error){message("#settings-status",error.message);return}
 const form=$("#settings-form");Object.entries(data).forEach(([k,v])=>{if(form.elements[k])form.elements[k].value=v??""});
}
$("#settings-form").addEventListener("submit",async e=>{
 e.preventDefault();const f=new FormData(e.currentTarget),keys=["company_name","tagline","phone","whatsapp","email","address","facebook_url","instagram_url","tiktok_url"];const values=Object.fromEntries(keys.map(k=>[k,String(f.get(k)||"").trim()||null]));
 const {error}=await supabase.from("site_settings").update(values).eq("id",1);message("#settings-status",error?error.message:"Company details saved.");
});
supabase.auth.onAuthStateChange((event,session)=>{
  if(recoveryMode){
    if(event==="PASSWORD_RECOVERY"&&session)message("#recovery-status","Recovery link verified. Enter and confirm your new password.");
    return;
  }
  if(session&&dashboard.hidden)showDashboard(session);
});
const {data:{session}}=await supabase.auth.getSession();
if(session&&!recoveryMode)await showDashboard(session);
if(recoveryMode&&!session)message("#recovery-status","Waiting for a valid recovery session. If this message remains, request a new reset link.");
