(() => {
  const content = window.GIFT_CONTENT;
  const $ = (s, root = document) => root.querySelector(s);
  const photos = content.photos;
  let bookIndex = 0;

  // One source of truth for the photo collection also drives the 3D scene and photobook.
  const timeline = $('#timelineList');
  content.milestones.forEach((item) => {
    const entry = document.createElement('article'); entry.className = 'timeline-entry';
    entry.innerHTML = `<span class="timeline-node">✦</span><time>${item.date}</time><h3>${item.title}</h3><p>${item.description}</p>`;
    timeline.append(entry);
  });

  function elapsedParts(start, now) {
    let years = now.getFullYear() - start.getFullYear();
    let months = now.getMonth() - start.getMonth();
    let days = now.getDate() - start.getDate();
    if (days < 0) { months--; days += new Date(now.getFullYear(), now.getMonth(), 0).getDate(); }
    if (months < 0) { years--; months += 12; }
    const anchor = new Date(start.getFullYear() + years, start.getMonth() + months, start.getDate());
    const remainder = Math.max(0, now - anchor);
    const hours = Math.floor(remainder / 3600000); const minutes = Math.floor(remainder / 60000) % 60; const seconds = Math.floor(remainder / 1000) % 60;
    return [years, months, days, hours, minutes, seconds];
  }
  const units = ['Years', 'Months', 'Days', 'Hours', 'Minutes', 'Seconds'];
  function updateTime() {
    const now = new Date(); const since = new Date(2026, 3, 26, 0, 0, 0);
    $('#relationshipTimer').innerHTML = elapsedParts(since, now).map((n, i) => `<div class="time-unit"><strong>${String(n).padStart(2, '0')}</strong><span>${units[i]}</span></div>`).join('');
    let next = new Date(now.getFullYear(), now.getMonth(), 26);
    if (now >= next) next = new Date(now.getFullYear(), now.getMonth() + 1, 26);
    const ms = next - now; const d = Math.floor(ms / 86400000); const h = Math.floor(ms / 3600000) % 24; const m = Math.floor(ms / 60000) % 60; const s = Math.floor(ms / 1000) % 60;
    $('#anniversaryCountdown').textContent = `${d} days · ${h} hrs · ${m} min · ${s} sec`;
  }
  updateTime(); setInterval(updateTime, 1000);

  // DOM photo cards are reliable on phones and keep every memory directly tappable.
  const shell = $('#galaxyShell'), memoryField = $('#memoryField');
  let rotX = -0.12, rotY = 0, zoom = 1, smoothZoom = 1, focus = false, focusAmount = 0, dragging = false, lastX = 0, lastY = 0, pointerStartX = 0, pointerStartY = 0, pinchStart = null, raf = 0;
  const positions = [
    [-6.2, 2.9, -0.8], [-2.1, 3.1, 1.2], [2.1, 3.1, -1.3], [6.2, 2.9, 0.9],
    [-6.0, 1.0, 1.6], [-2.0, 0.9, -1.8], [2.0, 0.9, 1.3], [6.0, 1.0, -0.6],
    [-6.0, -1.0, 0.8], [-2.0, -1.1, -1.6], [2.0, -1.1, 1.8], [6.0, -1.0, -0.9],
    [-4.0, -2.9, -1.4], [0.0, -3.0, 1.5], [4.0, -2.9, -0.4]
  ];
  const cardData = photos.map((photo, index) => {
    const [x, y, z] = positions[index] || [0, 0, 0];
    const card = document.createElement('button');
    card.type = 'button';
    card.className = 'memory-card';
    card.setAttribute('aria-label', `${photo.caption}. Open photo ${index + 1} of ${photos.length}`);
    const image = document.createElement('img');
    image.src = photo.image;
    image.alt = photo.caption;
    image.loading = 'eager';
    image.decoding = 'async';
    image.addEventListener('error', () => card.classList.add('image-error'), { once: true });
    card.append(image);
    card.addEventListener('click', () => openPhoto(index));
    memoryField.append(card);
    return { card, index, x, y, z, angle: Math.sin(index * 2.7) * 8, phase: index * 1.73 };
  });
  function renderGalaxy(ms) {
    if (!document.hidden) {
      const width = shell.clientWidth, height = shell.clientHeight;
      const viewY = rotY + (dragging ? 0 : 0.000035 * ms);
      const cy = Math.cos(viewY), sy = Math.sin(viewY), cx = Math.cos(rotX), sx = Math.sin(rotX);
      const horizontalLayout = Math.max(.35, Math.min(1, (width / height) / 1.8 * .9));
      const verticalLayout = Math.min(1, height / 580);
      smoothZoom += (zoom - smoothZoom) * .12;
      focusAmount += ((focus ? 1 : 0) - focusAmount) * .09;
      cardData.forEach((item) => {
        const drift = ms * .00018 + item.phase;
        const x = item.x * horizontalLayout + Math.sin(drift) * .055;
        const y = item.y * verticalLayout + Math.cos(drift * .83) * .045;
        const z = item.z + Math.sin(drift * .61) * .11;
        const rx = x * cy - z * sy;
        const rz = x * sy + z * cy;
        const ry = y * cx - rz * sx;
        const depth = Math.max(3.2, 8 - (y * sx + z * cy));
        const perspective = 1.55 / depth * smoothZoom * (1 + focusAmount * .32);
        const scale = Math.max(.72, Math.min(1.2, perspective * 7));
        item.card.style.left = `${width / 2 + rx * perspective * height / 2}px`;
        item.card.style.top = `${height / 2 - ry * perspective * height / 2}px`;
        item.card.style.transform = `translate(-50%, -50%) rotate(${item.angle}deg) scale(${scale})`;
        item.card.style.opacity = String(Math.max(.66, Math.min(1, 1.18 - depth * .035)));
        item.card.style.zIndex = String(Math.round(180 - depth * 10));
      });
    }
    raf = requestAnimationFrame(renderGalaxy);
  }
  raf = requestAnimationFrame(renderGalaxy);

  shell.addEventListener('pointerdown', e => { if (e.target.closest('button')) return; dragging=true; lastX=e.clientX; lastY=e.clientY; pointerStartX=e.clientX; pointerStartY=e.clientY; shell.setPointerCapture(e.pointerId); });
  shell.addEventListener('pointermove', e => { if(!dragging)return; rotY+=(e.clientX-lastX)*.007; rotX=Math.max(-1.15,Math.min(1.15,rotX+(e.clientY-lastY)*.006)); lastX=e.clientX; lastY=e.clientY; });
  shell.addEventListener('pointerup', () => { dragging=false; });
  shell.addEventListener('wheel', e => { e.preventDefault(); zoom=Math.max(.65,Math.min(1.8,zoom*(e.deltaY>0?.91:1.1))); },{passive:false});
  shell.addEventListener('touchstart',e=>{if(e.touches.length===2)pinchStart=Math.hypot(e.touches[0].clientX-e.touches[1].clientX,e.touches[0].clientY-e.touches[1].clientY);},{passive:true});
  shell.addEventListener('touchmove',e=>{if(e.touches.length===2&&pinchStart){const d=Math.hypot(e.touches[0].clientX-e.touches[1].clientX,e.touches[0].clientY-e.touches[1].clientY);zoom=Math.max(.65,Math.min(1.8,zoom*(d/pinchStart)));pinchStart=d;}},{passive:true});
  shell.addEventListener('touchend',()=>{pinchStart=null;});
  document.querySelectorAll('[data-zoom]').forEach(b=>b.addEventListener('click',()=>zoom=Math.max(.65,Math.min(1.8,zoom*(b.dataset.zoom==='in'?1.16:.86)))));
  $('#resetView').addEventListener('click',()=>{rotX=-.12;rotY=0;zoom=1;focus=false;$('#centerStar').classList.remove('focused');});
  $('#centerStar').addEventListener('click',()=>{focus=!focus;$('#centerStar').classList.toggle('focused',focus);});

  function openPhoto(i) { const item=photos[i]; if(!item)return; $('#modalImage').src=item.image; $('#modalTitle').textContent=item.caption; $('#modalDate').textContent=item.date||''; $('#modalDescription').textContent=item.description||''; $('#photoModal').classList.remove('hidden'); }
  function closePhoto(){ $('#photoModal').classList.add('hidden'); }
  $('#closePhoto').addEventListener('click',closePhoto); $('#photoModal').addEventListener('click',e=>{if(e.target===$('#photoModal'))closePhoto();}); document.addEventListener('keydown',e=>{if(e.key==='Escape')closePhoto();});

  function renderBook() { const p=photos[bookIndex]; $('#bookImage').src=p.image; $('#bookImage').alt=p.caption; $('#bookCaption').textContent=p.caption; $('#bookDescription').textContent=p.description||''; $('#bookDate').textContent=p.date||''; $('#bookIndex').textContent=`${String(bookIndex+1).padStart(2,'0')} / ${String(photos.length).padStart(2,'0')}`; }
  function setMode(book) { $('#photobook').classList.toggle('hidden',!book); shell.classList.toggle('hidden',book); $('#universeMode').classList.toggle('active',!book); $('#photobookMode').classList.toggle('active',book); if(book)renderBook(); }
  $('#bookMode').addEventListener('click',()=>{setMode(true);$('#photobook').scrollIntoView({behavior:'smooth',block:'center'});}); $('#photobookMode').addEventListener('click',()=>setMode(true)); $('#universeMode').addEventListener('click',()=>setMode(false)); $('#bookPrev').addEventListener('click',()=>{bookIndex=(bookIndex+photos.length-1)%photos.length;renderBook();}); $('#bookNext').addEventListener('click',()=>{bookIndex=(bookIndex+1)%photos.length;renderBook();});
  $('#bookImage').addEventListener('click',()=>openPhoto(bookIndex)); $('#bookImage').addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();openPhoto(bookIndex);}});

  // Enter click is the only point that attempts audio playback; a missing MP3 remains graceful.
  const audio=$('#backgroundMusic'), musicButton=$('#musicButton'); let musicAvailable=true; audio.volume=Number($('#musicVolume').value);
  $('#musicVolume').addEventListener('input',e=>{audio.volume=Number(e.target.value);});
  async function toggleMusic() { if(!musicAvailable){musicButton.setAttribute('aria-label','Music file unavailable');return;} if(audio.paused){try{await audio.play();$('#musicIcon').textContent='♫';musicButton.classList.add('playing');musicButton.setAttribute('aria-label','Pause music');}catch{musicAvailable=false;$('#musicIcon').textContent='♪';musicButton.setAttribute('aria-label','Music file unavailable');}}else{audio.pause();$('#musicIcon').textContent='♪';musicButton.classList.remove('playing');musicButton.setAttribute('aria-label','Play music');} }
  audio.addEventListener('error',()=>{musicAvailable=false;$('#musicIcon').textContent='♪';musicButton.setAttribute('aria-label','Music file unavailable');musicButton.title='Check public/audio/1000x.m4a';}); musicButton.addEventListener('click',toggleMusic);
  $('#enterButton').addEventListener('click',()=>{document.body.classList.add('entered');$('#our-universe').scrollIntoView({behavior:'smooth'});toggleMusic();});

  $('#openLetter').addEventListener('click',e=>{const button=e.currentTarget;button.classList.add('opened');button.setAttribute('aria-expanded','true');button.disabled=true;setTimeout(()=>{button.classList.add('hidden');const paper=$('#letterPaper');paper.classList.remove('hidden');paper.classList.add('writing');paper.querySelectorAll('.letter-body p').forEach((p,i)=>p.style.setProperty('--line',i));paper.scrollIntoView({behavior:'smooth',block:'start'});},650);});
  $('#openGreeting').addEventListener('click',e=>{const button=e.currentTarget;button.classList.add('hidden');const card=$('#greetingCard');card.classList.remove('hidden');card.classList.add('revealing');card.querySelectorAll('p:not(.eyebrow)').forEach((p,i)=>p.style.setProperty('--line',i));card.scrollIntoView({behavior:'smooth',block:'center'});});
  $('#bouquetGif').addEventListener('error',()=>{$('#bouquetGif').classList.add('hidden');$('#gifHelp').classList.remove('hidden');});

  const starField=$('#skyStars'); for(let i=0;i<76;i++){const s=document.createElement('i');s.style.left=`${(i*47+11)%100}%`;s.style.top=`${(i*73+7)%100}%`;s.style.animationDelay=`-${(i%11)*.37}s`;if(i%6===0)s.classList.add('glitter');starField.append(s);}
  const bouquet=new IntersectionObserver(entries=>entries.forEach(e=>{if(e.isIntersecting)e.target.classList.add('revealed');}),{threshold:.18}); bouquet.observe($('.bouquet-stage'));
  document.querySelectorAll('.topbar nav a').forEach(a=>a.addEventListener('click',()=>document.body.classList.add('entered')));
  window.addEventListener('pagehide',()=>cancelAnimationFrame(raf));
})();
