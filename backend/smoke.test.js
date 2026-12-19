const test = require('node:test')
const assert = require('node:assert/strict')
const { spawn } = require('node:child_process')

test('Seatzo serves the split frontend, API and owner sign-in', async t => {
  const port = 44000 + Math.floor(Math.random()*1000)
  const child = spawn(process.execPath, [require.resolve('./server')], {
    env: {...process.env, PORT:String(port), BASE_URL:'', RENDER_EXTERNAL_URL:'https://seatzo.example',
      GOOGLE_CLIENT_ID:'seatzo-test.apps.googleusercontent.com',
      NODE_ENV:'test', DATABASE_URL:'', DB_FILE:':memory:', RESEND_API_KEY:'', SMS_PROVIDER:'', JWT_SECRET:require('node:crypto').randomUUID()},
    stdio:'inherit'
  })
  t.after(() => child.kill())
  const get = path => fetch('http://127.0.0.1:'+port+path,{signal:AbortSignal.timeout(3000)})
  for(let i=0;i<60;i++){
    if(child.exitCode!==null)assert.fail('Server stopped')
    if(await get('/healthz').catch(()=>null))break
    await new Promise(resolve=>setTimeout(resolve,100))
  }
  for(const path of ['/healthz','/','/events','/admin','/ticket-delivery.js','/api/events','/api/stadiums']){
    const res=await get(path)
    assert.equal(res.status,200,path)
    if(path.startsWith('/api/'))await res.json()
    else assert.ok((await res.text()).length>0,path)
  }
  assert.ok((await (await get('/')).text()).includes('href="https://seatzo.example/"'))
  assert.equal((await (await get('/api/google')).json()).clientId,'seatzo-test.apps.googleusercontent.com')
  const page=await (await get('/admin')).text()
  assert.match(page,/type="password"/)
  assert.doesNotMatch(page,/accounts.google.com/)
  for(const route of ['setup','login']){
    const result=await fetch('http://127.0.0.1:'+port+'/api/admin/'+route,{method:'POST',headers:{'Content-Type':'application/json','X-SS-Admin':'1'},body:'{}'})
    assert.equal(result.status,403)
    assert.equal(result.headers.get('set-cookie'),null)
  }
  assert.equal((await get('/backend/sender.gs')).status,404)
})
