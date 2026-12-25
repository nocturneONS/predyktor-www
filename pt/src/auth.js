"use strict";
(()=>{const SUPABASE_URL="https://aruivojpzsotaenoppti.supabase.co",KEY="sb_publishable_Zhx_fahmjbsnlyHbQsCcrg_9BMeEDpq",PROFILE="https://predyktor-user-api.psz3ola4.workers.dev";
const $=id=>document.getElementById(id),client=window.supabase?.createClient?.(SUPABASE_URL,KEY,{auth:{persistSession:true,autoRefreshToken:true,detectSessionInUrl:true,flowType:"pkce"}});
const dialog=$("auth-dialog"),open=$("auth-open-button"),form=$("auth-form");if(!client||!dialog||!open||!form){console.error("Supabase Auth initialization failed");return}
let mode="login",user=null,profileData=null,seq=0;const NICK=/^[A-Za-z0-9]{3,24}$/;
const msg=(s,error=false)=>{$("auth-message").textContent=s;$("auth-message").style.color=error?"#ff9aa9":"#d2f51d"};
function setMode(m){mode=m;$("auth-form-panel").hidden=false;$("auth-account-panel").hidden=true;$("auth-title").textContent=m==="signup"?"Criar conta":m==="reset"?"Repor palavra-passe":m==="update"?"Definir nova palavra-passe":"Iniciar sessão";$("auth-description").textContent=m==="signup"?"Nome de utilizador: 3–24 caracteres, só letras A–Z e algarismos. Será visível no chat e no ranking e não pode ser alterado depois.":m==="reset"?"Enviaremos um link para alterar a palavra-passe.":"Inicie sessão na sua conta.";$("display-name-field").hidden=m!=="signup";{const rf=$("ref-field");if(rf){rf.hidden=m!=="signup";if(m==="signup"&&!$("auth-ref").value){try{const s=JSON.parse(localStorage.getItem("owltips-ref")||"null");if(s?.code)$("auth-ref").value=s.code}catch{}}}}$("password-field").hidden=m==="reset";$("confirm-field").hidden=m!=="update";$("auth-password").required=m!=="reset";$("auth-confirm").required=m==="update";$("auth-submit").textContent=m==="signup"?"Criar conta":m==="reset"?"Enviar link":m==="update"?"Guardar nova palavra-passe":"Iniciar sessão";document.querySelector(".auth-links").hidden=m==="update";msg("")}
function show(){dialog.hidden=false;if(user){$("auth-form-panel").hidden=true;$("auth-account-panel").hidden=false;$("auth-account-email").textContent=user.email||""}else setMode("login")}
function close(){if(window.PredyktorAuth?.locked)return;dialog.hidden=true}
function setUser(u){user=u;$("account-label").textContent=u?"A minha conta":"Conta";if(!u)seq++;window.dispatchEvent(new CustomEvent("predyktor:auth",{detail:{user:u}}))}
open.onclick=show;dialog.querySelectorAll("[data-close]").forEach(b=>b.onclick=close);document.querySelectorAll("[data-mode]").forEach(b=>b.onclick=()=>setMode(b.dataset.mode));document.addEventListener("keydown",e=>{if(e.key==="Escape")close()});
form.onsubmit=async e=>{e.preventDefault();let email=$("auth-email").value.trim().toLowerCase(),password=$("auth-password").value,confirm=$("auth-confirm").value,displayName=$("auth-display-name").value.trim(),btn=$("auth-submit");btn.disabled=true;msg("");try{if(mode==="signup"){if(password.length<10)throw Error("A palavra-passe deve ter pelo menos 10 caracteres.");if(!NICK.test(displayName))throw Error("Nome de utilizador: 3–24 caracteres, só letras A–Z e algarismos (sem acentos, espaços nem símbolos).");{let a=await fetch(PROFILE+"/nickname-available?name="+encodeURIComponent(displayName),{cache:"no-store"}).then(r=>r.json()).catch(()=>null);if(a&&a.available===false)throw Error("Este nome já está ocupado. Escolha outro.")}{const rc=($("auth-ref")?.value||"").trim();if(rc&&!NICK.test(rc))throw Error("O código de convite é o nome de quem convida: 3–24 letras A–Z ou algarismos.");if(rc&&rc.toLowerCase()===displayName.toLowerCase())throw Error("Não pode convidar-se a si próprio.");try{if(rc)localStorage.setItem("owltips-ref",JSON.stringify({code:rc,at:Date.now()}));}catch{}}let {data,error}=await client.auth.signUp({email,password,options:{data:{full_name:displayName},emailRedirectTo:new globalThis.URL("/home/",location.href).href}});if(error)throw error;msg(data.session?"Conta criada.":"Enviámos um link de verificação para o seu e-mail.");form.reset()}else if(mode==="login"){let {error}=await client.auth.signInWithPassword({email,password});if(error)throw error;close()}else if(mode==="reset"){let redirect=new globalThis.URL("/home/",location.href);redirect.searchParams.set("auth","reset-password");let {error}=await client.auth.resetPasswordForEmail(email,{redirectTo:redirect.href});if(error)throw error;msg("Se a conta existir, receberá um link para alterar a palavra-passe.")}else if(mode==="update"){if(password.length<10||password!==confirm)throw Error(password.length<10?"A palavra-passe deve ter pelo menos 10 caracteres.":"As palavras-passe não coincidem.");let {error}=await client.auth.updateUser({password});if(error)throw error;setMode("login");msg("A palavra-passe foi alterada.")}}catch(err){msg(err.message||"Ocorreu um erro.",true)}finally{btn.disabled=false}};
$("auth-signout").onclick=async()=>{let {error}=await client.auth.signOut();if(error)msg(error.message,true);else{setUser(null);setMode("login");close()}};
window.PredyktorAuth={
getSession:async()=>{const {data,error}=await client.auth.getSession();if(error)throw error;return data.session||null},
getProfile:async()=>profileData,
signOutAll:async()=>{try{await fetch("/gate",{method:"DELETE"})}catch{}try{let {error}=await client.auth.signOut();if(error)await client.auth.signOut({scope:"local"})}catch{try{await client.auth.signOut({scope:"local"})}catch{}}setUser(null)},
signOutLocal:async()=>{try{await client.auth.signOut({scope:"local"})}catch{}setUser(null);setMode("login")},
locked:false,
show:(m)=>{show();if(m)setMode(m)},
setProfile:(p)=>{profileData=p;window.dispatchEvent(new CustomEvent("predyktor:profile",{detail:{profile:p}}))},
requestPasswordReset:async()=>{
 const email=user?.email;
 if(!email)throw Error(user?"Esta conta não tem e-mail, por isso também não tem palavra-passe. Inicia sessão através do Telegram.":"Inicie sessão para alterar a palavra-passe.");
 const redirect=new globalThis.URL("/home/",location.href);
 redirect.searchParams.set("auth","reset-password");
 const {error}=await client.auth.resetPasswordForEmail(email,{redirectTo:redirect.href});
 if(error)throw error;
 return true;
}
};
async function profile(session){let n=++seq;try{let r=await fetch(PROFILE+"/me",{headers:{authorization:"Bearer "+session.access_token,accept:"application/json"},cache:"no-store"});if(!r.ok)throw Error();let d=await r.json();if(n!==seq||!user||user.id!==session.user.id)return;profileData=d?.profile||null;window.dispatchEvent(new CustomEvent("predyktor:profile",{detail:{profile:profileData,settings:d?.settings||null}}));let roles={admin:"Administrador",premium:"Premium",user:"Free"};$("auth-account-role").textContent="Nível de acesso: "+(roles[d?.profile?.role]||"nieznany")}catch{if(n===seq)$("auth-account-role").textContent="Nível de acesso: indisponível"}}
client.auth.onAuthStateChange((event,session)=>{if(event==="PASSWORD_RECOVERY"){setUser(session?.user||null);if(session)profile(session);show();setMode("update");return}/* 22.12.2026: odświeżenie tokenu i powrót do karty (ten sam użytkownik) nie przeładowują platformy */const id=session?.user?.id||null;if(id&&user&&user.id===id&&event!=="USER_UPDATED"){user=session.user;return}setUser(session?.user||null);if(session)profile(session)});
(async()=>{const here=new globalThis.URL(location.href),hash=new URLSearchParams(location.hash.replace(/^#/,""))
const isRecovery=here.searchParams.get("auth")==="reset-password"||here.searchParams.get("type")==="recovery"||hash.get("type")==="recovery"
const linkError=here.searchParams.get("error_description")||hash.get("error_description")
const tokenHash=here.searchParams.get("token_hash")
// Powrót z logowania przez Google, Discord, X lub Telegram: błąd wraca na ekran logowania, sukces na stronę, z której ktoś przyszedł.
let oauthBack=false,after="";try{oauthBack=sessionStorage.getItem("owltips-oauth")==="1";sessionStorage.removeItem("owltips-oauth");if(oauthBack){after=sessionStorage.getItem("owltips-after-login")||"";sessionStorage.removeItem("owltips-after-login")}}catch{}
if(oauthBack&&(linkError||here.searchParams.has("error"))&&!isRecovery){location.replace("/login/?oauth=error");return}
// Cross-device recovery: an email template that links here with token_hash works in any browser (PKCE links only work in the browser that requested them).
if(tokenHash&&here.searchParams.get("type")==="recovery"){const {error}=await client.auth.verifyOtp({token_hash:tokenHash,type:"recovery"})
if(error){history.replaceState(null,"",location.pathname);show();setMode("reset");msg("O link para alterar a palavra-passe expirou ou já foi usado. Envie um novo link.",true);return}}
const {data}=await client.auth.getSession()
setUser(data.session?.user||null)
if(oauthBack&&!data.session&&!isRecovery){location.replace("/login/?oauth=error");return}
if(oauthBack&&data.session&&/^\/(news\/[a-z0-9-]+\/?)?(#[\w-]*)?$/.test(after)&&after!=="/"){location.replace(after);return}
if(data.session)profile(data.session)
if(isRecovery||linkError){show()
if(data.session&&isRecovery&&!linkError){setMode("update")
msg("Defina uma nova palavra-passe para a sua conta.")}else{setMode("reset")
msg(linkError?"O link para alterar a palavra-passe é inválido ou expirou. Envie um novo link.":"Não foi possível abrir o link da palavra-passe. Abra-o no mesmo navegador em que o pediu ou envie um novo link.",true)}}
if(isRecovery||linkError||tokenHash)history.replaceState(null,"",location.pathname)})().catch(err=>{console.error("Auth initialization failed",err)})

})();