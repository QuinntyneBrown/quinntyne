import { element,button,link,editor,panel } from './forms.js'
import { request } from './records.js'
import { notify } from './feedback.js'

export function reference(content){
  const params=new URLSearchParams(location.search)
  const id=params.get('documents')
  if(!id) return
  panel(content,async card=>{
    const row=(await request('documents')).find(r=>String(r.id)===id)
    card.replaceChildren(row?link('Document · '+row.title,'/documents?id='+id):'Reference unavailable')
  })
}
export function library(content,kind){
  const label='document'
  let selected=new URLSearchParams(location.search).get('id')
  panel(content,async(card,reload)=>{
    const [rows,{readOnly}]=await Promise.all([request(kind),request('access')])
    const add=button('Add '+label,()=>editor('Add '+label,[['title','Title']],async data=>{
      const result=await request(kind,'POST',data)
      selected=String(result.id)
      history.replaceState(null,'','/'+kind+'?id='+selected)
      await reload()
      notify('Added to library','success')
    }))
    add.disabled=readOnly
    const links=element('div','','actions')
    for(const item of rows) links.append(link(item.title,'/'+kind+'?id='+item.id))
    card.replaceChildren(add,links)
    const row=selected?rows.find(item=>String(item.id)===selected):rows[0]
    if(!row){card.append('No reference selected.');return}
    card.append(element('h2',row.title),link('Discuss in Chat','/chat?'+kind+'='+row.id))
    const text=element('textarea','','textarea')
    text.rows=12
    text.maxLength=100000
    text.setAttribute('aria-label','Document text')
    text.value=row.text
    text.readOnly=readOnly
    const status=element('div')
    status.setAttribute('aria-live','polite')
    const save=button('Save changes',async()=>{
      if(!text.value.trim()){status.textContent='Enter a value for document text.';return}
      save.disabled=true
      status.textContent='Saving…'
      try{
        const result=await request(kind+'/'+row.id,'PATCH',{text:text.value,revision:row.revision})
        row.revision=result.revision
        status.textContent='Changes saved'
      }catch{status.textContent='Could not save. Keep a copy of your edits and check for changes.'}
      finally{save.disabled=false}
    })
    save.disabled=readOnly
    card.append(text,status,save)
  })
}
