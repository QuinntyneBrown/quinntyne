export async function metadata(url,resource,transport=fetch){
  if(!['pulls','issues','commits'].includes(resource)) throw Error('Unsupported metadata')
  const match=url?.match(/^https:\/\/github\.com\/([\w-]+)\/([\w.-]+)\/?$/)
  if(!match || ['.','..'].includes(match[2])) throw Error('Invalid GitHub repository')
  const repo=match[2].replace(/\.git$/,'')
  if(!repo || ['.','..'].includes(repo)) throw Error('Invalid GitHub repository')
  const path='https://api.github.com/repos/'+match[1]+'/'+repo+'/'+resource
  const query=resource==='commits'?'?per_page=20':'?state=all&per_page=100'
  const response=await transport(path+query,{
    headers:{Accept:'application/vnd.github+json','User-Agent':'Quinntyne-Life-OS'},
    redirect:'error',signal:AbortSignal.timeout(8000)
  })
  if(!response.ok) throw Error('Metadata unavailable')
  const rows=await response.json()
  if(resource==='commits') return rows.map(r=>({title:r.commit.message,number:r.sha.slice(0,8),body:r.commit.author.date}))
  return rows.filter(r=>resource!=='issues'||!r.pull_request)
    .map(({number,title,body,state,updated_at})=>({number,title,body,state,updated_at}))
}
