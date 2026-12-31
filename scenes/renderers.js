// The same nodes follow a value when it changes position. All model text is literal.
function sceneRenderer(host){
  let nodes=new Map();
  const el=(kind,cls,value)=>{
    const node=document.createElement(kind);
    node.className=cls;
    if(value!==undefined)node.textContent=value;
    return node;
  };
  return parts=>{
    const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
    const before=new Map(),next=new Map();
    if(!reduced)for(const [k,v] of nodes){
      for(const animation of v.getAnimations())animation.cancel();
      before.set(k,[v.getBoundingClientRect(),v.textContent]);
    }
    function keyed(key,cls){
      const n=nodes.get(key)||el('div',cls);
      n.className=cls;n.replaceChildren();next.set(key,n);return n;
    }
    const group=el('div','sc-group');
    for(const [j,p] of parts.entries()){
      const node=el('div','sc-'+p.type);
      if(p.type==='flow'){
        p.values.forEach((v,i)=>{
          if(i)node.append(el('span','sc-arrow','→'));
          node.append(el('code',i===p.values.length-1?'sc-mark':'',v));
        });
      }else if(p.type==='box'){
        const b=keyed('b'+p.key+'-'+j,'sc-value'+(p.hot?' sc-hot':''));
        b.append(el('span','',p.label),el('code','',p.value));node.append(b);
      }else if(p.type==='tape'){
        node.append(el('span','sc-legend',p.label));
        const cells=el('div','sc-cells');
        p.items.forEach((v,i)=>{
          const on=p.selected.includes(i);
          const cell=keyed('i'+j+'-'+(p.keys?.[i]??i),'sc-cell'+(on?' sc-hot':''));
          cell.append(el('small','',(on?'▸ ':'')+i),el('code','',v===''?"''":v===' '?'·':v),el('small','',i-p.items.length));
          cells.append(cell);
        });
        if(!p.items.length)cells.append(el('code','','∅'));
        node.append(cells);
      }else if(p.type==='table'){
        const t=el('table','');
        for(const [i,row] of [p.headers,...p.rows].entries()){
          const tr=el('tr',i>0&&i-1===p.active?'sc-mark':'');
          row.forEach((v,k)=>tr.append(el(i?'td':'th','',(i>0&&i-1===p.active&&k===0?'▸ ':'')+String(v))));
          t.append(tr);
        }
        node.append(t);
      }else if(p.type==='bars'){
        for(const [label,value] of p.rows){
          const bar=el('div','sc-bar');
          const line=el('i','');line.style.width=(100*Math.abs(value)/p.max)+'%';
          bar.append(el('span','',label),el('b','',value),line);node.append(bar);
        }
      }else if(p.type==='path'){
        p.items.forEach((v,i)=>node.append(el('div',i===p.active?'sc-hot':'', (i===p.active?'▶ ':'└ ')+v)));
      }else if(p.type==='axis'){
        p.marks.forEach(v=>node.append(el('span',p.x===v?'sc-mark':'',(p.x===v?'●':'○')+'\n'+v)));
      }
      group.append(node);
    }
    host.replaceChildren(group);
    const bounds=!reduced&&host.getBoundingClientRect();
    if(!reduced)for(const [key,n] of next){
      const prev=before.get(key),r=n.getBoundingClientRect();
      if(prev&&prev[1]===n.textContent&&prev[0].x===r.x&&prev[0].y===r.y)continue;
      // A value may grow between steps. Keep its new width inside the stage while it moves.
      const dx=prev?Math.max(bounds.left-r.left,Math.min(bounds.right-r.right,prev[0].x-r.x)):0;
      const dy=prev?Math.max(bounds.top-r.top,Math.min(bounds.bottom-r.bottom,prev[0].y-r.y)):0;
      n.animate([{opacity:.55,transform:`translate(${dx}px,${dy}px)`},{opacity:1,transform:'none'}],{duration:210,easing:'ease-out'});
    }
    nodes=next;
  };
}
