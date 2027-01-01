// Shared by the public finder and the schedule editor. Dates are Chicago dates.
export const zone = 'America/Chicago';
export const areas = new Map([
  ['naperville-eola', 'Naperville / Eola'],
  ['downtown-aurora', 'Downtown Aurora'],
  ['hinsdale', 'Hinsdale']
]);
export function locationLabel(c) {
  if(c.city.toLowerCase()==='aurora') {
    if(c.area==='naperville-eola') return 'Aurora (Eola area)';
    if(c.area==='downtown-aurora') return 'Downtown Aurora';
  }
  return c.city;
}
export const today = () => new Intl.DateTimeFormat('sv-SE', { timeZone: zone }).format(new Date());
export const byDate = (a,b) => a.dates[0].localeCompare(b.dates[0]) || a.start.localeCompare(b.start);
export const upcoming = c => c.dates[0] > today();
export function dateLabel(day, options={month:'short',day:'numeric'}) {
  return new Date(day+'T12:00:00Z').toLocaleDateString('en-US',{...options,timeZone:'UTC'});
}

export function timeLabel(t) {
  const [hour,minute] = t.split(':').map(Number);
  return (hour%12 || 12) + (minute ? ':' + t.slice(3) : '') + (hour<12 ? ' am' : ' pm');
}
export function pattern(c) {
  const days = [...new Set(c.dates.map(d=>dateLabel(d,{weekday:'short'})))];
  if(days.length===1 && days[0]==='Sat') return c.start<'12:00' ? 'Sat AM' : 'Sat PM';
  return days.join('/');
}
export function duration(c) {
  const minutes = t=>Number(t.slice(0,2))*60+Number(t.slice(3));
  return (minutes(c.end)-minutes(c.start))*c.dates.length/60;
}
export function validate(rows) {
  if(!Array.isArray(rows)) throw Error('Expected a list of classes.');
  const occupied = new Map();
  rows.forEach((c,i)=>{
    const fail = msg=>{throw Error('Class '+(i+1)+'. '+msg)};
    if(!c || !['open','proposed'].includes(c.status)) fail('Select a status.');
    const allowed = ['city','area','status','dates','start','end'];
    if(!areas.has(c.area)) fail('Choose a service area.');
    if(c.status==='open') allowed.push('link','venue','tuition');
    if(Object.keys(c).some(k=>!allowed.includes(k))) fail('Remove extra fields. Proposed classes must omit venue, tuition and links.');
    if(typeof c.city!=='string'||!c.city.trim()||c.city.length>45||/[\r\n]/.test(c.city)) fail('Enter a city.');
    if(![c.start,c.end].every(x=>typeof x==='string' && /^([01]\d|2[0-3]):[0-5]\d$/.test(x)) || c.start>=c.end) fail('Check the start and end times.');
    if(c.status==='open'){
      if(!c.venue?.trim()||/[\r\n]/.test(c.venue)) fail('Enter the confirmed location.');
      if(!Number.isFinite(c.tuition)||c.tuition<0) fail('Enter the full tuition after discounts.');
      if(typeof c.link!=='string' || !/^(https:\/\/[^\s]+|[a-z0-9_-]+\.html)$/i.test(c.link)) fail('Use a secure registration URL or a local .html page.');
      try {new URL(c.link,'https://www.chicagobright.com/')} catch {fail('Invalid link.')}
    }
    if(!Array.isArray(c.dates)||!c.dates.length) fail('Add meeting dates.');
    c.dates.forEach((d,n)=>{
      if(typeof d!=='string'||!/^\d{4}-\d\d-\d\d$/.test(d)||!Number.isFinite(Date.parse(d))||new Date(d).toISOString().slice(0,10)!==d) fail('Invalid date.');
      if(n && d<=c.dates[n-1]) fail('Dates must be unique and in order.');
      const others=occupied.get(d)||[];
      if(others.some(o=>c.start<o.end && c.end>o.start)) fail('Another class overlaps on '+d+'.');
      occupied.set(d,others.concat(c));
    });
  });
  return rows;
}

export async function loadSchedule(){
  const result=await fetch('act-schedule.json',{cache:'no-store'});
  if(!result.ok) throw Error('Could not load the schedule.');
  return validate(await result.json()).sort(byDate);
}
