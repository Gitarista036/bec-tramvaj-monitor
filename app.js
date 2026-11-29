const statusEl=document.getElementById("status");
const directionsEl=document.getElementById("directions");
const updatedEl=document.getElementById("updated");
const refreshButton=document.getElementById("refresh");
let busy=false;
function render(directions){
  directionsEl.replaceChildren();
  for(let i=0;i<2;i++){
    const direction=directions[i];
    const article=document.createElement("article");article.className="direction";
    const heading=document.createElement("h2");heading.textContent=direction?direction.destination.toLocaleUpperCase("de"):(i===0?"PRVI SMER":"DRUGI SMER");
    const times=document.createElement("div");times.className="times";
    for(let j=0;j<2;j++){
      const item=direction?.departures?.[j];
      const card=document.createElement("div");card.className="departure";
      const number=document.createElement("div");number.className="number";number.textContent=item?(item.countdown===0?"SAD":item.countdown):"—";
      const unit=document.createElement("div");unit.className="unit";unit.textContent=item?(item.countdown===0?"MIN":"MIN"):"MIN";
      card.append(number,unit);times.append(card);
    }
    article.append(heading,times);directionsEl.append(article);
  }
}
async function load(){
  if(busy)return;busy=true;refreshButton.disabled=true;
  try{
    const response=await fetch("/api/monitor",{cache:"no-store"});
    if(!response.ok)throw new Error("Server odgovara greškom ("+response.status+")");
    const data=await response.json();if(data.error)throw new Error(data.error);
    const directions=data.directions||[];render(directions);
    statusEl.textContent=directions.length?"POLASCI LINIJE O · OBA SMERA":"TRENUTNO NEMA PODATAKA O POLASCIMA";
    updatedEl.textContent="AŽURIRANO "+new Date().toLocaleTimeString("sr-RS",{hour:"2-digit",minute:"2-digit",second:"2-digit"});
  }catch(error){statusEl.textContent="GREŠKA: "+error.message;updatedEl.textContent="PROVERI INTERNET";}
  finally{busy=false;refreshButton.disabled=false;}
}
refreshButton.addEventListener("click",load);load();setInterval(load,20000);
if("serviceWorker" in navigator)window.addEventListener("load",()=>navigator.serviceWorker.register("/sw.js").catch(()=>{}));