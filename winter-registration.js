import {loadSchedule,upcoming,today} from './schedule.js?v=2';

// Keep previously distributed January links useful after signup closes.
function closed(){
  document.querySelectorAll('[data-winter]').forEach(e=>e.hidden=true);
  document.querySelectorAll('[data-all-classes]').forEach(e=>e.hidden=false);
}
if(today()>='2027-01-09') closed();
else loadSchedule().then(rows=>{
  if(!rows.some(c=>c.link==='scullen-act-2027.html' && c.status==='open' && upcoming(c))) closed();
}).catch(closed);
