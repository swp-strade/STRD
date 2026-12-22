"use client";
import {useMemo,useState} from "react";
type Option={value:string;label:string;hint?:string};
export default function SmartCombobox({value,onChange,options,placeholder="ابحث أو اكتب قيمة جديدة",allowCustom=true,disabled=false,name,required=false}:{value:string;onChange:(value:string)=>void;options:Option[];placeholder?:string;allowCustom?:boolean;disabled?:boolean;name?:string;required?:boolean}){
 const [open,setOpen]=useState(false),[query,setQuery]=useState("");
 const selected=options.find(x=>x.value===value);
 const shown=selected?selected.label:value;
 const filtered=useMemo(()=>{const q=(open?query:shown).trim().toLocaleLowerCase("ar");return options.filter(x=>!q||x.label.toLocaleLowerCase("ar").includes(q)||x.value.toLocaleLowerCase("ar").includes(q)||x.hint?.toLocaleLowerCase("ar").includes(q)).slice(0,80)},[options,query,shown,open]);
 return <div className="relative">
  <input name={name} required={required} autoComplete="off" disabled={disabled} value={open?query:shown} placeholder={placeholder} onFocus={()=>{setQuery("");setOpen(true)}} onBlur={()=>window.setTimeout(()=>setOpen(false),140)} onChange={e=>{const v=e.target.value;setQuery(v);if(allowCustom)onChange(v);setOpen(true)}} className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm outline-none transition focus:border-teal-600 focus:ring-2 focus:ring-teal-100 disabled:bg-slate-100"/>
  {open&&!disabled&&<div className="absolute z-50 mt-1 max-h-64 w-full overflow-auto rounded-xl border border-slate-200 bg-white p-1 shadow-xl">
   {filtered.map(x=><button type="button" key={x.value} onMouseDown={e=>e.preventDefault()} onClick={()=>{onChange(x.value);setQuery("");setOpen(false)}} className="flex w-full items-center justify-between rounded-lg px-3 py-2 text-right text-sm hover:bg-teal-50"><span>{x.label}</span>{x.hint&&<small className="mr-2 text-slate-400">{x.hint}</small>}</button>)}
   {!filtered.length&&<p className="px-3 py-2 text-xs text-slate-500">لا توجد نتائج مطابقة.</p>}
   {allowCustom&&query.trim()&&!options.some(x=>x.label.toLocaleLowerCase("ar")===query.trim().toLocaleLowerCase("ar")||x.value.toLocaleLowerCase("ar")===query.trim().toLocaleLowerCase("ar"))&&<button type="button" onMouseDown={e=>e.preventDefault()} onClick={()=>{onChange(query.trim());setOpen(false)}} className="mt-1 w-full rounded-lg border-t px-3 py-2 text-right text-sm font-semibold text-teal-800 hover:bg-teal-50">＋ استخدام «{query.trim()}» كمدخل جديد</button>}
  </div>}
 </div>
}
