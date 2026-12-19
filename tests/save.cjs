const assert=require('node:assert/strict')
const {chromium}=require('playwright')
const {pathToFileURL}=require('node:url')
const source=pathToFileURL(process.cwd()+'/照卷.html').href
async function checkSaving(browser,url=source){
  const context=await browser.newContext({viewport:{width:1380,height:900}})
  try{
    const page=await context.newPage()
    page.setDefaultTimeout(4500)
    const errors=[]
    page.on('pageerror',e=>errors.push(e))
    const saved=()=>page.waitForSelector('#saveState:has-text("已保存到浏览器")')
    const click=a=>page.locator('[data-act="'+a+'"]').first().click()
    const shouldWarn=()=>page.evaluate(()=>!window.dispatchEvent(new Event('beforeunload',{cancelable:true})))
    await page.goto(url);await page.locator('[data-act=homeOpen]').first().click()
    await saved()
    assert.equal(await shouldWarn(),false)
    await click('record')
    await page.fill('#evNote','排练期间暂时换座')
    await click('saveChange')
    await click('ignore')
    await saved()
    assert.equal(await shouldWarn(),true)
    // Trigger a real browser close, then cancel it and continue editing.
    const next=page.waitForEvent('dialog')
    await page.close({runBeforeUnload:true})
    const dialog=await next
    assert.equal(dialog.type(),'beforeunload')
    await dialog.dismiss()
    const draft=await page.inputValue('#draft')+'\n门外传来一阵脚步声。'
    await page.fill('#draft',draft)
    await click('saveNow')
    await page.waitForSelector('#toast.show:has-text("作品已保存到当前浏览器")')
    assert.equal(await shouldWarn(),false)
    await page.reload();await page.locator('[data-act=homeOpen]').first().click()
    await saved()
    assert.equal(await page.inputValue('#draft'),draft)
    assert.deepEqual(await page.evaluate(()=>[active().changes[0].note,active().ignored.length]),['排练期间暂时换座',1])
    for(const key of ['Control+s','Meta+s']){
      await page.fill('#title','复查 '+key)
      await page.keyboard.press(key)
      await saved()
      assert.equal(await shouldWarn(),false)
      await page.reload();await page.locator('[data-act=homeOpen]').first().click()
      await saved()
      assert.equal(await page.inputValue('#title'),'复查 '+key)
    }
    // A second tab must not overwrite the first tab or show success on a conflict.
    const other=await context.newPage()
    await other.goto(url);await other.locator('[data-act=homeOpen]').first().click()
    await other.waitForSelector('#saveState:has-text("已保存")')
    await other.fill('#title','另一标签页的新版')
    await other.click('#saveNow')
    await other.waitForSelector('#toast.show:has-text("作品已保存到当前浏览器")')
    await page.fill('#title','未写入的旧版')
    await click('saveNow')
    await page.waitForSelector('#saveState:has-text("保存失败")')
    assert.match(await page.innerText('#toast'),/其他标签页/)
    assert.equal(await shouldWarn(),true)
    assert.equal(await page.evaluate(()=>window.safeClose()),false)
    await other.reload();await other.locator('[data-act=homeOpen]').first().click()
    await other.waitForSelector('#title')
    assert.equal(await other.inputValue('#title'),'另一标签页的新版')
    assert.deepEqual(errors,[])
    console.log('PASS: save button, shortcuts, review records, cancel close, reload and conflict protection')
  }finally{await context.close()}
}
module.exports=checkSaving
if(require.main===module)(async()=>{
  const browser=await chromium.launch({channel:'chrome',headless:true})
  try{await checkSaving(browser)}finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
