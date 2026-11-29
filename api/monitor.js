export default async function handler(req,res){
  res.setHeader("Cache-Control","no-store, max-age=0, must-revalidate");
  if(req.method!=="GET"){res.status(405).json({error:"Method not allowed"});return;}
  const readStop=async stopId=>{
    const url="https://www.wienerlinien.at/ogd_realtime/monitor?stopId="+encodeURIComponent(stopId)+"&activateTrafficInfo=stoerunglang";
    const response=await fetch(url,{headers:{Accept:"application/json","Content-Type":"application/json"}});
    if(!response.ok)throw new Error("Wiener Linien API HTTP "+response.status+" for stop "+stopId);
    const payload=await response.json();
    const groups=new Map();
    for(const monitor of (payload?.data?.monitors||payload?.monitors||[])){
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
    return [...groups.values()].map(group=>{
      group.departures.sort((a,b)=>a.countdown-b.countdown);
      return {destination:group.destination,departures:group.departures.slice(0,2)};
    }).filter(group=>group.departures.length);
  };
  try{
    // Keep the already-working platform query and add the reverse Kölblgasse platform.
    const results=await Promise.allSettled([readStop(3445),readStop(337)]);
    const directions=[];
    for(const result of results){
      if(result.status!=="fulfilled")continue;
      for(const group of result.value){
        const key=group.destination.toLocaleLowerCase("de");
        const existing=directions.find(item=>item.destination.toLocaleLowerCase("de")===key);
        if(!existing)directions.push(group);
        else{
          existing.departures=[...existing.departures,...group.departures].sort((a,b)=>a.countdown-b.countdown).slice(0,2);
        }
      }
    }
    directions.sort((a,b)=>a.destination.localeCompare(b.destination,"de"));
    if(!directions.length)throw new Error("Nema dostupnih polazaka linije O za izabrana stajališta.");
    res.status(200).json({directions,departures:directions[0].departures,source:"Wiener Linien"});
  }catch(error){res.status(502).json({error:"Nije moguće preuzeti podatke: "+error.message});}
}