import os, subprocess, sys
base='/work'
try:
    if os.path.exists(base+'/main.py'):
        cmd=[sys.executable,'-I','-S',base+'/main.py']
    elif os.path.exists(base+'/main.js'):
        cmd=['node',base+'/main.js']
    elif os.path.exists(base+'/Main.java'):
        # Compile into /tmp because /work is read-only.
        p=subprocess.run(['javac','-d','/tmp',base+'/Main.java'],capture_output=True,text=True,timeout=5)
        if p.returncode: print(p.stderr[:4000],file=sys.stderr); sys.exit(p.returncode)
        cmd=['java','-cp','/tmp','Main']
    elif os.path.exists(base+'/main.cpp'):
        p=subprocess.run(['g++','-std=c++17','-O2','-o','/tmp/main',base+'/main.cpp'],capture_output=True,text=True,timeout=5)
        if p.returncode: print(p.stderr[:4000],file=sys.stderr); sys.exit(p.returncode)
        cmd=['/tmp/main']
    else:
        print('No supported source file found.',file=sys.stderr); sys.exit(2)
    p=subprocess.run(cmd,capture_output=True,text=True,timeout=5)
    print(p.stdout,end=''); print(p.stderr,end='',file=sys.stderr); sys.exit(p.returncode)
except subprocess.TimeoutExpired:
    print('Execution timed out.',file=sys.stderr); sys.exit(124)
