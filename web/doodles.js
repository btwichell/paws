// Marker doodles for the Paws board and star chart: plain SVG drawn in a 40x40 box centered on 0,0,
// so the board can place, move and scale any of them the same way. No emoji anywhere a kid looks.

const Doodles = (() => {
  const INK = "#2b3440";
  const line = `stroke="${INK}" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"`;

  const objects = {
    apple: `<path d="M0 -10 C -14 -18 -22 -4 -18 8 C -15 18 -6 21 0 17 C 6 21 15 18 18 8 C 22 -4 14 -18 0 -10 Z" fill="#ef5b45" ${line}/>
      <path d="M0 -10 C 0 -15 2 -18 4 -20" fill="none" stroke="#7a4b2a" stroke-width="2.6" stroke-linecap="round"/>
      <path d="M3 -15 C 8 -22 15 -20 14 -15 C 10 -12 6 -12 3 -15 Z" fill="#6cbf5a" ${line}/>
      <path d="M-11 -2 C -12 2 -11 6 -9 8" fill="none" stroke="#ffffff" stroke-width="2.4" stroke-linecap="round" opacity=".7"/>`,
    cookie: `<path d="M0 -17 C 10 -17 17 -9 17 0 C 17 10 9 17 -1 17 C -10 17 -17 9 -17 0 C -17 -10 -9 -17 0 -17 Z" fill="#e8b36a" ${line}/>
      <circle cx="-6" cy="-6" r="2.6" fill="#6b3e22"/><circle cx="6" cy="-3" r="2.4" fill="#6b3e22"/>
      <circle cx="-2" cy="6" r="2.6" fill="#6b3e22"/><circle cx="8" cy="8" r="2" fill="#6b3e22"/><circle cx="-10" cy="4" r="1.8" fill="#6b3e22"/>`,
    star: `<path d="M0 -18 L5.5 -6 L18 -5 L8.5 3.5 L11.5 16.5 L0 9.5 L-11.5 16.5 L-8.5 3.5 L-18 -5 L-5.5 -6 Z" fill="#ffcc33" ${line}/>`,
    ball: `<circle r="16.5" fill="#4f9de0" ${line}/>
      <path d="M-16 -2 C -6 4 6 4 16 -2" fill="none" stroke="#ffffff" stroke-width="2.4" stroke-linecap="round"/>
      <path d="M-4 -16 C 2 -6 2 6 -4 16" fill="none" stroke="#ffffff" stroke-width="2.4" stroke-linecap="round"/>`,
    balloon: `<path d="M0 -19 C 11 -19 15 -9 14 -2 C 13 7 6 12 0 13 C -6 12 -13 7 -14 -2 C -15 -9 -11 -19 0 -19 Z" fill="#f06a8f" ${line}/>
      <path d="M-2 13 L2 13 L0 16 Z" fill="#f06a8f" ${line}/>
      <path d="M0 16 C -3 18 3 19 0 21" fill="none" stroke="${INK}" stroke-width="1.6" stroke-linecap="round"/>
      <path d="M-7 -11 C -9 -8 -9 -5 -8 -2" fill="none" stroke="#ffffff" stroke-width="2.2" stroke-linecap="round" opacity=".75"/>`,
    block: `<rect x="-15" y="-15" width="30" height="30" rx="5" fill="#8ccf7e" ${line}/>
      <rect x="-8" y="-8" width="16" height="16" rx="3" fill="none" stroke="#ffffff" stroke-width="2.2" opacity=".8"/>`,
    fish: `<path d="M-14 0 C -8 -11 6 -11 11 0 C 6 11 -8 11 -14 0 Z" fill="#ff9f43" ${line}/>
      <path d="M11 0 L19 -8 L19 8 Z" fill="#ff9f43" ${line}/>
      <circle cx="-6" cy="-2" r="1.9" fill="${INK}"/>`,
    flower: `<g fill="#f78fb3" ${line}><circle cx="0" cy="-10" r="7"/><circle cx="9.5" cy="-3" r="7"/><circle cx="6" cy="8.5" r="7"/>
      <circle cx="-6" cy="8.5" r="7"/><circle cx="-9.5" cy="-3" r="7"/></g><circle r="5.5" fill="#ffd166" ${line}/>`,
  };

  // Feeling faces: a colored face plus eyes, brows and mouth, all in the same marker line.
  const ink = (d, w = 2.6) => `<path d="${d}" fill="none" stroke="${INK}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
  const dot = (x, y, r = 2.4) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${INK}"/>`;
  const face = (fill, parts) => `<circle r="18" fill="${fill}" ${line}/>${parts}`;
  const feelings = {
    happy: face("#ffd97a", dot(-6, -4) + dot(6, -4) + ink("M-8 4 C -4 10 4 10 8 4")),
    excited: face("#ffd97a", dot(-6, -5, 3) + dot(6, -5, 3) + `<path d="M-9 3 C -6 13 6 13 9 3 Z" fill="#c0392b" ${line}/>`),
    calm: face("#bfe6c8", ink("M-9 -3 C -7 -6 -4 -6 -2 -3") + ink("M2 -3 C 4 -6 7 -6 9 -3") + ink("M-6 6 C -3 8 3 8 6 6")),
    sad: face("#9cc9f5", dot(-6, -3) + dot(6, -3) + ink("M-7 9 C -4 4 4 4 7 9") + `<path d="M9 1 C 7 5 8 7 9.5 7 C 11 7 11.5 5 9 1 Z" fill="#4f9de0"/>`),
    mad: face("#ff9b85", ink("M-10 -9 L-3 -5") + ink("M10 -9 L3 -5") + dot(-6, -2) + dot(6, -2) + ink("M-7 9 C -3 5 3 5 7 9")),
    frustrated: face("#ffb38a", ink("M-10 -8 L-3 -5") + ink("M10 -8 L3 -5") + dot(-6, -1) + dot(6, -1) +
      `<rect x="-7" y="5" width="14" height="6" rx="2" fill="#ffffff" ${line}/>` + ink("M-2.5 5 L-2.5 11 M2.5 5 L2.5 11", 1.6)),
    worried: face("#d4ecc4", ink("M-9 -7 L-3 -9") + ink("M9 -7 L3 -9") + dot(-6, -2) + dot(6, -2) + ink("M-7 8 C -4 5 -1 10 2 7 C 4 5 6 7 7 8")),
    scared: face("#e3d4f5", dot(-6, -3, 3.4) + dot(6, -3, 3.4) + `<ellipse cx="0" cy="8" rx="4" ry="5" fill="${INK}"/>`),
    tired: face("#c9b8f0", ink("M-9 -2 C -7 1 -4 1 -2 -2") + ink("M2 -2 C 4 1 7 1 9 -2") + `<ellipse cx="0" cy="8" rx="3" ry="2.5" fill="${INK}"/>` +
      `<text x="12" y="-10" font-family="Patrick Hand, sans-serif" font-size="11" fill="${INK}">z</text>`),
    bored: face("#e6dccb", ink("M-9 -3 L-3 -3") + ink("M3 -3 L9 -3") + dot(-6, -1, 1.8) + dot(6, -1, 1.8) + ink("M-6 7 L6 7")),
    confused: face("#ffe2a8", ink("M-10 -7 L-3 -8") + ink("M3 -10 L10 -6") + dot(-6, -2) + dot(6, -2) + ink("M-7 8 C -3 5 1 10 7 6")),
  };

  const svg = (inner, size) =>
    `<svg viewBox="-22 -22 44 44" width="${size}" height="${size}" aria-hidden="true"><g filter="url(#marker)">${inner}</g></svg>`;

  return {
    objects: Object.keys(objects),
    feelings: Object.keys(feelings),
    object: (name) => objects[name] || objects.apple, // inner SVG for a 40x40 box at 0,0
    feeling: (name) => feelings[name] || feelings.happy,
    svg, // standalone <svg> for HTML spots like the star chart and feelings cards
  };
})();
