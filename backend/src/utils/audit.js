const AuditLog=require('../models/AuditLog');
// Best effort: fail-safe for the API response; production should use durable audit delivery.
module.exports=async(req,action,resource)=>{try{await AuditLog.create({performedBy:req.user._id,action,targetResource:String(resource)});}catch{console.error('Audit log write failed');}};
