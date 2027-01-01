import {areas,locationLabel,loadSchedule,upcoming,dateLabel,timeLabel,pattern,duration,zone} from './schedule.js?v=2';

const $ = id=>document.getElementById(id);
const fmt = dateLabel;
function el(name,cls,text) {
  const node=document.createElement(name);
  if(cls) node.className=cls;
  if(text!==undefined) node.textContent=text;
  return node;
}
function button(cls,text,onclick){
  const b=el('button',cls,text);
  b.onclick=onclick;
  return b;
}
function link(cls,text,href){
  const a=el('a',cls,text);
  a.href=href;
  return a;
}
const longDate = d=>fmt(d,{day:'numeric',month:'short',year:'numeric'});
const timeRange = c=>timeLabel(c.start)+' – '+timeLabel(c.end);
const slotName = slot=>({'Sat AM':'Sat morning','Sat PM':'Sat evening'}[slot]||slot.replaceAll('/',' & '));
const chosen=new Set(),busy=new Set(),opened=new Set();
const params=new URLSearchParams(location.search);
let future=[],limit=3;
const selectedAreas=new Set();
let cityOnly='';
function showCity(city){
  cityOnly=city;
  $('cityOnly').hidden=!city;
  $('cityOnly').textContent=city+' only ×';
  $('areaHint').textContent=city?'Choose an area to replace the city filter.':'Choose any that work. Leave blank for all areas.';
}
function clearAreas(){
  showCity('');
  selectedAreas.clear();
  for(const input of $('areas').querySelectorAll('input'))input.checked=false;
}
function initAreas(rows){
  const requested=params.getAll('area');
  // Preserve the exact geographic scope of previously shared city links.
  const city=rows.find(c=>c.city.toLowerCase()===params.get('city')?.toLowerCase())?.city;
  if(city&&!requested.some(key=>areas.has(key))){
    const exact=[...areas.keys()].find(key=>rows.every(c=>(c.city===city)===(c.area===key)));
    if(exact)requested.push(exact);
    else showCity(city);
  }
  for(const [key,name] of areas){
    const label=el('label');
    const input=el('input');
    input.type='checkbox';
    input.value=key;
    input.checked=requested.includes(key);
    if(input.checked)selectedAreas.add(key);
    input.onchange=()=>{
      showCity('');
      if(input.checked)selectedAreas.add(key);
      else selectedAreas.delete(key);
      refresh();
    };
    label.append(input,name);
    $('areas').append(label);
  }
  $('cityOnly').onclick=()=>{clearAreas();refresh();$('areas').querySelector('input').focus()};
}

function init(rows){
  future=rows.filter(upcoming);
  if(params.has('test')) $('test').value=params.get('test');
  initAreas(rows);
  const order=['Mon/Wed','Tue/Thu','Sat AM','Sat PM'];
  const slots=[...new Set(future.map(pattern))].sort((a,b)=>order.indexOf(a)-order.indexOf(b));
  for(const slot of slots){
    if(params.get('slot')===slot) chosen.add(slot);
    const b=button('',slotName(slot),()=>{
      chosen.has(slot)?chosen.delete(slot):chosen.add(slot);
      b.setAttribute('aria-pressed',chosen.has(slot));
      refresh();
    });
    const ranges=[...new Set(future.filter(c=>pattern(c)===slot).map(timeRange))];
    b.append(el('small','',ranges.length===1?ranges[0]:'Times vary'));
    b.setAttribute('aria-pressed',chosen.has(slot));
    $('times').append(b);
  }
  $('test').onchange=refresh;
  $('reset').onclick=reset;
  $('help').onclick=()=>{busy.clear();$('test').value='';refresh()};
  $('go').onclick=results;
  $('loading').hidden=true;
  $('finder').hidden=false;
  render();
}
function fits(c,{anyArea=false,anyTime=false}={}){
  const nearby=cityOnly?cityOnly===c.city:!selectedAreas.size||selectedAreas.has(c.area);
  return (anyArea||nearby)&&(anyTime||!chosen.size||chosen.has(pattern(c)))&&
    (!$('test').value||c.dates.at(-1)<$('test').value)&&!c.dates.some(d=>busy.has(d));
}
function results(){
  $('matches').focus({preventScroll:true});
  $('matches').scrollIntoView({block:'start'});
}
function refresh(){limit=3;opened.clear();render()}
function clearSlots(){
  chosen.clear();
  for(const b of $('times').children)b.setAttribute('aria-pressed','false');
}
function reset(){
  clearSlots();busy.clear();$('test').value='';clearAreas();refresh();
}
function changeDate(day){
  busy.has(day)?busy.delete(day):busy.add(day);
  refresh();results();
}
function details(c){
  const section=el('div','detail');
  const days=el('div','days');
  for(const day of c.dates){
    const b=button('date','',()=>changeDate(day));
    b.dataset.day=day;
    b.setAttribute('aria-label','Unavailable '+longDate(day));
    b.append(el('span','',fmt(day,{weekday:'short'})),fmt(day));
    days.append(b);
  }
  section.append(el('p','muted','Can’t attend a date? Select it to hide all classes meeting that day.'),days,
    button('save','↓ Save '+(c.status==='open'?'':'tentative ')+'dates (.ics)',()=>calendar(c)),
    el('p','hint',c.status==='open'?'Saving the dates doesn’t reserve a seat.':'Dates may change. Registration is not open.'));
  return section;
}
function card(c){
  const live=c.status==='open';
  const article=el('article',live?'live':'');
  const place=el('span','place');
  place.append(el('b','',locationLabel(c)),live?' · '+c.venue:'');
  const top=el('div','line');
  top.append(place,el('span','badge',live?'Open · $'+c.tuition.toLocaleString('en-US'):'Proposed'));
  const title=slotName(pattern(c))+' · '+timeRange(c);
  const first=c.dates[0],last=c.dates.at(-1);
  const span=first===last?longDate(first):(first.slice(0,4)===last.slice(0,4)?fmt(first):longDate(first))+' – '+longDate(last);
  const actions=el('div','actions');
  const section=details(c);
  section.id='dates-'+future.indexOf(c);
  const toggle=button('link','',()=>{
    opened.has(c)?opened.delete(c):opened.add(c);
    sync();
  });
  toggle.dataset.expand='';
  toggle.setAttribute('aria-controls',section.id);
  function sync(){
    section.hidden=!opened.has(c);
    toggle.setAttribute('aria-expanded',opened.has(c));
    toggle.textContent=opened.has(c)?'Hide dates −':'Check all '+c.dates.length+' dates +';
  }
  sync();
  const subject='ACT prep in '+locationLabel(c)+' starting '+longDate(first);
  const body='Hi Ben, I’m interested in the proposed class in '+locationLabel(c)+' starting '+longDate(first)+' ('+title+'). Could you let me know when the dates, location and tuition are confirmed?';
  const email='mailto:ben@chicagobright.com?subject='+encodeURIComponent(subject)+'&body='+encodeURIComponent(body);
  actions.append(toggle,live?link('primary','View class & register ↗',c.link):link('secondary','Ask about this class ↗',email));
  article.append(top,el('h3','',title),el('p','span',span+' · '+c.dates.length+' meetings · '+Number(duration(c).toFixed(2))+' hours'),actions,section);
  return article;
}
function empty(){
  const box=el('div','empty');
  if(future.length){
    box.append(el('p','','No full course fits all your preferences.'));
    if((cityOnly||selectedAreas.size)&&future.some(c=>fits(c,{anyArea:true})))box.append(button('secondary','Try all areas',()=>{clearAreas();refresh();results()}));
    if(chosen.size&&future.some(c=>fits(c,{anyTime:true})))box.append(button('secondary','Try other times',()=>{clearSlots();refresh();results()}));
    box.append(button('link','Reset all filters',()=>{reset();results()}));
  } else box.append(el('p','','New class dates will appear here when available.'));
  box.append(link('','Ask Ben about other dates ↗','mailto:ben@chicagobright.com?subject=ACT%20schedule%20question'));
  return box;
}
function render(){
  const found=future.filter(c=>fits(c));
  const n=found.length;
  $('count').textContent=!future.length?'Upcoming classes':n===0?'No matches':n===1?'1 matching class':n+' matching classes';
  $('go').textContent=n?'See '+n+(n===1?' class':' classes')+' ↓':'See other options ↓';
  $('busy').replaceChildren();
  $('blocked').replaceChildren();
  $('blocked').hidden=!busy.size;
  for(const d of [...busy].sort()){
    $('busy').append(button('chip','Busy '+fmt(d)+' ×',()=>changeDate(d)));
    $('blocked').append(button('',fmt(d)+' ×',()=>changeDate(d)));
  }
  $('blocked').append(' unavailable. Select a date here to undo.');
  $('help').hidden=!busy.size&&!$('test').value;
  $('cards').replaceChildren(...(n?found.slice(0,limit).map(card):[empty()]));
  $('more').hidden=n<=limit;
  $('more').textContent='Show '+Math.min(3,n-limit)+' more';
  $('more').onclick=()=>{
    const index=limit;
    limit+=3;render();
    $('cards').children[index].querySelector('button').focus();
  };
}

function calendar(c){
  const stamp=d=>d.toISOString().slice(0,19).replace(/[-:]/g,'')+'Z';
  function time(day,hhmm){
    // All Chicago class times are after the 2 a.m. daylight saving transition.
    const dt=new Date(day+'T12:00:00Z');
    const offset=12-Number(new Intl.DateTimeFormat('en-US',{hour:'2-digit',hourCycle:'h23',timeZone:zone}).format(dt));
    const [h,m]=hhmm.split(':').map(Number);
    dt.setUTCHours(h+offset,m);
    return stamp(dt);
  }
  const escape=s=>s.replace(/[\\;,]/g,'\\$&').replace(/\r?\n/g,'\\n');
  const lines=['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//ChicagoBright//ACT Prep//EN'];
  const live=c.status==='open';
  c.dates.forEach((d,i)=>lines.push('BEGIN:VEVENT','UID:act-'+time(d,c.start)+'@chicagobright.com',
    'DTSTAMP:'+stamp(new Date()),'DTSTART:'+time(d,c.start),'DTEND:'+time(d,c.end),
    'SUMMARY:'+escape((live?'':'Proposed ')+'ACT prep in '+locationLabel(c)+' ('+(i+1)+' of '+c.dates.length+')'),
    'LOCATION:'+escape((live?c.venue+' - ':'')+c.city+' IL'),'STATUS:TENTATIVE','TRANSP:TRANSPARENT',
    'DESCRIPTION:Planning only. Saving these dates does not register you.','END:VEVENT'));
  lines.push('END:VCALENDAR','');
  const a=el('a');
  a.download='ChicagoBright-'+c.city+'-'+c.dates[0]+'.ics';
  a.href=URL.createObjectURL(new Blob([lines.join('\r\n')],{type:'text/calendar;charset=utf-8'}));
  document.body.append(a);a.click();a.remove();
  setTimeout(()=>URL.revokeObjectURL(a.href),30000);
}
loadSchedule().then(init).catch(error=>{
  console.error(error);
  $('loading').hidden=false;
  $('loading').textContent='We couldn’t load the schedule. ';
  $('loading').append(link('','Contact Ben for dates.','contact.html'));
});
