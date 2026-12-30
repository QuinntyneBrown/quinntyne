import { element,button,editor,panel } from './forms.js'
import { notify } from './feedback.js'
import { request } from './records.js'

export function settings(content){
  const body=element('div')
  function storage(){
    body.replaceChildren()
    panel(body,async(card,reload)=>{
      const [{readOnly},roots]=await Promise.all([request('access'),request('roots')])
      card.replaceChildren(element('h2','Trusted folders'))
      if(!readOnly) card.append(button('Choose folder',()=>editor('Add a trusted folder',[['path','Local root']],async data=>{
        await request('roots','POST',data)
        await reload()
        notify('Folder staged for validation','success')
      })))
      for(const root of roots){
        const row=element('div','','stack')
        row.append(element('strong',root.path),element('span',root.approved?'Approved':'Pending validation'))
        if(!root.approved && !readOnly) row.append(button('Validate folder',async()=>{
          try { await request('roots/'+root.id,'POST',{}); await reload() }
          catch { notify('Folder unavailable. Check the path and try again.','danger') }
        }))
        card.append(row)
      }
    })
  }
  content.append(button('Storage',storage),body)
  storage()
}
