const stack = document.createElement('section')
stack.className = 'toast-region'
stack.setAttribute('aria-label','Notifications')
document.body.append(stack)

export function notify(message,kind='info',action,persistent=false){
  const toast = document.createElement('div')
  toast.className = 'toast toast--'+kind
  toast.setAttribute('role',['warning','danger'].includes(kind)?'alert':'status')
  const text = document.createElement('div')
  text.className = 'toast__body'
  const title = document.createElement('span')
  title.className = 'toast__title'
  title.textContent = message
  text.append(title)
  if(action) {
    const link = document.createElement('a')
    link.href = action.href
    link.textContent = action.label
    text.append(link)
  }
  const close = document.createElement('button')
  close.className = 'toast__close'
  close.setAttribute('aria-label','Dismiss')
  close.textContent = '×'
  close.onclick = ()=>toast.remove()
  toast.append(text,close)
  stack.prepend(toast)
  if(!persistent && !action && kind==='info') setTimeout(()=>{
    if(!toast.matches(':focus-within,:hover')) toast.remove()
  },7000)
}

