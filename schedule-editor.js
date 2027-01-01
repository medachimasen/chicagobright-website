import {areas,locationLabel,loadSchedule,validate,byDate,dateLabel,pattern,duration,timeLabel} from './schedule.js?v=2';

const $=id=>document.getElementById(id);
let baseline,rows,selected=-1,editing=false;
const dateInputs=()=>Array.from($('dates').querySelectorAll('input'));
const fields=['area','start','end','status','link','tuition','venue'];
const fresh=()=>({city:'',status:'proposed',start:'18:00',end:'20:00',dates:[]});
function describe(c) {
  return locationLabel(c)+' · '+dateLabel(c.dates[0],{month:'short',day:'numeric',year:'numeric'})+' · '+pattern(c)+' '+timeLabel(c.start)+' · '+c.status;
}
function draft(){
  const row={status:$('status').value,city:$('town').value.trim(),area:$('area').value,start:$('start').value,end:$('end').value,
    dates:dateInputs().map(e=>e.value).sort()};
  if(row.status==='open'){
    row.link=$('link').value.trim();
    row.venue=$('venue').value.trim();
    row.tuition=$('tuition').value===''?null:Number($('tuition').value);
  }
  return row;
}
function showFields(){
  const open=$('status').value==='open';
  $('openFields').hidden=!open;
  $('private').hidden=open;
  for(const id of ['venue','link','tuition'])$(id).disabled=!open;
}
function summary(){
  const c=draft();
  $('summary').textContent='';
  if(c.dates.length && c.dates.every(Boolean) && c.start && c.end)
    $('summary').textContent=pattern(c)+' · '+c.dates.length+' meetings · '+Number(duration(c).toFixed(2))+' hours';
}
function dirty(value=true){
  editing=value;
  $('copy').disabled=$('download').disabled=editing;
  $('error').textContent='';
  $('feedback').textContent=editing?'Apply your class edits before copying.':rows.length+' classes in this draft.';
  $('json').value=editing?'':JSON.stringify(rows,null,2)+'\n';
  summary();
}
function dates(values){
  $('dates').replaceChildren();
  values.forEach((day,i)=>{
    const label=document.createElement('label');
    label.textContent='Meeting '+(i+1);
    const input=document.createElement('input');
    input.type='date';input.required=true;input.value=day;
    label.append(input);$('dates').append(label);
    input.onchange=()=>{if(!i)$('first').value=input.value;summary()};
  });
}
function edit(i,model=rows[i]||fresh()){
  selected=i;
  $('list').replaceChildren(...rows.map((r,k)=>new Option(describe(r),k)));
  if(i<0)$('list').add(new Option('New class','-1'));
  $('list').value=String(i);
  $('duplicate').disabled=$('remove').disabled=i<0;
  $('town').value=model.city;
  fields.forEach(k=>$(k).value=model[k]??'');
  $('first').value=model.dates[0]||'';
  dates(model.dates);showFields();dirty(i<0&&rows.length>0);
}
function discardOK(){return !editing||confirm('Discard the unapplied changes to this class?')}
function addDays(day,days){
  const t=new Date(day+'T12:00:00Z');
  t.setUTCDate(t.getUTCDate()+days);
  return t.toISOString().slice(0,10);
}
$('form').oninput=()=>dirty();
$('status').onchange=()=>{showFields();dirty()};
$('first').onchange=()=>{
  if(!dateInputs().length)dates([$('first').value]);
  else dateInputs()[0].value=$('first').value;
  dirty();
};
$('generate').onclick=()=>{
  const d=$('first').value;
  const weekday=new Date(d+'T12:00:00Z').getUTCDay();
  if(![1,2,6].includes(weekday)){$('error').textContent='Pick a Monday, Tuesday or Saturday first.';return}
  if(dateInputs().length>1&&!confirm('Replace the draft dates with four consecutive weeks?'))return;
  const saturday=weekday===6;
  dates((saturday?[0,7,14,21]:[0,2,7,9,14,16,21,23]).map(offset=>addDays(d,offset)));
  const start=saturday?9:18;
  $('start').value=String(start).padStart(2,'0')+':00';
  $('end').value=(saturday?'13':'20')+':00';
  dirty();
  $('notice').textContent='Check the generated times. Edit them for afternoon or evening classes.';
};
$('plus').onclick=()=>{dates([...dateInputs().map(e=>e.value),'']);dirty();dateInputs().at(-1).focus()};
$('minus').onclick=()=>{
  dates(dateInputs().slice(0,-1).map(e=>e.value));
  $('first').value=dateInputs()[0]?.value||'';dirty();
};
$('list').onchange=()=>{if(discardOK())edit(Number($('list').value));else $('list').value=String(selected)};
$('new').onclick=()=>{if(discardOK()){edit(-1);$('town').focus()}};
$('duplicate').onclick=()=>{
  if(!discardOK())return;
  const c=rows[selected];
  edit(-1,{...fresh(),city:c.city,area:c.area,start:c.start,end:c.end,dates:c.dates});
  $('notice').textContent='Copy created as a proposal. Choose new dates.';$('first').focus();
};
$('remove').onclick=()=>{
  if(!confirm('Remove '+describe(rows[selected])+' from the draft?'))return;
  rows.splice(selected,1);edit(rows.length?0:-1);dirty(false);
  $('notice').textContent='Removed from draft. Publish when ready.';
};
$('discard').onclick=()=>{edit(selected<0&&rows.length?0:selected);$('notice').textContent=''};
$('form').onsubmit=e=>{
  e.preventDefault();
  const c=draft();
  const next=rows.filter((r,i)=>i!==selected).concat(c);
  try {
    validate(next);
    if(c.link==='scullen-act-2027.html' && (c.city!=='Naperville'||c.dates[0]!=='2027-01-09')) throw Error('Choose a new page for this class. The Scullen link is for January 9, 2027.');
    if(duration(c)!==16&&!confirm('This course totals '+duration(c)+' hours. Apply this duration?'))return;
    rows=next.sort(byDate);
    edit(rows.indexOf(c));
    $('notice').textContent='Saved in this tab. Use step 3 to publish.';
    $('feedback').textContent=describe(c)+' applied. '+rows.length+' classes ready to copy.';
  } catch(err){$('error').textContent=err.message}
};
async function freshCopy(){
  if(editing)return false;
  try{
    if(JSON.stringify(await loadSchedule())!==baseline)throw Error('The published schedule changed. Compare your draft with the current file before replacing it.');
    return true;
  }catch(err){$('feedback').textContent=err.message;return false}
}
$('copy').onclick=async()=>{
  if(!await freshCopy())return;
  try{await navigator.clipboard.writeText($('json').value);$('feedback').textContent='Copied. Open GitHub to publish the schedule.'}
  catch{$('json').parentElement.open=true;$('json').select();$('feedback').textContent='Copy the selected text with Ctrl+C or Command+C.'}
};
$('download').onclick=()=>{
  const a=document.createElement('a');
  a.href=URL.createObjectURL(new Blob([$('json').value],{type:'application/json'}));
  a.download='act-schedule.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),30000);
};
window.onbeforeunload=e=>{
  if(editing||JSON.stringify(rows)!==baseline){e.preventDefault();e.returnValue=true}
};
loadSchedule().then(data=>{
  rows=data;baseline=JSON.stringify(data);
  for(const [key,label] of areas)$('area').add(new Option(label,key));
  for(const city of new Set(rows.map(c=>c.city)))$('places').append(new Option(city,city));
  edit(rows.length?0:-1);$('editor').hidden=false;$('loadError').hidden=true;
}).catch(e=>{$('loadError').textContent='Could not load act-schedule.json. '+e.message});
