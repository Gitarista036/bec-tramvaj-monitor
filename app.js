const refreshButton=document.getElementById("refresh");
let busy=false;
function render(containerId,directions){
  const directionsEl=document.getElementById(containerId);
  directionsEl.replaceChildren();
  for(let i=0;i<2;i++){
    const direction=directions[i];
    const article=document.createElement("article");article.className="direction";
    const heading=document.createElement("h2");heading.textContent=direction?direction.destination.toLocaleUpperCase("de"):(i===0?"PRVI SMER":"DRUGI SMER");
    const times=document.createElement("div");times.className="times";
    for(let j=0;j<2;j++){
      const item=direction?.departures?.[j];
      const card=document.createElement("div");card.className="departure";
      const number=document.createElement("div");
      number.className="number";
      const unit=document.createElement("div");unit.className="unit";unit.textContent="MIN";
      if(item&&item.countdown===0){
        number.classList.add("arrival-signal");
        number.setAttribute("role","img");
        number.setAttribute("aria-label","Tramvaj stiže");
        const first=document.createElement("span");first.className="signal-square signal-square-one";
        const second=document.createElement("span");second.className="signal-square signal-square-two";
        number.append(first,second);
        unit.textContent="";
      }else{
        number.textContent=item?item.countdown:"—";
      }
      card.append(number,unit);times.append(card);
    }
    article.append(heading,times);directionsEl.append(article);
  }
}
async function load(){
  if(busy)return;busy=true;refreshButton.disabled=true;
  const status=document.getElementById("updated");
  try{
    const response=await fetch("/api/monitor?refresh="+Date.now(),{cache:"no-store"});
    if(!response.ok){
      let detail="HTTP "+response.status;
      try{const body=await response.json();if(body.error)detail+=" · "+body.error;}catch{}
      throw new Error(detail);
    }
    const data=await response.json();if(data.error)throw new Error(data.error);
    const o=data.lines?.O?.directions||[];
    const line18=data.lines?.["18"]?.directions||[];
    const line71=data.lines?.["71"]?.directions||[];
    render("directions-o",o);
    render("directions-18",line18);
    render("directions-71",line71);
    const empty=[];
    if(!o.length)empty.push("O");
    if(!line18.length)empty.push("18"+(data.line18Error?" ("+data.line18Error+")":""));
    if(!line71.length)empty.push("71"+(data.line71Error?" ("+data.line71Error+")":""));
    status.textContent=empty.length?"NEMA PODATAKA: "+empty.join(", "):"AŽURIRANO "+new Date().toLocaleTimeString("sr-RS",{hour:"2-digit",minute:"2-digit",second:"2-digit"});
  }catch(error){status.textContent="GREŠKA: "+String(error.message||error).slice(0,120);}
  finally{busy=false;refreshButton.disabled=false;}
}
refreshButton.addEventListener("click",load);load();setInterval(load,20000);
if("serviceWorker" in navigator)window.addEventListener("load",()=>navigator.serviceWorker.register("/sw.js",{updateViaCache:"none"}).then(registration=>registration.update()).catch(()=>{}));

const rotateButton=document.getElementById("rotate-screen");
rotateButton.addEventListener("click",()=>{
  const horizontal=document.body.classList.toggle("landscape-mode");
  rotateButton.textContent=horizontal?"VRATI USPRAVNO":"OKRENI VODORAVNO";
  rotateButton.setAttribute("aria-pressed",String(horizontal));
});
