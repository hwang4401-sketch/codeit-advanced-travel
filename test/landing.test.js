import test from 'node:test';
import assert from 'node:assert/strict';
import {createWeb} from '../apps/web/server.js';
test('landing preview serves responsive content without API dependency', async () => {
  const server=createWeb({apiBase:'http://127.0.0.1:1'});
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  try {
    const response=await fetch('http://127.0.0.1:'+server.address().port+'/welcome');
    const html=await response.text();
    assert.equal(response.status,200);
    assert.match(html,/Every journey/);
    assert.match(html,/Questions, answered/);
    assert.match(html,/Explore festivals/);
    assert.match(html,/max-width:850px/);
    assert.match(html, /class="skip-link" href="#main-content"/);
    assert.match(html, /<main id="main-content" tabindex="-1">/);
    assert.match(html, /class="brand" href="\/welcome"/);
    assert.match(html, /class="tag" href="\/\?type=event"/);
  } finally {await new Promise(resolve=>server.close(resolve));}
});
