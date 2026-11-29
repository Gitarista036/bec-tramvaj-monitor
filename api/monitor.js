export default async function handler(req,res){
  res.setHeader("Cache-Control","no-store, max-age=0");
  if(req.method!=="GET"){res.status(405).json({error:"Method not allowed"});return;}
  try{
    const url="https://www.wienerlinien.at/ogd_realtime/monitor?stopId=3445&activateTrafficInfo=stoerunglang";
    const upstream=await fetch(url,{headers:{Accept:"application/json"}});
    if(!upstream.ok)throw new Error("Wiener Linien API HTTP "+upstream.status);
    const payload=await upstream.json();
    const monitors=payload?.data?.monitors||[];
    const groups=new Map();
    for(const monitor of monitors){
      for(const line of (monitor.lines||[])){
        if(String(line.name||"").trim().toUpperCase()!=="O")continue;
        const destination=String(line.towards||"Nepoznat smer").trim();
        const key=destination.toLocaleLowerCase("de");
        if(!groups.has(key))groups.set(key,{destination,departures:[]});
        for(const entry of (line.departures?.departure||[])){
          const countdown=Number(entry.departureTime?.countdown);
          if(Number.isFinite(countdown)&&countdown>=0)groups.get(key).departures.push({countdown});
        }
      }
    }
    const directions=[...groups.values()].map(group=>{
      group.departures.sort((a,b)=>a.countdown-b.countdown);
      const unique=[];
      for(const item of group.departures){if(!unique.some(x=>x.countdown===item.countdown))unique.push(item);if(unique.length===2)break;}
      return {destination:group.destination,departures:unique};
    }).filter(group=>group.departures.length).sort((a,b)=>a.destination.localeCompare(b.destination,"de"));
    res.status(200).json({directions,source:"Wiener Linien"});
  }catch(error){res.status(502).json({error:"Nije moguće preuzeti podatke: "+error.message});}
}