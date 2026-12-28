// Run with Node 24. These tests exercise the real classroom handler with
// Web Request/Response and isolated temporary files, without a Next server.
import assert from 'node:assert/strict'
import { registerHooks } from 'node:module'
import { existsSync, mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
registerHooks({resolve(id,ctx,next){
  if(id==='next/server') return {url:'data:text/javascript,export const NextRequest=Request, NextResponse=Response',shortCircuit:true}
  if(id.startsWith('.') && ctx.parentURL){
    const u=new URL(id+'.ts',ctx.parentURL)
    if(existsSync(u)) return {url:u.href,shortCircuit:true}
  }
  return next(id,ctx)
}})
const {evaluateClassroomStage:grade,DEMO_SECTIONS}=await import('../apps/web/lib/matricesClassroomActivity.ts')
const {generateGroundedTutorReply:tutor}=await import('../apps/web/lib/tutorKnowledgeEngine.ts')
const tests=[
 ['baseline','AB is not defined. 2×4',false],
 ['baseline','Yes, (2×3)(3×4) gives 2×4',true],
 ['check_rule','Yes, BA is defined because the inner dimensions do not match',false],
 ['check_rule','No, the inner dimensions match',false],
 ['guided_practice','12 - 10 = -2',false],
 ['followup_48h','10 - 18 = -80',false],
 ['class_doubt','I have no idea what sign means',false],
 ['baseline','Yes, 2x4',true],
 ['check_rule','No, 4 and 2 differ',true],
 ['guided_practice','12 - 10 = 2',true],
 ['followup_48h','10 − 18 = −8',true]
]
for(let i=-10;i<=10;i++){
  tests.push(['guided_practice','12 + (-10) = '+i,i===2],['followup_48h','10 + (-18) = '+i,i===-8])
}
for(const [stage,value,ok] of tests) assert.equal(grade(stage,value).correct,ok,value)
assert.equal(grade('class_doubt','I am unsure').review,true)
assert.match(grade('guided_practice','12 + 10 = 22').feedback,/Sign error detected/)
const ask=(query,mode='step-by-step')=>tutor({query,mode,language:'English'})
assert.match(ask('What is 2+2?').answer,/= 4\b/)
assert.match(ask('Find the determinant of [[1,2],[3,4]] + 9').answer,/= 7\b/)
assert.doesNotMatch(ask('21*17','hint').answer,/357/)
const dir=mkdtempSync(join(tmpdir(),'lyceum-assembly-'))
const clock=Date.now
try {
  process.env.LYCEUM_CLASSROOM_STORE_PATH=join(dir,'class.json')
  process.env.LYCEUM_DOUBTS_STORE_PATH=join(dir,'threads.json')
  process.env.LYCEUM_LOCAL_DEMO_MODE='false'
  const {POST}=await import('../apps/web/app/api/classroom-demo/route.ts')
  const {instructor,learners}=DEMO_SECTIONS[0]
  async function post(actor,body,status=200){
    const req=new Request('http://localhost/api/classroom-demo',{method:'POST',headers:{
      'x-lyceum-actor-id':actor.actorId,'x-lyceum-actor-role':actor.role,
      'x-lyceum-institution-id':actor.institutionId,'x-lyceum-section-id':actor.sectionId
    },body:JSON.stringify(body)})
    const res=await POST(req)
    const data=await res.json()
    assert.equal(res.status,status,body.action+' '+(data.error||''))
    return data
  }
  const assign={action:'publish_activity'}
  await post(instructor,assign,403)
  process.env.LYCEUM_LOCAL_DEMO_MODE='true'
  for(const key of ['VERCEL','RENDER_SERVICE_ID']){
    process.env[key]='fixture'
    await post(instructor,assign,403)
    delete process.env[key]
  }
  await post(learners[0],assign,403)
  await post(instructor,assign)
  const stage={action:'submit_stage',stageId:'guided_practice',answer:'Unsure',submissionId:'guided1'}
  const first=await post(learners[0],stage)
  assert(first.stageFeedback.review)
  assert(!first.activity.stages.some(s=>'teacherKey' in s))
  assert((await post(learners[0],stage)).duplicateIgnored)
  const exit={action:'submit_exit',resultAnswer:'7',dimensionsAnswer:'1x1'}
  assert((await post(learners[0],exit)).exitEvaluation.correct)
  await post(learners[0],exit,409)
  const other=await post(learners[1],{...exit,resultAnswer:'23'})
  assert.equal(other.exitEvaluation.signErrorStatus,'ambiguous_needs_first_product')
  const clarify={action:'submit_exit_followup',firstProductFollowUp:'8'}
  assert.equal((await post(learners[1],clarify)).exitEvaluation.signErrorStatus,'confirmed_sign_error')
  await post(learners[1],clarify,409)
  const follow={action:'submit_stage',stageId:'followup_48h',answer:'-8'}
  await post(learners[0],follow,409)
  Date.now=()=>clock()+49*3600_000
  assert((await post(learners[0],follow)).stageFeedback.correct)
  await post(learners[0],follow,409)
  const {teacherReport:r}=await post(instructor,assign)
  assert.deepEqual([r.assigned,r.started,r.missing,r.independentCorrect,r.independentSubmitted,r.followup48hAttempted],[3,2,1,1,2,1])
  // The first result is immutable. Every cycle rechecks all item variants,
  // submits one response, inspects the report and verifies retry idempotency.
  const {gradeTransfer, classEvidence} = await import('../apps/web/lib/transferReview.ts')
  const {transferBank} = await import('../apps/web/lib/matrixTransferBank.ts')
  const seen = new Set()
  let state = await post(learners[0], stage)
  assert.equal(state.transfer.count,0)
  await post(learners[0], {action:'request_hint',stageId:'independent_exit'},400)
  await post(learners[2], {action:'submit_transfer',item:0},409)
  await post(instructor, {action:'submit_transfer',item:0},403)
  await post(learners[2], {...exit,resultAnswer:'unscored'},400)
  await post(learners[0], {action:'submit_transfer',item:state.transfer.next.item,first:'',second:1,sum:2,size:'1x1'},400)
  const types=['sign','addition','shape','products','correct']
  for(let round=0;round<80;round++){
    const {item,prompt} = state.transfer.next
    assert(!seen.has(item))
    seen.add(item)
    const [a,b,c,d]=transferBank[item]
    const first=a*c,second=b*d,sum=first+second
    assert.equal(prompt,`[ ${a}, ${b} ] × [ ${c}, ${d} ]ᵀ`)
    assert.deepEqual(Object.keys(state.transfer.next).sort(),['item','prompt'])
    const normal={first,second,sum,size:'1x1'}
    const input={
      sign:{...normal,first:-first},
      addition:{...normal,sum:sum+1},
      shape:{...normal,size:'2x2'},
      products:{...normal,second:0},
      correct:normal,
    }
    for(const [label,answer] of Object.entries(input))assert.equal(gradeTransfer(item,answer,'today').result,label)
    const kind=types[round%5]
    const payload={action:'submit_transfer',item,...input[kind],submissionId:'transfer-'+round}
    state=await post(learners[0],payload)
    assert.equal(state.myProgress.independentExit.resultAnswer,'7')
    assert.equal(state.transfer.count,round+1)
    assert.equal(state.transfer.last.result,kind)
    const duplicate=await post(learners[0],payload)
    assert(duplicate.duplicateIgnored)
    assert.equal(duplicate.transfer.count,round+1)
    await post(learners[0],{...payload,submissionId:'stale-'+round},409)
    const {teacherReport:{transfer:t}}=await post(instructor,assign)
    assert.equal(t.tried,1)
    assert.equal(t.firstCorrect,0)
    assert.equal(t.recovered,Number(kind==='correct'))
    assert.equal(t.latestCorrect+t.sign+t.addition+t.products+t.shape,1)
    assert.equal(t.held,1)
    assert.equal(t.due,1)
  }
  assert.equal(state.transfer.next,null)
  assert.equal(seen.size,80)
  // Every completed pair is counted once. A teacher-review response
  // and an absent learner do not enter the denominator.
  const pairs=[true,false].flatMap(correct=>[true,false].map(later=>({
    independentExit:{correct},followup48h:{correct:later}
  })))
  const stats=classEvidence([...pairs,{independentExit:null},{independentExit:{correct:true},followup48h:{review:true}}])
  for(const k of ['held','slipped','improved','revisit','pending'])assert.equal(stats[k],1)
  const before=clock()
  const timed=[{independentExit:{submittedAt:new Date(before).toISOString()}}]
  assert.equal(classEvidence(timed,before+172799999).scheduled,1)
  assert.equal(classEvidence(timed,before+172800000).due,1)
  // Sending a previously used token as a different learner is independent.
  const second=await post(learners[1],stage)
  assert.equal(second.stageFeedback.review,true)
  await post(instructor,{action:'reset_demo'})
  const reset=await post(instructor,assign)
  assert.equal(reset.teacherReport.transfer.tried,0)
  console.log('80 transfer rounds passed with 400 grading variants, duplicate and stale sends, paired outcomes and reset.')

  console.log(tests.length+' grading cases, tutor regression and isolated classroom workflow passed')
} finally { Date.now=clock; rmSync(dir,{recursive:true,force:true}) }

