export default async function handler(req,res){
  res.setHeader("Cache-Control","no-store, max-age=0, must-revalidate");
  if(req.method!=="GET"){res.status(405).json({error:"Method not allowed"});return;}
  try{
    // One API request for all required platforms, respecting Wiener Linien fair-use limits.
    const stopIds=[3445,337,7416,306,336,2013,2046,2500];
    const params=new URLSearchParams();
    for(const id of stopIds)params.append("stopId",String(id));
    params.set("aArea","1");
    const response=await fetch("https://www.wienerlinien.at/ogd_realtime/monitor?"+params.toString(),{
      headers:{Accept:"application/json","Content-Type":"application/json"}
    });
    if(!response.ok)throw new Error("Wiener Linien API HTTP "+response.status);
    const payload=await response.json();
    const byLine={O:new Map(),"18":new Map(),"71":new Map()};
    for(const monitor of (payload?.data?.monitors||payload?.monitors||[])){
      for(const line of (monitor.lines||[])){
        const lineName=String(line.name||"").trim();
        if(!Object.prototype.hasOwnProperty.call(byLine,lineName))continue;
        const destination=String(line.towards||"Nepoznat smer").trim();
        const key=destination.toLocaleLowerCase("de");
        if(!byLine[lineName].has(key))byLine[lineName].set(key,{destination,departures:[]});
        for(const entry of (line.departures?.departure||[])){
          const countdown=Number(entry.departureTime?.countdown);
          if(Number.isFinite(countdown)&&countdown>=0)byLine[lineName].get(key).departures.push({countdown});
        }
      }
    }
    const format=map=>[...map.values()].map(group=>{
      group.departures.sort((a,b)=>a.countdown-b.countdown);
      return {destination:group.destination,departures:group.departures.slice(0,2)};
    }).filter(group=>group.departures.length).sort((a,b)=>a.destination.localeCompare(b.destination,"de"));
    const lines={O:{directions:format(byLine.O)},"18":{directions:format(byLine["18"])},"71":{directions:format(byLine["71"])}};
    if(!lines.O.directions.length)throw new Error("Nema dostupnih polazaka linije O za izabrana stajališta.");
    res.status(200).json({lines,source:"Wiener Linien"});
  }catch(error){res.status(502).json({error:"Nije moguće preuzeti podatke: "+error.message});}
}
