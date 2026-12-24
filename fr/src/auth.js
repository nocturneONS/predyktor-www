"use strict";
(()=>{const SUPABASE_URL="https://aruivojpzsotaenoppti.supabase.co",KEY="sb_publishable_Zhx_fahmjbsnlyHbQsCcrg_9BMeEDpq",PROFILE="https://predyktor-user-api.psz3ola4.workers.dev";
const $=id=>document.getElementById(id),client=window.supabase?.createClient?.(SUPABASE_URL,KEY,{auth:{persistSession:true,autoRefreshToken:true,detectSessionInUrl:true,flowType:"pkce"}});
const dialog=$("auth-dialog"),open=$("auth-open-button"),form=$("auth-form");if(!client||!dialog||!open||!form){console.error("Supabase Auth initialization failed");return}
let mode="login",user=null,profileData=null,seq=0;const NICK=/^[A-Za-z0-9]{3,24}$/;
const msg=(s,error=false)=>{$("auth-message").textContent=s;$("auth-message").style.color=error?"#ff9aa9":"#d2f51d"};
function setMode(m){mode=m;$("auth-form-panel").hidden=false;$("auth-account-panel").hidden=true;$("auth-title").textContent=m==="signup"?"Créer un compte":m==="reset"?"Réinitialisation du mot de passe":m==="update"?"Définir un nouveau mot de passe":"Se connecter";$("auth-description").textContent=m==="signup"?"Pseudo : 3–24 caractères, uniquement des lettres A–Z et des chiffres. Il sera visible dans le chat et le classement et ne pourra plus être changé.":m==="reset"?"Nous vous enverrons un lien pour changer le mot de passe.":"Connectez-vous à votre compte.";$("display-name-field").hidden=m!=="signup";{const rf=$("ref-field");if(rf){rf.hidden=m!=="signup";if(m==="signup"&&!$("auth-ref").value){try{const s=JSON.parse(localStorage.getItem("owltips-ref")||"null");if(s?.code)$("auth-ref").value=s.code}catch{}}}}$("password-field").hidden=m==="reset";$("confirm-field").hidden=m!=="update";$("auth-password").required=m!=="reset";$("auth-confirm").required=m==="update";$("auth-submit").textContent=m==="signup"?"Créer un compte":m==="reset"?"Envoyer le lien":m==="update"?"Enregistrer le nouveau mot de passe":"Se connecter";document.querySelector(".auth-links").hidden=m==="update";msg("")}
function show(){dialog.hidden=false;if(user){$("auth-form-panel").hidden=true;$("auth-account-panel").hidden=false;$("auth-account-email").textContent=user.email||""}else setMode("login")}
function close(){if(window.PredyktorAuth?.locked)return;dialog.hidden=true}
function setUser(u){user=u;$("account-label").textContent=u?"Mon compte":"Compte";if(!u)seq++;window.dispatchEvent(new CustomEvent("predyktor:auth",{detail:{user:u}}))}
open.onclick=show;dialog.querySelectorAll("[data-close]").forEach(b=>b.onclick=close);document.querySelectorAll("[data-mode]").forEach(b=>b.onclick=()=>setMode(b.dataset.mode));document.addEventListener("keydown",e=>{if(e.key==="Escape")close()});
form.onsubmit=async e=>{e.preventDefault();let email=$("auth-email").value.trim().toLowerCase(),password=$("auth-password").value,confirm=$("auth-confirm").value,displayName=$("auth-display-name").value.trim(),btn=$("auth-submit");btn.disabled=true;msg("");try{if(mode==="signup"){if(password.length<10)throw Error("Le mot de passe doit contenir au moins 10 caractères.");if(!NICK.test(displayName))throw Error("Pseudo : 3–24 caractères, uniquement des lettres A–Z et des chiffres (sans accents, espaces ni symboles).");{let a=await fetch(PROFILE+"/nickname-available?name="+encodeURIComponent(displayName),{cache:"no-store"}).then(r=>r.json()).catch(()=>null);if(a&&a.available===false)throw Error("Ce pseudo est déjà pris. Choisissez-en un autre.")}{const rc=($("auth-ref")?.value||"").trim();if(rc&&!NICK.test(rc))throw Error("Le code de parrainage est le pseudo du parrain : 3–24 lettres A–Z ou chiffres.");if(rc&&rc.toLowerCase()===displayName.toLowerCase())throw Error("Vous ne pouvez pas vous parrainer vous-même.");try{if(rc)localStorage.setItem("owltips-ref",JSON.stringify({code:rc,at:Date.now()}));}catch{}}let {data,error}=await client.auth.signUp({email,password,options:{data:{full_name:displayName},emailRedirectTo:new globalThis.URL("/home/",location.href).href}});if(error)throw error;msg(data.session?"Compte créé.":"Nous avons envoyé un lien de vérification à votre adresse e-mail.");form.reset()}else if(mode==="login"){let {error}=await client.auth.signInWithPassword({email,password});if(error)throw error;close()}else if(mode==="reset"){let redirect=new globalThis.URL("/home/",location.href);redirect.searchParams.set("auth","reset-password");let {error}=await client.auth.resetPasswordForEmail(email,{redirectTo:redirect.href});if(error)throw error;msg("Si le compte existe, vous recevrez un lien pour changer le mot de passe.")}else if(mode==="update"){if(password.length<10||password!==confirm)throw Error(password.length<10?"Le mot de passe doit contenir au moins 10 caractères.":"Les mots de passe ne sont pas identiques.");let {error}=await client.auth.updateUser({password});if(error)throw error;setMode("login");msg("Le mot de passe a été changé.")}}catch(err){msg(err.message||"Une erreur s'est produite.",true)}finally{btn.disabled=false}};
$("auth-signout").onclick=async()=>{let {error}=await client.auth.signOut();if(error)msg(error.message,true);else{setUser(null);setMode("login");close()}};
window.PredyktorAuth={
getSession:async()=>{const {data,error}=await client.auth.getSession();if(error)throw error;return data.session||null},
getProfile:async()=>profileData,
signOutAll:async()=>{try{let {error}=await client.auth.signOut();if(error)await client.auth.signOut({scope:"local"})}catch{try{await client.auth.signOut({scope:"local"})}catch{}}setUser(null)},
signOutLocal:async()=>{try{await client.auth.signOut({scope:"local"})}catch{}setUser(null);setMode("login")},
locked:false,
show:(m)=>{show();if(m)setMode(m)},
setProfile:(p)=>{profileData=p;window.dispatchEvent(new CustomEvent("predyktor:profile",{detail:{profile:p}}))},
requestPasswordReset:async()=>{
 const email=user?.email;
 if(!email)throw Error(user?"Ce compte n'a pas d'adresse e-mail, donc pas de mot de passe non plus. Vous vous connectez avec Telegram.":"Connectez-vous pour changer le mot de passe.");
 const redirect=new globalThis.URL("/home/",location.href);
 redirect.searchParams.set("auth","reset-password");
 const {error}=await client.auth.resetPasswordForEmail(email,{redirectTo:redirect.href});
 if(error)throw error;
 return true;
}
};
async function profile(session){let n=++seq;try{let r=await fetch(PROFILE+"/me",{headers:{authorization:"Bearer "+session.access_token,accept:"application/json"},cache:"no-store"});if(!r.ok)throw Error();let d=await r.json();if(n!==seq||!user||user.id!==session.user.id)return;profileData=d?.profile||null;window.dispatchEvent(new CustomEvent("predyktor:profile",{detail:{profile:profileData,settings:d?.settings||null}}));let roles={admin:"Administrateur",premium:"Premium",user:"Free"};$("auth-account-role").textContent="Niveau d'accès : "+(roles[d?.profile?.role]||"nieznany")}catch{if(n===seq)$("auth-account-role").textContent="Niveau d'accès : indisponible"}}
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
if(error){history.replaceState(null,"",location.pathname);show();setMode("reset");msg("Le lien de changement de mot de passe a expiré ou a déjà été utilisé. Envoyez un nouveau lien.",true);return}}
const {data}=await client.auth.getSession()
setUser(data.session?.user||null)
if(oauthBack&&!data.session&&!isRecovery){location.replace("/login/?oauth=error");return}
if(oauthBack&&data.session&&/^\/(news\/[a-z0-9-]+\/?)?(#[\w-]*)?$/.test(after)&&after!=="/"){location.replace(after);return}
if(data.session)profile(data.session)
if(isRecovery||linkError){show()
if(data.session&&isRecovery&&!linkError){setMode("update")
msg("Définissez un nouveau mot de passe pour votre compte.")}else{setMode("reset")
msg(linkError?"Le lien de changement de mot de passe est incorrect ou a expiré. Envoyez un nouveau lien.":"Impossible d'ouvrir le lien de changement de mot de passe. Ouvrez-le dans le navigateur où vous l'avez demandé ou envoyez un nouveau lien.",true)}}
if(isRecovery||linkError||tokenHash)history.replaceState(null,"",location.pathname)})().catch(err=>{console.error("Auth initialization failed",err)})

})();