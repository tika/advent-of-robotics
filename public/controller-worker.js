let py;
const guard = `
import ast, math
tree = ast.parse(source)
allowed = (ast.Module, ast.FunctionDef, ast.arguments, ast.arg, ast.Return, ast.Assign, ast.AugAssign, ast.AnnAssign, ast.Expr, ast.If, ast.IfExp, ast.Compare, ast.BoolOp, ast.BinOp, ast.UnaryOp, ast.Name, ast.Load, ast.Store, ast.Constant, ast.Subscript, ast.Dict, ast.List, ast.Tuple, ast.Call, ast.keyword, ast.Global, ast.For, ast.While, ast.Break, ast.Continue, ast.Pass, ast.Attribute, ast.Add, ast.Sub, ast.Mult, ast.Div, ast.FloorDiv, ast.Mod, ast.Pow, ast.USub, ast.UAdd, ast.Not, ast.And, ast.Or, ast.Eq, ast.NotEq, ast.Lt, ast.LtE, ast.Gt, ast.GtE)
safe = dict(min=min, max=max, abs=abs, float=float, int=int, range=range, len=len, round=round, sin=math.sin, cos=math.cos, sqrt=math.sqrt, exp=math.exp, pi=math.pi)
functions = {n.name for n in ast.walk(tree) if isinstance(n, ast.FunctionDef)}
if len(source)>12000 or len(list(ast.walk(tree)))>1500: raise ValueError('Controller is too large (12 KB maximum).')
for n in ast.walk(tree):
    if not isinstance(n, allowed): raise ValueError(type(n).__name__ + ' is not available. Use arithmetic, functions, if, loops, and persistent globals; imports and I/O are disabled.')
    if isinstance(n, (ast.Name, ast.arg)) and (n.id if isinstance(n,ast.Name) else n.arg).startswith('_'): raise ValueError('Private names are disabled.')
    if isinstance(n,ast.Constant) and isinstance(n.value,str) and len(n.value)>200: raise ValueError('String too large.')
    if isinstance(n,ast.Attribute) and not (isinstance(n.value,ast.Name) and n.value.id=='obs' and n.attr=='get'): raise ValueError('Only obs.get() attribute access is available.')
    if isinstance(n,ast.Call) and not ((isinstance(n.func,ast.Name) and n.func.id in set(safe)|functions) or isinstance(n.func,ast.Attribute)): raise ValueError('Call is not in the controller API.')
    if isinstance(n,ast.BinOp) and isinstance(n.op,ast.Pow) and not (isinstance(n.right,ast.Constant) and isinstance(n.right.value,(int,float)) and abs(n.right.value)<=8): raise ValueError('Exponent must be a constant between -8 and 8.')
env = {'__builtins__':safe}
exec(compile(tree,'controller.py','exec'), env)
if not callable(env.get('step')): raise ValueError('Define def step(obs, dt): and return a torque.')
`;
self.onmessage=async e=>{
  const m=e.data;
  try {
    if(m.type==='init'){
      importScripts(m.base+'pyodide.js');
      py=await loadPyodide({indexURL:m.base,stdout:()=>{},stderr:()=>{}});
      py.globals.set('source',m.code);
      self.postMessage({type:'runtime-ready'});
      py.runPython(guard);
      self.postMessage({id:m.id,value:true});
    } else if(m.type==='step'){
      // Fresh plain observation, not a simulator object or internal state.
      py.globals.set('observation_json',JSON.stringify(m.obs));
      py.globals.set('dt_value',m.dt);
      const value=py.runPython("import json\nfloat(env['step'](json.loads(observation_json), dt_value))");
      if(typeof value!=='number'||!Number.isFinite(value))throw new Error('Return a finite torque.');
      self.postMessage({id:m.id,value});
    }
  } catch(error){self.postMessage({id:m.id,error:String(error.message||error).slice(-1600)})}
};
