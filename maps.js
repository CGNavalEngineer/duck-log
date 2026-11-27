/* maps.js: Leaflet pieces. Satellite is Esri World Imagery, with USGS National Map imagery as the fallback for any tile Esri fails to serve. */
(function(){
'use strict';
const TILES='https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}';
const USGS='https://basemap.nationalmap.gov/arcgis/rest/services/USGSImageryOnly/MapServer/tile/{z}/{y}/{x}';
const CRED='Esri, Maxar, Earthstar Geographics';
const R=Math.PI/180,YD=0.9144,M_LAT=111320;
const have=()=>typeof L!=='undefined';
function tiles(){
  const t=L.tileLayer(TILES,{maxNativeZoom:19,maxZoom:20,attribution:CRED});
  /* if an Esri tile fails, retry it once from USGS. USGS stops at zoom 16, so closer tiles have no fallback. */
  t.on('tileerror',e=>{const el=e.tile,c=e.coords;if(!el||el.dataset.fb||c.z>16)return;el.dataset.fb='1';
    el.src=L.Util.template(USGS,{z:c.z,x:c.x,y:c.y})});
  return t;
}
const MAPS={overview:null,pick:null,sat:null};
function kill(k){if(MAPS[k]){try{MAPS[k].remove()}catch(e){}MAPS[k]=null}}

/* where the SVG decoy map sits in the world: ref is the lat/lon of SVG point (180,220). 3 SVG units = 1 yd, north is up. */
function refFor(lat,lon,pt){const p=pt||{x:180,y:238};return {lat:lat+((p.y-220)/3*YD)/M_LAT,lon:lon-((p.x-180)/3*YD)/(M_LAT*Math.cos(lat*R))}}
function svgToLatLon(ref,x,y){return {lat:ref.lat-((y-220)/3*YD)/M_LAT,lon:ref.lon+((x-180)/3*YD)/(M_LAT*Math.cos(ref.lat*R))}}

window.MAPS={
  have,refFor,svgToLatLon,
  center(){const m=MAPS.pick;if(!m)return null;const c=m.getCenter();return {lat:c.lat,lon:c.lng}},

  /* crosshair picker used for the home area and for placing a spot */
  mountPick(el,lat,lon,zoom){
    kill('pick');if(!have()||!el)return;
    const m=MAPS.pick=L.map(el,{zoomControl:true,attributionControl:true}).setView([lat,lon],zoom||15);
    tiles().addTo(m);
    m.attributionControl.setPrefix('');
    return m;
  },
  goTo(lat,lon,zoom){if(MAPS.pick)MAPS.pick.setView([lat,lon],zoom||16)},

  /* overview of saved spots, pins colored by the day's score */
  mountOverview(el,spots,scoreOf,onPick,home){
    kill('overview');if(!have()||!el)return;
    const pts=spots.filter(s=>s.lat!=null&&s.lon!=null);
    const m=MAPS.overview=L.map(el,{zoomControl:true,attributionControl:true});
    m.attributionControl.setPrefix('');tiles().addTo(m);
    const grp=[];
    pts.forEach(s=>{
      const sc=scoreOf(s),col=sc==null?'#7a6a52':sc>=70?'#6b7430':sc>=40?'#c98f1a':'#b8501d';
      const ic=L.divIcon({className:'pin',html:'<span style="background:'+col+'">'+(sc==null?'?':sc)+'</span><i>'+String(s.name).replace(/[<>&"]/g,'')+'</i>',iconSize:[0,0]});
      L.marker([s.lat,s.lon],{icon:ic,keyboard:false}).addTo(m).on('click',()=>onPick(s.id));
      grp.push([s.lat,s.lon]);
    });
    if(grp.length>1)m.fitBounds(grp,{padding:[40,40],maxZoom:16});
    else if(grp.length===1)m.setView(grp[0],15);
    else if(home)m.setView([home.lat,home.lon],14);
    else m.setView([43.55,-70.33],11);
    return m;
  },

  /* satellite behind the SVG decoy map */
  mountSat(el,ref){
    kill('sat');if(!have()||!el||!ref)return false;
    const W=el.clientWidth;if(!W)return false;
    const mpp=(120*YD)/W,zoom=Math.log2(156543.03392*Math.cos(ref.lat*R)/mpp);
    const m=MAPS.sat=L.map(el,{zoomControl:false,attributionControl:false,dragging:false,touchZoom:false,scrollWheelZoom:false,doubleClickZoom:false,boxZoom:false,keyboard:false,zoomSnap:0,zoomAnimation:false,fadeAnimation:false,inertia:false});
    tiles().addTo(m);m.setView([ref.lat,ref.lon],zoom,{animate:false});
    return true;
  },
  killSat(){kill('sat')},killMaps(){kill('overview');kill('pick')},killAll(){kill('overview');kill('pick');kill('sat')},

  gps(ok,bad){
    if(!navigator.geolocation){bad('This browser has no location access.');return}
    navigator.geolocation.getCurrentPosition(p=>ok(p.coords.latitude,p.coords.longitude),e=>bad(e&&e.code===1?'Location is blocked for this site. Allow it in your browser settings.':'Could not get a location fix.'),{enableHighAccuracy:true,timeout:15000,maximumAge:10000});
  }
};
})();
