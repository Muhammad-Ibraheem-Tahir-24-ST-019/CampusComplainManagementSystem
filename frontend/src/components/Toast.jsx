import React, {useEffect, useState} from 'react'

export const notify = (message, error=false) =>
  window.dispatchEvent(new CustomEvent('mtj-toast',{detail:{message,error}}))

export default function Toast(){
  const [item,setItem] = useState(null)
  useEffect(()=>{
    let timer
    function show(event){
      clearTimeout(timer)
      setItem(event.detail)
      timer=setTimeout(()=>setItem(null),4500)
    }
    window.addEventListener('mtj-toast',show)
    return ()=>{ clearTimeout(timer); window.removeEventListener('mtj-toast',show) }
  },[])
  return item && <div className={'mtj-toast'+(item.error?' problem':'')} role={item.error?'alert':'status'}>
    {item.message}<button aria-label="Dismiss notification" onClick={()=>setItem(null)}>×</button>
  </div>
}

