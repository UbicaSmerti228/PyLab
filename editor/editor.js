import {EditorView,keymap} from "@codemirror/view";
import {EditorState} from "@codemirror/state";
import {basicSetup} from "codemirror";
import {indentWithTab} from "@codemirror/commands";
import {oneDark} from "@codemirror/theme-one-dark";
import {python} from "@codemirror/lang-python";
window.makeEditor=(parent,doc,change,run,compact=false)=>{
 const view=new EditorView({parent,state:EditorState.create({doc,extensions:[
    keymap.of([{key:"Mod-Enter",run(){run();return true}},indentWithTab]),basicSetup,python(),oneDark,EditorView.lineWrapping,
    EditorView.contentAttributes.of({'aria-label':'Редактор Python',autocapitalize:'off',spellcheck:'false'}),
    EditorView.theme({".cm-scroller":{fontFamily:'Consolas, "Liberation Mono", monospace',fontSize:'15px',lineHeight:'1.65',overflow:'auto',maxHeight:compact?'375px':'58vh',minHeight:compact?'145px':'265px'},"&":{backgroundColor:"#1d1d24"},".cm-content":{padding:"13px 0"},".cm-gutters":{backgroundColor:"#1d1d24",paddingLeft:"6px",paddingRight:"6px",color:"#9897aa"},".cm-activeLineGutter,.cm-activeLine":{backgroundColor:"#ffffff08"},"&.cm-focused":{outline:"none"}}),
    EditorView.updateListener.of(u=>{if(u.docChanged)change(u.state.doc.toString())})
 ]})});
 return {destroy:()=>view.destroy(),read:()=>view.state.doc.toString(),set:value=>{view.dispatch({changes:{from:0,to:view.state.doc.length,insert:value}});view.focus()},insert:value=>{view.dispatch(view.state.replaceSelection(value));view.focus()}}
}
