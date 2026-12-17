import {demoReply} from "./bestie-demo.js";
const CACHE="atu-offline-pack-v1";
const PACK=["/offline/index.html","/offline/offline.css","/offline/offline.js","/offline/bestie-demo.js","/offline/icon-192.png","/offline/icon-512.png","/offline/manifest.webmanifest"];
const KEY="atu-offline-learning-v1";
const $=id=>document.getElementById(id);
const translations={
 eyebrow:"အင်တာနက်မလို သင်တန်းများ",hero:"ဘယ်နေရာမှာမဆို ဆက်လက်သင်ယူပါ။",intro:"သင်ခန်းစာကို တစ်ကြိမ် ဒေါင်းလုဒ်လုပ်ပြီး အင်တာနက်မရှိချိန်မှာ ဆက်လေ့လာပါ။",download:"သင်ခန်းစာ ဒေါင်းလုဒ်လုပ်မယ်",install:"အက်ပ် ထည့်သွင်းမယ်",
 course:"အခြေခံ ဒစ်ဂျစ်တယ်ဈေးကွက်မြှင့်တင်ရေး",duration:"နမူနာသင်ခန်းစာ · ၁၀ မိနစ်",lesson:"ကိုယ်ပိုင်ဟင်းပွဲကို ဓာတ်ပုံရိုက်မယ်",lessonIntro:"ရိုးရှင်းတဲ့ ဓာတ်ပုံနဲ့ သင့်အစားအစာရဲ့ ထူးခြားချက်ကို ဖောက်သည်တွေကို ပြပါ။",progress:"သင်ခန်းစာ တိုးတက်မှု",steps:"ဒီအဆင့် ၃ ခု စမ်းကြည့်ပါ",
 step1:"ဟင်းပွဲကို ပြတင်းပေါက်နားမှာထားပါ။ Flash မသုံးဘဲ နူးညံ့တဲ့ သဘာဝအလင်းကို အသုံးပြုပါ။",step2:"အပေါ်မှတစ်ပုံ၊ ဘေးမှတစ်ပုံ ရိုက်ပါ။ ဘယ်ထောင့်က အသားအရည် ပိုပေါ်လဲ ကြည့်ပါ။",step3:"ဟင်းပွဲအကြောင်း၊ ထူးခြားချက်နဲ့ မှာယူပုံကို စာတိုလေး ရေးပါ။",complete:"သင်ခန်းစာ ပြီးဆုံးပြီ",
 practice:"လက်တွေ့လေ့ကျင့်မှု",quiz:"အသိပညာ စမ်းသပ်မေးခွန်း",question:"သဘာဝကျတဲ့ အစားအသောက်ဓာတ်ပုံရဖို့ ဘယ်အလင်းရောင်က ကောင်းလဲ။",a:"ကင်မရာ Flash",b:"ပြတင်းပေါက်မှ နူးညံ့တဲ့ အလင်း",c:"မှောင်တဲ့ အခန်း",check:"အဖြေ စစ်မယ်",
 notes:"လေ့ကျင့်မှု မှတ်စု",notesIntro:"စာသား ဒါမှမဟုတ် နောက်လုပ်မယ့် အဆင့်ကို ရေးပါ။ ဒီစက်မှာပဲ သိမ်းမယ်။",save:"မှတ်စု သိမ်းမယ်",offlineBestie:"BESTIE · အင်တာနက်မလို နမူနာ",bestieHeading:"အားပေးစကားလေး လိုလား။",bestieNotice:"Bestie က ဒီစက်ထဲက နမူနာအဖြေတွေကိုပဲ သုံးပါတယ်။ စာတွေ အပြင်ပို့မှာ မဟုတ်ပါဘူး။ Live AI မဟုတ်ပါ။",messageLabel:"Bestie ကို စာပို့မယ်",send:"ပို့မယ်",clearChat:"စကားဝိုင်း ရှင်းမယ်",
 privacy:"သင်ခန်းစာ တိုးတက်မှုနဲ့ မှတ်စုတွေကို ဒီဘရောက်ဇာမှာပဲ သိမ်းထားပါတယ်။ အကောင့်ထဲ မသိမ်းပါ။ မျှသုံးစက်မှာ ကိုယ်ရေးကိုယ်တာ အချက်အလက် မထည့်ပါနဲ့။ Community နဲ့ Live AI အတွက် အင်တာနက်လိုပါတယ်။",reset:"မှတ်စုနဲ့ တိုးတက်မှု ရှင်းမယ်",back:"Atu Hlan သို့ ပြန်မယ် ↗"
};
const source=Object.fromEntries([...document.querySelectorAll("[data-i]")].map(e=>[e.dataset.i,e.textContent]));
let state={complete:false,quiz:false,notes:""};
try {const saved=JSON.parse(localStorage.getItem(KEY)||"null");if(saved&&typeof saved==="object")state={complete:saved.complete===true,quiz:saved.quiz===true,notes:typeof saved.notes==="string"?saved.notes.slice(0,3000):""};}catch{}
let my=false;
try {my=localStorage.getItem("atu-language")==="my";}catch{}
function t(en,mm){return my?mm:en;}
function write(){try{localStorage.setItem(KEY,JSON.stringify(state));return true;}catch{return false;}}
let downloaded=false, quizFeedback="", notesFeedback="";
function render(){
 document.documentElement.lang=my?"my":"en";
 document.querySelectorAll("[data-i]").forEach(e=>{e.textContent=my?(translations[e.dataset.i]||source[e.dataset.i]):source[e.dataset.i]});
 $("language").textContent=my?"English":"မြန်မာ";
 $("connection").textContent=navigator.onLine?t("Online","အွန်လိုင်း"):t("Offline","အော့ဖ်လိုင်း");
 $("connection").classList.toggle("offline",!navigator.onLine);
 const progress=(Number(state.complete)+Number(state.quiz))*50;
 $("progress").value=progress;$("progress-value").textContent=progress+"%";
 $("complete").disabled=state.complete;$("complete").textContent=state.complete?t("✓ Lesson completed","✓ သင်ခန်းစာ ပြီးပါပြီ"):t("Mark lesson complete","သင်ခန်းစာ ပြီးဆုံးပြီ");
 $("message").placeholder=t("Tell me anything, bestie…","ရင်ဖွင့်ပါ Bestie ရေ…");
 $("download").disabled=downloaded||!navigator.onLine;
 $("download-status").textContent=downloaded?t("✓ Learning pack saved on this device. Ready offline.","✓ ဒီစက်မှာ သိမ်းထားပြီး အင်တာနက်မလိုဘဲ သုံးနိုင်ပါပြီ။"):navigator.onLine?t("Download once before going offline.","အင်တာနက်ရှိချိန် တစ်ကြိမ် ဒေါင်းလုဒ်လုပ်ပါ။"):t("Reconnect to download the pack.","ဒေါင်းလုဒ်လုပ်ရန် အင်တာနက် ပြန်ချိတ်ပါ။");
}
async function verifyPack(){
 try{if(!("caches" in window)||!await caches.has(CACHE))return false;const cache=await caches.open(CACHE);return (await Promise.all(PACK.map(path=>cache.match(path)))).every(Boolean);}catch{return false;}
}
async function refresh(){downloaded=await verifyPack();render();}
$("language").onclick=()=>{my=!my;try{localStorage.setItem("atu-language",my?"my":"en");}catch{}render();};
$("notes").value=state.notes;
$("complete").onclick=()=>{state.complete=true;const ok=write();render();if(!ok)$("notes-status").textContent="Progress is available only during this visit; storage is unavailable.";};
$("quiz-form").onsubmit=e=>{e.preventDefault();const answer=new FormData(e.currentTarget).get("answer");if(answer==="window"){state.quiz=true;const ok=write();render();quizFeedback=ok?t("Correct! Soft window light makes textures visible.","မှန်ပါတယ်။ နူးညံ့တဲ့ အလင်းရောင်က အသားအရည်ကို ပေါ်လွင်စေတယ်။"):"Correct! Storage unavailable.";}else quizFeedback=t("Try again: avoid harsh shadows and flash.","ထပ်စမ်းပါ။ ကြမ်းတမ်းတဲ့ အရိပ်နဲ့ Flash ကို ရှောင်ပါ။");$("quiz-result").textContent=quizFeedback;};
$("save-notes").onclick=()=>{state.notes=$("notes").value;notesFeedback=write()?t("Saved on this device.","ဒီစက်မှာ သိမ်းပြီးပါပြီ။"):t("Storage unavailable; notes are not saved.","မှတ်စုကို မသိမ်းနိုင်ပါ။");$("notes-status").textContent=notesFeedback;};
$("reset").onclick=()=>{if(!confirm(t("Clear learning progress and notes from this browser?","ဒီစက်မှ သင်ခန်းစာ တိုးတက်မှုနဲ့ မှတ်စုတွေ ရှင်းမလား။")))return;try{localStorage.removeItem(KEY);}catch{}state={complete:false,quiz:false,notes:""};$("notes").value="";$("quiz-result").textContent="";$("notes-status").textContent="";render();};
let messages=[];
function addMessage(role,text){const p=document.createElement("p");p.className=role;p.textContent=text;$("chat").append(p);$("chat").scrollTop=$("chat").scrollHeight;messages=[...messages,{role,content:text}].slice(-20);}
$("chat-form").onsubmit=e=>{e.preventDefault();const text=$("message").value.trim();if(!text)return;addMessage("user",text);addMessage("assistant",demoReply(messages));$("message").value="";};
$("clear-chat").onclick=()=>{messages=[];$("chat").replaceChildren();};
$("download").onclick=async()=>{
 if(!("serviceWorker" in navigator)){ $("download-status").textContent="Offline downloads require a supported browser and HTTPS (or localhost).";return;}
 $("download").disabled=true;$("download-status").textContent=t("Downloading…","ဒေါင်းလုဒ်လုပ်နေပါတယ်…");
 try{
   await navigator.serviceWorker.register("/atu-offline-sw.js",{scope:"/",updateViaCache:"none"});
   const ready=await Promise.race([navigator.serviceWorker.ready,new Promise((_,reject)=>setTimeout(()=>reject(new Error("timeout")),20000))]);
   downloaded=await verifyPack();
   if(!downloaded&&ready.active){
     await new Promise((resolve,reject)=>{
       const channel=new MessageChannel(),timer=setTimeout(()=>{channel.port1.close();reject(new Error("timeout"));},20000);
       channel.port1.onmessage=event=>{clearTimeout(timer);channel.port1.close();if(event.data?.ok)resolve();else reject(new Error("download failed"));};
       ready.active.postMessage("download-public-pack",[channel.port2]);
     });
     downloaded=await verifyPack();
   }
   if(!downloaded)throw new Error("Pack incomplete");
   render();
 }catch{$("download").disabled=!navigator.onLine;$("download-status").textContent=t("Download failed. Reconnect and try again.","ဒေါင်းလုဒ် မအောင်မြင်ပါ။ ပြန်ချိတ်ပြီး ထပ်စမ်းပါ။");}
};
let installPrompt;
window.addEventListener("beforeinstallprompt",e=>{e.preventDefault();installPrompt=e;$("install").hidden=false;});
$("install").onclick=async()=>{if(installPrompt){await installPrompt.prompt();installPrompt=null;$("install").hidden=true;}};
window.addEventListener("appinstalled",()=>{$("install").hidden=true;});
window.addEventListener("online",()=>void refresh());window.addEventListener("offline",()=>void refresh());
render();void refresh();
