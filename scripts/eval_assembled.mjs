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
  console.log(tests.length+' grading cases, tutor regression and isolated classroom workflow passed')
} finally { Date.now=clock; rmSync(dir,{recursive:true,force:true}) }

