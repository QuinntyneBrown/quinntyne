import { request } from './records.js'
import { element,button,link,editor,panel } from './forms.js'

export function family(content,profile){
  panel(content,async(card,refresh)=>{
    const members=await request('members')
    const id=new URLSearchParams(location.search).get('id')
    const selected=id?members.find(m=>String(m.id)===id):members[0]
    const links=element('div','','actions')
    for(const member of members){
      const a=link(member.name,'/member?id='+member.id)
      if(profile && selected===member) a.setAttribute('aria-current','page')
      links.append(a)
    }
    if(profile){
      card.replaceChildren(link('All members','/family'),links)
      document.querySelector('h1').textContent=selected?.name || 'Choose a family member'
      if(!selected) return
    }else{
      const add=button('New family member',()=>editor('New family member',[['name','Name']],async data=>{
        await request('members','POST',data)
        await refresh()
      }))
      card.replaceChildren(element('h2',members.length+(members.length===1?' member':' members')),links,add)
    }
    await panel(card,async section=>{
      const events=(await request('events')).filter(e=>e.member && (!profile || e.member===selected.id))
      section.replaceChildren(element('h2','Shared events'))
      for(const e of events) section.append(link(e.day+' · '+e.time+' '+e.title,'/calendar?day='+e.day+'#event-'+e.id))
      if(!events.length) section.append('No shared events.')
      section.append(link('Open calendar','/calendar'))
    })
  })
}
