// 从仓库根目录运行。参数为天色与 Vite 开发页的 URL。使用临时浏览器上下文。
const { chromium } = require('playwright');
const fs = require('node:fs');
const assert = require('node:assert/strict');

const mode = process.argv[2] || 'dusk';
assert.ok(['dusk', 'night', 'rain', 'festival'].includes(mode));
const url = process.argv[3] || 'http://127.0.0.1:5173/ShadowLee_It-s-MyGO-/dev/villa.html';
const out = 'docs/qa/astra/art/walk/' + mode + '/';
fs.mkdirSync(out, { recursive: true });

async function run(browser) {
  const p = await browser.newPage({ viewport: { width: 960, height: 540 } });
  const errors = [];
  p.on('response', r => { if (r.status() >= 400) errors.push(r.status() + ' ' + r.url()); });
  p.on('pageerror', e => errors.push(String(e)));
  p.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
  await p.addInitScript(mode => {
    localStorage.setItem('shadowlee.interlude.outdoor', JSON.stringify({ mode }));
    document.addEventListener('DOMContentLoaded', () => {
      const icon = document.createElement('link');
      icon.rel = 'icon'; icon.href = 'data:,'; document.head.append(icon);
    });
  }, mode);
  await p.goto(url);
  await p.waitForFunction(() => window.__ready || window.__err, null, { timeout: 90000 });
  console.log(mode, await p.evaluate(() => {
    if (window.__err) throw Error(window.__err);
    const v = window.__villa;
    v.pause();
    window.samples = { steps: 0, close: 0, clipped: 0 };
    const gl = v.renderer.getContext();
    return gl.getParameter(gl.getExtension('WEBGL_debug_renderer_info').UNMASKED_RENDERER_WEBGL);
  }));

  // 沿点击寻路的实际目标逐帧走，镜头随转弯限速偏航，不瞬移，不为截图摆镜头。
  const walk = (...points) => p.evaluate(points => {
    const v = window.__villa, pos = v.dousha.object.position;
    v.keys.add('ShiftLeft');
    v.noRender = true;
    for (const [x, z] of points) {
      if (v.transitioning || v.outdoor.lock || v.busy > 0) throw Error('交互未解除 ' + v.area);
      v.goal = new __THREE.Vector3(x, 0, z);
      const yaw = Math.atan2(pos.x - x, pos.z - z);
      for (let i = 0; i < 500 && v.goal; i++) {
        const d = yaw - v.camYaw;
        v.camYaw += Math.max(-.064, Math.min(.064, Math.atan2(Math.sin(d), Math.cos(d))));
        v.step(1 / 60);
        samples.steps++;
        if (v.camera.position.distanceTo(v.camLook) < 1.2) samples.close++;
        if (pos.clone().project(v.camera).y < -1) samples.clipped++;
      }
      if (Math.hypot(pos.x - x, pos.z - z) > .18) {
        throw Error(v.area + ' 行走受阻 ' + pos.toArray() + ' -> ' + [x, z]);
      }
    }
    v.keys.clear();
    v.fastForward(.32);
  }, points);

  const arrive = async id => {
    await p.waitForFunction(id => __villa.area === id && !__villa.transitioning, id, { timeout: 45000 });
    await p.evaluate(() => __villa.fastForward(.55));
  };
  const interact = async (icon, id) => {
    assert.equal(await p.evaluate(() => __villa.nearest()?.icon), icon);
    await p.keyboard.press('e');
    if (id) await arrive(id);
  };
  const shot = async name => {
    const info = await p.evaluate(() => {
      const v = __villa;
      v.frame();
      const foot = v.dousha.object.position.clone().project(v.camera);
      return [v.area, v.camera.position.distanceTo(v.camLook).toFixed(2), foot.y.toFixed(2)];
    });
    await p.waitForTimeout(370);
    await p.screenshot({ path: out + name + '.jpg', type: 'jpeg', quality: 86 });
    console.log(name, ...info);
  };

  const train = async (destination, wallet) => {
    await walk([145.5, -10], [145.5, -12.8]);
    await interact('paper');
    await p.evaluate(wallet => {
      __villa.fastForward(3.6);
      const saved = JSON.parse(localStorage.getItem('shadowlee.interlude.outdoor'));
      if (saved.wallet !== wallet || !__villa.outdoor.ticket) throw Error('买票失败');
    }, wallet);
    await walk([140.9, -10], [140.9, -7], [140, -6.5], [140, -.85], [146.85, -.8]);
    await p.evaluate(() => {
      for (let i = 0; i < 350 && __villa.outdoor.train.st !== 'open'; i++) __villa.fastForward(.1);
      __villa.fastForward(.48);
    });
    await interact('play');
    if (wallet === 2) {
      await p.keyboard.press('Escape');
      assert.equal(await p.evaluate(() => !!__villa.outdoor.destinations || __villa.outdoor.lock), false);
      await interact('play');
      await shot('04-platform');
    }
    await p.evaluate(text => {
      const buttons = __villa.outdoor.destinations.querySelectorAll('button');
      const button = Array.from(buttons).find(b => b.textContent === text);
      // 仅在选站的这一刻排除随机坐过站分支。
      const random = Math.random;
      try { Math.random = () => .6; button.click(); }
      finally { Math.random = random; }
    }, destination);
  };
  const leavePlatform = () => walk([140, -.9], [140, -6.5], [140.9, -7], [140.9, -10]);

  await walk([10.39, -5.35], [8.67, -5.55], [8.67, -7], [8.1, -7.45]);
  await interact('hand', 'up');
  await walk([61.4, -6.95]);
  await shot('01-upstairs');
  await walk([60.3, -8.1]);
  await interact('hand', 'house');
  await walk([6.5, -7.2]);
  await interact('hand', 'street');
  await shot('02-porch');
  await walk([1, -7.2], [1, -17.2], [9.8, -17.1]);
  await shot('03-street');
  await walk([15.3, -17.1]);
  await interact('play', 'subway');
  await train('商店街', 2);
  await arrive('shotengai');
  await walk([220, 6]);
  await shot('05-shops');
  await walk([220, -6], [221.55, -6]);
  await shot('06-capsules');
  await walk([220, -6], [220, 20.4]);
  await interact('play', 'subway');
  await leavePlatform();
  await train('海边', 1);
  await arrive('beach');
  await walk([300, -3], [303, 5.5]);
  await shot('07-shore');
  await walk([299, 8.4], [295, 8.2]);
  await shot('08-coast');
  await walk([300, 0], [300, -11.2]);
  await interact('play', 'subway');
  await leavePlatform();
  await walk([134, -10], [134, -13.3]);
  await interact('play', 'street');
  await walk([1, -17.2], [1, -7.2], [5.25, -7.2]);
  await shot('09-home');
  await interact('hand', 'house');
  await walk([8.67, -7], [8.67, -5.55], [10.38, -5.35], [10.4, -2.9]);
  await shot('10-living');
  const saved = await p.evaluate(() => {
    const { wallet, rides, mode } = JSON.parse(localStorage.getItem('shadowlee.interlude.outdoor'));
    return { wallet, rides, mode, area: __villa.area };
  });
  assert.deepEqual(saved, { wallet: 1, rides: 2, mode, area: 'house' });
  assert.deepEqual(errors, []);
  console.log('完成往返', saved, await p.evaluate(() => window.samples), 'errors', errors.length);
}

(async () => {
  const browser = await chromium.launch({
    channel: 'chrome', headless: true, args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--mute-audio'],
  });
  try { await run(browser); }
  finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
