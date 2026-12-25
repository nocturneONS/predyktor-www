"use strict";
(()=>{const SUPABASE_URL="https://aruivojpzsotaenoppti.supabase.co",KEY="sb_publishable_Zhx_fahmjbsnlyHbQsCcrg_9BMeEDpq",PROFILE="https://predyktor-user-api.psz3ola4.workers.dev";
const $=id=>document.getElementById(id),client=window.supabase?.createClient?.(SUPABASE_URL,KEY,{auth:{persistSession:true,autoRefreshToken:true,detectSessionInUrl:true,flowType:"pkce"}});
const dialog=$("auth-dialog"),open=$("auth-open-button"),form=$("auth-form");if(!client||!dialog||!open||!form){console.error("Supabase Auth initialization failed");return}
let mode="login",user=null,profileData=null,seq=0;const NICK=/^[A-Za-z0-9]{3,24}$/;
const msg=(s,error=false)=>{$("auth-message").textContent=s;$("auth-message").style.color=error?"#ff9aa9":"#d2f51d"};
function setMode(m){mode=m;$("auth-form-panel").hidden=false;$("auth-account-panel").hidden=true;$("auth-title").textContent=m==="signup"?"Konto erstellen":m==="reset"?"Passwort zurücksetzen":m==="update"?"Neues Passwort festlegen":"Anmelden";$("auth-description").textContent=m==="signup"?"Nickname: 3–24 Zeichen, nur Buchstaben A–Z und Ziffern. Er ist im Chat und in der Rangliste sichtbar und kann später nicht geändert werden.":m==="reset"?"Wir senden dir einen Link zum Ändern des Passworts.":"Melde dich bei deinem Konto an.";$("display-name-field").hidden=m!=="signup";{const rf=$("ref-field");if(rf){rf.hidden=m!=="signup";if(m==="signup"&&!$("auth-ref").value){try{const s=JSON.parse(localStorage.getItem("owltips-ref")||"null");if(s?.code)$("auth-ref").value=s.code}catch{}}}}$("password-field").hidden=m==="reset";$("confirm-field").hidden=m!=="update";$("auth-password").required=m!=="reset";$("auth-confirm").required=m==="update";$("auth-submit").textContent=m==="signup"?"Konto erstellen":m==="reset"?"Link senden":m==="update"?"Neues Passwort speichern":"Anmelden";document.querySelector(".auth-links").hidden=m==="update";msg("")}
function show(){dialog.hidden=false;if(user){$("auth-form-panel").hidden=true;$("auth-account-panel").hidden=false;$("auth-account-email").textContent=user.email||""}else setMode("login")}
function close(){if(window.PredyktorAuth?.locked)return;dialog.hidden=true}
function setUser(u){user=u;$("account-label").textContent=u?"Mein Konto":"Konto";if(!u)seq++;window.dispatchEvent(new CustomEvent("predyktor:auth",{detail:{user:u}}))}
open.onclick=show;dialog.querySelectorAll("[data-close]").forEach(b=>b.onclick=close);document.querySelectorAll("[data-mode]").forEach(b=>b.onclick=()=>setMode(b.dataset.mode));document.addEventListener("keydown",e=>{if(e.key==="Escape")close()});
form.onsubmit=async e=>{e.preventDefault();let email=$("auth-email").value.trim().toLowerCase(),password=$("auth-password").value,confirm=$("auth-confirm").value,displayName=$("auth-display-name").value.trim(),btn=$("auth-submit");btn.disabled=true;msg("");try{if(mode==="signup"){if(password.length<10)throw Error("Das Passwort muss mindestens 10 Zeichen haben.");if(!NICK.test(displayName))throw Error("Nickname: 3–24 Zeichen, nur Buchstaben A–Z und Ziffern (ohne Umlaute, Leerzeichen und Symbole).");{let a=await fetch(PROFILE+"/nickname-available?name="+encodeURIComponent(displayName),{cache:"no-store"}).then(r=>r.json()).catch(()=>null);if(a&&a.available===false)throw Error("Dieser Nickname ist bereits vergeben. Wähle einen anderen.")}{const rc=($("auth-ref")?.value||"").trim();if(rc&&!NICK.test(rc))throw Error("Der Empfehlungscode ist der Nickname der werbenden Person: 3–24 Buchstaben A–Z oder Ziffern.");if(rc&&rc.toLowerCase()===displayName.toLowerCase())throw Error("Du kannst dich nicht selbst werben.");try{if(rc)localStorage.setItem("owltips-ref",JSON.stringify({code:rc,at:Date.now()}));}catch{}}let {data,error}=await client.auth.signUp({email,password,options:{data:{full_name:displayName},emailRedirectTo:new globalThis.URL("/home/",location.href).href}});if(error)throw error;msg(data.session?"Konto erstellt.":"Wir haben einen Bestätigungslink an deine E-Mail-Adresse gesendet.");form.reset()}else if(mode==="login"){let {error}=await client.auth.signInWithPassword({email,password});if(error)throw error;close()}else if(mode==="reset"){let redirect=new globalThis.URL("/home/",location.href);redirect.searchParams.set("auth","reset-password");let {error}=await client.auth.resetPasswordForEmail(email,{redirectTo:redirect.href});if(error)throw error;msg("Falls das Konto existiert, erhältst du einen Link zum Ändern des Passworts.")}else if(mode==="update"){if(password.length<10||password!==confirm)throw Error(password.length<10?"Das Passwort muss mindestens 10 Zeichen haben.":"Die Passwörter stimmen nicht überein.");let {error}=await client.auth.updateUser({password});if(error)throw error;setMode("login");msg("Das Passwort wurde geändert.")}}catch(err){msg(err.message||"Ein Fehler ist aufgetreten.",true)}finally{btn.disabled=false}};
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
 if(!email)throw Error(user?"Dieses Konto hat keine E-Mail-Adresse und daher auch kein Passwort. Du meldest dich über Telegram an.":"Melde dich an, um das Passwort zu ändern.");
 const redirect=new globalThis.URL("/home/",location.href);
 redirect.searchParams.set("auth","reset-password");
 const {error}=await client.auth.resetPasswordForEmail(email,{redirectTo:redirect.href});
 if(error)throw error;
 return true;
}
};
async function profile(session){let n=++seq;try{let r=await fetch(PROFILE+"/me",{headers:{authorization:"Bearer "+session.access_token,accept:"application/json"},cache:"no-store"});if(!r.ok)throw Error();let d=await r.json();if(n!==seq||!user||user.id!==session.user.id)return;profileData=d?.profile||null;window.dispatchEvent(new CustomEvent("predyktor:profile",{detail:{profile:profileData,settings:d?.settings||null}}));let roles={admin:"Administrator",premium:"Premium",user:"Free"};$("auth-account-role").textContent="Zugriffsebene: "+(roles[d?.profile?.role]||"nieznany")}catch{if(n===seq)$("auth-account-role").textContent="Zugriffsebene: nicht verfügbar"}}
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
if(error){history.replaceState(null,"",location.pathname);show();setMode("reset");msg("Der Passwort-Link ist abgelaufen oder wurde bereits verwendet. Sende einen neuen Link.",true);return}}
const {data}=await client.auth.getSession()
setUser(data.session?.user||null)
if(oauthBack&&!data.session&&!isRecovery){location.replace("/login/?oauth=error");return}
if(oauthBack&&data.session&&/^\/(news\/[a-z0-9-]+\/?)?(#[\w-]*)?$/.test(after)&&after!=="/"){location.replace(after);return}
if(data.session)profile(data.session)
if(isRecovery||linkError){show()
if(data.session&&isRecovery&&!linkError){setMode("update")
msg("Lege ein neues Passwort für dein Konto fest.")}else{setMode("reset")
msg(linkError?"Der Passwort-Link ist ungültig oder abgelaufen. Sende einen neuen Link.":"Der Passwort-Link konnte nicht geöffnet werden. Öffne ihn im selben Browser, in dem du ihn angefordert hast, oder sende einen neuen Link.",true)}}
if(isRecovery||linkError||tokenHash)history.replaceState(null,"",location.pathname)})().catch(err=>{console.error("Auth initialization failed",err)})

})();