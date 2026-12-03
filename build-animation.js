(() => {
  const replay = document.querySelector('.replay-build');
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  if (!document.createElement('canvas').getContext('2d')) return;

  // These are the real page elements. Keeping their boxes in the document
  // lets the builders work against the layout at the visitor's viewport size.
  const targets = {
    frame: '.mast .brand, .mast nav, .mast .contact-link, .intro .button, .availability, .index-label, .index-link, .ticker, .services details, .toolkit, .process li, #studio .studio, #enquiry, footer',
    type: '.hero-rule, .portfolio-type, .hello, #name, .lead, .hero-side > p, .section-head, .project-line, .work-grid article > p, #services .split > div:first-child, .about > div:first-child, .about-intro, .about > div:nth-child(2) > .label, .process-title, #contact .split > div:first-child',
    image: '.portrait, .project-shot'
  };
  const builders = [
    {name: 'Aster', color: '#ff735c'},
    {name: 'Indigo', color: '#a3a0ff'},
    {name: 'Mint', color: '#8fdec3'},
    {name: 'Amber', color: '#ffd46e'},
    {name: 'Sky', color: '#6ed5ff'},
    {name: 'Rose', color: '#ff9fc8'},
    {name: 'Peach', color: '#ffb187'},
    {name: 'Lime', color: '#c4ed77'},
    {name: 'Iris', color: '#dab3ff'}
  ];
  const clamp = (v, min, max) => Math.max(min, Math.min(max, v));
  const ease = p => p * p * (3 - 2 * p);
  const lerp = (a, b, t) => a + (b - a) * t;
  let stopBuild;

  const segmenter = typeof Intl.Segmenter === 'function'
    ? new Intl.Segmenter(undefined, {granularity: 'grapheme'}) : null;

  function prepareTyping(element) {
    const strokes = [];
    const originals = [];
    const walker = document.createTreeWalker(element, NodeFilter.SHOW_TEXT);
    const nodes = [];
    while (walker.nextNode()) nodes.push(walker.currentNode);
    const range = document.createRange();
    for (const node of nodes) {
      const parent = node.parentElement;
      if (!node.data.trim() || parent.closest('defs, option, textarea, script, style, .reg')) continue;
      range.selectNodeContents(node);
      if (!range.getBoundingClientRect().width) continue;

      // Keep each original text run in place to preserve flex items, line breaks
      // and the width of the stretched SVG lettering throughout the build.
      const svg = parent.namespaceURI === 'http://www.w3.org/2000/svg';
      const inline = () => svg ? document.createElementNS(parent.namespaceURI, 'tspan')
                              : document.createElement('build-run');
      const run = inline();
      const characters = segmenter ? Array.from(segmenter.segment(node.data), item => item.segment)
                                   : Array.from(node.data);
      const mirror = svg && parent.previousElementSibling;
      for (const [index, character] of characters.entries()) {
        const glyph = inline();
        glyph.textContent = character;
        glyph.style.opacity = '0';
        run.append(glyph);
        // Only the poster's superimposed fill and outline share a keystroke.
        if (mirror && strokes[index]) strokes[index].glyphs.push(glyph);
        else strokes.push({character, glyphs:[glyph]});
      }
      node.replaceWith(run);
      originals.push({node, run});
    }
    if (element.classList.contains('ticker')) {
      // Both repeated spans occupy different positions. Keep all their glyphs
      // masked and type the visible ones in left-to-right order.
      const edge = element.getBoundingClientRect().right;
      const outside = strokes.findIndex(({glyphs}) => glyphs[0].getBoundingClientRect().left >= edge);
      if (outside >= 0) strokes.length = outside;
    }
    return {strokes, originals, index:0, next:0, caret:null};
  }

  function restoreTyping(job) {
    if (!job.typing) return;
    for (const {node, run} of job.typing.originals) run.replaceWith(node);
    job.typing = null;
  }

  function startBuild() {
    if (motion.matches || stopBuild) return;
    const overlay = document.createElement('canvas');
    overlay.className = 'build-overlay';
    overlay.setAttribute('aria-hidden', 'true');
    const ctx = overlay.getContext('2d');
    if (!ctx) return;
    const controls = document.createElement('div');
    controls.className = 'build-controls';
    controls.innerHTML = '<span aria-hidden="true"></span><button type="button">Skip build</button>';
    const status = controls.firstChild;
    const skip = controls.lastChild;
    const events = new AbortController();
    const options = { signal: events.signal };
    const root = document.documentElement;
    const originalFocus = document.activeElement;
    const w = root.clientWidth;
    const h = innerHeight;
    const scale = Math.min(devicePixelRatio || 1, 2);
    overlay.width = Math.round(w * scale);
    overlay.height = Math.round(h * scale);
    ctx.scale(scale, scale);
    const jobs = [];
    for (const [kind, selector] of Object.entries(targets)) {
      document.querySelectorAll(selector).forEach(element => {
        const rect = element.getBoundingClientRect();
        if (rect.width && rect.height) jobs.push({element, kind, top: rect.top + scrollY, left: rect.left});
      });
    }
    if (!jobs.length) return;
    jobs.sort((a,b) => a.top - b.top || a.left - b.left);
    const surfaces = document.querySelectorAll('.paper, .contact');
    const crew = builders.map(builder => ({...builder, x:w/2, y:h*.45}));
    const labels = [];
    let raf = 0, cursor = 0;
    let restoreFocus = false;
    root.classList.add('build-running');
    jobs.forEach(({element}) => element.classList.add('build-pending'));
    surfaces.forEach(section => section.classList.add('build-unpainted'));
    document.body.append(overlay, controls);
    window.scrollTo({top:0, behavior:'instant'});
    function finish() {
      if (!stopBuild) return;
      cancelAnimationFrame(raf);
      events.abort();
      root.classList.remove('build-running');
      for (const job of jobs) {
        restoreTyping(job);
        const element = job.element;
        element.classList.remove('build-pending');
        element.style.removeProperty('clip-path');
      }
      surfaces.forEach(section => section.classList.remove('build-unpainted'));
      restoreFocus = document.activeElement === skip;
      controls.remove();
      overlay.remove();
      stopBuild = undefined;
      if (restoreFocus) (originalFocus === replay ? replay : document.querySelector('.mast .brand')).focus({preventScroll:true});
    }
    stopBuild = finish;
    const closeForNavigation = event => {
      if (event.type === 'keydown' && !['Tab','Escape','Home','End','PageDown','PageUp','ArrowDown','ArrowUp',' '].includes(event.key)) return;
      if (controls.contains(event.target) && event.type === 'pointerdown') return;
      finish();
    };
    skip.addEventListener('click', finish, options);
    ['keydown','wheel','touchmove','pointerdown'].forEach(type => window.addEventListener(type, closeForNavigation, {passive:true, capture:true, signal:events.signal}));
    document.addEventListener('visibilitychange', () => { if (document.hidden) finish(); }, options);
    window.addEventListener('pagehide', finish, options);
    window.addEventListener('resize', () => {
      if (root.clientWidth !== w || Math.abs(innerHeight-h)>100) finish();
    }, options);

    function inkPointer(agent, x, y, opacity = 1) {
      agent.x = x;
      agent.y = y;
      x = clamp(x, 4, w-14);
      y = clamp(y, 3, h-25);
      ctx.save();
      ctx.translate(x, y);
      ctx.globalAlpha = opacity;
      ctx.fillStyle = agent.color;
      ctx.strokeStyle = '#211f22';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(0,0);
      ctx.lineTo(4,21);
      ctx.lineTo(9,14);
      ctx.lineTo(18,11);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.font = 'bold 12px system-ui';
      const width = Math.ceil(ctx.measureText(agent.name).width)+14;
      // Try positions on either side before stacking labels at a busy build point.
      let label;
      for (const dy of [15, -22, 36, -43, 57, -64]) {
        for (const dx of [11, -width-3]) {
          const left = clamp(x+dx, 2, w-width-2);
          const top = clamp(y+dy, 2, h-21);
          if (labels.every(r => left+width+2 <= r.left || left >= r.right+2 || top+21 <= r.top || top >= r.top+21)) {
            label = {left, right:left+width, top};
            break;
          }
        }
        if (label) break;
      }
      if (!label) {
        ctx.restore();
        return;
      }
      labels.push(label);
      const lx = label.left-x;
      const ly = label.top-y;
      ctx.fillRect(lx, ly, width, 19);
      ctx.fillStyle = '#191817';
      ctx.fillText(agent.name, lx+7, ly+13);
      ctx.restore();
    }
    function drawFrame(box, x, y, color, sizeBadge) {
      ctx.save();
      ctx.strokeStyle = color;
      ctx.lineWidth = 1;
      ctx.setLineDash([3,3]);
      ctx.strokeRect(box.left+.5,box.top+.5,x-box.left,y-box.top);
      ctx.setLineDash([]);
      ctx.fillStyle = color;
      for (const px of [box.left,x]) for (const py of [box.top,y]) ctx.fillRect(px-2,py-2,4,4);
      if (sizeBadge && x-box.left>60 && y-box.top>24) {
        const size = Math.round(x-box.left)+' × '+Math.round(y-box.top);
        ctx.font = '11px monospace';
        const bw = ctx.measureText(size).width+10;
        ctx.fillRect(x-bw,y-19,bw,15);
        ctx.fillStyle = '#171715';
        ctx.fillText(size,x-bw+5,y-8);
      }
      ctx.restore();
    }
    function phase(ms, draw, after) {
      const start = performance.now();
      function frame(now) {
        if (!stopBuild) return;
        try {
          const p = clamp((now-start)/ms,0,1);
          labels.length = 0;
          ctx.clearRect(0,0,w,h);
          const ready = draw(p, now-start);
          if (p < 1 || ready === false) raf = requestAnimationFrame(frame);
          else after();
        } catch (error) {
          finish();
          console.error('Portfolio animation stopped',error);
        }
      }
      raf = requestAnimationFrame(frame);
    }

    function build(job, agent, from, elapsed) {
      if (job.complete) return true;
      const box = job.box;
      const element = job.element;
      const approach = 190;
      const drawTime = job.kind === 'type' ? 0 : 550;
      let x = box.left, y = box.top;
      if (elapsed < approach) {
        const t = ease(clamp(elapsed/approach, 0, 1));
        inkPointer(agent, lerp(from.x,x,t), lerp(from.y,y,t));
        return false;
      }
      if (elapsed < approach + drawTime) {
        const t = (elapsed-approach)/drawTime;
        const drag = ease(Math.min(1,t/.48));
        const fill = ease(clamp((t-.43)/.57,0,1));
        x += drag*box.width;
        y += drag*box.height;
        if (fill) {
          element.classList.remove('build-pending');
          element.style.clipPath = 'inset(-6px -6px '+((1-fill)*100)+'% -6px)';
        }
        drawFrame(box,x,y,agent.color,t<.69);
        if (fill && job.kind === 'image') {
          y = box.top + fill*box.height;
          ctx.fillStyle = agent.color;
          ctx.fillRect(box.left,y,box.width,1.5);
        }
      } else {
        element.classList.remove('build-pending');
        element.style.removeProperty('clip-path');
        const typing = job.typing;
        const returnTime = element.classList.contains('ticker') ? 260 : 0;
        const time = elapsed-approach-drawTime-returnTime;
        if (time < 0) {
          const first = typing.strokes[0]?.glyphs[0].getBoundingClientRect();
          const p = ease(1+time/returnTime);
          inkPointer(agent,lerp(box.right,first?.left ?? box.left,p),
            lerp(box.bottom,first ? first.top+first.height/2 : box.top,p));
          return false;
        }
        if (time >= typing.next) {
          if (typing.index === typing.strokes.length) {
            restoreTyping(job);
            job.complete = true;
            return true;
          }
          // Advance by at most one grapheme per rendered frame, even after
          // a slow frame. A short hold on punctuation makes the typing legible.
          const stroke = typing.strokes[typing.index++];
          for (const glyph of stroke.glyphs) glyph.style.opacity = '1';
          typing.caret = stroke.glyphs[0].getBoundingClientRect();
          const pace = element.matches('#name,.portfolio-type,.hello') ? 92
                     : typing.strokes.length < 35 ? 52 : 30;
          typing.next = time + pace + (/[.,!?]/.test(stroke.character) ? 75 : 0);
        }
        if (typing.caret) {
          const caret = typing.caret;
          x = caret.right;
          y = caret.top + caret.height*.5;
          const height = clamp(caret.height,12,box.height);
          ctx.fillStyle = agent.color;
          ctx.fillRect(x,y-height/2,2,height);
        }
      }
      inkPointer(agent,x,y);
      return false;
    }

    function nextWave() {
      if (cursor >= jobs.length) {
        const endY = scrollY;
        const starts = crew.map(a => ({x:a.x,y:a.y}));
        status.textContent = 'Build complete';
        phase(850,p => {
          window.scrollTo({top:lerp(endY,0,ease(p)),behavior:'instant'});
          crew.forEach((a,i) => inkPointer(a,lerp(starts[i].x,w*.5,ease(p)),lerp(starts[i].y,h*.45,ease(p)),1-p));
        },finish);
        return;
      }
      const first = jobs[cursor].element.getBoundingClientRect();
      const group = [];
      const maxBottom = first.top + Math.max(h*.72, first.height);
      while (cursor < jobs.length && group.length < crew.length) {
        const job = jobs[cursor];
        const rect = job.element.getBoundingClientRect();
        if (group.length && rect.bottom > maxBottom) break;
        group.push(job);
        cursor++;
      }
      const startY = scrollY;
      const groupBottom = Math.max(...group.map(j=>j.element.getBoundingClientRect().bottom));
      const destination = groupBottom > h-48 || first.top < -12
        ? clamp(startY+first.top-h*.13,0,Math.max(0,root.scrollHeight-h)) : startY;
      const starts = crew.map(a=>({x:a.x,y:a.y}));
      function drawGroup() {
        group.forEach(job => {
          job.element.closest('.build-unpainted')?.classList.remove('build-unpainted');
          job.box = job.element.getBoundingClientRect();
          job.typing = prepareTyping(job.element);
        });
        status.textContent = 'Building '+Math.round((cursor-group.length)/jobs.length*100)+'%';
        phase(650, (_, elapsed) => {
          let complete = true;
          group.forEach((job,i) => {
            if (!build(job,crew[i],starts[i],elapsed-i*38)) complete = false;
          });
          // Keep the whole crew on screen between assignments. Waiting cursors
          // gather in quiet rows above the controls until their next task.
          const columns = w < 600 ? 3 : 9;
          crew.forEach((agent,i) => {
            if (group[i] && !group[i].complete) return;
            const slotX = (i % columns + .35) * w / columns;
            const slotY = h - 90 - Math.floor(i / columns) * 32;
            inkPointer(agent,lerp(agent.x,slotX,.1),lerp(agent.y,slotY,.1),.7);
          });
          return complete;
        },nextWave);
      }
      if (Math.abs(destination-startY)>2) {
        phase(420,p => {
          window.scrollTo({top:lerp(startY,destination,ease(p)),behavior:'instant'});
          crew.forEach((agent,i)=>inkPointer(agent,starts[i].x,starts[i].y,.6));
        },drawGroup);
      } else drawGroup();
    }
    status.textContent = 'Starting build';
    phase(460,p => crew.forEach((agent,i) => {
      const angle = i*2*Math.PI/crew.length-.8;
      inkPointer(agent,w/2+Math.cos(angle)*ease(p)*Math.min(105,w*.26),h*.42+Math.sin(angle)*ease(p)*65,p);
    }),nextWave);
  }

  function updatePreference() {
    replay.hidden = motion.matches;
    if (motion.matches) stopBuild?.();
  }
  motion.addEventListener('change',updatePreference);
  replay.addEventListener('click',startBuild);
  updatePreference();
  const navigation = performance.getEntriesByType('navigation')[0];
  if (!location.hash && !scrollY && navigation?.type !== 'back_forward' && !document.hidden) startBuild();
})();
