/* live.js: home area, NOAA tide predictions, Open-Meteo weather.
   Everything here is best effort. When a fetch fails the app falls back to sample values and says so. */
(function(){
'use strict';
const R=Math.PI/180;
const lsGet=k=>{try{return JSON.parse(localStorage.getItem(k))}catch(e){return null}};
const lsSet=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}};
const km=(a,b,c,d)=>{const x=(c-a)*R,y=(d-b)*R*Math.cos((a+c)/2*R);return Math.hypot(x,y)*6371};
const r2=n=>Math.round(n*100)/100;              // ~1 km: all that ever leaves the phone
const ymdGMT=ms=>new Date(ms).toISOString().slice(0,10).replace(/-/g,'');

const LIVE=window.LIVE={
  home:lsGet('tdl.home.v1'),          // {lat,lon,state,station:{id,name,lat,lon,state},name}
  events:[],                          // tide high/low predictions [{t,v,type}]
  wx:null,                            // {t:[ms],temp,wdir,wmph,press,cloud,code, daily:{day:{hi,lo}}}
  status:{tide:'idle',wx:'idle',at:null},
  onUpdate:null,
  state(){return this.home&&this.home.state||''},
  hasTide(){return this.events.length>1},
  hasWx(){return !!(this.wx&&this.wx.t.length)},
  setHome(h){this.home=h;lsSet('tdl.home.v1',h)},
  clearHome(){this.home=null;this.events=[];this.wx=null;try{localStorage.removeItem('tdl.home.v1')}catch(e){}},

  /* ---- tide ---- */
  async stations(){
    let list=lsGet('tdl.stations.v1');
    if(list&&list.length)return list;
    const r=await fetch('https://api.tidesandcurrents.noaa.gov/mdapi/prod/webapi/stations.json?type=tidepredictions&units=english');
    if(!r.ok)throw new Error('stations '+r.status);
    const j=await r.json();
    list=(j.stations||[]).map(s=>({id:s.id,name:s.name,lat:+s.lat,lon:+s.lng,state:s.state||''})).filter(s=>isFinite(s.lat)&&isFinite(s.lon));
    lsSet('tdl.stations.v1',list);
    return list;
  },
  async nearestStation(lat,lon){
    const list=await this.stations();let best=null,bd=1e9;
    for(const s of list){const d=km(lat,lon,s.lat,s.lon);if(d<bd){bd=d;best=s}}
    return best?{...best,km:Math.round(bd)}:null;
  },
  async fetchTide(){
    const h=this.home;if(!h||!h.station){this.status.tide='nohome';return}
    this.status.tide='loading';
    const now=Date.now(),b=ymdGMT(now-3*864e5),e=ymdGMT(now+10*864e5);
    const url='https://api.tidesandcurrents.noaa.gov/api/prod/datagetter?product=predictions&application=tidewater_duck_log&begin_date='+b+'&end_date='+e+'&datum=MLLW&station='+h.station.id+'&time_zone=gmt&units=english&interval=hilo&format=json';
    try{
      const r=await fetch(url);if(!r.ok)throw new Error('tide '+r.status);
      const j=await r.json();if(!j.predictions)throw new Error((j.error&&j.error.message)||'no predictions');
      this.events=j.predictions.map(p=>({t:Date.parse(p.t.replace(' ','T')+':00Z'),v:+p.v,type:p.type})).filter(p=>isFinite(p.t)&&isFinite(p.v)).sort((a,b)=>a.t-b.t);
      lsSet('tdl.tide.v1',{sid:h.station.id,at:now,events:this.events});
      this.status.tide='ok';
    }catch(err){
      const c=lsGet('tdl.tide.v1');
      if(c&&c.sid===h.station.id){this.events=c.events;this.status.tide='cached'}else this.status.tide='err';
      this.status.tideErr=String(err.message||err);
    }
  },
  /* cosine interpolation between the surrounding high and low */
  tideAt(ms){
    const ev=this.events;if(ev.length<2||ms<ev[0].t||ms>ev[ev.length-1].t)return null;
    let lo=0,hi=ev.length-1;while(hi-lo>1){const m=(lo+hi)>>1;if(ev[m].t<=ms)lo=m;else hi=m}
    const a=ev[lo],b=ev[hi],f=(ms-a.t)/(b.t-a.t);
    return a.v+(b.v-a.v)*(1-Math.cos(Math.PI*f))/2;
  },

  /* ---- weather ---- */
  async fetchWx(){
    const h=this.home;if(!h){this.status.wx='nohome';return}
    this.status.wx='loading';
    const url='https://api.open-meteo.com/v1/forecast?latitude='+r2(h.lat)+'&longitude='+r2(h.lon)
      +'&hourly=temperature_2m,wind_speed_10m,wind_direction_10m,surface_pressure,cloud_cover,weather_code'
      +'&daily=temperature_2m_max,temperature_2m_min&temperature_unit=fahrenheit&wind_speed_unit=mph'
      +'&past_days=14&forecast_days=9&timezone=America%2FNew_York';
    try{
      const r=await fetch(url);if(!r.ok)throw new Error('weather '+r.status);
      const j=await r.json(),H=j.hourly,D=j.daily;if(!H||!D)throw new Error('bad weather reply');
      const daily={};D.time.forEach((s,i)=>{daily[s]={hi:Math.round(D.temperature_2m_max[i]),lo:Math.round(D.temperature_2m_min[i])}});
      this.wx={t:H.time.map(s=>nyToEpoch(s)),temp:H.temperature_2m,wdir:H.wind_direction_10m,wmph:H.wind_speed_10m,press:H.surface_pressure,cloud:H.cloud_cover,code:H.weather_code,daily};
      lsSet('tdl.wx.v1',{key:r2(h.lat)+','+r2(h.lon),at:Date.now(),wx:this.wx});
      this.status.wx='ok';
    }catch(err){
      const c=lsGet('tdl.wx.v1');
      if(c&&c.key===r2(h.lat)+','+r2(h.lon)){this.wx=c.wx;this.status.wx='cached'}else this.status.wx='err';
      this.status.wxErr=String(err.message||err);
    }
  },
  wxAt(ms){
    const w=this.wx;if(!w||ms<w.t[0]||ms>w.t[w.t.length-1]+36e5)return null;
    let i=Math.round((ms-w.t[0])/36e5);i=Math.max(0,Math.min(w.t.length-1,i));
    const code=w.code[i],cloud=w.cloud[i];
    let sky='Clear';
    if(code===45||code===48)sky='Fog';
    else if((code>=71&&code<=77)||code===85||code===86)sky='Snow';
    else if((code>=51&&code<=67)||(code>=80&&code<=82)||code>=95)sky='Rain';
    else if(cloud>=70)sky='Overcast';
    return {temp:Math.round(w.temp[i]),wdir:w.wdir[i],wmph:Math.round(w.wmph[i]),press:Math.round(w.press[i]*0.02953*100)/100,sky};
  },
  dayTemps(day){const w=this.wx;return w&&w.daily[day]||null},

  async refresh(){
    if(!this.home)return;
    await Promise.all([this.fetchTide(),this.fetchWx()]);
    this.status.at=Date.now();
    if(this.onUpdate)this.onUpdate();
  },
  async chooseArea(lat,lon,name){
    const st=await this.nearestStation(lat,lon);   // may throw offline
    this.setHome({lat,lon,state:st?st.state:'',station:st,name:name||''});
    this.events=[];this.wx=null;
    await this.refresh();
  }
};

/* cached data is usable immediately, before the network answers */
(function warm(){
  const h=LIVE.home;if(!h)return;
  const t=lsGet('tdl.tide.v1');if(t&&h.station&&t.sid===h.station.id)LIVE.events=t.events||[];
  const w=lsGet('tdl.wx.v1');if(w&&w.key===r2(h.lat)+','+r2(h.lon))LIVE.wx=w.wx;
})();
})();
