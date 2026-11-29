const statusEl=document.getElementById("status");
const departuresEl=document.getElementById("departures");
const updatedEl=document.getElementById("updated");
const refreshButton=document.getElementById("refresh");
let busy=false;
function render(items){
  departuresEl.innerHTML="";
  for(let i=0;i<2;i++){
    const item=items[i];
    const card=document.createElement("div");
    card.className="departure";
    const number=document.createElement("div");
    number.className="number";
    number.textContent=item ? (item.countdown===0 ? "JETZ" : item.countdown) : "—";
    const unit=document.createElement("div");
    unit.className="unit";
    unit.textContent=item ? (item.countdown===0 ? "SADA" : "MIN") : "MIN";
    card.append(number,unit);
    departuresEl.append(card);
  }
}
async function load(){
  if(busy)return; busy=true; refreshButton.disabled=true;
  try{
    const response=await fetch("/api/monitor",{cache:"no-store"});
    if(!response.ok)throw new Error("Server odgovara greškom ("+response.status+")");
    const data=await response.json();
    if(data.error)throw new Error(data.error);
    const items=data.departures||[];
    render(items);
    statusEl.textContent=items.length ? "SLEDEĆI POLASCI · LINIJA O" : "TRENUTNO NEMA PODATAKA O POLASCIMA";
    updatedEl.textContent="AŽURIRANO "+new Date().toLocaleTimeString("sr-RS",{hour:"2-digit",minute:"2-digit",second:"2-digit"});
  }catch(error){
    statusEl.textContent="GREŠKA: "+error.message;
    updatedEl.textContent="PROVERI INTERNET";
  }finally{busy=false;refreshButton.disabled=false;}
}
refreshButton.addEventListener("click",load);
load();
setInterval(load,20000);
if("serviceWorker" in navigator){window.addEventListener("load",()=>navigator.serviceWorker.register("/sw.js").catch(()=>{}));}