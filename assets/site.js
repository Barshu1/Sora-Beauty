  document.querySelectorAll('.tabs').forEach(tabs=>{
    const scope=tabs.parentElement;
    tabs.addEventListener('click',e=>{
      const b=e.target.closest('button'); if(!b) return;
      tabs.querySelectorAll('button').forEach(x=>x.classList.toggle('active',x===b));
      scope.querySelectorAll('.panel').forEach(p=>p.classList.toggle('active',p.dataset.p===b.dataset.t));
    });
  });
  const nl=document.getElementById('nl');
  if(nl) nl.onsubmit=e=>{
    e.preventDefault(); e.target.reset();
    document.getElementById('thanks').textContent='Thank you — you’re on the list.';
  };
  document.querySelectorAll('.links a').forEach(a=>a.onclick=()=>document.querySelector('.links').classList.remove('open'));
  const io=new IntersectionObserver(es=>es.forEach(en=>{if(en.isIntersecting){en.target.classList.add('in');io.unobserve(en.target)}}),{threshold:.12});
  document.querySelectorAll('.reveal').forEach(el=>io.observe(el));
