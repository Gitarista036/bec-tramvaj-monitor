export default async function handler(req,res){
  res.setHeader("Cache-Control","no-store, max-age=0");
  if(req.method!=="GET"){res.status(405).json({error:"Method not allowed"});return;}
  try{
    const url="https://www.wienerlinien.at/ogd_realtime/monitor?stopId=3445&activateTrafficInfo=stoerunglang";
    const upstream=await fetch(url,{headers:{Accept:"application/json"}});
    if(!upstream.ok)throw new Error("Wiener Linien API HTTP "+upstream.status);
    const payload=await upstream.json();
    const monitors=payload?.data?.monitors||[];
    const found=[];
    for(const monitor of monitors){
      for(const line of (monitor.lines||[])){
        const destination=String(line.towards||"");
        if(String(line.name||"").trim().toUpperCase()!=="O")continue;
        if(!destination.toLocaleLowerCase("de").includes("bruno"))continue;
        const departures=line.departures?.departure||[];
        for(const entry of departures){
          const countdown=Number(entry.departureTime?.countdown);
          if(Number.isFinite(countdown)&&countdown>=0)found.push({countdown,destination});
        }
      }
    }
    found.sort((a,b)=>a.countdown-b.countdown);
    const unique=[];
    for(const item of found){if(!unique.some(x=>x.countdown===item.countdown))unique.push(item);if(unique.length===2)break;}
    res.status(200).json({departures:unique,source:"Wiener Linien"});
  }catch(error){res.status(502).json({error:"Nije moguće preuzeti podatke: "+error.message});}
}