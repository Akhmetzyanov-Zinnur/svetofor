(function(){
  if (typeof window === 'undefined') return;
  var ctx = null;
  var AC = window.AudioContext || window.webkitAudioContext;
  function ensure(){
    if(!AC) return null;
    if(!ctx){
      try{ ctx = new AC(); }catch(e){ return null; }
      try{ if(ctx.state === 'suspended' && ctx.resume) ctx.resume(); }catch(e){}
    }
    return ctx;
  }
  function play(name){
    var c = ensure();
    if(!c || !c.createOscillator) return;
    var t = c.currentTime;
    try{
      var g = c.createGain();
      g.connect(c.destination);
      g.gain.setValueAtTime(0.0001, t);
      var type, f0, f1, dur, vol;
      switch(name){
        case 'tap':
          type='triangle'; f0=2200; f1=1400; dur=0.05; vol=0.15; break;
        case 'open':
          type='sine'; f0=700; f1=1600; dur=0.16; vol=0.16; break;
        case 'close':
          type='sine'; f0=1600; f1=600; dur=0.16; vol=0.16; break;
        case 'crash':
          type='sawtooth'; f0=150; f1=40; dur=0.42; vol=0.32; break;
        case 'timeout':
          type='square'; f0=260; f1=215; dur=0.28; vol=0.13; break;
        case 'win':
          type='sine'; f0=1100; f1=1900; dur=0.16; vol=0.16; break;
        default: return;
      }
      var o = c.createOscillator();
      o.type = type;
      o.frequency.setValueAtTime(f0, t);
      o.frequency.exponentialRampToValueAtTime(Math.max(40, f1), t + dur);
      o.connect(g);
      g.gain.exponentialRampToValueAtTime(vol, t + 0.01);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      o.start(t);
      o.stop(t + dur + 0.05);
      o.onended = function(){
        try{ o.disconnect(); }catch(e){}
        try{ g.disconnect(); }catch(e){}
      };
      setTimeout(function(){
        try{ o.disconnect(); }catch(e){}
        try{ g.disconnect(); }catch(e){}
      }, (dur + 0.05) * 1000 + 50);
    }catch(e){}
  }

  function sfx(name){
    try{ play(name); }catch(e){}
  }
  window.sfx = sfx;

  if(document){
    var handler = function(){
      try{ ensure(); }catch(e){}
      ['touchend','mousedown','keydown','pointerdown','wheel'].forEach(function(ev){
        document.removeEventListener(ev, handler, { once:true, passive:true, capture:true });
      });
    };
    ['touchend','mousedown','keydown','pointerdown','wheel'].forEach(function(ev){
      document.addEventListener(ev, handler, { once:true, passive:true, capture:true });
    });
  }
})();
