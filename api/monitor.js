export default async function handler(req,res){
  res.setHeader("Cache-Control","no-store, max-age=0, must-revalidate");
  if(req.method!=="GET"){res.status(405).json({error:"Method not allowed"});return;}
  const readLine=async({stopId,stopIds,diva,lineName})=>{
    const params=new URLSearchParams({activateTrafficInfo:"stoerunglang"});
    if(stopIds?.length)for(const id of stopIds)params.append("stopId",String(id));
    else if(stopId)params.set("stopId",String(stopId));
    if(diva)params.set("diva",String(diva));
    if(stopIds?.length||stopId)params.set("aArea","1");
    const response=await fetch("https://www.wienerlinien.at/ogd_realtime/monitor?"+params.toString(),{headers:{Accept:"application/json","Content-Type":"application/json"}});
    if(!response.ok)throw new Error("Wiener Linien API HTTP "+response.status+" for "+(stopId||diva));
    const payload=await response.json();
    const groups=new Map();
    for(const monitor of (payload?.data?.monitors||payload?.monitors||[])){
      for(const line of (monitor.lines||[])){
        if(String(line.name||"").trim().toUpperCase()!==lineName)continue;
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
  const merge=(groups)=>{
    const merged=[];
    for(const group of groups){
      const key=group.destination.toLocaleLowerCase("de");
      const existing=merged.find(item=>item.destination.toLocaleLowerCase("de")===key);
      if(!existing)merged.push(group);
      else existing.departures=[...existing.departures,...group.departures].sort((a,b)=>a.countdown-b.countdown).slice(0,2);
    }
    return merged.sort((a,b)=>a.destination.localeCompare(b.destination,"de"));
  };
  try{
    const [oResults,line18Result,line71Result]=await Promise.all([
      Promise.allSettled([readLine({stopId:3445,lineName:"O"}),readLine({stopId:337,lineName:"O"})]),
      Promise.allSettled([readLine({stopId:7416,lineName:"18"})]),
      Promise.allSettled([readLine({stopIds:[306,336,2013,2046,2500],lineName:"71"})])
    ]);
    const oDirections=merge(oResults.filter(r=>r.status==="fulfilled").flatMap(r=>r.value));
    if(!oDirections.length)throw new Error("Nema dostupnih polazaka linije O za izabrana stajališta.");
    const line18Directions=merge(line18Result.filter(r=>r.status==="fulfilled").flatMap(r=>r.value));
    const line71Directions=merge(line71Result.filter(r=>r.status==="fulfilled").flatMap(r=>r.value));
    res.status(200).json({lines:{
      O:{directions:oDirections},
      "18":{directions:line18Directions},
      "71":{directions:line71Directions}
    },line18Error:line18Result[0].status==="rejected"?String(line18Result[0].reason?.message||line18Result[0].reason):null,line71Error:line71Result[0].status==="rejected"?String(line71Result[0].reason?.message||line71Result[0].reason):null,source:"Wiener Linien"});
  }catch(error){res.status(502).json({error:"Nije moguće preuzeti podatke: "+error.message});}
}