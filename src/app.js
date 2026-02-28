const ROOT = document.getElementById('app');

/* ---------- Utilities ---------- */
const qs = (s, el = document) => el.querySelector(s);
const qsa = (s, el = document) => [...el.querySelectorAll(s)];
const uid = ()=>Math.random().toString(36).slice(2,9);

/* ---------- Persistence ---------- */
const LS = {
  load(key, def) { try { const v = localStorage.getItem(key); return v?JSON.parse(v):def } catch(e){return def}},
  save(key, val){ localStorage.setItem(key,JSON.stringify(val)) }
};

/* Keys */
const KEY_RESUME = 'resumeBuilderData';
const KEY_TEMPLATE = 'resumeTemplate';
const KEY_COLOR = 'resumeColor';

/* Default data */
const defaultResume = {
  personal:{name:'',email:'',phone:'',location:''},
  summary:'', education:[], experience:[], projects:[], skills:{tech:[],soft:[],tools:[]}, links:{github:'',linkedin:''}
}

let state = { resume: LS.load(KEY_RESUME, defaultResume), template: LS.load(KEY_TEMPLATE,'Classic'), color: LS.load(KEY_COLOR,'hsl(168,60%,40%)') };

/* ---------- Router ---------- */
function navigate(path, replace=false){
  if(replace) history.replaceState({},'',path); else history.pushState({},'',path);
  renderRoute();
}

window.addEventListener('popstate', ()=>renderRoute());

function routePath(){ return location.pathname }

/* ---------- Layout ---------- */
function PremiumLayout(ctxTitle, mainContent, panelContent){
  const el = document.createElement('div');
  el.innerHTML = `
    <div class="topbar">
      <div class="left">AI Resume Builder</div>
      <div class="center">${ctxTitle}</div>
      <div class="right flex-row"><div class="status-badge">Draft</div></div>
    </div>
    <div class="context">Project 3 — ${ctxTitle}</div>
    <div class="layout">
      <main class="main"></main>
      <aside class="panel"></aside>
    </div>
    <div class="footer-proof">Proof footer</div>
  `;
  el.querySelector('main.main').appendChild(mainContent);
  el.querySelector('aside.panel').appendChild(panelContent);
  return el;
}

/* ---------- Pages ---------- */
function homePage(){
  const main = document.createElement('div');
  main.innerHTML = `
    <div class="route-header"><h1>Build a Resume That Gets Read.</h1></div>
    <p class="muted">Premium, calm resume building experience.</p>
    <div style="margin-top:18px"><a class="btn" id="start">Start Building</a></div>
  `;
  main.querySelector('#start').addEventListener('click', ()=>navigate('/builder'));

  const panel = document.createElement('div');
  panel.innerHTML = `<div class="small">Quick actions</div><div style="margin-top:8px"><button class="copy-btn" id="loadSample">Load Sample Data</button></div>`;
  panel.querySelector('#loadSample').addEventListener('click', ()=>{ loadSample(); showToast('Sample data loaded'); renderRoute(); });

  return PremiumLayout('Home', main, panel);
}

/* ---------- Builder Page ---------- */
function builderPage(){
  const main = document.createElement('div');
  main.innerHTML = `
    <div class="route-header"><h2>Builder</h2>
      <div class="nav"><a href="/builder">Builder</a><a href="/preview">Preview</a><a href="/proof">Proof</a></div>
    </div>
    <div class="two-col">
      <div style="flex:1">
        <div class="form-section">
          <h3>Personal Info</h3>
          <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px">
            <input class="input" id="name" placeholder="Full name" />
            <input class="input" id="email" placeholder="Email" />
            <input class="input" id="phone" placeholder="Phone" />
            <input class="input" id="location" placeholder="Location" />
          </div>
        </div>
        <div class="form-section"><h3>Summary</h3><textarea id="summary"></textarea></div>
        <div class="form-section" id="educationWrap"><h3>Education</h3><div id="educationList"></div><button class="copy-btn" id="addEdu">Add Education</button></div>
        <div class="form-section" id="experienceWrap"><h3>Experience</h3><div id="experienceList"></div><button class="copy-btn" id="addExp">Add Experience</button></div>
        <div class="form-section" id="projectsWrap"><h3>Projects</h3><div id="projectsList"></div><button class="copy-btn" id="addProject">Add Project</button></div>
        <div class="form-section" id="skillsWrap"><h3>Skills</h3>
          <div><strong class="small">Technical Skills</strong> <span class="skill-count" id="techCount"></span></div>
          <div id="techTags"></div>
          <input class="input" id="techInput" placeholder="Type skill and press Enter" />
          <div style="margin-top:8px"><strong class="small">Soft Skills</strong> <span class="skill-count" id="softCount"></span><div id="softTags"></div><input class="input" id="softInput" placeholder="Type skill and press Enter" /></div>
          <div style="margin-top:8px"><strong class="small">Tools & Technologies</strong> <span class="skill-count" id="toolsCount"></span><div id="toolsTags"></div><input class="input" id="toolsInput" placeholder="Type skill and press Enter" /></div>
          <div style="margin-top:8px"><button class="copy-btn" id="suggestSkills">✨ Suggest Skills</button></div>
        </div>
        <div class="form-section"><h3>Links</h3>
          <input class="input" id="github" placeholder="GitHub URL" />
          <input class="input" id="linkedin" placeholder="LinkedIn URL" />
        </div>
      </div>
      <div style="flex:0 0 420px">
        <div class="preview-card">
          <div style="display:flex;justify-content:space-between;align-items:center"><h3>Live Preview</h3>
            <div>
              <div class="template-thumbs" id="templatePicker"></div>
              <div class="colors" id="colorPicker"></div>
            </div>
          </div>
          <div id="livePreview" class="resume-preview"></div>
        </div>
      </div>
    </div>
  `;

  // Panel (build panel)
  const panel = document.createElement('div');
  panel.innerHTML = `
    <div class="form-section">
      <h4>Copy This Into Lovable</h4>
      <textarea id="lovableText" style="height:120px"></textarea>
      <div style="margin-top:8px"><button class="copy-btn" id="copyLovable">Copy</button><button class="copy-btn" id="buildInLovable">Build in Lovable</button></div>
      <div style="margin-top:8px"><label>Upload Artifact</label><input type="file" id="artifactUpload" /></div>
      <div id="artifactStatus" class="small">No artifact uploaded</div>
    </div>
  `;

  const wrapper = PremiumLayout('Builder', main, panel);

  // Wire up fields
  const mapFields = () => ({
    name: qs('#name', main).value, email: qs('#email', main).value, phone: qs('#phone', main).value, location: qs('#location', main).value,
    summary: qs('#summary', main).value
  });

  function renderFromState(){
    // fill fields from state
    const r = state.resume;
    qs('#name', main).value = r.personal.name || '';
    qs('#email', main).value = r.personal.email || '';
    qs('#phone', main).value = r.personal.phone || '';
    qs('#location', main).value = r.personal.location || '';
    qs('#summary', main).value = r.summary || '';
    qs('#github', main).value = r.links.github || '';
    qs('#linkedin', main).value = r.links.linkedin || '';
    renderEducation(); renderExperience(); renderProjects(); renderSkillsUI(); renderPreview();
  }

  // Education
  function renderEducation(){ const wrap = qs('#educationList', main); wrap.innerHTML=''; state.resume.education.forEach((e,i)=>{
    const div = document.createElement('div'); div.className='project-card'; div.innerHTML = `
      <input class="input edu-school" data-i="${i}" placeholder="School" value="${e.school||''}" />
      <input class="input edu-degree" data-i="${i}" placeholder="Degree" value="${e.degree||''}" />
      <button class="copy-btn delEdu" data-i="${i}">Delete</button>`;
    wrap.appendChild(div);
  }); }

  // Experience
  function renderExperience(){ const wrap = qs('#experienceList', main); wrap.innerHTML=''; state.resume.experience.forEach((ex,i)=>{
    const div = document.createElement('div'); div.className='project-card'; div.innerHTML = `
      <input class="input exp-title" data-i="${i}" placeholder="Title" value="${ex.title||''}" />
      <textarea class="exp-bullets" data-i="${i}" placeholder="Bullets (one per line)">${(ex.bullets||[]).join('\n')}</textarea>
      <button class="copy-btn delExp" data-i="${i}">Delete</button>`;
    wrap.appendChild(div);
  }); }

  // Projects
  function renderProjects(){ const wrap = qs('#projectsList', main); wrap.innerHTML=''; state.resume.projects.forEach((p,i)=>{
    const div = document.createElement('details'); div.className='project-card'; div.innerHTML = `
      <summary>${p.title||'Untitled Project'}</summary>
      <input class="input proj-title" data-i="${i}" placeholder="Project Title" value="${p.title||''}" />
      <textarea class="proj-desc" maxlength="200" data-i="${i}" placeholder="Description">${p.description||''}</textarea>
      <div class="small">Chars: <span class="counter">${(p.description||'').length}</span>/200</div>
      <input class="input proj-tech" data-i="${i}" placeholder="Tech stack (comma separated)" value="${(p.tech||[]).join(', ')}" />
      <input class="input proj-live" data-i="${i}" placeholder="Live URL" value="${p.live||''}" />
      <input class="input proj-git" data-i="${i}" placeholder="GitHub URL" value="${p.github||''}" />
      <button class="copy-btn delProj" data-i="${i}">Delete</button>`;
    wrap.appendChild(div);
  }); }

  // Skills
  function renderSkillsUI(){ qs('#techTags', main).innerHTML=''; qs('#softTags', main).innerHTML=''; qs('#toolsTags', main).innerHTML='';
    ['tech','soft','tools'].forEach(key=>{
      const arr = state.resume.skills[key]; const container = qs('#'+(key==='soft'?'softTags':key+'Tags'), main) || document.createElement('div');
      (arr||[]).forEach((s,idx)=>{ const c=document.createElement('span'); c.className='chip'; c.textContent=s; c.dataset.i=idx; c.addEventListener('click',()=>{ arr.splice(idx,1); saveState(); renderSkillsUI(); renderPreview(); }); container.appendChild(c); });
      qs('#'+(key==='tech'?'techCount':key==='soft'?'softCount':'toolsCount'), main).textContent = `(${(arr||[]).length})`;
    }); }

  // Events
  wrapper.querySelectorAll('.input,textarea').forEach(inp=>inp.addEventListener('input', ()=>{ saveFormToState(main); }));
  wrapper.querySelector('#addEdu').addEventListener('click', ()=>{ state.resume.education.push({school:'',degree:''}); saveState(); renderFromState(); });
  wrapper.querySelector('#addExp').addEventListener('click', ()=>{ state.resume.experience.push({title:'',bullets:[]}); saveState(); renderFromState(); });
  wrapper.querySelector('#addProject').addEventListener('click', ()=>{ state.resume.projects.push({title:'',description:'',tech:[],live:'',github:''}); saveState(); renderFromState(); });

  wrapper.querySelector('#suggestSkills').addEventListener('click', (e)=>{ e.target.textContent='Loading…'; setTimeout(()=>{ state.resume.skills.tech = Array.from(new Set([...state.resume.skills.tech,'TypeScript','React','Node.js','PostgreSQL','GraphQL'])); state.resume.skills.soft = Array.from(new Set([...state.resume.skills.soft,'Team Leadership','Problem Solving'])); state.resume.skills.tools = Array.from(new Set([...state.resume.skills.tools,'Git','Docker','AWS'])); saveState(); renderSkillsUI(); renderPreview(); e.target.textContent='✨ Suggest Skills'; },1000); });

  // tag inputs
  qs('#techInput', main).addEventListener('keydown', e=>{ if(e.key==='Enter'){ e.preventDefault(); const v=e.target.value.trim(); if(v){ state.resume.skills.tech.push(v); e.target.value=''; saveState(); renderSkillsUI(); renderPreview(); } } });
  qs('#softInput', main).addEventListener('keydown', e=>{ if(e.key==='Enter'){ e.preventDefault(); const v=e.target.value.trim(); if(v){ state.resume.skills.soft.push(v); e.target.value=''; saveState(); renderSkillsUI(); renderPreview(); } } });
  qs('#toolsInput', main).addEventListener('keydown', e=>{ if(e.key==='Enter'){ e.preventDefault(); const v=e.target.value.trim(); if(v){ state.resume.skills.tools.push(v); e.target.value=''; saveState(); renderSkillsUI(); renderPreview(); } } });

  // artifact upload gating
  const artifactInput = wrapper.querySelector('#artifactUpload'); const artifactStatus = wrapper.querySelector('#artifactStatus'); artifactInput.addEventListener('change', (ev)=>{ const f=ev.target.files[0]; if(f){ const key = `rb_step_${1}_artifact`; // example step storage
    const fr = new FileReader(); fr.onload = ()=>{ LS.save(key, {name:f.name, data:fr.result}); artifactStatus.textContent = `Uploaded: ${f.name}`; showToast('Artifact uploaded'); } ; fr.readAsDataURL(f); } });

  // build copy
  wrapper.querySelector('#copyLovable').addEventListener('click', ()=>{ const text = generateLovableText(); navigator.clipboard.writeText(text); showToast('Copied to clipboard'); });
  wrapper.querySelector('#buildInLovable').addEventListener('click', ()=>{ showToast('Opening Lovable (placeholder)'); });

  // copy handler for lovableText fill
  function generateLovableText(){ const r=state.resume; return `${r.personal.name}\n${r.personal.email} | ${r.personal.phone} | ${r.personal.location}\n\n${r.summary}` }

  // template picker and colors
  function setupTemplatePicker(){ const tpl = ['Classic','Modern','Minimal']; const wrap = qs('#templatePicker', main); wrap.innerHTML=''; tpl.forEach(t=>{ const d=document.createElement('div'); d.className='thumb'+(state.template===t?' active':''); d.textContent=t; d.addEventListener('click', ()=>{ state.template=t; LS.save(KEY_TEMPLATE,t); renderPreview(); setupTemplatePicker(); }); wrap.appendChild(d); }); }
  function setupColorPicker(){ const colors = [{name:'Teal',val:'hsl(168,60%,40%)'},{name:'Navy',val:'hsl(220,60%,35%)'},{name:'Burgundy',val:'hsl(345,60%,35%)'},{name:'Forest',val:'hsl(150,50%,30%)'},{name:'Charcoal',val:'hsl(0,0%,25%)'}]; const wrap = qs('#colorPicker', main); wrap.innerHTML=''; colors.forEach(c=>{ const d=document.createElement('div'); d.className='color-swatch'; d.style.background = c.val; d.addEventListener('click', ()=>{ state.color=c.val; LS.save(KEY_COLOR,c.val); document.documentElement.style.setProperty('--accent',c.val); renderPreview(); setupColorPicker(); }); if(state.color===c.val) d.style.outline='3px solid #0b6eff'; wrap.appendChild(d); }); }

  // Save and load
  function saveFormToState(container){ const r = state.resume; r.personal.name = qs('#name', container).value; r.personal.email = qs('#email', container).value; r.personal.phone = qs('#phone', container).value; r.personal.location = qs('#location', container).value; r.summary = qs('#summary', container).value; r.links.github = qs('#github', container).value; r.links.linkedin = qs('#linkedin', container).value;
    // education
    qsa('.edu-school', container).forEach(el=>{ const i=+el.dataset.i; r.education[i] = r.education[i]||{}; r.education[i].school = el.value; });
    qsa('.edu-degree', container).forEach(el=>{ const i=+el.dataset.i; r.education[i] = r.education[i]||{}; r.education[i].degree = el.value; });
    // experience
    qsa('.exp-title', container).forEach(el=>{ const i=+el.dataset.i; r.experience[i]=r.experience[i]||{}; r.experience[i].title=el.value; });
    qsa('.exp-bullets', container).forEach(el=>{ const i=+el.dataset.i; r.experience[i]=r.experience[i]||{}; r.experience[i].bullets = el.value.split('\n').map(s=>s.trim()).filter(Boolean); });
    // projects
    qsa('.proj-title', container).forEach(el=>{ const i=+el.dataset.i; r.projects[i]=r.projects[i]||{}; r.projects[i].title=el.value; });
    qsa('.proj-desc', container).forEach(el=>{ const i=+el.dataset.i; r.projects[i]=r.projects[i]||{}; r.projects[i].description=el.value; qsa('.counter', el.parentElement).forEach(c=>c.textContent = el.value.length); });
    qsa('.proj-tech', container).forEach(el=>{ const i=+el.dataset.i; r.projects[i]=r.projects[i]||{}; r.projects[i].tech = el.value.split(',').map(s=>s.trim()).filter(Boolean); });
    qsa('.proj-live', container).forEach(el=>{ const i=+el.dataset.i; r.projects[i]=r.projects[i]||{}; r.projects[i].live = el.value; });
    qsa('.proj-git', container).forEach(el=>{ const i=+el.dataset.i; r.projects[i]=r.projects[i]||{}; r.projects[i].github = el.value; });
    saveState(); renderPreview(); }

  function saveState(){ LS.save(KEY_RESUME, state.resume); LS.save(KEY_TEMPLATE, state.template); LS.save(KEY_COLOR, state.color); }

  // Delete handlers
  wrapper.addEventListener('click', (ev)=>{
    if(ev.target.classList.contains('delEdu')){ const i=+ev.target.dataset.i; state.resume.education.splice(i,1); saveState(); renderFromState(); }
    if(ev.target.classList.contains('delExp')){ const i=+ev.target.dataset.i; state.resume.experience.splice(i,1); saveState(); renderFromState(); }
    if(ev.target.classList.contains('delProj')){ const i=+ev.target.dataset.i; state.resume.projects.splice(i,1); saveState(); renderFromState(); }
  });

  // initial
  setupTemplatePicker(); setupColorPicker(); renderFromState();

  return wrapper;
}

/* ---------- Preview Page ---------- */
function previewPage(){
  const main = document.createElement('div');
  main.innerHTML = `
    <div class="route-header"><h2>Preview</h2><div class="nav"><a href="/builder">Builder</a><a href="/preview">Preview</a><a href="/proof">Proof</a></div></div>
    <div style="display:flex;gap:18px">
      <div style="flex:1">
        <div class="preview-card" id="previewCard"></div>
        <div style="margin-top:12px"><button class="copy-btn" id="printBtn">Print / Save as PDF</button><button class="copy-btn" id="copyText">Copy Resume as Text</button></div>
        <div id="exportWarning" class="small muted"></div>
      </div>
      <aside style="width:260px">
        <div class="form-section"><h4>ATS Readiness Score</h4><div id="scoreWrap"></div><div id="improvements"></div></div>
      </aside>
    </div>
  `;

  const panel = document.createElement('div'); panel.innerHTML = '<div class="small">Preview Panel</div>';
  const wrapper = PremiumLayout('Preview', main, panel);

  function render(){ const card = qs('#previewCard', wrapper); card.innerHTML = ''; card.appendChild(renderResumeForPrint(state.resume)); renderScore(); }

  qs('#printBtn', wrapper).addEventListener('click', ()=>{ showToast('PDF export ready! Check your downloads.'); window.print(); });
  qs('#copyText', wrapper).addEventListener('click', ()=>{ navigator.clipboard.writeText(generatePlainText(state.resume)); showToast('Copied resume as text'); });

  function renderScore(){ const wrap = qs('#scoreWrap', wrapper); const score = computeScore(state.resume); wrap.innerHTML = `<div class="score-circle" style="border-color:${scoreColor(score)}">${score}</div><div class="small muted">ATS Readiness Score</div>`;
    const im = qs('#improvements', wrapper); im.innerHTML = '<h4>Top 3 Improvements</h4>' + renderImprovements(state.resume).slice(0,3).map(s=>`<div class="suggestion">${s}</div>`).join(''); }

  render();
  return wrapper;
}

/* ---------- Proof Page ---------- */
function proofPage(){ const main=document.createElement('div'); main.innerHTML = `
  <div class="route-header"><h2>Proof</h2></div>
  <div class="form-section"><h4>RB Steps Status</h4><div id="rbSteps"></div></div>
  <div class="form-section"><h4>Final Links</h4>
    <input class="input" id="lovableLink" placeholder="Lovable link" />
    <input class="input" id="githubLink" placeholder="GitHub link" />
    <input class="input" id="deployLink" placeholder="Deploy link" />
    <div style="margin-top:8px"><button class="copy-btn" id="copySubmission">Copy Final Submission</button></div>
  </div>
  `;
  const panel = document.createElement('div'); panel.innerHTML = '<div class="small">Proof panel</div>';
  const wrapper = PremiumLayout('Proof', main, panel);
  const stepsWrap = qs('#rbSteps', wrapper);
  const steps = ['01-problem','02-market','03-architecture','04-hld','05-lld','06-build','07-test','08-ship'];
  steps.forEach((s,i)=>{ const div=document.createElement('div'); div.className='rb-step'; const uploaded = LS.load(`rb_step_${i+1}_artifact`, null); div.innerHTML = `<div style="display:flex;justify-content:space-between"><strong>${s}</strong><span>${uploaded? 'Uploaded':'Pending'}</span></div>`; stepsWrap.appendChild(div); });

  qs('#copySubmission', wrapper).addEventListener('click', ()=>{ const out = `Lovable: ${qs('#lovableLink', wrapper).value}\nGitHub: ${qs('#githubLink', wrapper).value}\nDeploy: ${qs('#deployLink', wrapper).value}`; navigator.clipboard.writeText(out); showToast('Final submission copied'); });
  return wrapper;
}

/* ---------- RB route rail pages (simple placeholders) ---------- */
function rbStepPage(step){ const main=document.createElement('div'); main.innerHTML = `<div class="route-header"><h2>RB — ${step}</h2></div><div class="form-section"><p class="small muted">Follow the step rail. Upload artifact to enable next.</p><input type="file" id="rbUpload" /></div>`; const panel=document.createElement('div'); panel.innerHTML=`<div class="small">Build panel for ${step}</div>`; const wrapper=PremiumLayout(`Project 3 — Step ${step}`, main, panel);
  main.querySelector('#rbUpload').addEventListener('change', e=>{ const f=e.target.files[0]; if(f){ const fr=new FileReader(); fr.onload=()=>{ LS.save(`rb_step_${rbIndexFromPath() }_artifact`,{name:f.name,data:fr.result}); showToast('Artifact uploaded'); renderRoute(); }; fr.readAsDataURL(f); } });
  return wrapper; }

function rbIndexFromPath(){ const p=routePath().split('/').filter(Boolean); const step = p[1] || ''; // expecting rb/01-problem
  const idx = { '01-problem':1,'02-market':2,'03-architecture':3,'04-hld':4,'05-lld':5,'06-build':6,'07-test':7,'08-ship':8 }[step] || 1; return idx; }

/* ---------- Rendering helpers ---------- */
function renderRoute(){ const path = routePath(); // enforce exact routes
  const mapping = {
    '/': homePage,
    '/builder': builderPage,
    '/preview': previewPage,
    '/proof': proofPage,
  };
  // RB steps
  if(path.startsWith('/rb')){
    const parts = path.split('/').filter(Boolean);
    if(parts.length===1){ // /rb/proof
      if(path==='/rb/proof'){ ROOT.innerHTML=''; ROOT.appendChild(PremiumLayout('RB Proof', proofPage(), document.createElement('div'))); return; }
    }
    // exact step pages
    const valid = ['/rb/01-problem','/rb/02-market','/rb/03-architecture','/rb/04-hld','/rb/05-lld','/rb/06-build','/rb/07-test','/rb/08-ship','/rb/proof'];
    if(!valid.includes(path)){ history.replaceState({},'', '/rb/01-problem'); return renderRoute(); }
    // gating: disallow jump ahead — simple check: only allow access if previous step artifact exists
    const stepIdx = rbIndexFromPath();
    if(stepIdx>1){ const prev = LS.load(`rb_step_${stepIdx-1}_artifact`, null); if(!prev){ // prevent access
      alert('Please complete previous step before continuing.'); history.replaceState({},'',`/rb/0${stepIdx-1}-`); return; }
    }
    ROOT.innerHTML=''; ROOT.appendChild(rbStepPage(parts[1])); return;
  }

  const pageFn = mapping[path] || (()=>{ const d=document.createElement('div'); d.textContent='Not Found'; return d; });
  ROOT.innerHTML=''; ROOT.appendChild(pageFn());
}

/* ---------- Preview rendering ---------- */
function renderResumeForPrint(r){ const node = document.createElement('div'); node.style.color='var(--text)'; node.innerHTML = `
  <div style="margin-bottom:6px"><h1 style="margin:0">${r.personal.name||''}</h1><div class="small">${r.personal.email||''} · ${r.personal.phone||''} · ${r.personal.location||''}</div></div>
  ${r.summary?`<div class="section-title">Summary</div><div>${r.summary}</div>`:''}
  ${r.education.length?`<div class="section-title">Education</div>` + r.education.map(ed=>`<div><strong>${ed.school||''}</strong> — ${ed.degree||''}</div>`).join('') : ''}
  ${r.experience.length?`<div class="section-title">Experience</div>` + r.experience.map(ex=>`<div><strong>${ex.title||''}</strong><ul>${(ex.bullets||[]).map(b=>' <li>'+b+'</li>').join('')}</ul></div>`).join('') : ''}
  ${r.projects.length?`<div class="section-title">Projects</div>` + r.projects.map(p=>`<div><strong>${p.title||''}</strong><div>${p.description||''}</div><div>${(p.tech||[]).map(t=>'<span class="chip">'+t+'</span>').join(' ')}</div></div>`).join('') : ''}
  ${((r.skills.tech||[]).length || (r.skills.soft||[]).length || (r.skills.tools||[]).length)?`<div class="section-title">Skills</div><div>${(r.skills.tech||[]).map(s=>'<span class="chip">'+s+'</span>').join(' ')} ${(r.skills.soft||[]).map(s=>'<span class="chip">'+s+'</span>').join(' ')} ${(r.skills.tools||[]).map(s=>'<span class="chip">'+s+'</span>').join(' ')}</div>`: ''}
  ${((r.links.github||'')|| (r.links.linkedin||''))?`<div class="section-title">Links</div><div class="small">${r.links.github?`GitHub: ${r.links.github}`:''} ${r.links.linkedin?`LinkedIn: ${r.links.linkedin}`:''}</div>`:''}
  `; return node; }

function generatePlainText(r){ let out = `${r.personal.name}\n${r.personal.email} | ${r.personal.phone} | ${r.personal.location}\n\n`; if(r.summary) out+=`Summary:\n${r.summary}\n\n`; if(r.education.length){ out+='Education:\n'; r.education.forEach(e=>out+=`${e.school} — ${e.degree}\n`); out+='\n'; } if(r.experience.length){ out+='Experience:\n'; r.experience.forEach(ex=>{ out+=`${ex.title}\n`; (ex.bullets||[]).forEach(b=>out+=` - ${b}\n`); }); out+='\n'; } if(r.projects.length){ out+='Projects:\n'; r.projects.forEach(p=>{ out+=`${p.title}\n${p.description}\nTech: ${(p.tech||[]).join(', ')}\n`; }); out+='\n'; } out += 'Skills:\n'; out += `Technical: ${(r.skills.tech||[]).join(', ')}\nSoft: ${(r.skills.soft||[]).join(', ')}\nTools: ${(r.skills.tools||[]).join(', ')}\n`; return out; }

/* ---------- ATS Scoring ---------- */
function computeScore(r){ let s=0; if(r.personal.name) s+=10; if(r.personal.email) s+=10; if((r.summary||'').length>50) s+=10; if((r.experience||[]).some(e=> (e.bullets||[]).length>0)) s+=15; if((r.education||[]).length>0) s+=10; if(((r.skills.tech||[]).length + (r.skills.soft||[]).length + (r.skills.tools||[]).length)>=5) s+=10; if((r.projects||[]).length>0) s+=10; if(r.personal.phone) s+=5; if(r.links.linkedin) s+=5; if(r.links.github) s+=5; if(/\b(built|led|designed|improved|developed|implemented|created|optimized)\b/i.test(r.summary)) s+=10; return Math.min(100,s); }

function scoreColor(score){ if(score<=40) return '#e74c3c'; if(score<=70) return '#f39c12'; return '#27ae60'; }

function renderImprovements(r){ const suggestions = []; if((r.projects||[]).length<2) suggestions.push('Add at least 2 projects.'); if(!((r.experience||[]).some(ex=> (ex.bullets||[]).some(b=>/
\d|%|k/i.test(b))))) suggestions.push('Add measurable impact (numbers) in bullets.'); if((r.summary||'').split(/\s+/).filter(Boolean).length<40) suggestions.push('Write a stronger summary (40–120 words).'); if(((r.skills.tech||[]).length + (r.skills.soft||[]).length + (r.skills.tools||[]).length) < 8) suggestions.push('Add more skills (target 8+).'); if(!(r.experience||[]).length) suggestions.push('Add experience or internship/project work.'); return suggestions; }

/* ---------- Helpers ---------- */
function showToast(msg, t=2000){ const d=document.createElement('div'); d.className='toast'; d.textContent=msg; document.body.appendChild(d); setTimeout(()=>d.remove(), t); }

/* ---------- Sample data loader ---------- */
function loadSample(){ state.resume = {
  personal:{name:'Alex Rivera',email:'alex@example.com',phone:'(555) 123-4567',location:'San Francisco, CA'},
  summary:'Built user-facing features and optimized performance across web platforms. Led a team and shipped measurable improvements.',
  education:[{school:'State University',degree:'B.S. Computer Science'}],
  experience:[{title:'Software Engineer',bullets:['Built a feature that improved onboarding by 23%','Led a 3-person team']}],
  projects:[{title:'Resume AI',description:'A project to create AI-assisted resumes.',tech:['React','Node.js'],live:'',github:''}],
  skills:{tech:['TypeScript','React','Node.js','PostgreSQL','GraphQL'],soft:['Team Leadership'],tools:['Git','Docker','AWS']},
  links:{github:'https://github.com/example',linkedin:'https://linkedin.com/in/example'}
}; LS.save(KEY_RESUME,state.resume); }

/* ---------- Init ---------- */
document.addEventListener('DOMContentLoaded', ()=>{
  document.documentElement.style.setProperty('--accent', state.color || 'hsl(168,60%,40%)');
  renderRoute();
});
