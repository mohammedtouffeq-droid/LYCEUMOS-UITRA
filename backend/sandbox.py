"""Student-code runner. Production mode uses a disposable Docker container; local mode uses the AST teaching runner."""
import ast, subprocess, sys, tempfile, os
from sandbox_policy import policy, audit
ALLOWED={ast.Module,ast.Expr,ast.Assign,ast.AnnAssign,ast.Name,ast.Load,ast.Store,ast.Constant,ast.BinOp,ast.UnaryOp,ast.Add,ast.Sub,ast.Mult,ast.Div,ast.FloorDiv,ast.Mod,ast.Pow,ast.USub,ast.UAdd,ast.Compare,ast.Eq,ast.NotEq,ast.Lt,ast.LtE,ast.Gt,ast.GtE,ast.BoolOp,ast.And,ast.Or,ast.If,ast.For,ast.While,ast.In,ast.NotIn,ast.Call,ast.List,ast.Tuple,ast.Dict,ast.Subscript,ast.Slice,ast.Index,ast.Return,ast.FunctionDef,ast.arguments,ast.arg,ast.IfExp}
ALLOWED_CALLS={'print','len','range','min','max','sum','abs'}
def validate(code):
    if len(code)>12000: raise ValueError('Code is too long.')
    tree=ast.parse(code,mode='exec')
    for n in ast.walk(tree):
        if type(n) not in ALLOWED: raise ValueError(f'Unsupported syntax: {type(n).__name__}')
        if isinstance(n,ast.Call) and not(isinstance(n.func,ast.Name) and n.func.id in ALLOWED_CALLS): raise ValueError('Only safe teaching functions are allowed.')
        if isinstance(n,ast.Name) and n.id.startswith('__'): raise ValueError('Private names are not allowed.')

def _local(code,timeout=2):
    validate(code)
    with tempfile.TemporaryDirectory() as d:
      path=os.path.join(d,'main.py');open(path,'w',encoding='utf8').write(code)
      try:p=subprocess.run([sys.executable,'-I','-S',path],cwd=d,capture_output=True,text=True,timeout=timeout,env={'PYTHONIOENCODING':'utf-8'})
      except subprocess.TimeoutExpired:
        audit('execution',code,'timeout'); return {'status':'timeout','stdout':'','stderr':'Execution timed out.'}
      result={'status':'ok' if p.returncode==0 else 'error','stdout':p.stdout[:8000],'stderr':p.stderr[:4000]}
      audit('execution',code,result['status'],result['stderr']); return result

def _docker(code,timeout=3,trust_level='student'):
    limits=policy(trust_level)
    image=os.getenv('SANDBOX_IMAGE','educore-sandbox:latest')
    validate(code)
    with tempfile.TemporaryDirectory() as d:
      open(os.path.join(d,'main.py'),'w',encoding='utf8').write(code)
      cmd=['docker','run','--rm','--network','none','--read-only','--cap-drop=ALL','--security-opt','no-new-privileges','--pids-limit',str(limits['pids']),'--memory',limits['memory'],'--cpus','0.5','--tmpfs','/tmp:rw,noexec,nosuid,size=16m','--user','65534:65534','-v',f'{d}:/work:ro',image]
      seccomp=os.getenv('SANDBOX_SECCOMP_PROFILE')
      if seccomp: cmd[1:1]=['--security-opt',f'seccomp={seccomp}']
      try:p=subprocess.run(cmd,capture_output=True,text=True,timeout=timeout)
      except subprocess.TimeoutExpired:return {'status':'timeout','stdout':'','stderr':'Execution timed out.'}
      return {'status':'ok' if p.returncode==0 else 'error','stdout':p.stdout[:8000],'stderr':p.stderr[:4000]}

def run_python(code,timeout=2):
    if os.getenv('SANDBOX_RUNTIME','local').lower()=='docker': return _docker(code,min(timeout,5))
    if os.getenv('ENVIRONMENT','development').lower()=='production': raise ValueError('Production requires SANDBOX_RUNTIME=docker.')
    return _local(code,timeout)
