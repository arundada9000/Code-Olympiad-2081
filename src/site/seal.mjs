// The BMC IT Club logo, drawn in pieces so it can put itself together. The same loading animation the 2025 site opened with.
export const seal = (k) => `<svg class="sealmark" viewBox="-12 -6 224 212" aria-hidden="true"><defs><clipPath id="${k}c"><circle cx="100" cy="100" r="50"/></clipPath><path id="${k}a" d="M45 100A50 50 0 0 1 155 100"/><path id="${k}b" d="M35 100A50 50 0 0 0 165 100"/></defs>
<circle class="disc" cx="100" cy="100" r="105"/><g class="rl"><path d="M-5 80H55V112H-5L11 96z"/><text x="15" y="101">Estd</text></g>
<circle class="o" cx="100" cy="100" r="75"/><circle class="i" cx="100" cy="100" r="50"/><image class="pp" href="/i/people.webp" x="50" y="50" width="100" height="100" clip-path="url(#${k}c)"/>
<text class="t1"><textPath href="#${k}a" startOffset="50%">BMC IT Club</textPath></text><text class="t2"><textPath href="#${k}b" startOffset="50%">Igniting technological excellence</textPath></text>
<g class="rr"><path d="M205 80H145V112H205L189 96z"/><text x="153" y="101">2080</text></g></svg>`;
