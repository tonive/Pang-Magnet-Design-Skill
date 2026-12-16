const fs=require('node:fs')
process.chdir(__dirname)
const s=require('./spec.json')
const out=fs.readFileSync('pro.md','utf8').replace(/{{(\w+)}}/g,(_,key)=>{
 if(!(key in s))throw Error(key)
 return key==='rules'?s.rules.map(x=>'- '+x).join('\n'):s[key]
})
fs.mkdirSync('pang-magnet-design',{recursive:true})
fs.writeFileSync('pang-magnet-design/SKILL.md',out)
