import {useEffect,useLayoutEffect,useRef} from 'react'
import {EditorView,keymap,lineNumbers,highlightActiveLine,highlightActiveLineGutter,highlightSpecialChars,drawSelection,dropCursor,rectangularSelection,crosshairCursor} from '@codemirror/view'
import {EditorState,Compartment,Prec} from '@codemirror/state'
import {defaultKeymap,history,historyKeymap,indentWithTab} from '@codemirror/commands'
import {python} from '@codemirror/lang-python'
import {indentOnInput,indentUnit,bracketMatching,foldGutter,foldKeymap,syntaxHighlighting,HighlightStyle} from '@codemirror/language'
import {autocompletion,closeBrackets,closeBracketsKeymap,completionKeymap} from '@codemirror/autocomplete'
import {highlightSelectionMatches,searchKeymap} from '@codemirror/search'
import {tags as t} from '@lezer/highlight'

const MAX=12000
const highlight=HighlightStyle.define([
 {tag:[t.keyword,t.controlKeyword,t.definitionKeyword,t.operatorKeyword],color:'var(--primary)'},
 {tag:[t.string,t.number,t.bool,t.null],color:'var(--gold)'},
 {tag:[t.function(t.variableName),t.function(t.propertyName)],color:'var(--foreground)',fontWeight:'600'},
 {tag:[t.comment],color:'var(--muted-foreground)',fontStyle:'italic'},
 {tag:[t.invalid],color:'var(--danger)'},
])
const theme=EditorView.theme({
 '&':{height:'100%',backgroundColor:'var(--background)',color:'var(--foreground)',fontSize:'13px'},
 '&.cm-focused':{outline:'none'},
 '.cm-scroller':{fontFamily:'var(--font-mono)',lineHeight:'1.75'},
 '.cm-content':{padding:'18px 0',caretColor:'var(--primary)'},
 '.cm-cursor':{borderLeftColor:'var(--primary)'},
 '.cm-gutters':{backgroundColor:'var(--background)',color:'var(--muted-foreground)',border:'none',paddingLeft:'12px',paddingRight:'6px'},
 '.cm-activeLine,.cm-activeLineGutter':{backgroundColor:'var(--surface)'},
 '&.cm-focused .cm-selectionBackground,.cm-selectionBackground,::selection':{backgroundColor:'var(--border)'},
 '.cm-matchingBracket':{backgroundColor:'var(--border)',outline:'1px solid var(--muted-foreground)'},
 '.cm-tooltip':{backgroundColor:'var(--surface)',border:'1px solid var(--border)',color:'var(--foreground)'},
 '.cm-tooltip-autocomplete ul li[aria-selected]':{backgroundColor:'var(--border)',color:'var(--foreground)'},
 '.cm-panels':{backgroundColor:'var(--surface)',color:'var(--foreground)'},
},{dark:true})

export default function CodeEditor({value,onValueChange,onRun,disabled=false}:{value:string;onValueChange:(value:string)=>void;onRun:()=>void;disabled?:boolean}){
 const host=useRef<HTMLDivElement>(null),view=useRef<EditorView|null>(null),editable=useRef(new Compartment())
 const latest=useRef({onValueChange,onRun,disabled})
 useLayoutEffect(()=>{latest.current={onValueChange,onRun,disabled}})
 useEffect(()=>{
  const v=new EditorView({parent:host.current!,state:EditorState.create({doc:value,extensions:[
   Prec.highest(keymap.of([{key:'Mod-Enter',run:()=>{if(!latest.current.disabled)latest.current.onRun();return true}}])),
   lineNumbers(),highlightActiveLineGutter(),highlightSpecialChars(),history(),foldGutter(),drawSelection(),dropCursor(),
   EditorState.allowMultipleSelections.of(true),indentOnInput(),bracketMatching(),closeBrackets(),autocompletion(),
   rectangularSelection(),crosshairCursor(),highlightActiveLine(),highlightSelectionMatches(),
   keymap.of([...closeBracketsKeymap,...defaultKeymap,...searchKeymap,...historyKeymap,...foldKeymap,...completionKeymap,indentWithTab]),
   python(),indentUnit.of('    '),EditorState.tabSize.of(4),syntaxHighlighting(highlight),theme,
   EditorState.transactionFilter.of(tr=>tr.newDoc.length>MAX?[]:tr),
   EditorView.contentAttributes.of({'aria-label':'Python controller code',spellcheck:'false'}),
   editable.current.of([EditorView.editable.of(!disabled),EditorState.readOnly.of(disabled)]),
   EditorView.updateListener.of(u=>{if(u.docChanged)latest.current.onValueChange(u.state.doc.toString())}),
  ]})})
  view.current=v
  return ()=>{v.destroy();view.current=null}
 // eslint-disable-next-line react-hooks/exhaustive-deps
 },[])
 useEffect(()=>{const v=view.current;if(v&&v.state.doc.toString()!==value)v.dispatch({changes:{from:0,to:v.state.doc.length,insert:value}})},[value])
 useEffect(()=>{view.current?.dispatch({effects:editable.current.reconfigure([EditorView.editable.of(!disabled),EditorState.readOnly.of(disabled)])})},[disabled])
 return <div className="ds-code-editor" ref={host}/>
}
