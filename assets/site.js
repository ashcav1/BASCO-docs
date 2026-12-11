(() => {
  'use strict';
  const $ = (q, root=document) => root.querySelector(q);
  const $$ = (q, root=document) => [...root.querySelectorAll(q)];
  const read = (key, fallback=null) => {try{return JSON.parse(localStorage.getItem(key)) ?? fallback;}catch{return fallback;}};
  const write = (key, value) => {try{localStorage.setItem(key,JSON.stringify(value));}catch{}};
  const path = location.pathname.split('/').pop() || 'index.html';
  const scope = location.pathname.slice(0,location.pathname.lastIndexOf('/')+1);
  const prefix = 'basco:manual:'+scope;
  const previous = read(prefix+':last');
  const positions = read(prefix+':positions',{});
  const title = document.body.dataset.pageTitle || document.title.replace(' · BASCO','');
  const resume = $('.resume');
  if (resume && previous && previous.path !== path && !previous.path.startsWith('source-')) {
    resume.replaceChildren(document.createTextNode('Continue reading: '));
    const a=document.createElement('a'); a.href=previous.path; a.textContent=previous.title+' ↗';
    a.addEventListener('click',()=>sessionStorage.setItem(prefix+':resume',previous.path));resume.append(a);resume.classList.add('visible');
  }
  const save = () => {
    positions[path] = {y:window.scrollY,hash:location.hash};write(prefix+':positions',positions);
    write(prefix+':last',{path,title,y:window.scrollY});
  };
  let saveTimer;
  const scroll = () => {
    clearTimeout(saveTimer);saveTimer=setTimeout(save,180);
    const max=document.documentElement.scrollHeight-innerHeight;
    const progress=$('.reading-progress');if(progress)progress.style.width=(max>0?100*scrollY/max:0)+'%';
  };
  addEventListener('scroll',scroll,{passive:true});addEventListener('pagehide',save);
  const navType=performance.getEntriesByType('navigation')[0]?.type;
  let wantsResume=false;try{wantsResume=sessionStorage.getItem(prefix+':resume')===path;sessionStorage.removeItem(prefix+':resume');}catch{}
  if ('scrollRestoration' in history)history.scrollRestoration='manual';
  // The place to return to, kept now: a save on load would otherwise overwrite it with the top.
  const resumeY=(navType==='back_forward'||wantsResume)&&positions[path]?positions[path].y:null;
  const revealHash = () => {
    let target;try{target=document.getElementById(decodeURIComponent(location.hash.slice(1)));}catch{return;}
    if(!target)return;let node=target.parentElement,opened=false;
    while(node){if(node.tagName==='DETAILS'&&!node.open){node.open=true;opened=true;}node=node.parentElement;}
    if(opened)requestAnimationFrame(()=>target.scrollIntoView({block:'start'}));
  };
  revealHash();addEventListener('hashchange',revealHash);
  $$('[data-back]').forEach(b=>b.addEventListener('click',()=>{if(history.length>1)history.back();else location.href='index.html';}));
  $$('[data-forward]').forEach(b=>b.addEventListener('click',()=>history.forward()));
  $$('[data-top]').forEach(b=>b.addEventListener('click',e=>{e.preventDefault();window.scrollTo({top:0,behavior:'smooth'});}));
  $$('[data-print]').forEach(b=>b.addEventListener('click',e=>{e.preventDefault();print();}));
  const menu=$('[data-menu]');
  const closeMenu=()=>{document.body.classList.remove('nav-open');menu?.setAttribute('aria-expanded','false');};
  menu?.addEventListener('click',()=>{const open=document.body.classList.toggle('nav-open');menu.setAttribute('aria-expanded',String(open));});
  $('.mobile-backdrop')?.addEventListener('click',closeMenu);
  $$('.nav-group').forEach(group=>{
    const key=prefix+':nav:'+group.dataset.group;
    if (!$('[aria-current=page]',group) && read(key)!==null) group.open=read(key);
    group.addEventListener('toggle',()=>write(key,group.open));
  });
  const activeNav=$('.sidebar a[aria-current=page]');if(activeNav){const nav=$('.sidebar nav');nav.scrollTop=Math.max(0,activeNav.offsetTop-230);}
  $('[data-theme-toggle]')?.addEventListener('click',()=>{
    const dark=document.documentElement.dataset.theme==='dark';document.documentElement.dataset.theme=dark?'light':'dark';
    write('basco:manual:theme',dark?'light':'dark');
    $('[data-theme-toggle]').setAttribute('aria-label',dark?'Use dark theme':'Use light theme');
  });
  $$('pre').filter(p=>!p.closest('.source-code')&&!p.classList.contains('math-source')).forEach(pre=>{
    const wrap=document.createElement('div');wrap.className='code-wrap';pre.before(wrap);wrap.append(pre);
    const button=document.createElement('button');button.type='button';button.className='copy-code';button.textContent='Copy';button.setAttribute('aria-label','Copy code');
    button.addEventListener('click',async()=>{
      const code=pre.textContent;button.textContent='Copying…';button.disabled=true;
      try{if(navigator.clipboard&&isSecureContext)await Promise.race([navigator.clipboard.writeText(code),new Promise((_,reject)=>setTimeout(()=>reject(Error('Clipboard unavailable')),800))]);else{const t=document.createElement('textarea');t.value=code;document.body.append(t);t.select();const ok=document.execCommand('copy');t.remove();if(!ok)throw Error('copy unavailable');}button.textContent='Copied';}
      catch{button.textContent='Select & copy';const r=document.createRange();r.selectNodeContents(pre);getSelection().removeAllRanges();getSelection().addRange(r);}
      button.disabled=false;setTimeout(()=>button.textContent='Copy',1800);
    });wrap.append(button);
  });
  $$('.article h2[id],.article h3[id]').forEach(h=>{
    const a=document.createElement('a');a.href='#'+h.id;a.className='section-link';a.textContent='#';a.setAttribute('aria-label','Link to '+h.textContent);h.append(a);
  });
  const sections=$$('.article h2[id],.article h3[id]');
  if ('IntersectionObserver' in window){const observer=new IntersectionObserver(entries=>{
    entries.forEach(entry=>{if(entry.isIntersecting){$$('.toc a.active').forEach(a=>a.classList.remove('active'));const a=$('.toc a[href="#'+CSS.escape(entry.target.id)+'"]');a?.classList.add('active');}});
  },{rootMargin:'-90px 0px -65% 0px'});sections.forEach(s=>observer.observe(s));}
  const filter=$('[data-api-filter]');let tier='public';
  const filterAPI=()=>{
    const q=(filter?.value||'').toLowerCase().trim();let count=0;
    $$('[data-api-entry]').forEach(row=>{const match=(tier==='all'||row.dataset.tier===tier)&&(!q||q.split(/\s+/).every(word=>row.dataset.search.includes(word)));row.hidden=!match;if(match)count++;});
    const n=$('[data-api-count]');if(n)n.textContent=count+' matching entries';
  };
  $$('button[data-tier]').forEach(button=>button.addEventListener('click',()=>{
    tier=button.dataset.tier;$$('button[data-tier]').forEach(b=>b.setAttribute('aria-pressed',String(b===button)));filterAPI();
    const params=new URLSearchParams(location.search);params.set('tier',tier);history.replaceState(history.state,'',path+'?'+params);
  }));
  if(filter){const params=new URLSearchParams(location.search);tier=params.get('tier')||'public';if(!['public','advanced','internal','legacy','all'].includes(tier))tier='public';filter.value=params.get('q')||'';$$('button[data-tier]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.tier===tier)));filter.addEventListener('input',filterAPI);filterAPI();}
  const dialog=$('#search-dialog'),query=$('#search-input'),results=$('#search-results');let selected=-1;
  const openSearch=()=>{if(!dialog)return;if(!dialog.open)dialog.showModal();query.focus();renderSearch();};
  const closeSearch=()=>dialog?.close();
  $$('[data-search-open]').forEach(b=>b.addEventListener('click',openSearch));$('[data-search-close]')?.addEventListener('click',closeSearch);
  dialog?.addEventListener('click',e=>{if(e.target===dialog)closeSearch();});
  let searchEngine;
  const renderSearch=()=>{
    if(!query||!results)return;
    searchEngine ||= window.BASCO_SEARCH_ENGINE?.create(window.BASCO_SEARCH||[]);
    results.replaceChildren();selected=-1;
    const items=searchEngine?.search(query.value)||[];
    items.forEach((item,i)=>{
      const a=document.createElement('a');a.className='search-result';a.href=item.url;a.id='search-result-'+i;
      const strong=document.createElement('strong');strong.textContent=item.title;
      const small=document.createElement('small');small.textContent=[item.type,item.chapter,item.snippet||item.description].filter(Boolean).join(' · ');
      a.append(strong,small);results.append(a);
    });
    if(!items.length){const p=document.createElement('div');p.className='empty-search';p.textContent='No matches. Try a class name, parameter, observable or task.';results.append(p);}
  };
  query?.addEventListener('input',renderSearch);
  query?.addEventListener('keydown',e=>{const items=$$('.search-result',results);if(['ArrowDown','ArrowUp'].includes(e.key)){e.preventDefault();if(!items.length)return;selected=selected<0?(e.key==='ArrowDown'?0:items.length-1):(selected+(e.key==='ArrowDown'?1:-1)+items.length)%items.length;items.forEach((a,i)=>a.classList.toggle('selected',i===selected));items[selected]?.scrollIntoView({block:'nearest'});}else if(e.key==='Enter'&&items.length){e.preventDefault();location.href=items[Math.max(selected,0)].href;}});
  addEventListener('keydown',e=>{if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='k'){e.preventDefault();openSearch();}if(e.key==='Escape')closeMenu();if(e.key==='/'&&!['INPUT','TEXTAREA','SELECT'].includes(document.activeElement.tagName)&&!dialog?.open){e.preventDefault();openSearch();}});
  // Equations: display blocks (```math) and inline ones (\( ... \) in the text).
  const typeset=root=>{
    if(!window.katex)return;
    $$('pre code.language-math,pre code.language-latex,.math-source',root).forEach(code=>{const target=document.createElement('div');target.className='math-display';try{katex.render(code.textContent,target,{displayMode:true,throwOnError:false,strict:'ignore'});const wrap=code.closest('.code-wrap')||code.closest('pre')||code;wrap.replaceWith(target);}catch{}});
    $$('.math-inline:not([data-done])',root).forEach(span=>{try{katex.render(span.textContent,span,{displayMode:false,throwOnError:false,strict:'ignore'});span.dataset.done='1';}catch{}});
  };
  typeset(document);

  // Link previews. A link in the text to another part of the manual opens that part in a box
  // over the page, so the reader does not lose their place. "Open page" goes there, and the
  // page it opens shows a "Back to ..." button that returns to the same place here.
  const pages=new Map();
  const fetchPage=url=>{
    if(!pages.has(url))pages.set(url,fetch(url).then(r=>{if(!r.ok)throw Error(String(r.status));return r.text();}).then(t=>new DOMParser().parseFromString(t,'text/html')));
    return pages.get(url);
  };
  const isHeading=node=>/^H[1-6]$/.test(node.tagName);
  // The piece of a page to show: a section (its heading and the text up to the next heading
  // of the same or a higher level), any other element with that id, or the page's opening.
  const excerpt=(doc,id)=>{
    const box=document.createElement('div');
    const article=doc.querySelector('.article');if(!article)return null;
    const target=id?doc.getElementById(id):null;
    if(id&&!target)return null;
    if(!target){
      for(const node of article.children){if(node.matches('h2,.page-pager,.site-footer'))break;if(node.matches('h1,.resume'))continue;box.append(node.cloneNode(true));}
    }else if(!isHeading(target)){box.append(target.cloneNode(true));}
    else{
      const level=+target.tagName[1];box.append(target.cloneNode(true));let shown=0;
      for(let node=target.nextElementSibling;node;node=node.nextElementSibling){
        if(isHeading(node)&&(+node.tagName[1]<=level||(shown>0&&level===2)))break;
        if(node.matches('.page-pager,.site-footer'))break;
        box.append(node.cloneNode(true));if(!isHeading(node))shown++;
      }
    }
    return box;
  };
  const here=new URL(location.href);
  const previewTarget=a=>{
    if(!a.closest('.article,.preview-body')||a.closest('.page-pager,.toc,.resume,.site-footer,.preview-head'))return null;
    if(a.target||a.hasAttribute('download')||a.classList.contains('section-link'))return null;
    const href=a.getAttribute('href');if(!href||href==='#')return null;
    let url;try{url=new URL(a.href);}catch{return null;}
    if(url.origin!==here.origin||!url.pathname.endsWith('.html'))return null;
    const folder=p=>p.slice(0,p.lastIndexOf('/')+1);
    if(folder(url.pathname)!==folder(here.pathname))return null;
    const file=url.pathname.split('/').pop();
    if(['viewer.html','handbook.html'].includes(file))return null;
    return url;
  };
  const backTo=(url,title)=>{try{sessionStorage.setItem('basco:manual:return',JSON.stringify({path,title,y:scrollY,to:url.pathname.split('/').pop()}));}catch{}};
  let preview=null,trail=[];
  const closePreview=()=>{preview?.remove();preview=null;trail=[];document.removeEventListener('keydown',previewKeys);};
  const previewKeys=e=>{if(e.key==='Escape')closePreview();};
  const showPreview=async(url,anchor,again=false)=>{
    const file=url.pathname.split('/').pop();
    let doc;
    if(file===path)doc=document;
    else{try{doc=await fetchPage(url.href.split('#')[0]);}catch{location.href=url.href;return;}}
    const id=decodeURIComponent(url.hash.slice(1));
    const content=excerpt(doc,id);
    if(!content||!content.textContent.trim()){location.href=url.href;return;}
    $$('[id]',content).forEach(n=>{n.dataset.id=n.id;n.removeAttribute('id');});
    $$('.section-link,.copy-code',content).forEach(n=>n.remove());
    $$('a[href^="#"]',content).forEach(n=>n.setAttribute('href',file+n.getAttribute('href')));
    const pageTitle=doc.body?.dataset.pageTitle||file;
    const heading=content.querySelector('h1,h2,h3,h4,h5,h6');
    if(!preview){
      preview=document.createElement('div');preview.className='preview';preview.setAttribute('role','dialog');
      preview.innerHTML='<div class="preview-head"><button type="button" class="preview-back" aria-label="Back in this box" title="Back">‹</button><span class="preview-where"></span><a class="preview-open">Open page →</a><button type="button" class="preview-close" aria-label="Close" title="Close (Esc)">×</button></div><div class="preview-body"></div>';
      document.body.append(preview);
      $('.preview-close',preview).addEventListener('click',closePreview);
      $('.preview-back',preview).addEventListener('click',()=>{trail.pop();const last=trail.pop();if(last)showPreview(last.url,last.anchor,true);});
      $('.preview-open',preview).addEventListener('click',e=>{if(e.metaKey||e.ctrlKey||e.shiftKey)return;backTo(new URL(e.currentTarget.href),title);});
      document.addEventListener('keydown',previewKeys);
      setTimeout(()=>document.addEventListener('click',outside,{capture:true}),0);
    }
    trail.push({url,anchor});
    $('.preview-back',preview).hidden=trail.length<2;
    $('.preview-where',preview).textContent=pageTitle+(heading&&id?' › '+heading.textContent.replace(/#$/,''):'');
    preview.setAttribute('aria-label','Preview: '+$('.preview-where',preview).textContent);
    const open=$('.preview-open',preview);open.href=url.href;open.hidden=file===path&&!id;
    const body=$('.preview-body',preview);body.replaceChildren(...content.childNodes);body.scrollTop=0;typeset(body);
    place(again?preview:anchor);
    preview.focus?.();
  };
  const place=anchor=>{
    const narrow=innerWidth<760;preview.classList.toggle('preview-sheet',narrow);
    if(narrow){preview.style.left=preview.style.top='';return;}
    if(anchor===preview){
      // A link followed inside the box, or Back: keep the box where it is, inside the window.
      const max=Math.min(innerHeight*0.6,520),need=Math.min(max,$('.preview-head',preview).offsetHeight+$('.preview-body',preview).scrollHeight);
      const top=Math.max(16,Math.min(parseFloat(preview.style.top)||16,innerHeight-16-need));
      preview.style.top=top+'px';preview.style.maxHeight=Math.min(max,innerHeight-top-16)+'px';return;
    }
    const r=anchor.getBoundingClientRect(),w=Math.min(620,innerWidth-32);
    preview.style.width=w+'px';
    preview.style.left=Math.max(16,Math.min(r.left,innerWidth-w-16))+'px';
    // Open below the link if there is room, else above; never past the edge of the window.
    const below=innerHeight-r.bottom-24,above=r.top-24,max=Math.min(innerHeight*0.6,520);
    const down=below>=Math.min(max,320)||below>=above,room=Math.max(160,Math.min(max,down?below:above));
    preview.style.maxHeight=room+'px';
    preview.style.top=(down?r.bottom+8:Math.max(16,r.top-8-Math.min(room,preview.offsetHeight||room)))+'px';
  };
  const outside=e=>{if(preview&&!preview.contains(e.target)&&!e.target.closest?.('a')){closePreview();document.removeEventListener('click',outside,{capture:true});}};
  document.addEventListener('click',e=>{
    if(e.defaultPrevented||e.button!==0||e.metaKey||e.ctrlKey||e.shiftKey||e.altKey)return;
    const a=e.target.closest?.('a');if(!a)return;
    if(a.classList.contains('preview-open'))return;
    const url=previewTarget(a);if(!url)return;
    e.preventDefault();showPreview(url,a.closest('.preview-body')?preview:a);
  });
  addEventListener('resize',()=>{if(preview)place(preview);});
  $$('.article a').forEach(a=>{if(previewTarget(a))a.classList.add('previewable');});

  // "Back to ...": shown on a page opened from a preview; returns to the same place.
  let ret=null;try{ret=JSON.parse(sessionStorage.getItem('basco:manual:return'));}catch{}
  if(ret&&ret.to===path&&ret.path!==path){
    const pill=document.createElement('div');pill.className='return-pill no-print';
    const go=document.createElement('a');go.href=ret.path;go.textContent='← Back to '+ret.title;
    go.addEventListener('click',e=>{e.preventDefault();positions[ret.path]={y:ret.y,hash:''};write(prefix+':positions',positions);try{sessionStorage.removeItem('basco:manual:return');sessionStorage.setItem(prefix+':resume',ret.path);}catch{}
      if(document.referrer&&new URL(document.referrer).pathname.endsWith('/'+ret.path)&&history.length>1)history.back();else location.href=ret.path;});
    const x=document.createElement('button');x.type='button';x.textContent='×';x.setAttribute('aria-label','Hide');
    x.addEventListener('click',()=>{pill.remove();try{sessionStorage.removeItem('basco:manual:return');}catch{}});
    pill.append(go,x);document.body.append(pill);
  }
  // Return to the saved place once the equations are typeset and the page has its height.
  if(resumeY!==null){window.scrollTo({top:resumeY,behavior:'instant'});requestAnimationFrame(()=>window.scrollTo({top:resumeY,behavior:'instant'}));}
  scroll();
})();
