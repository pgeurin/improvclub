/* Improv Club: email step, then the application, on the same page. */
(()=>{
/* ====================================================================
   GO-LIVE SETTINGS. While an address is empty, that step sends nothing
   and its message says "Draft: nothing was sent".

   BREVO_FORM_ADDRESS: the Improv Club form's action="..." address
   (it contains sibforms.com). The questions show whatever Brevo answers;
   only a clear save adds the "I've emailed you a link" line.

   GOOGLE_FORM_ACTION: the application Google Form's answer address:
   https://docs.google.com/forms/d/e/1FAIpQLSf6wtaZQLUMuTEIEyjtSjKmJPosXDEECamPwLnIiZ4Pvvy7Zw/formResponse
   ==================================================================== */
const BREVO_FORM_ADDRESS='https://c9594d93.sibforms.com/serve/MUIFANfQSRXkFON0SJsYZ3IhZ4VzMpMf6j1Gp4ih9ZI2GqTAsPdK474Dh3G_jVrN-WP7izqINxaPEhLFG6czeQL1gO4UaUtWUfOHZOm0qlABjN5md_88VzsTpLjTkzEbGzI0w3-4Wd1tmKZOFQuJ0dTtsD8jVcSDprHorUn_rAmVf7QR-UPABE94KL0dmsyaBFZldYvrX1UtfDAE';
const GOOGLE_FORM_ACTION='https://docs.google.com/forms/d/e/1FAIpQLSf6wtaZQLUMuTEIEyjtSjKmJPosXDEECamPwLnIiZ4Pvvy7Zw/formResponse';

/* Which Google Form question each answer goes to. Empty = that answer is not sent. */
const GOOGLE_FIELDS={
  name:'entry.509481274',     // "Your name?"
  phone:'entry.508324749',    // "Phone Number?"
  seattle:'entry.502748413',  // "Do you live in seattle?"  (Yes / No)
  video:'entry.384879221',    // video link
  which:'entry.247643100',    // "Which one is you in the video?"
  classes:'entry.1361000406', // classes and teachers
  played:'entry.878021240',   // "Have you played with anyone I'm likely to know?"
  // The 3 newer questions (added 2026-12-17). An empty id means that answer is left out; everything else still sends.
  path:'entry.483711608',    // Solo or group?  (sends "Solo" or "Group")
  members:'entry.2027080259', // Who's in your group?  (groups only)
  times:'entry.897899966'     // Which times work?  (solo: the groups they could make; group: their one time)
};
// The email goes to the form's own "Email" question (entry.45342379); Google's built-in email box can't take answers from outside.
// Not used: entry.761191817 "What times ya free?" takes one answer from an old list of times.
// Brevo fields APPLY_AS and APPLY_TIME are no longer sent. To send them again, add them in brevoBody().

const GOOGLE_FORM_URL='https://docs.google.com/forms/d/e/1FAIpQLSf6wtaZQLUMuTEIEyjtSjKmJPosXDEECamPwLnIiZ4Pvvy7Zw/viewform?usp=dialog';
// keep these the same as the open times and the groups on the home page
const GROUP_TIMES=['Thursday 7–9pm','Friday 7–9pm','Saturday 11am–1pm','Saturday 1–3pm','Saturday 3–5pm','Sunday 11am–1pm','Sunday 3–5pm'];
const SOLO_GROUPS=['Mondays 7–9pm, Queen Anne','Tuesdays 7–9pm, Queen Anne','Wednesdays 7–9pm, musical (from Jan 20)','Sundays 1–3pm, on Zoom (from Jan 3)'];

const root=document.getElementById('join');
if(!root)return;
const liveSite=/(^|\.)improvclubseattle\.com$/i.test(location.hostname);
const draftBrevo=!BREVO_FORM_ADDRESS&&!liveSite;
const draftGoogle=!GOOGLE_FORM_ACTION&&!liveSite;
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const gLink=(text,cls)=>`<a${cls?` class="${cls}"`:''} href="${GOOGLE_FORM_URL}" target="_blank" rel="noopener">${text}</a>`;
const opts=(name,type,list)=>list.map(t=>`<label class="chk"><input type="${type}" name="${name}" value="${esc(t)}"><span>${esc(t)}</span></label>`).join('');

for(const n of root.querySelectorAll('.nojs'))n.hidden=true;
if(root.dataset.h)root.querySelector('h2').textContent=root.dataset.h; // without JavaScript the plain heading stays
root.insertAdjacentHTML('beforeend',`
<p class="lead" id="join-lead">${esc(root.dataset.lead||'')}</p>
<form class="signup paper" id="signup" aria-label="Your email" novalidate>
<div class="fhead"><div class="ftitle"><p class="ft" aria-hidden="true">Application</p><p class="fno">Form IC-27 &middot; Improv Club</p></div><span class="cstamp" aria-hidden="true">Confidential</span></div>
<label for="s-email">Your email</label>
<input id="s-email" name="EMAIL" type="email" required autocomplete="email" inputmode="email" placeholder="you@example.com" aria-describedby="s-small">
<button class="btn lg" type="submit">Start the application</button>
<div class="oops" id="oops" role="alert"></div>
<p class="fine" id="s-small">You'll get the application, plus the occasional email about Improv Club. Unsubscribe any time.</p>
</form>
<form class="appform paper" id="app" aria-labelledby="app-h" hidden>
<div class="fhead"><div class="ftitle"><h2 id="app-h" tabindex="-1">Application</h2><p class="fno">Form IC-27 &middot; Improv Club</p></div><span class="cstamp" aria-hidden="true">Confidential</span></div>
<p class="saved" id="saved" role="status"></p>
<p class="who" id="who-line">Your email: <b id="who"></b> <span aria-hidden="true">&middot;</span> <button type="button" class="linkbtn" id="notme" aria-label="Change your email">Change</button></p>
<div class="fields">
<fieldset class="q"><legend>Applying solo or as a group?</legend>
<div class="path"><label><input type="radio" name="path" value="solo" required><span>Solo</span></label><label><input type="radio" name="path" value="group"><span>As a group</span></label></div>
<p class="hint">A group is two or more of you, starting a new group at an open time.</p></fieldset>
<fieldset class="q group-only" hidden><legend>Which open times work for your group?</legend><div class="checks">${opts('gtime','checkbox',GROUP_TIMES)}</div></fieldset>
<div class="field group-only" hidden><label for="f-members">Who's in your group?</label><textarea id="f-members" name="members" placeholder="Names, and a phone or email for each person"></textarea></div>
<fieldset class="q solo-only" hidden><legend>Which groups could you make?</legend><div class="checks">${opts('sgroups','checkbox',SOLO_GROUPS)}</div></fieldset>
<div class="row2">
<div class="field"><label for="f-name">Your name</label><input id="f-name" name="name" autocomplete="name" required></div>
<div class="field"><label for="f-phone">Phone number</label><input id="f-phone" name="phone" type="tel" autocomplete="tel" inputmode="tel"></div>
</div>
<fieldset class="q"><legend>Do you live in Seattle?</legend><div class="yn"><label><input type="radio" name="seattle" value="Yes"> Yes</label><label><input type="radio" name="seattle" value="No"> No</label></div></fieldset>
<div class="field no-group"><label for="f-video">Got a video of you playing? Paste the link.</label><input id="f-video" name="video" inputmode="url" autocomplete="url" placeholder="YouTube, Instagram, Drive..."></div>
<div class="field no-group"><label for="f-which">Which one is you in the video?</label><input id="f-which" name="which"></div>
<div class="field no-group"><label for="f-classes">What classes have you taken, or shows have you played in?</label><textarea id="f-classes" name="classes" placeholder="And who were the teachers?"></textarea></div>
<div class="field no-group"><label for="f-played">Have you played with anyone we'd know?</label><textarea id="f-played" name="played"></textarea></div>
</div>
<button class="btn lg" type="submit">Send application</button>
<div class="oops" id="app-oops" role="alert"></div>
</form>`);

const $=id=>document.getElementById(id);
const signup=$('signup'),emailIn=$('s-email'),oops=$('oops'),app=$('app'),appOops=$('app-oops');
const heads=[...root.querySelectorAll(':scope > h2')];
let email='',pending=null,busy=false;
// a time picked on the home page (saved there as ic-slot) carries over: group, with that time ticked
try{const t=localStorage.getItem('ic-slot');if(t&&GROUP_TIMES.includes(t))pending={path:'group',time:t}}catch(e){}
const draftNote=(where,on)=>{if(on){const n=document.createElement('p');n.className='draft';n.textContent='Draft: nothing was sent';where.append(n)}};

const pathNow=()=>(app.querySelector('input[name=path]:checked')||{}).value||'';
// groups must tick at least one time: every box is required until one is ticked
const syncTimes=()=>{const p=(app.querySelector('input[name=path]:checked')||{}).value,b=[...app.querySelectorAll('input[name=gtime]')],any=b.some(i=>i.checked);for(const i of b)i.required=p==='group'&&!any};
const paintPath=()=>{
  const p=pathNow();
  for(const el of app.querySelectorAll('.group-only'))el.hidden=p!=='group';
  for(const el of app.querySelectorAll('.solo-only'))el.hidden=p!=='solo';
  for(const el of app.querySelectorAll('.no-group'))el.hidden=p==='group';
  // a hidden choice is cleared, so it is never sent by mistake
  for(const i of app.querySelectorAll(p==='group'?'input[name=sgroups]':'input[name=gtime]'))i.checked=false;
  syncTimes();
  $('f-members').required=p==='group';
};
app.addEventListener('change',e=>{if(e.target.name==='path')paintPath();if(e.target.name==='gtime')syncTimes()});
const preselect=pre=>{
  if(!pre||!pre.path)return;
  const r=app.querySelector(`input[name=path][value="${pre.path}"]`);if(r)r.checked=true;
  paintPath();
  if(pre.time)for(const i of app.querySelectorAll('input[name=gtime]'))i.checked=i.value===pre.time;
  if(pre.groups)for(const i of app.querySelectorAll('input[name=sgroups]'))i.checked=pre.groups.includes(i.value);
  syncTimes();
};

/* ---- step 1: email, saved to Brevo when they press the button ---- */
const brevoBody=()=>{
  const b=new FormData();
  b.append('EMAIL',email);
  b.append('email_address_check',''); // Brevo's spam trap: must stay empty
  b.append('locale','en');
  return b;
};
// Answers 'saved', 'unconfirmed', 'error' or 'unreachable'. Never stops the application.
const saveEmail=async()=>{
  const stop=new AbortController(),timer=setTimeout(()=>stop.abort(),8000);
  try{
    const res=await fetch(BREVO_FORM_ADDRESS+'?isAjax=1',{method:'POST',body:brevoBody(),signal:stop.signal});
    if(!res.ok)return 'error';
    const a=await res.json().catch(()=>null);
    // only a clear yes counts: Brevo can say success without saving, and then it leaves out the message
    return a&&a.success===true&&typeof a.message==='string'&&a.message.trim()?'saved':'unconfirmed';
  }catch(err){return 'unreachable'}
  finally{clearTimeout(timer)}
};
const showApp=state=>{
  root.dataset.brevo=state; // quiet note for testing; nothing visible
  signup.hidden=true;$('join-lead').hidden=true;for(const h of heads)h.hidden=true;
  $('who').textContent=email;$('who-line').hidden=!email;
  const s=$('saved');s.textContent='';
  if(state==='saved')s.textContent="You're on the list. I've emailed you a link too, in case you'd rather finish later.";
  s.hidden=state!=='saved'&&state!=='draft';
  draftNote(s,state==='draft');
  app.hidden=false;
  preselect(pending);
  $('app-h').focus({preventScroll:true});
  app.scrollIntoView({block:'start'});
};
signup.addEventListener('submit',async e=>{
  e.preventDefault();
  if(busy)return;
  oops.textContent='';
  email=emailIn.value.trim();
  if(!email||!emailIn.checkValidity()){
    oops.innerHTML="<p>That doesn't look like an email address. Check it and try again.</p>";
    emailIn.focus();return;
  }
  if(!BREVO_FORM_ADDRESS){showApp(draftBrevo?'draft':'off');return}
  busy=true;signup.setAttribute('aria-busy','true');
  const btn=signup.querySelector('button');btn.textContent='One moment...';
  const state=await saveEmail();
  btn.textContent='Start the application';
  busy=false;signup.removeAttribute('aria-busy');
  showApp(state);
});
$('notme').addEventListener('click',()=>{
  app.hidden=true;signup.hidden=false;$('join-lead').hidden=false;for(const h of heads)h.hidden=false;
  $('saved').textContent='';emailIn.focus();
});

/* ---- step 2: the answers go to the Google Form ---- */
const answers=()=>{
  const d=new FormData(app),p=pathNow(),v=k=>(d.get(k)||'').trim();
  return {name:v('name'),phone:v('phone'),seattle:v('seattle'),...(p==='group'?{}:{video:v('video'),which:v('which'),classes:v('classes'),played:v('played')}),
    path:p==='group'?'Group':'Solo',members:p==='group'?v('members'):'',
    times:p==='group'?d.getAll('gtime').join(', '):d.getAll('sgroups').join(', ')};
};
const done=kind=>{
  const card=document.createElement('div');
  card.className='thanks paper';card.id='thanks';card.tabIndex=-1;card.setAttribute('role','status');
  card.innerHTML=kind==='notyet'
    ?`<h2>One more step.</h2><p>This page can't send applications yet, so nothing was sent. Please use the Google Form instead.</p><p>${gLink('Open the Google Form','btn')}</p>`
    :`<h2>Got it.</h2><p>Thanks for applying. If it looks like a fit, I'll invite you to come try a session.</p><p class="backup">Didn't go through? ${gLink('Use the Google Form instead.')}</p>`;
  draftNote(card,kind==='draft');
  app.replaceWith(card);
  card.focus({preventScroll:true});card.scrollIntoView({block:'start'});
};
app.addEventListener('submit',async e=>{
  e.preventDefault();
  if(busy)return;
  appOops.textContent='';
  const a=answers(),body=new URLSearchParams();
  body.append('entry.45342379',email); // the form's "Email" question
  for(const [k,id] of Object.entries(GOOGLE_FIELDS))if(id&&a[k])body.append(id,a[k]);
  if(!GOOGLE_FORM_ACTION){done(draftGoogle?'draft':'notyet');return}
  const btn=app.querySelector('[type=submit]');
  busy=true;btn.disabled=true;btn.textContent='Sending...';
  try{
    // Google doesn't let the page read its answer, so a finished request is the most we can know
    await fetch(GOOGLE_FORM_ACTION,{method:'POST',mode:'no-cors',body});
    done('sent');
  }catch(err){
    appOops.innerHTML=`<p>That didn't go through. Try again?</p><p>${gLink('Or use the Google Form instead.')}</p>`;
    btn.disabled=false;btn.textContent='Send application';
  }
  busy=false;
});

/* Apply buttons call this: go to the email box, or to the application once it's open. */
window.ICJoin={go(pre){
  // the home page always says what it knows: {} means nothing to preselect, so an old saved time is dropped
  if(pre)pending=pre.path?pre:null;
  if(!app.hidden&&app.isConnected){preselect(pre);$('app-h').focus({preventScroll:true});app.scrollIntoView({block:'start'});return}
  const t=$('thanks');
  if(t){t.focus({preventScroll:true});t.scrollIntoView({block:'start'});return}
  emailIn.focus({preventScroll:true}); // focus inside the tap so phones open the keyboard
  root.scrollIntoView();
}};
})();
