const jwt=require('jsonwebtoken');const User=require('../models/User');
const has=(user,permission)=>user.role==='SUPER_ADMIN'||(Array.isArray(user.permissions)&&user.permissions.includes(permission));
const inDept=(user,code)=>user.role==='SUPER_ADMIN'||(user.department?.code===code&&user.department.isActive!==false&&({CHURCH_STAFF:'church',PRESCHOOL_STAFF:'preschool'}[user.role]===code));
const staff=user=>['CHURCH_STAFF','PRESCHOOL_STAFF','SUPER_ADMIN'].includes(user.role);
async function protect(req,res,next){const match=/^Bearer ([^\s]+)$/i.exec(req.get('authorization')||'');if(!match)return res.status(401).json({message:'Not authorized, no token'});let decoded;try{decoded=jwt.verify(match[1],process.env.JWT_SECRET,{algorithms:['HS256']});}catch{return res.status(401).json({message:'Token invalid or expired'});}try{const user=await User.findById(decoded.id).populate('department');if(!user||!user.isActive||user.department?.isActive===false)return res.status(403).json({message:'Account inactive or not found'});req.user=user;next();}catch(err){next(err);}}
const authorize=(permission,dept=null)=>(req,res,next)=>{if(!req.user||!staff(req.user)||(dept&&!inDept(req.user,dept))||!has(req.user,permission))return res.status(403).json({message:'Access denied'});next();};
const superAdminOnly=(req,res,next)=>req.user?.role==='SUPER_ADMIN'?next():res.status(403).json({message:'Super Admin access required'});
module.exports={protect,authorize,superAdminOnly,has,inDept,staff};
