export function validationSeeds():number[]{
 const pool=Array.from({length:18},(_,i)=>i+1),seeds=[19,20]
 while(seeds.length<5){const index=crypto.getRandomValues(new Uint32Array(1))[0]%pool.length;seeds.push(...pool.splice(index,1))}
 return seeds
}
