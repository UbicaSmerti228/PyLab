// Artwork is inline so that keyboard, screen and data layers can move independently.
function workstation(i) {
 const display = [3,4,36,37,5].includes(i) ?
  '<path d="M22 30h20M32 20v20m26-10h20M22 52l17 17m0-17L22 69m36-8h20m-10-10v1m0 18v1"/>' :
  [6,7,8,9,35,38].includes(i) ?
  '<path d="M20 31v10l-5 5m15-15v10l-5 5M72 31v10l-5 5m15-15v10l-5 5M36 58h22"/>' :
  [10,11,12,13,14,39].includes(i) ?
  '<path d="M48 23v17M23 60V43h50v17"/><path d="M42 14h12v12H42zM16 58h14v12H16zM66 58h14v12H66z" fill="#211e33"/>' :
  [15,40,41].includes(i) ?
  '<path d="M29 28 13 44l16 16M68 28l16 16-16 16M55 22 42 66"/>' :
  '<path d="M23 25 43 44 23 62"/><path class="caret" d="M53 63h23"/>';
 const keys = [0,1,2].map(r=>Array.from({length:11},(_,c)=>{
  if(r===2&&c>2&&c<8)return '';
  return `<rect x="${6+11*c}" y="${4+r*10}" width="${r===2&&c===2?64:9}" height="8" rx="1" fill="${c===10||(!r&&!c)?'#bafa75':r===2&&c!==2?'#ab97fb':'#fcfbff'}"/>`
 }).join('')).join('');
 return `<g stroke="#19172a" stroke-linejoin="round" stroke-linecap="round" stroke-width="2.7">
 <path fill="url(#lines)" opacity=".56" stroke="none" d="M55 191 181 131 365 178 242 240Z"/>
 <path fill="none" stroke-width="4" d="M174 139C98 110 64 125 82 141S115 153 126 176"/>
 <g class="case-art">
 <path d="M130 151 197 119 311 148v24l-57 30-124-32Z" fill="#211c33"/>
 <path d="M129 150v18l125 32v-18" fill="#9981f6"/>
 <path d="M118 43q0-9 8-13l47-23q5-3 15 0l124 32q10 3 10 14v103q0 9-7 12l-48 24q-6 3-13 1L128 160q-10-3-10-13Z" fill="#fcfaff"/>
 <path d="M260 68 315 41q7 3 7 12v103q0 9-7 12l-48 24q-7 3-12 1Z" fill="#9784ed"/>
 <path d="m275 67 46-22v115l-47 24Z" fill="url(#dots)" opacity=".42" stroke="none"/>
 <path d="M283 60v124M293 139v19m6-22v19m6-22v19m6-22v19" fill="none"/>
 <g transform="matrix(1 .26 0 1 118 31)">
 <rect width="152" height="126" rx="12" fill="#ded8ff"/>
 <path d="M4 115V12q0-8 9-8h124" stroke="#fff" fill="none" stroke-width="4"/>
 <rect x="14" y="12" width="124" height="84" rx="14" fill="#9584e7"/>
 <rect x="21" y="17" width="117" height="79" rx="13" fill="#201e31"/>
 <g transform="translate(30 12)">
 <g fill="none" stroke="#bcff78" stroke-width="7" stroke-linecap="square" class="screen-symbol">${display}</g>
 <path d="M-1 25Q-1 14 9 14h19" fill="none" stroke="#fff" stroke-width="4" opacity=".19"/>
 </g>
 <path d="M21 109h17m40 0h54" stroke-width="5"/><path d="M21 109h8" stroke="#bdff75" stroke-width="3"/>
 <circle cx="55" cy="109" r="4" fill="#bcff78"/>
 </g></g>
 <g class="keyboard">
 <path d="m108 166 138 36v9l-39 21-138-36v-10Z" fill="#9380f4"/>
 <path d="m207 222 39-20v9l-39 21Z" fill="#19172a"/>
 <g transform="matrix(1 .261 -1.03 .54 108 166)">
 <rect width="138" height="38" rx="3" fill="#d9d1ff"/><g stroke-width="1.75">${keys}</g>
 </g></g>
 </g>`
}
function lessonArt(i) {
 const stack=moduleOf(i)===1;
 return `<svg class="art" viewBox="0 0 384 240" aria-hidden="true">
 <defs>
 <pattern id="dots" width="4" height="4" patternUnits="userSpaceOnUse"><circle cx="2" cy="2" r=".8" fill="#171521"/></pattern>
 <pattern id="lines" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(32)"><path d="M0 0v6" stroke="var(--trace)" stroke-width="2"/></pattern>
 <g id="cube" stroke="#1b1924" stroke-width="2.4" stroke-linejoin="round"><path d="M0-20 19-10V11L0 21l-19-10v-21Z" fill="currentColor"/><path d="M0 0 19-10V11L0 21Z" fill="#1c1a22"/><path d="M0 0-19-10V11L0 21Z" fill="url(#dots)"/></g>
 <path id="star" d="M0-14Q1-1 12 0 1 1 0 14-1 1-12 0-1-1 0-14Z" fill="var(--trace)"/>
 </defs>
 <g class="wires" fill="none" stroke="var(--trace)" stroke-width="1.6" stroke-dasharray="4 5">
 <path d="M5 135 67 103V65l93-47M28 52l73 37 37-19M271 205l74-37v-65l46-22m-82 68 92 44"/>
 </g>
 ${moduleOf(i)===3?terminalArt():moduleOf(i)===2?objectDiagram(i):stack?dataStack(i):workstation(i)}
 <g class="float-a"><use href="#cube" x="67" y="68" color="${stack?'#fcfbff':'#bcfa71'}"/></g>
 <g class="float-b"><use href="#cube" x="345" y="125" color="${stack?'#bafa75':'#ab94ff'}"/></g>
 <g class="spark"><use href="#star" x="100" y="22"/><use href="#star" x="48" y="160"/><use href="#star" x="350" y="60"/><use href="#star" transform="translate(301 211) scale(.8)"/></g>
 <path d="M25 92h12m-6-6v12m307 86h12m-6-6v12M260 13h10m-5-5v10M105 218h10m-5-5v10" stroke="var(--trace)" stroke-width="2.3"/>
 </svg>`
}
function dataStack(i) {
 const glyph=[31,30,26,27,51,52,32,53].includes(i)?'M0-22V0M-23 23V0h46v23M-6-32h12v12H-6ZM-29 20h12v12h-12ZM17 20h12v12H17Z':
  [19,42,43,49,23,44,45,46,50].includes(i)?'M-26 0a26 26 0 1 1 12 22M-39-5l13 14 14-14':
  [28,29,20,33].includes(i)?'M-24 26V9M0 26V-8M24 26V-27':
  'M-16-23h-13v46h13M16-23h13v46H16M-6 0H6';
 return `<defs><g id="plate" stroke-linejoin="round" stroke-width="2.25" stroke="#191822">
<path d="M-91 0L0-46 91 0v17L0 63l-91-46Z" fill="currentColor"/>
<path d="M0 46v17l91-46V0" fill="#171622"/><path d="M-91 0 0-46 91 0 0 46Z" fill="currentColor"/>
<path d="M-91 0 0 46v17l-91-46Z" fill="url(#dots)" opacity=".55"/>
</g>
</defs><path d="m97 179 103-53 117 59-102 52Z" fill="url(#lines)" opacity=".55"/>
<g transform="translate(193 154)"><g class="layer base"><use href="#plate" color="#7770eb"/><path d="m-68 17 20 10m5 2 6 3" fill="none" stroke="#191822" stroke-width="3"/></g></g>
<g transform="translate(193 116)"><g class="layer middle"><use href="#plate" color="#f8f6ff"/><path d="m-80 14 8 4m5 2 8 4" stroke="#191822" stroke-width="3"/></g></g>
<g transform="translate(193 65)"><g class="layer top"><use href="#plate" color="#bcf774"/>
<path d="M-88 0 0-44 88 0" fill="none" stroke="#e5ffbd" stroke-width="2"/>
<path transform="matrix(1 .5 -1 .5 0 0)" d="${glyph}" stroke="#191822" fill="none" stroke-width="10" stroke-linejoin="round"/>
<path d="m-81 13 10 5m5 3 10 5m5 2 10 5" stroke="#191822" stroke-width="3"/>
<path d="m63 23 5-2m4-2 5-2m4-2 5-2" stroke="#bcf774" stroke-width="3"/>
</g></g>
`
}

// A class and two instances, drawn in the same perspective as the other covers.
function objectDiagram(i){
 const symbol=i<60?'M-12 -9H12M-12 0H5M-12 9H12':i<66?
 'M0 -12V0H-13V11M0 0H13V11M-4 -12H4M-17 11H-9M9 11H17':
 'M-8 -10L-18 0L-8 10M8 -10L18 0L8 10M4 -13L-4 13';
 return `<defs>
 <g id="block" stroke="#1c192b" stroke-width="2.8" stroke-linejoin="round">
 <path fill="currentColor" d="M-50 -22L0 -47L50 -22V28L0 53L-50 28Z"/>
 <path fill="#242034" d="M0 3L50 -22V28L0 53Z"/>
 <path fill="url(#dots)" opacity=".42" stroke="none" d="M-50 -22L0 3V53L-50 28Z"/>
 <path fill="none" d="M-50 -22L0 3L50 -22"/>
 <path stroke="white" opacity=".8" d="M-43 -22L0 -43L33 -26"/>
 <path d="M-37 0L-12 12M-37 10L-21 18" stroke-linecap="round" stroke-width="4"/>
 <path stroke="#bdfa73" stroke-width="4" d="M10 37L21 31M26 29L30 27"/>
 </g></defs>
 <path d="M60 178L197 108L331 174L194 239Z" fill="url(#lines)" opacity=".55"/>
 <g stroke="var(--trace)" fill="none" stroke-width="3" stroke-linejoin="round">
 <path d="M194 82V113L117 151M194 113L271 151"/>
 <circle cx="194" cy="113" r="5" fill="#fff"/>
 </g>
 <g transform="translate(194 63)"><g class="layer base"><use href="#block" color="#fcfbff"/>
 <path d="${symbol}" transform="matrix(1 .5 -1 .5 0 -22)" fill="none" stroke="#242034" stroke-width="4" stroke-linecap="round"/></g></g>
 <g transform="translate(117 166)"><g class="layer middle"><use href="#block" color="#ae94ff"/>
 <circle transform="matrix(1 .5 -1 .5 0 -22)" r="12" fill="none" stroke="#242034" stroke-width="4"/></g></g>
 <g transform="translate(271 166)"><g class="layer top"><use href="#block" color="#bafa75"/>
 <path d="M-11 -11H11V11H-11Z" transform="matrix(1 .5 -1 .5 0 -22)" fill="none" stroke="#242034" stroke-width="4"/></g></g>`
}

function terminalArt(){
 return `<g stroke="#191828" stroke-width="3" stroke-linejoin="round">
 <path fill="url(#lines)" stroke="none" d="m81 178 55-16 182 24-55 42-166-23Z"/>
 <g transform="translate(88 54) skewY(-6)">
 <rect x="11" y="12" width="207" height="148" rx="13" fill="#191828"/>
 <rect width="207" height="148" rx="13" fill="#fcfaff"/>
 <path fill="#29273f" d="M0 29h207v106q0 13-13 13H13Q0 148 0 135Z"/>
 <g fill="#bffb70"><circle cx="17" cy="15" r="4"/><circle cx="32" cy="15" r="4" fill="#a492ff"/><circle cx="47" cy="15" r="4" fill="#fff"/></g>
 <path d="m22 52 18 14-18 14m28 0h24" stroke="#bcfa71" fill="none" stroke-width="7" stroke-linecap="round"/>
 <path d="M24 106h75m-75 15h40" stroke="#bcaeff" stroke-width="6" stroke-linecap="round"/>
 <g fill="none" stroke="#fcfaff" stroke-width="4"><path d="M135 57v65m0-14q0-12 17-17t17-18V59"/></g>
 <g fill="#bcfa71"><circle cx="135" cy="57" r="10"/><circle cx="135" cy="122" r="10"/><circle cx="169" cy="59" r="10" fill="#bcaeff"/></g>
 </g></g>`
}
