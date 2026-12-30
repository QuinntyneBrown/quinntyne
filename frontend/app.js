import { notify } from './feedback.js'
import { groups,title } from './pages.js'

const current = location.pathname.slice(1)
const $ = selector => document.querySelector(selector)
const access=JSON.parse(document.body.dataset.access)
if(access.remote){
 const logout=document.createElement('form')
 logout.action='/logout'
 logout.method='post'
 logout.innerHTML='<button class="btn">Sign out</button>'
 $('header').append(logout)
}
if(access.readOnly){
 const status=document.createElement('p')
 status.innerHTML='Read only · Only the workspace owner can change these records. <a href="/access">Check access</a>'
 $('h1').after(status)
}
document.title = title(current)+' · Quinntyne Life OS'
$('h1').textContent = title(current)
const nav = document.createElement('nav')
nav.className = 'sidebar'
nav.innerHTML = '<div class="sidebar__brand"><svg viewBox="0 0 64 64" width="32" height="32"  aria-hidden="true"><path fill="currentColor" d="M56.3 42.3A29 29 0 1 0 42.3 56.3L31 45A15 15 0 1 1 45 31Z"/><path fill="#E44724" d="M30 30H40L62 52V62H52L30 40Z"/></svg> Quinntyne</div>'
for (const [group, routes] of Object.entries(groups)) {
  const heading = document.createElement('div')
  heading.className = 'sidebar__group'
  heading.textContent = group
  nav.append(heading)
  for (const route of routes) {
    if(access.viewer&&!['today','calendar'].includes(route))continue
    const link = document.createElement('a')
    link.className = 'nav-link'
    link.href = '/'+route
    link.textContent = title(route)
    if (current === route) link.setAttribute('aria-current','page')
    nav.append(link)
  }
}
const drawer = $('#drawer')
const desktop = matchMedia('(min-width:62rem)')
function placeNavigation(){
  drawer.close()
  const parent = desktop.matches ? $('aside') : drawer
  parent.append(nav)
  if(desktop.matches) nav.querySelector('[aria-current]').scrollIntoView({block:'nearest'})
}
placeNavigation()
desktop.onchange = placeNavigation
$('#menu').onclick = ()=>drawer.showModal()
$('#drawer button').onclick = ()=>drawer.close()

function theme(value){
  document.documentElement.dataset.theme = value
  $('#theme').textContent = value === 'dark' ? 'Light theme' : 'Dark theme'
}
theme(localStorage.theme || (matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light'))
$('#theme').onclick = ()=>{
  theme(document.documentElement.dataset.theme === 'dark'?'light':'dark')
  localStorage.theme = document.documentElement.dataset.theme
  notify('Theme changed', 'info', {label:'Open workspace',href:'/today'})
}
document.addEventListener('keydown',event=>{
  if(event.ctrlKey || event.metaKey || event.altKey || event.target.closest('input,textarea,select,[contenteditable]')) return
  if(event.key.toLowerCase()==='t') $('#theme').click()
})

import { taskList } from './records.js'
if(current==='today') taskList(document.querySelector("#content"),access.readOnly)

import { calendar } from './calendar.js'
if(['today','calendar'].includes(current)) calendar(document.querySelector('#content'),current==='calendar',access.readOnly)
import './search.js'
import { family } from './family.js'
if(['family','member'].includes(current)) family(document.querySelector('#content'),current==='member')
import { life } from './life.js'
if(current==='life-records') life(document.querySelector('#content'))
import { studio } from './studio.js'
if(['studio','shoot','clients','estimates','rights','delivery'].includes(current)) studio(document.querySelector('#content'),current)
import { business } from './business.js'
if(current==='business') business(document.querySelector('#content'))
import { activity } from './activity.js'
if(current==='activity') activity(document.querySelector('#content'))
import { settings,health } from './settings.js'
if(current==='health') health(document.querySelector('#content'))
if(current==='settings') settings(document.querySelector('#content'))
import { repositories } from './repositories.js'
if(['repositories','project'].includes(current)) repositories(document.querySelector('#content'),current==='project')
import { issues } from './issues.js'
if(current==='issues') issues(document.querySelector('#content'))
import { library,reference } from './library.js'
if(['documents','videos'].includes(current)) library(document.querySelector('#content'),current)
if(current==='chat') reference(document.querySelector('#content'))
import { photography } from './photos.js'
if(['photography','collection','photograph'].includes(current)) photography(document.querySelector('#content'),current)
import { websites } from './sites.js'
if(['sites','new-site','page-editor','preview','release','history'].includes(current)) websites(document.querySelector('#content'),current)
import { bots } from './bots.js'
if(['bots','bot-profile','new-bot','chat'].includes(current)) bots(document.querySelector('#content'),current)
import { work } from './jobs.js'
if(['automations','work-queue','review'].includes(current)) work(document.querySelector('#content'),current)
import { meetings } from './meetings.js'
if(['meetings','meeting-room','schedule'].includes(current)) meetings(document.querySelector('#content'),current)
import { dashboard } from './today.js'
if(current==='today'&&!access.viewer)dashboard(document.querySelector('#content'))

