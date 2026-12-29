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
      if(message) notify(message,'success')
    }
    function form(label,fields,command,message){
      return button(label,()=>editor(label,fields,data=>apply(command,data,message)))
    }
    if(page==='shoot'){
      const {readOnly}=await request('access')
      const locked=readOnly||row.stage==='Proofing'
      if(readOnly) card.append(element('p','Read only · Only the owner can edit this shoot.'))
      const sheet=[['assignment','Assignment',row.assignment],['date','Date',row.date,'date'],
        ['time','Time in Toronto',row.time,'time'],['location','Location',row.location],['brief','Brief',row.brief,'textarea']]
      card.append(element('p',[row.date,row.time,row.location,row.brief].filter(Boolean).join(' · ')))
      if(!locked) card.append(form('Edit call sheet',sheet,'sheet','Call sheet saved'))
      card.append(element('h2','Preparation · '+row.tasks.filter(t=>t.done).length+'/'+row.tasks.length))
      row.tasks.forEach((task,index)=>{
        const label=element('label',task.title,'task')
        const box=element('input')
        box.type='checkbox'
        box.checked=task.done
        box.disabled=locked
        box.onchange=async()=>{
          box.disabled=true
          try { await apply('check',{index,done:box.checked}) }
          catch { box.checked=task.done;box.disabled=false;notify('Could not save. Reload and try again.','danger') }
        }
        label.prepend(box)
        card.append(label)
      })
      if(locked) return
      card.append(form('Add task',[['task','Task']],'prep','Task added'))
      if(row.stage==='Estimate' && row.acceptance)
        card.append(form('Confirm booking',sheet,'book','Booking confirmed'))
      if(row.stage==='Booked') card.append(button('Complete shoot',()=>apply('complete',{},'Shoot moved to proofing')
        .catch(()=>notify('Could not save. Reload and try again.','danger'))))
    }
    if(page==='estimates'){
      const cad=n=>(n/100).toLocaleString('en-CA',{style:'currency',currency:'CAD'})
      const quote=row.versions.at(-1)
      if(!row.acceptance) card.append(form(quote?'Revise estimate':'New estimate',[
        ['fee','Photography fee · CAD',quote?(quote.fee/100).toFixed(2):''],
        ['editing','Editing & licence · CAD',quote?(quote.editing/100).toFixed(2):''],
        ['terms','Terms',quote?.terms,'textarea']
      ],'estimate','Estimate saved'))
      if(!quote) return
      const versions=element('details')
      versions.append(element('summary','Versions'))
      row.versions.forEach((v,i)=>versions.append(element('p','Version '+(i+1)+' · '+cad(v.total)+' · '+v.terms)))
      card.append(element('p','Photography '+cad(quote.fee)+' · Editing & licence '+cad(quote.editing)),
        element('h2','Total '+cad(quote.total)),element('p',quote.terms),versions)
      if(!row.acceptance){
        card.append(form('Record acceptance',[['reference','Signed copy or confirmation reference']],'accept','Acceptance recorded'))
        return
      }
      const balance=quote.total-row.payments.reduce((sum,p)=>sum+p.amount,0)
      card.append(element('p','Accepted · '+row.acceptance),element('h2','Payment ledger'),
        element('p','Outstanding · '+cad(balance)),element('p','Recording a payment never charges a card.'))
      for(const p of row.payments) card.append(element('p',p.recorded.slice(0,10)+' · '+p.receipt+' · '+cad(p.amount)))
      if(balance) card.append(form('Record payment',[['amount','Amount received in CAD'],['receipt','Receipt reference']],'payment','Payment recorded'))
    }
  })
}
