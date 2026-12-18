const mongoose = require('mongoose');
class HttpError extends Error { constructor(status,message){super(message);this.status=status;} }
const bad = message => {throw new HttpError(400,message);};
const wrap = fn => (req,res,next) => Promise.resolve().then(()=>fn(req,res,next)).catch(next);
function record(value){if(!value || typeof value!=='object' || Array.isArray(value)) bad('Expected a JSON object');return value;}
function pick(body, fields){record(body);return Object.fromEntries(fields.filter(k=>Object.hasOwn(body,k)).map(k=>[k,body[k]]));}
function str(v,name,max=200,required=false){if(v===undefined&&!required)return undefined;if(typeof v!=='string'||v.length>max||(required&&!v.trim()))bad(`Invalid ${name}`);return v.trim();}
function bool(v,name){if(typeof v!=='boolean')bad(`${name} must be boolean`);return v;}
function id(v){if(typeof v!=='string'||!mongoose.isObjectIdOrHexString(v))bad('Invalid ID');return v;}
function choice(v,items,name){if(!items.includes(v))bad(`Invalid ${name}`);return v;}
function email(v,required=true){const s=str(v,'email',254,required);if(s===undefined||(!s&&!required))return s;if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s))bad('Invalid email');return s.toLowerCase();}
function url(v,name='URL'){const s=str(v,name,2048);if(!s)return s;try{const u=new URL(s);if(u.protocol!=='https:'||u.username||u.password)bad(`Invalid ${name}: use HTTPS`);return s;}catch{bad(`Invalid ${name}: use HTTPS`);}}
function date(v,name){if(typeof v!=='string'||!v.trim()||!Number.isFinite(Date.parse(v)))bad(`Invalid ${name}`);return new Date(v);}
function queryString(v,name,max=150){return str(v,name,max);}
function literalRegex(q){return new RegExp(q.replace(/[.*+?^${}()|[\]\\]/g,'\\$&'),'i');}
function paging(q){const parse=(v,d,max)=>{if(v===undefined)return d;if(typeof v!=='string'||!/^\d+$/.test(v)||+v<1||+v>max)bad('Invalid pagination');return +v;};return {page:parse(q.page,1,10000),limit:parse(q.limit,100,100),requested:q.page!==undefined||q.limit!==undefined};}
async function list(req,res,Model,filter,sort,projection){const {page,limit,requested}=paging(req.query);const query=Model.find(filter,projection).sort({...sort,_id:1}).skip((page-1)*limit).limit(limit).lean();const [rows,total]=await Promise.all([query,Model.countDocuments(filter)]);res.set({'X-Total-Count':String(total),'X-Page':String(page),'X-Page-Size':String(limit)});return res.json(rows);}
function found(doc,message='Resource not found'){if(!doc)throw new HttpError(404,message);return doc;}
function dept(v,allowGeneral=false){return choice(v,allowGeneral?['church','preschool','general']:['church','preschool'],'department');}
function errorHandler(err,req,res,next){if(res.headersSent)return next(err);if(err instanceof HttpError)return res.status(err.status).json({message:err.message});if(err.name==='VersionError')return res.status(409).json({message:'Record was changed; reload and retry'});if(err.code==='LIMIT_FILE_SIZE')return res.status(413).json({message:'Image too large (5MB maximum)'});if(err.code===11000)return res.status(409).json({message:'A record already exists with that unique value'});if(err.name==='ValidationError'||err.name==='CastError'||err.type==='entity.parse.failed')return res.status(400).json({message:'Invalid request data'});if(err.type==='entity.too.large')return res.status(413).json({message:'Request too large'});console.error('Request failure:',err.name||'Error');res.status(500).json({message:'Internal server error'});}
module.exports={HttpError,bad,wrap,record,pick,str,bool,id,choice,email,url,date,queryString,literalRegex,paging,list,found,dept,errorHandler};
