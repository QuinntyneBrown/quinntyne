import { request } from './records.js'
import { element,button,link,editor,panel } from './forms.js'
import { notify } from './feedback.js'

const clientFields=[['client','Client or studio'],['contact','Contact'],['email','Email','','email'],
  ['assignment','Assignment'],['brief','Brief','','textarea']]

export function studio(content,page){
  let stage='All work'
  panel(content,async(card,refresh)=>{
    const rows=await request('studio')
    if(page==='studio'){
      const tabs=element('div','','actions')
      const list=element('div','','stack')
      const add=button('New enquiry',()=>editor('New enquiry',clientFields,async data=>{
        await request('studio','POST',data)
        stage='All work'
        await refresh()
      }))
      function show(value){
        stage=value
        list.replaceChildren()
        for(const tab of tabs.children) tab.setAttribute('aria-pressed',String(tab.textContent===stage))
        for(const row of rows.filter(row=>stage==='All work'||row.stage===stage)){
          const target={Estimate:'estimates',Proofing:'delivery'}[row.stage]||'shoot'
          const item=link(row.client+' · '+row.assignment+' · '+row.stage,'/'+target+'?id='+row.id)
          item.className='card'
          list.append(item)
        }
        if(!list.childElementCount) list.append(element('p','No matches'),button('Clear filter',()=>show('All work')))
      }
      for(const value of ['All work','Enquiry','Estimate','Booked','Proofing'])
        tabs.append(button(value,()=>show(value)))
      card.replaceChildren(tabs,add,list)
      show(stage)
      return
    }
    const id=new URLSearchParams(location.search).get('id')
    const row=id?rows.find(r=>String(r.id)===id):rows[0]
    const nav=element('div','','actions')
    nav.append(link('Open Studio','/studio'))
    for(const r of rows) nav.append(link(r.client,'/'+page+'?id='+r.id))
    card.replaceChildren(nav)
    if(!row) return
    const actions=element('div','','actions')
    for(const path of ['clients','shoot','estimates'])
      if(page!==path) actions.append(link(path[0].toUpperCase()+path.slice(1),'/'+path+'?id='+row.id))
    card.append(element('h2',row.assignment),element('p',row.client+' · '+row.stage),actions)
    async function apply(command,data,message){
      await request('studio/'+row.id+'/'+command,'POST',{...data,revision:row.revision})
      await refresh()
      notify(message,'success')
    }
    function form(label,fields,command,message){
      return button(label,()=>editor(label,fields,data=>apply(command,data,message)))
    }
  })
}
