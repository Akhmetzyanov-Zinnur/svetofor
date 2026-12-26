const assert = require('assert').strict;
const Traffic = require('./engine.js');

(async () => {
  for (let level = 1; level <= 50; level++) {
    const expectedTotal = 10 + 4 * (level - 1);
    

    for (const coop of [false, true]) {
      const t = new Traffic(level, coop);
      assert.equal(t.total, expectedTotal);
      assert.ok(Array.isArray(t.lights));
      assert.ok(t.lights.length>=2 && t.lights.length<=20);
      assert.ok(t.lights.every(l => typeof l.x === 'number' && typeof l.y === 'number' && l.h === false && l.v === false));
      assert.equal(t.state, 'play');

      t.step(1/60);
      assert.equal(t.state, 'play');

      // Test crash if all open immediately
      if (t.lights.length > 0) {
        t.lights.forEach(l => { l.h = true; l.v = true; });
        for(let f=0;f<60;f++)t.step(1/60);
        assert.equal(t.state, 'crash');
        const g=new Traffic(level,coop)
        for(let frame=0;frame<36000 && g.state==='play';frame++){
          const phase=frame%552
          for(const l of g.lights){
            l.h=phase<222
            l.v=phase>=276 && phase<498
          }
          g.step(1/60)
        }
        assert.equal(g.state,'win',level+' '+coop+' '+g.state)
        assert.equal(g.done,g.total)
      }
    }
  }

  // Test timeout
  const tTimeout = new Traffic(1, false);
  assert.equal(tTimeout.state, 'play');
  for(let i=0;i<1320;i++)tTimeout.step(1/60)
  assert.equal(tTimeout.state,'timeout')
  console.log('100 maps passed')
})()
