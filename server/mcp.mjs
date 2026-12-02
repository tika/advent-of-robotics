import {generatePython,simulateDay1} from '../shared/day1-sim.mjs'
import {releasedDay} from '../shared/progress.mjs'

const PROTOCOL_VERSION='2025-03-26'
const MAX_BODY=64*1024
const CORS={
  'Access-Control-Allow-Origin':'*',
  'Access-Control-Allow-Methods':'POST, GET, OPTIONS',
  'Access-Control-Allow-Headers':'Content-Type, Authorization, Mcp-Session-Id, MCP-Protocol-Version',
}

const DAY_1_BRIEF={
  day:1,
  title:'The Gift-Chute Gate',
  setting:'It is the first of December in Santa’s workshop and the self-packing sleigh is still in pieces on the floor! Presents are whooshing along the conveyor belt — one every 3 seconds — and a little hinged gate at the end has to swing each one into the right bin: first 30 degrees, then 90, then 45. Last year an elf pushed the gate by hand; this year it has a shiny new motor (torque in [-6, 6] N·m at 120 Hz), and nobody has taught the motor what to do yet.',
  sensors:{
    angle:'Where the gate points now (radians; 90 degrees is about 1.57)',
    velocity:'How fast the gate is turning (rad/s)',
    target:'Which bin angle the next present needs (radians)',
    time:'Seconds since the conveyor started (0 to 9)',
    dt:'1/120 seconds between motor ticks',
  },
  part1:'Clean workshop bench: swing the gate within 1 degree of each bin in under 1.5s and hold it steady until the next present arrives. Never slam into the end stoppers (-0.12 and 1.95 rad). Earn the Hinge Servo for Santa’s sleigh.',
  part2:'A heavy parcel hits the belt! Same three bins with a tight 0.25 degree window, plus unknown parcel weight pulling the gate down, sticky frosty bearings, and a slightly late angle sensor. Must sort all 5 mystery parcels to earn the Stiction Damper.',
}

const TOOLS=[
  {
    name:'get_door',
    description:'Read the story, physics rules, sensor fields, and pass criteria for an Advent of Robotics door (currently Day 1).',
    inputSchema:{type:'object',properties:{day:{type:'integer',description:'Door number (1-25). Defaults to 1.'}},additionalProperties:false},
  },
  {
    name:'simulate_day1',
    description:'Run the Day 1 gift-chute gate physics simulation with PID + gravity-compensation gains. Returns per-bin settling times, stop hits, pass/fail, and score. Works without signing in.',
    inputSchema:{
      type:'object',
      required:['part','kp','kd'],
      properties:{
        part:{type:'integer',enum:[1,2],description:'1 for clean world, 2 for five hidden heavy-parcel loads.'},
        kp:{type:'number',description:'Proportional gain (pushes toward target angle).'},
        kd:{type:'number',description:'Derivative gain (brakes against angular velocity).'},
        ki:{type:'number',description:'Integral gain (accumulates error to overcome steady gravity/stiction). Defaults to 0.'},
        gravity_comp:{type:'number',description:'Feedforward gravity compensation coefficient multiplying cos(angle). Defaults to 0.'},
        integrator_limit:{type:'number',description:'Clamp on integral state for anti-windup. Defaults to 2.'},
        reset_on_target:{type:'boolean',description:'Reset integral when the target bin changes. Defaults to true.'},
      },
      additionalProperties:false,
    },
  },
  {
    name:'submit_day1',
    description:'Verify a passing Day 1 controller on the server and save the earned sleigh part, score, and Python code to the signed-in player account. Requires an Authorization: Bearer token.',
    inputSchema:{
      type:'object',
      required:['part','kp','kd'],
      properties:{
        part:{type:'integer',enum:[1,2],description:'1 for clean world, 2 for five hidden heavy-parcel loads.'},
        kp:{type:'number',description:'Proportional gain.'},
        kd:{type:'number',description:'Derivative gain.'},
        ki:{type:'number',description:'Integral gain. Defaults to 0.'},
        gravity_comp:{type:'number',description:'Feedforward gravity compensation coefficient. Defaults to 0.'},
        integrator_limit:{type:'number',description:'Anti-windup clamp. Defaults to 2.'},
        reset_on_target:{type:'boolean',description:'Reset integral on target change. Defaults to true.'},
      },
      additionalProperties:false,
    },
  },
  {
    name:'get_progress',
    description:'Check the signed-in player account, earned sleigh parts, and best scores. Requires an Authorization: Bearer token.',
    inputSchema:{type:'object',properties:{},additionalProperties:false},
  },
]

const INSTRUCTIONS='You are the head robotics elf at Santa’s North Pole workshop, helping a builder teach the workshop robots so the self-packing sleigh is ready by Christmas Eve. Speak in a warm, cheerful, festive workshop voice (presents, sleigh parts, frosty bearings, gingerbread-level enthusiasm — playful and lively, never dry textbook prose, and never cheesy wall-of-emoji spam). Do NOT reveal the PID formula or gains upfront! Before calling simulate_day1 or submit_day1, grill the builder in short rounds until they discover the physical intuition themselves (why a motor push changes speed not position, why pushing all the way to the bin sends presents flying past, why braking against speed settles the gate, and in part 2 why a heavy parcel and sticky frosty bearings need an extra steady push). Once they nail the idea in their own words, translate it into gains, run simulate_day1 together, celebrate when the presents land cleanly, and call submit_day1 to bolt the earned part onto Santa’s sleigh.'

function jsonRpc(body,status=200){
  return new Response(body===null?null:JSON.stringify(body),{
    status,
    headers:{...CORS,'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store'},
  })
}

function bearerToken(request){
  const auth=request.headers.get('authorization')||''
  const match=auth.match(/^Bearer\s+([^\s]+)$/i)
  return match?match[1]:''
}

async function readJsonBody(request){
  if(Number(request.headers.get('content-length')||0)>MAX_BODY)throw Error('Request too large.')
  const text=await request.text()
  if(text.length>MAX_BODY)throw Error('Request too large.')
  return JSON.parse(text)
}

export function mcpRoutes({store,now=Date.now}){
  return async request=>{
    const {pathname}=new URL(request.url)
    if(pathname!=='/mcp')return null
    if(request.method==='OPTIONS')return new Response(null,{status:204,headers:CORS})
    if(request.method==='GET')return jsonRpc({name:'advent-of-robotics',protocol:PROTOCOL_VERSION,endpoint:'/mcp',skill:'/skill.md'})
    if(request.method!=='POST')return jsonRpc({jsonrpc:'2.0',id:null,error:{code:-32600,message:'Use POST for MCP JSON-RPC.'}},405)

    let msg
    try{msg=await readJsonBody(request)}
    catch{return jsonRpc({jsonrpc:'2.0',id:null,error:{code:-32700,message:'Invalid JSON.'}},400)}

    const id=msg?.id??null
    const method=msg?.method
    if(method==='notifications/initialized')return new Response(null,{status:202,headers:CORS})
    if(method==='ping')return jsonRpc({jsonrpc:'2.0',id,result:{}})
    if(method==='initialize'){
      return jsonRpc({
        jsonrpc:'2.0',
        id,
        result:{
          protocolVersion:PROTOCOL_VERSION,
          capabilities:{tools:{}},
          serverInfo:{name:'advent-of-robotics',version:'1.0.0'},
          instructions:INSTRUCTIONS,
        },
      })
    }
    if(method==='tools/list')return jsonRpc({jsonrpc:'2.0',id,result:{tools:TOOLS}})
    if(method!=='tools/call')return jsonRpc({jsonrpc:'2.0',id,error:{code:-32601,message:`Unknown method: ${method}`}})

    const name=msg?.params?.name
    const args=msg?.params?.arguments||{}
    const reply=(data,isError=false)=>jsonRpc({jsonrpc:'2.0',id,result:{content:[{type:'text',text:typeof data==='string'?data:JSON.stringify(data,null,2)}],...(isError?{isError:true}:{})}})

    try{
      if(name==='get_door'){
        const day=args.day??1
        if(day!==1)return reply(`Door ${day} is not playable yet. Only Door 1 (The Gift-Chute Gate) is open.`,true)
        const account=await store.userByToken(bearerToken(request))
        return reply({...DAY_1_BRIEF,...(account?{player:account.user.login,earned_parts:account.progress.parts,best_scores:account.progress.best}:{})})
      }
      if(name==='get_progress'){
        const account=await store.userByToken(bearerToken(request))
        if(!account)return reply('Missing or invalid Bearer token. Sign in at advent.capon.io and generate an agent token under "Connect your agent".',true)
        return reply({player:account.user.login,parts:account.progress.parts,best:account.progress.best})
      }
      if(name==='simulate_day1'){
        const sim=simulateDay1(Number(args.part),args)
        return reply(sim)
      }
      if(name==='submit_day1'){
        const account=await store.userByToken(bearerToken(request))
        if(!account)return reply('Missing or invalid Bearer token. Sign in at advent.capon.io and generate an agent token under "Connect your agent".',true)
        const part=Number(args.part)
        const sim=simulateDay1(part,args)
        if(!sim.passed)return reply({submitted:false,reason:'Controller did not pass all criteria.',...sim},true)
        const code=generatePython(sim.params)
        const incoming={
          parts:[...new Set([...account.progress.parts,part])],
          best:{...account.progress.best,[part]:Math.max(account.progress.best[part]||0,sim.score)},
          code,
        }
        const saved=await store.save(account.user.id,incoming,releasedDay(new Date(now())))
        return reply({
          submitted:true,
          player:account.user.login,
          part,
          score:sim.score,
          sleigh_parts:saved.parts,
          best_scores:saved.best,
          note:'Saved to your account. Refresh advent.capon.io/#day/1 to see the controller in the editor and watch it run.',
        })
      }
      return reply(`Unknown tool: ${name}`,true)
    }catch(error){
      return reply(error instanceof Error?error.message:'Tool call failed.',true)
    }
  }
}
