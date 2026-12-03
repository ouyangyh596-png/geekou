import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const read = p => readFileSync(new URL('../' + p, import.meta.url), 'utf8');
const main = read('src/main.jsx');
assert.match(main, /<PPFLayerAnimation mobile=\{isMobile\} \/>/);
assert.match(main, /isMobile \? 'home-page is-mobile' : 'home-page'/);
const hook = read('src/use-is-mobile.js');
assert.match(hook, /max-width: 820px/);
assert.match(hook, /pointer: coarse/);
assert.doesNotMatch(hook, /userAgent/);
const css = read('src/mobile.css');
for (const rule of css.replace(/@media[^\{]+\{/g, '').split('}').filter(rule => rule.includes('{'))) {
  assert.ok(rule.slice(0, rule.indexOf('{')).trim().split(',').every(selector => selector.trim().startsWith('.is-mobile')), 'every rule is mobile scoped');
}
console.log('Mobile branch and CSS isolation PASS');

// Evaluate the actual device hook without requiring a browser/server.
const query = hook.match(/const query = '([^']+)'/)[1];
const body = hook.slice(hook.indexOf('  const [isMobile'), hook.lastIndexOf('}'));
for (const [width, coarse, expected] of [[390,false,true],[820,false,true],[821,false,false],[1024,true,true],[1025,true,false],[1280,false,false]]) {
  let state, change, cleanup;
  const media = {matches: width <= 820 || coarse && width <= 1024,
    addEventListener: (_, fn) => {change = fn}, removeEventListener: () => {change = null}};
  const result = new Function('window','useState','useEffect','query',body)(
    {matchMedia:q => {assert.equal(q,query); return media}},
    init => [state = init(), value => {state = value}],
    effect => {cleanup = effect()}, query);
  assert.equal(result,expected, `${width}px coarse=${coarse}`);
  media.matches = !expected; change(); assert.equal(state,!expected,'resize/orientation media change');
  cleanup(); assert.equal(change,null);
}

const { createHash } = await import('node:crypto');
// Verify that filing and copyright share the final centered, wrapping line.
const copyrightLine = '<p className="copyright">© {new Date().getFullYear()} SO-FINE. {content.contact.copyright}</p>';
const footerLegal = '<div className="footer-legal"><a className="icp-filing" href="https://beian.miit.gov.cn/">浙ICP备19002134号-1</a>' + copyrightLine + '</div>';
assert.ok(main.includes(footerLegal + '</footer>'));
assert.match(read('src/polish.css'), /\.contact footer \.footer-legal\s*\{[^}]*flex-wrap\s*:\s*wrap[^}]*justify-content\s*:\s*center/);

// Ignore the approved footer presentation and the explicitly scoped headline-motion attributes.
const baselineMain = main.replace(footerLegal, copyrightLine).replace('ref={homeRef} ', '').replaceAll('reveal headline-reveal', 'reveal').replace('landing-title reveal', 'landing-title');
const desktopMarkup = baselineMain.slice(baselineMain.indexOf('  return <main className={isMobile'), baselineMain.indexOf('\nfunction MaterialStory')).replace("className={isMobile ? 'home-page is-mobile' : 'home-page'}", 'className="home-page"').replace('<PPFLayerAnimation mobile={isMobile} />', '<PPFScrollSequence />');
assert.equal(createHash('sha256').update(desktopMarkup).digest('hex'), 'e1dcb9efef420be2e407a3bc40dbda5f4d0ca98286c55f402d8ad2d2aea22ce6', 'desktop Home markup is byte-for-byte baseline');
console.log('390/1280 device classification, resize cleanup and desktop markup baseline PASS');

const { createTouchGesture } = await import('../src/product-wheel-navigation.js');
const handlers = main.slice(main.indexOf('    const handleTouchStart'), main.indexOf("    wheelTarget.addEventListener('wheel'"));
for (const mobile of [true,false]) {
  let selected = 0, prevented = false;
  const {start,move,end} = new Function('wheelTarget','touchMoved','createTouchGesture','selectedIndexRef','categories','applyGesture',
    'let touch = null;' + handlers + ';return {start:handleTouchStart,move:handleTouchMove,end:handleTouchEnd}')(
    {closest:()=>mobile},{current:false},createTouchGesture,{current:0},Array(11),
    (_,action)=>{prevented=true;if(action.type==='select')selected=action.index});
  const event = (x,y) => ({touches:[{clientX:x,clientY:y}],target:{closest:()=>null}});
  start(event(300,300));move(event(299,298));
  if (mobile) assert.equal(prevented,false,'undecided touch must not cancel native scroll');
  move(event(295,100));
  assert.equal(selected,mobile?0:1,'vertical mobile scroll releases while desktop behavior stays unchanged');
  end(); selected=0;start(event(300,300));move(event(100,295));
  assert.equal(selected,1,'horizontal swipe selects next card');
}
console.log('Mobile native vertical scroll and horizontal swipe PASS');
