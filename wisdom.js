/* wisdom.js: the Maine tidewater duck research (compiled Nov 2026 from 30 sources) turned into
   morning tips, spot hints, a field guide and a tester feedback form.
   Nothing in this file sends data anywhere. The feedback text is handed to the phone's own share
   sheet or mail app, and it never includes spots, hunts or locations. */
(function(){
'use strict';
const D8=['N','NE','E','SE','S','SW','W','NW'];
const LONG={N:'north',NE:'northeast',E:'east',SE:'southeast',S:'south',SW:'southwest',W:'west',NW:'northwest'};
const ang=(a,b)=>Math.abs(((a-b+540)%360)-180);
const dn=d=>D8[Math.round((((d%360)+360)%360)/45)%8];
const ln=d=>LONG[dn(d)];
const H=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

const W=window.WISDOM={};

/* ---- weather pattern: post-front, pre-front, bluebird. Needs live hourly pressure. ---- */
W.front=function(fc){
  if(!fc.liveWx)return null;
  const now=LIVE.wxAt(fc.start),ago=LIVE.wxAt(fc.start-864e5);
  if(!now||!ago||!now.press||!ago.press)return null;
  const dp=Math.round((now.press-ago.press)*100)/100,d=fc.wdir;
  if(dp>=0.06&&ang(d,337.5)<=45)return {kind:'post',dp};
  if(dp<=-0.08&&ang(d,180)<=45)return {kind:'pre',dp};
  if(fc.sky==='Clear'&&fc.mph<7&&Math.abs(dp)<0.03)return {kind:'bluebird',dp};
  return {kind:'none',dp};
};

/* ---- tide range for the day vs the station's usual range ---- */
function tideRange(day){
  const ev=LIVE.events;if(!ev||ev.length<4)return null;
  const t0=nyToEpoch(day+'T00:00'),t1=t0+864e5,d=ev.filter(e=>e.t>=t0&&e.t<t1);
  if(d.length<2)return null;
  const hi=Math.max(...d.filter(e=>e.type==='H').map(e=>e.v)),lo=Math.min(...d.filter(e=>e.type==='L').map(e=>e.v));
  if(!isFinite(hi)||!isFinite(lo))return null;
  let s=0,n=0;for(let i=1;i<ev.length;i++){if(ev[i].type!==ev[i-1].type){s+=Math.abs(ev[i].v-ev[i-1].v);n++}}
  return n?{range:hi-lo,usual:s/n}:null;
}
function nextTurn(ms){
  const ev=LIVE.events||[];const e=ev.find(x=>x.t>ms&&x.t<=ms+3*36e5);
  return e?{t:e.t,type:e.type}:null;
}

/* Maine coastal zone, 2026-27 (MDIFW). Month-day strings so it reads at a glance. */
const ME_OPEN=[['2026-10-03','2026-10-10'],['2026-11-05','2027-01-05']];
W.inMaineSeason=day=>ME_OPEN.some(([a,b])=>day>=a&&day<=b);

/* ---- tips for one morning, most important first ---- */
W.morningTips=function(fc){
  const tips=[],dir=ln(fc.wdir),m=fc.mph,fr=W.front(fc),me=isME();
  const add=(pri,t,b)=>tips.push({pri,t,b});

  if(me&&!fc.sunday&&fc.day>='2026-09-01'&&fc.day<='2027-02-28'&&!W.inMaineSeason(fc.day))
    add(0,'Duck season is closed','This date is outside the 2026–27 Maine coastal zone duck season (Oct 3–10 and Nov 5 to Jan 5). Check the MDIFW rules for your zone.');

  if(m>=25)add(0,'Too rough for open water',`${m} mph from the ${dir}. Past the mid 20s ducks head for shelter, and so should a canoe or small boat. If you go, stay in a protected cove or the lee of an island, and wear the life jacket.`);
  else if(m>=20)add(1,'Stiff wind: hunt the lee',`${m} mph from the ${dir}. Pick protected water or the lee of an island, not an exposed point. Wear the life jacket and remember 1-10-1: one minute of cold shock, ten of useful movement, an hour before you black out.`);

  if(fr&&fr.kind==='post')add(1,'Morning after a front',`Pressure is up ${fr.dp.toFixed(2)} in. since yesterday and the wind has swung ${dir}. This is the classic good day: new birds tend to show 12 to 24 hours after a front passes. Be set up early.`);
  if(fr&&fr.kind==='pre')add(3,'Front on the way',`Falling pressure on a ${dir} wind. Birds flying into a headwind are less likely to move. Circle the morning after it passes, when the wind swings north or northwest.`);
  if(fr&&fr.kind==='bluebird')add(3,'Bluebird and calm','Stable high pressure and little wind is the classic slow day. Birds raft where they please. Sit still, watch where they fly, and log it for next time.');

  const turn=nextTurn(fc.start),turnTxt=turn?` It turns to ${turn.type==='H'?'falling':'rising'} around ${fmtT(turn.t)}.`:'';
  const T={
    Ebb:['Falling tide at shooting light','The tide most coastal hunters want. Birds funnel off the flooded grass into the channels. Sit at creek bends, junctions and drains that hold water at dead low, and tighten the spread as the water drops.'],
    Flood:['Rising tide at shooting light','Birds spread back into the flooding marsh. Work back-water ponds and the heads of drains, and leave room in the spread for the water to spread out. The last two hours of the rise are the best of it.'],
    High:['Slack high water at the start','Slack is the slowest stretch. Black ducks push up into the creeks and thick cover, and upper creeks are reachable now. Plan your way out before the fall.'],
    Low:['Slack low water at the start','Black ducks sit and feed on the flats, and eiders feed best around low. Work flat edges and ledges near open water, and expect things to pick up once the flood starts.']
  }[fc.stage];
  if(T)add(2,T[0],T[1]+turnTxt);

  const tr=fc.liveTide?tideRange(fc.day):null;
  if(tr&&tr.range>tr.usual*1.15)add(2.5,'Big tide today',`${tr.range.toFixed(1)} ft between high and low, against a usual ${tr.usual.toFixed(1)} ft here. Current runs hard, islands shrink and creeks go dry fast. Set the anchor line at twice the high-tide depth.`);

  if(m<5)add(2,'Hardly any wind','Under about 5 mph birds will land anywhere on the downwind side and the decoys sit dead. Concealment and a hidden face matter more than the setup today.');
  else{
    const face=(fc.wdir+180)%360,sp=sunPos(fc.start+20*60000,LAT,LON),sun=sp.az;
    if(ang(face,sun)<=50){
      const a=(fc.wdir+90)%360,b=(fc.wdir+270)%360,cross=ang(a,sun)>ang(b,sun)?a:b;
      add(2,'Wind or sun: pick one',`Facing ${ln(face)} puts the ${dir} wind at your back, but the rising sun is in the ${ln(sun)} and would be in your eyes. Shiny faces flare black ducks more than anything. A crosswind blind facing ${ln(cross)} keeps the sun off you and gives passing shots. Set the decoys off the upwind side.`);
    }else{
      const rel=((sun-face+540)%360)-180,side=Math.abs(rel)>=135?'behind you':rel<0?'off your left shoulder':'off your right shoulder';
      add(2,'How to set up',`Face roughly ${ln(face)} so the ${dir} wind is at your back or quartering and birds finish over the decoys facing you. The sun comes up ${side}, which is right.`);
    }
  }

  if(m>=15&&ang(fc.wdir,67.5)<=45)add(2.5,'Water higher than the chart',`A strong onshore ${dir} wind stacks water into the marsh, so the tide runs higher than predicted. Expect more swell on exposed ledges.`);
  if(m>=15&&ang(fc.wdir,292.5)<=45)add(2.5,'Water lower than the chart',`A strong offshore ${dir} wind holds water out. The marsh drains faster on the fall, so watch you don't get stranded, and anything that drifts goes out to sea.`);

  const cold=Math.min(fc.temp==null?99:fc.temp,...(fc.lows||[99]));
  if(cold<=20)add(3,'Hard cold',`Lows near ${cold}°F. When the shallows ice, ducks crowd onto open, current-swept water, and tidal salt marsh freezes last. Below about 20°F there is often an afternoon feeding flight too, and goldeneye hunting is at its best.`);

  const md=fc.day.slice(5);
  if(me&&W.inMaineSeason(fc.day)&&(md>='11-20'||md<='01-05')&&m<18)add(4,'Sea duck time','Late November into December is traditional prime time for eiders, scoters and long-tailed ducks on the Maine coast. Limit: 4 sea ducks a day, no more than 2 eiders and only 1 hen eider.');

  return tips.sort((a,b)=>a.pri-b.pri).slice(0,4);
};

W.tipsCard=function(fc){
  const tips=W.morningTips(fc);
  return `<section class="card tips"><h2 class="tag">Reading the morning</h2>
${tips.map(t=>`<div class="tip"><b>${H(t.t)}</b><p>${H(t.b)}</p></div>`).join('')}
<div class="two" style="margin-top:14px"><button class="btn small ghost" data-act="guide">Field guide</button><button class="btn small ghost" data-act="feedback">Send feedback</button></div></section>`;
};

/* ---- per spot: habitat and decoy hints ---- */
W.HABITATS=[['marsh','Marsh creek'],['pond','Tidal pond'],['open','Open water or ledge']];
W.tideDefault=(hab,stage)=>(hab==='open'?{Low:85,Flood:80,Ebb:60,High:45}:{Ebb:90,Flood:75,High:40,Low:45})[stage]||50;
W.spotHint=function(spot,fc){
  const hab=spot.habitat||'marsh';
  if(hab==='open')return 'Open water: longlines of a dozen or so big, mostly drake decoys. One line set tight beats a huge spread for a small crew. Be out before light, but set only after you see where birds want to go.';
  if(hab==='pond')return 'Tidal pond: three to six decoys is plenty. '+(fc.stage==='Flood'?'On the rise, leave room for the water to spread.':'On the fall, tighten up around the water that will be left.');
  return 'Marsh creek: black ducks want few decoys, three to seven, and little calling. Keep the set pure, out of the main current, '+(fc.stage==='Ebb'?'and tighten it as the water drops.':'and leave room as the water comes up.');
};

/* ---- field guide ---- */
const sec=(title,body,open)=>`<details class="fg"${open?' open':''}><summary>${title}</summary><div class="fgb">${body}</div></details>`;
W.guideHTML=function(){
  return `<section class="card"><h2 class="tag">Field guide</h2>
<p style="margin:2px 0 6px">What guides and writers agree on for hunting ducks on tidal water, mostly from the Maine coast. Compiled in November 2026 from 30 sources, including Ducks Unlimited, Maine IF&amp;W and Field &amp; Stream. Where they disagree, it says so.</p>
${sec('New to tidewater? Start here',`<ol class="fgl">
<li><b>Know the hours and the days.</b> Half an hour before sunrise to sunset. No Sunday hunting in Maine. The Today tab shows the legal times.</li>
<li><b>Check the tide every trip.</b> Islands disappear, creeks go dry and people get stranded on the fall. The falling tide is the one most hunters want.</li>
<li><b>Wind at your back or across you.</b> Ducks land into the wind, so they come in facing you.</li>
<li><b>Sun behind you or to the side.</b> A shiny face flares ducks more than anything. Wear a mask or paint and sit still.</li>
<li><b>Fewer decoys than you think.</b> Black ducks like three to seven and little or no calling.</li>
<li><b>The best day is the morning after a cold front,</b> on a north or northwest wind. Calm bluebird days are slow, so use them to watch where birds go.</li>
<li><b>Wear the life jacket.</b> Cold water: one minute to get your breath, ten minutes of useful movement, about an hour before you black out. Stay with the boat. Never swim for a decoy.</li>
</ol>`,true)}
${sec('Wind',`<p>Textbook: wind at your back or quartering, so birds finish over the decoys facing you. Many prefer a crosswind for passing shots: put the decoys off the upwind corner. With wind in your face, leave a 15 yard hole in front or set the raft 25 to 35 yards out.</p>
<p>Speed: 8 to 15 mph is the guides' ideal for puddle ducks. Ripples make decoys look alive. Under about 10 mph birds land anywhere downwind. Past the mid 20s they go to shelter.</p>
<p>Wind moves water: a strong east or northeast wind runs the tide higher than the chart, and a hard west or northwest wind drains the marsh on the fall.</p>
<p class="fgd">Not everyone ranks wind first. Outdoor Life puts concealment and sun ahead of it unless the wind is steady at 15 mph or more.</p>`)}
${sec('Sun',`<p>Keep the sun behind you or off a shoulder. Before sunrise birds are silhouettes and you are hard to see if you hold still. On the southern Maine coast the sun rises around 96° in early October and swings to about 120° by late November, so a blind facing east or southeast stares into it for the first hour.</p>`)}
${sec('Tide stages',`<dl class="kv fgk">
<dt>Rising</dt><dd>Birds spread into the flooding marsh. Back-water ponds, heads of drains. Leave room in the spread.</dd>
<dt>Last 2 hrs up</dt><dd>Most of the marsh is flooded and reachable. Good for spots that go dry later.</dd>
<dt>High</dt><dd>Black ducks move up the creeks into thick cover. Fewest birds per acre of water.</dd>
<dt>Falling</dt><dd>The favorite. Birds funnel into channels. Creek bends, junctions, drains that hold water at dead low. Tighten up.</dd>
<dt>Low</dt><dd>Black ducks feed on the flats. Eiders feed best. Decoys lying on their sides mean it is time to go.</dd>
<dt>Slack</dt><dd>The slowest time. Move, or eat lunch.</dd></dl>
<p>Maine tides run 9 to 13 feet. On a full or new moon the water can rise over two feet an hour.</p>
<p class="fgd">Sources split on the rising tide: some call it one of the least productive, others like it for tidal ponds and the last two hours.</p>`)}
${sec('Fronts and weather',`<p>Ahead of a front: south wind, falling barometer, often cloud and rain. Behind it: wind swings to north or northwest, pressure rises, skies clear and it cools. Most new birds arrive 12 to 24 hours after it passes. A following north wind matters more than clear skies.</p>
<p>Freeze-up pushes ducks onto open, current-swept water. Tidal salt marsh freezes last and becomes the black ducks' last food. In a mild year birds hold farther north.</p>
<p class="fgd">Rain splits the sources: some say ducks don't mind it, others that heavy rain puts them down and pushes them to sheltered water.</p>`)}
${sec('Decoys',`<p><b>Sea ducks:</b> longlines, about a dozen to 15 per line, drop lines 2 to 3 feet. Big, high-contrast, mostly drakes, since white shows from far off. Keep species separate. One line set tight is often plenty for a small crew. Wait to set until you see where birds want to go. They fly until about 10 or 11.</p>
<p><b>Black ducks:</b> three to seven decoys, pure black duck, in small groups about a third of the way out from the bank, out of the main current. They circle two or three times. Take the first good chance.</p>
<p><b>Goldeneye:</b> about six goldeneye decoys off to the side of a diver spread. Big, deep water near rocky points. Keep shots inside 30 yards.</p>
<p><b>Landing hole:</b> 5 to 15 yards wide, about 20 yards out. Decoys look farther away in the dark, so don't clump them.</p>`)}
${sec('Species',`<dl class="kv fgk">
<dt>Eider</dt><dd>Mussels, dives to 60 ft. Rests in the lee of islands and ledges. Feeds best at low tide. Over 6 lb and very hard to kill.</dd>
<dt>Scoters</dt><dd>Open water over mussel beds. Surf scoters strafe low over the blind.</dd>
<dt>Long-tailed</dt><dd>Deeper channels, skims the water. More common early in a Maine season.</dd>
<dt>Black duck</dt><dd>Warier than a mallard, makes pass after pass. Tidal flats and marsh. Avoids disturbed areas. Numbers down as much as 60 percent.</dd>
<dt>Mallard</dt><dd>Same food as black ducks but uses tidal marsh less. Needs a sustained cold snap to move.</dd>
<dt>Goldeneye</dt><dd>Deep open water, baitfish. Picky about decoys. Best in hard cold.</dd></dl>`)}
${sec('Maine 2026–27, coastal zone',`<dl class="kv fgk">
<dt>Season</dt><dd>Oct 3–10, 2026 and Nov 5, 2026 to Jan 5, 2027</dd>
<dt>Sundays</dt><dd>No hunting</dd>
<dt>Hours</dt><dd>Half an hour before sunrise to sunset</dd>
<dt>Sea ducks</dt><dd>3 per species, 4 total a day</dd>
<dt>Eiders</dt><dd>2 a day, no more than 1 hen</dd>
<dt>Black duck, hen mallard</dt><dd>2 a day, 6 in possession</dd></dl>
<p class="fgd">From the MDIFW 2026–27 summary. Check the official regulations before you rely on these.</p>`)}
${sec('Safety',`<ul class="fgl"><li>Maine law requires a life jacket for each person. The Warden Service says wear it.</li>
<li>1-10-1: one minute of cold shock, ten of useful movement, an hour to unconsciousness. Stay with the boat, keep your clothes on, huddle if there are several of you.</li>
<li>Over 20 feet of boat for offshore sea duck work. Many guides want two boats per party. Decoys, anchors and a dog overload a boat fast.</li>
<li>Weed and barnacles make ledges slick. Seals on the rocks can set a retriever off.</li></ul>`)}
<div class="two" style="margin-top:16px"><button class="btn small ghost" data-nav="today">Back to Today</button><button class="btn small" data-act="feedback">Send feedback</button></div></section>`;
};

/* ---- tester feedback ---- */
W.fb=(function(){try{return JSON.parse(localStorage.getItem('tdl.fb.v1'))||null}catch(e){return null}})()||{role:'',tried:[],good:'',bad:'',use:'',other:''};
W.saveFb=function(){try{localStorage.setItem('tdl.fb.v1',JSON.stringify(W.fb))}catch(e){}};
W.ROLES=['I hunt ducks a lot','Some experience','New to duck hunting'];
W.TRIED=['Today forecast','Morning tips','Plan a spot','Log a hunt','Decoy map','Field guide'];
W.USE=['Yes','Maybe','No'];
const chip=(on,act,v,label)=>`<button type="button" class="chip ${on?'on':''}" data-act="${act}" data-v="${H(v)}" aria-pressed="${on}">${H(label)}</button>`;
W.feedbackHTML=function(){
  const f=W.fb,exp=f.role===W.ROLES[0];
  return `<section class="card"><h2 class="tag">Send feedback</h2>
<p style="margin:2px 0 10px">A few quick questions. Answer what you like and skip the rest. Nothing is sent until you tap a send button, and then only these answers and your phone type. No spots, hunts or locations.</p>
<div class="row"><span class="lab">How much duck hunting have you done?</span><div class="chips">${W.ROLES.map(r=>chip(f.role===r,'fbrole',r,r)).join('')}</div></div>
<div class="row"><span class="lab">What did you try?</span><div class="chips">${W.TRIED.map(r=>chip(f.tried.includes(r),'fbtried',r,r)).join('')}</div></div>
<div class="row"><label for="fb-good">What was useful?</label><textarea id="fb-good" placeholder="Anything that made sense or you would actually use">${H(f.good)}</textarea></div>
<div class="row"><label for="fb-bad">${exp?'Anything wrong, or that you would do differently on the water?':'What was confusing or hard to find?'}</label><textarea id="fb-bad" placeholder="${exp?'Tips you disagree with, scores that look off, missing local knowledge':'Words you did not know, buttons that did not do what you expected'}">${H(f.bad)}</textarea></div>
<div class="row"><span class="lab">Would you use it this season?</span><div class="chips">${W.USE.map(r=>chip(f.use===r,'fbuse',r,r)).join('')}</div></div>
<div class="row"><label for="fb-other">Anything else?</label><textarea id="fb-other">${H(f.other)}</textarea></div>
${navigator.share?'<div class="two" style="margin-top:14px"><button class="btn" data-act="fbshare">Send by text</button><button class="btn ghost" data-act="fbmail">Send by email</button></div>':'<button class="btn full" data-act="fbmail">Send by email</button>'}
<button class="btn ghost full" data-act="fbcopy">Copy the answers</button>
<p class="note">Send it back to whoever shared the app with you.</p></section>`;
};
function device(){const u=navigator.userAgent;return /iPhone|iPad/.test(u)?'iPhone/iPad':/Android/.test(u)?'Android':'Computer'}
W.feedbackText=function(){
  const f=W.fb,L=[];
  L.push('Duck Log feedback');
  if(f.role)L.push('Experience: '+f.role);
  if(f.tried.length)L.push('Tried: '+f.tried.join(', '));
  if(f.good.trim())L.push('','Useful:',f.good.trim());
  if(f.bad.trim())L.push('',(f.role===W.ROLES[0]?'Wrong or would change:':'Confusing:'),f.bad.trim());
  if(f.use)L.push('','Would use this season: '+f.use);
  if(f.other.trim())L.push('','Other:',f.other.trim());
  L.push('','('+device()+', app version '+W.VERSION+')');
  return L.join('\n');
};
W.VERSION='2026-12-03';
})();
