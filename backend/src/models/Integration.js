const mongoose=require('mongoose');
const schema=new mongoose.Schema({key:{type:String,required:true,unique:true},label:{type:String,required:true},url:{type:String,required:true},enabled:{type:Boolean,default:false},departmentCode:{type:String,enum:['church','preschool','general'],default:'general'}},{timestamps:true});
module.exports=mongoose.model('Integration',schema);
