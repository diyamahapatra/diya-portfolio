/* Footer headline liquid warp: moving the cursor over "Let's build something …" ripples the
   letters like liquid around the cursor, with red and cyan fringes, then settles back to crisp text.
   Uses an SVG filter (turbulence masked to a soft spot that trails the cursor). */
(function () {
  var heading = document.querySelector('.footer-heading');
  if (!heading) return;
  if (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  var NS = 'http://www.w3.org/2000/svg';
  var svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('width', '0'); svg.setAttribute('height', '0'); svg.setAttribute('aria-hidden', 'true');
  svg.style.position = 'absolute';
  svg.innerHTML =
    '<filter id="footer-liquid" x="-12%" y="-45%" width="124%" height="190%" color-interpolation-filters="sRGB" primitiveUnits="userSpaceOnUse">' +
      '<feTurbulence id="fl-noise" type="fractalNoise" baseFrequency="0.011 0.045" numOctaves="2" seed="4" result="noise0"/>' +
      '<feColorMatrix in="noise0" type="matrix" values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 0 1" result="noise"/>' +
      '<feFlood id="fl-spot" flood-color="#fff" x="0" y="0" width="90" height="60" result="spotRaw"/>' +
      '<feGaussianBlur id="fl-blur" in="spotRaw" stdDeviation="26" result="spot"/>' +
      '<feComposite in="noise" in2="spot" operator="in" result="noiseSpot"/>' +
      '<feFlood flood-color="rgb(128,128,128)" result="gray"/>' +
      '<feMerge result="map"><feMergeNode in="gray"/><feMergeNode in="noiseSpot"/></feMerge>' +
      '<feDisplacementMap id="fl-d-red" in="SourceGraphic" in2="map" scale="0" xChannelSelector="R" yChannelSelector="G" result="dRed"/>' +
      '<feFlood flood-color="#FF5A3C" result="red"/><feComposite in="red" in2="dRed" operator="in" result="redT"/>' +
      '<feDisplacementMap id="fl-d-cyan" in="SourceGraphic" in2="map" scale="0" xChannelSelector="G" yChannelSelector="R" result="dCyan"/>' +
      '<feFlood flood-color="#2FD9CC" result="cyan"/><feComposite in="cyan" in2="dCyan" operator="in" result="cyanT"/>' +
      '<feDisplacementMap id="fl-d-main" in="SourceGraphic" in2="map" scale="0" xChannelSelector="R" yChannelSelector="G" result="main"/>' +
      '<feMerge><feMergeNode in="redT"/><feMergeNode in="cyanT"/><feMergeNode in="main"/></feMerge>' +
    '</filter>';
  document.body.appendChild(svg);
  var noise = svg.querySelector('#fl-noise'), spot = svg.querySelector('#fl-spot');
  var dRed = svg.querySelector('#fl-d-red'), dCyan = svg.querySelector('#fl-d-cyan'), dMain = svg.querySelector('#fl-d-main');

  var target = { x: 0, y: 0 }, pos = { x: 0, y: 0 }, energy = 0, inside = false, raf = 0, t = 0, lastMove = null;
  var zone = heading.parentElement || heading;

  function local(e) { var r = heading.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; }
  zone.addEventListener('pointerenter', function (e) { inside = true; var p = local(e); pos.x = target.x = p.x; pos.y = target.y = p.y; kick(); });
  zone.addEventListener('pointerleave', function () { inside = false; lastMove = null; });
  zone.addEventListener('pointermove', function (e) {
    var p = local(e);
    if (lastMove) { var dx = p.x - lastMove.x, dy = p.y - lastMove.y; energy = Math.min(1, energy + Math.sqrt(dx * dx + dy * dy) / 140); }
    lastMove = p; target.x = p.x; target.y = p.y; kick();
  });

  function kick() { if (!raf) { heading.style.filter = 'url(#footer-liquid)'; raf = requestAnimationFrame(step); } }
  function step() {
    raf = 0; t += 0.016;
    pos.x += (target.x - pos.x) * 0.18; pos.y += (target.y - pos.y) * 0.18;   // the warp trails the cursor
    energy *= inside ? 0.955 : 0.9;
    var e = Math.max(energy, inside ? 0.12 : 0);
    spot.setAttribute('x', pos.x - 45); spot.setAttribute('y', pos.y - 30);
    noise.setAttribute('baseFrequency', (0.011 + 0.002 * Math.sin(t * 1.3)) + ' ' + (0.045 + 0.008 * Math.sin(t * 0.9)));
    var s = 34 * e;
    dMain.setAttribute('scale', s); dRed.setAttribute('scale', s * 1.45); dCyan.setAttribute('scale', s * 1.2);
    if (e > 0.004) raf = requestAnimationFrame(step);
    else heading.style.filter = '';   // settled: back to crisp, unfiltered text
  }
})();
