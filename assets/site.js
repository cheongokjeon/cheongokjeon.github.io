'use strict';
(() => {
  const $ = sel => document.querySelector(sel);
  const menu = $('#menu'), nav = $('#nav');
  document.documentElement.classList.add('js');
  let current = location.pathname.split('/').pop() || 'index.html';
  if (['niche-truncation.html','counting-birds.html','atlas.html'].includes(current)) current = 'notes.html';
  for (const link of nav.querySelectorAll('a')) {
    if (link.getAttribute('href') === current) link.setAttribute('aria-current','page');
  }
  menu.hidden = false;
  function setMenu(open) {
    menu.setAttribute('aria-expanded', String(open));
    nav.classList.toggle('open', open);
    menu.textContent = open ? 'Close' : 'Menu';
  }
  menu.addEventListener('click', () => setMenu(!nav.classList.contains('open')));
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && nav.classList.contains('open')) {
      setMenu(false);
      menu.focus();
    }
  });
  const map = $('[data-map]');
  if (map) {
    const layers = map.querySelector('.layers');
    const terrain = map.querySelector('img');
    layers.hidden = false;
    layers.querySelectorAll('button').forEach(button => button.addEventListener('click', () => {
      const mode = button.dataset.mode;
      terrain.src = 'assets/' + mode + '.webp';
      map.querySelector('.legend').hidden = mode === 'shade';
      layers.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed',String(b===button)));
    }));
  }
  if ($('#atlas-tools') && window.jiriGrid) {
    const canvas = map.querySelector('canvas'), ctx = canvas.getContext('2d');
    const w=canvas.width, h=canvas.height;
    const bytes=atob(window.jiriGrid);
    const grid=new Uint16Array(w*h);
    for(let i=0;i<grid.length;i++) grid[i]=bytes.charCodeAt(2*i) + 256*bytes.charCodeAt(2*i+1);
    const img=ctx.createImageData(w,h);
    const range=$('#threshold'), check=$('#mask'), buttons=document.querySelectorAll('[data-height]');
    const metres = n => Number(n).toLocaleString('en') + ' m';
    function paint() {
      const threshold = Number(range.value);
      let count=0;
      for(let i=0;i<grid.length;i++) {
        const hit = grid[i]>=threshold;
        if(hit) count++;
        img.data[4*i]=248;
        img.data[4*i+1]=81;
        img.data[4*i+2]=13;
        img.data[4*i+3]=hit?165:0;
      }
      ctx.putImageData(img,0,0);
      canvas.hidden=!check.checked;
      const percent=count/grid.length*100;
      $('#share').textContent=percent.toFixed(percent < 0.1 ? 3 : 2)+'%';
      $('#level').textContent=metres(threshold);
      range.setAttribute('aria-valuetext',metres(threshold));
      buttons.forEach(b => b.setAttribute('aria-pressed',String(Number(b.dataset.height)===threshold)));
    }
    range.addEventListener('input',paint);
    check.addEventListener('change',paint);
    buttons.forEach(b => b.addEventListener('click',()=> {range.value=b.dataset.height;paint();}));
    $('#atlas-tools').hidden=false;
    paint();
    const marker=document.createElement('span');
    marker.className='probe';
    map.appendChild(marker);
    let col=239,row=179;
    const sample=$('#sample');
    function inspect(x,y) {
      col=Math.min(w-1,Math.max(0,Math.floor(x)));
      row=Math.min(h-1,Math.max(0,Math.floor(y)));
      const fx=(col+.5)/w, fy=(row+.5)/h;
      const elev=grid[row*w+col];
      marker.style.cssText='display:block;left:'+(100*fx)+'%;top:'+(100*fy)+'%;';
      sample.textContent=(35.50-.30*fy).toFixed(4)+'° N · '+(127.40+.50*fx).toFixed(4)+'° E · '+metres(elev);
    }
    map.addEventListener('click', e=>{
      if(e.target.closest('button,.layers')) return;
      const r=map.getBoundingClientRect();
      inspect(w*(e.clientX-r.left)/r.width,h*(e.clientY-r.top)/r.height);
    });
    map.tabIndex=0;
    map.setAttribute('role','group');
    map.setAttribute('aria-label','Jirisan. Use arrow keys to inspect terrain elevations. Hold Shift to move ten cells.');
    map.addEventListener('keydown',e=>{
      if(e.target!==map) return;
      const d={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}[e.key];
      if(!d)return;
      e.preventDefault();
      inspect(col+d[0]*(e.shiftKey?10:1),row+d[1]*(e.shiftKey?10:1));
    });
  }
  if ($('#experiment')) {
    const n=$('#population'), p=$('#detection'), svg=$('#counts'), choices=document.querySelectorAll('[data-n]');
    function renderChart() {
      const N=Number(n.value), prob=Number(p.value)/100;
      $('#nval').textContent=N; $('#pval').textContent=p.value+'%';
      p.setAttribute('aria-valuetext',p.value+'%');
      const mean=N*prob, variance=mean*(1-prob);
      $('#summary').innerHTML='<b>Expected count &nbsp;'+mean.toFixed(2)+'</b><span>Variance &nbsp;'+variance.toFixed(2)+'</span>';
      const mass = new Float64Array(N+1);
      mass[0] = 1;
      for (let trial=1;trial<=N;trial++) {
        for(let k=trial;k>0;k--) mass[k]=mass[k]*(1-prob)+mass[k-1]*prob;
        mass[0]*=1-prob;
      }
      const top=Math.max(.2,Math.ceil(Math.max(...mass)*5)/5);
      const xmax=Math.max(40,N);
      const step=470/(xmax+1), x=k=>52+(k+.5)*step, y=v=>207-174*v/top;
      let body='';
      for(let i=0;i<=4;i++) {
        const tick=i*top/4;
        body+='<path d="M52 '+y(tick)+'H522" stroke="#bfd0c9"/><text x="44" y="'+(y(tick)+5)+'" text-anchor="end">'+Math.round(tick*100)+'%</text>';
      }
      for(let k=0;k<=xmax;k+=5) body+='<text x="'+x(k)+'" y="227" text-anchor="middle">'+k+'</text>';
      mass.forEach((v,k)=>{
        body+='<rect x="'+(x(k)-step*.41)+'" y="'+y(v)+'" width="'+(step*.82)+'" height="'+(207-y(v))+'" fill="#096956"><title>'+k+(k===1?' bird · ':' birds · ')+(v*100).toFixed(2)+'%</title></rect>';
      });
      body+='<path d="M'+x(mean)+' 25V207" stroke="#b53f13" stroke-width="2" stroke-dasharray="4 4"/>';
      svg.innerHTML=body+'<text x="52" y="16">Probability</text><text x="287" y="252" text-anchor="middle">Birds counted</text>';
      svg.setAttribute('aria-label','Count probabilities with '+N+' birds and '+p.value+'% detection. Most likely count '+mass.indexOf(Math.max(...mass))+'.');
      choices.forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.n===n.value && b.dataset.p===p.value)));
    }
    choices.forEach(b=>b.addEventListener('click',()=>{n.value=b.dataset.n;p.value=b.dataset.p;renderChart();}));
    n.addEventListener('input',renderChart);
    p.addEventListener('input',renderChart);
    $('#experiment').hidden=false;
    renderChart();
  }
})();
