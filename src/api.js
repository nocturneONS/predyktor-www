"use strict";
(()=>{const BASE="https://predyktor-public-api.psz3ola4.workers.dev/snapshot/odds";
async function get(url){const c=new AbortController(),t=setTimeout(()=>c.abort(),15000);try{const r=await fetch(url,{cache:"default",signal:c.signal,headers:{accept:"application/json"}});if(!r.ok)throw Error("HTTP "+r.status);return await r.json()}finally{clearTimeout(t)}}
async function file(name,fallback){try{return await get("data/"+name+"?v="+Date.now())}catch{return fallback}}
async function load(){const [catalogue,quotes,predictions,stats]=await Promise.all([get(BASE+"/catalogue").catch(e=>({error:e.message,events:[]})),get(BASE).catch(e=>({error:e.message,events:[]})),file("predictions.json",{predictions:[]}),file("stats.json",null)]);return{catalogue,quotes,predictions:Array.isArray(predictions.predictions)?predictions.predictions:[],stats}}
window.PredyktorAPI={load};})();