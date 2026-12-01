let py;
const guard = `
import ast, math, operator
tree = ast.parse(source, filename='controller.py')
allowed = (ast.Module, ast.FunctionDef, ast.arguments, ast.arg, ast.Return, ast.Assign, ast.AugAssign, ast.AnnAssign, ast.Expr, ast.If, ast.IfExp, ast.Compare, ast.BoolOp, ast.BinOp, ast.UnaryOp, ast.Name, ast.Load, ast.Store, ast.Constant, ast.Subscript, ast.Dict, ast.List, ast.Tuple, ast.Call, ast.keyword, ast.Global, ast.For, ast.While, ast.Break, ast.Continue, ast.Pass, ast.Attribute, ast.Add, ast.Sub, ast.Mult, ast.Div, ast.FloorDiv, ast.Mod, ast.Pow, ast.USub, ast.UAdd, ast.Not, ast.And, ast.Or, ast.Eq, ast.NotEq, ast.Lt, ast.LtE, ast.Gt, ast.GtE)
safe = dict(min=min, max=max, abs=abs, float=float, int=int, range=range, len=len, round=round, sin=math.sin, cos=math.cos, sqrt=math.sqrt, exp=math.exp, pi=math.pi)
functions = {n.name for n in ast.walk(tree) if isinstance(n, ast.FunctionDef)}
if len(source)>12000 or len(list(ast.walk(tree)))>1500: raise ValueError('Controller is too large (12 KB maximum).')
def exponent(n):
    if isinstance(n, ast.Constant) and type(n.value) in (int,float): return n.value
    if isinstance(n, ast.UnaryOp) and isinstance(n.op,(ast.USub,ast.UAdd)) and isinstance(n.operand,ast.Constant) and type(n.operand.value) in (int,float): return -n.operand.value if isinstance(n.op,ast.USub) else n.operand.value
    return None
for n in ast.walk(tree):
    if not isinstance(n, allowed): raise ValueError(type(n).__name__ + ' is not available. Use arithmetic, functions, if, loops, and persistent globals; imports and I/O are disabled.')
    if isinstance(n, (ast.Name, ast.arg)) and (n.id if isinstance(n,ast.Name) else n.arg).startswith('_'): raise ValueError('Private names are disabled.')
    if isinstance(n,ast.FunctionDef) and n.name.startswith('_'): raise ValueError('Private function names are disabled.')
    if isinstance(n,ast.Global) and any(name.startswith('_') for name in n.names): raise ValueError('Private globals are disabled.')
    if isinstance(n,ast.keyword) and (n.arg is None or n.arg.startswith('_')): raise ValueError('Private keyword names are disabled.')
    if isinstance(n,ast.Constant) and type(n.value) is int and n.value.bit_length()>256: raise ValueError('Integer is too large.')
    if isinstance(n,ast.Constant) and isinstance(n.value,str) and len(n.value)>200: raise ValueError('String too large.')
    if isinstance(n,ast.Attribute) and not (isinstance(n.value,ast.Name) and n.value.id=='obs' and n.attr=='get'): raise ValueError('Only obs.get() attribute access is available.')
    if isinstance(n,ast.Call) and not ((isinstance(n.func,ast.Name) and n.func.id in set(safe)|functions) or isinstance(n.func,ast.Attribute)): raise ValueError('Call is not in the controller API.')
    if isinstance(n,ast.AugAssign) and isinstance(n.op,ast.Pow): raise ValueError('Use x = x ** exponent; exponent must be a constant between -8 and 8.')
    if isinstance(n,ast.BinOp) and isinstance(n.op,ast.Pow) and (exponent(n.right) is None or abs(exponent(n.right))>8): raise ValueError('Exponent must be a constant between -8 and 8.')
ops = {name:getattr(operator,name) for name in ('add','sub','mul','truediv','floordiv','mod','pow')}
op_names = {ast.Add:'add',ast.Sub:'sub',ast.Mult:'mul',ast.Div:'truediv',ast.FloorDiv:'floordiv',ast.Mod:'mod',ast.Pow:'pow'}
def binary(name,a,b):
    if type(a) not in (int,float) or type(b) not in (int,float): raise ValueError('Arithmetic accepts numbers only, not lists or strings.')
    if any(type(v) is int and v.bit_length()>256 for v in (a,b)): raise ValueError('Integer is too large.')
    value=ops[name](a,b)
    if type(value) not in (int,float) or (type(value) is int and value.bit_length()>256) or not math.isfinite(value): raise ValueError('Arithmetic must stay finite and bounded.')
    return value
class BoundedArithmetic(ast.NodeTransformer):
    def visit_BinOp(self,n):
        self.generic_visit(n)
        return ast.copy_location(ast.Call(func=ast.Name(id='_binary',ctx=ast.Load()),args=[ast.Constant(op_names[type(n.op)]),n.left,n.right],keywords=[]),n)
    def visit_AugAssign(self,n):
        self.generic_visit(n)
        if not isinstance(n.target,ast.Name): raise ValueError('Augmented assignment needs a numeric variable.')
        call=ast.Call(func=ast.Name(id='_binary',ctx=ast.Load()),args=[ast.Constant(op_names[type(n.op)]),ast.Name(id=n.target.id,ctx=ast.Load()),n.value],keywords=[])
        return ast.copy_location(ast.Assign(targets=[n.target],value=call),n)
tree=ast.fix_missing_locations(BoundedArithmetic().visit(tree))
env = {'__builtins__':safe,'_binary':binary}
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
      const value=py.runPython("import json\nvalue = env['step'](json.loads(observation_json), dt_value)\nif type(value) not in (int, float): raise ValueError('Return an int or float torque, not a boolean, string or container.')\nfloat(value)");
      if(typeof value!=='number'||!Number.isFinite(value))throw new Error('Return a finite torque.');
      self.postMessage({id:m.id,value});
    }
  } catch(error){
    const message=String(error.message||error)
    const detail=message.split('\n').reverse().find(line=>/^[A-Za-z]+Error:/.test(line.trim()))?.trim()||message.split('\n').at(-1)?.trim()||'Controller failed. Edit and run again.'
    const location=[...message.matchAll(/File "controller.py", line (\d+)/g)].at(-1)?.[1]
    self.postMessage({id:m.id,error:(location?'controller.py:'+location+' · ':'')+detail.slice(0,500)})
  }
};
