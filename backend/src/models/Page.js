const mongoose = require('mongoose');

const pageSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true },
    slug: { type: String, required: true, unique: true, lowercase: true, trim: true },
    sectionGroup: {
      type: String,
      enum: ['HOME', 'PLAN_YOUR_VISIT', 'SERMONS_BLOGS', 'CONNECTIONS', 'ENGLISH_CLASSES', 'SCHOOL_ECEC', 'OTHER'],
      default: 'OTHER',
    },
    departmentCode: {
      type: String,
      required: true,
      lowercase: true, // 'church', 'preschool', or 'general'
      default: 'church',
    },
    content: { type: String, default: "" }, // HTML or Markdown/plain text
    mediaUrl: { type: String },
    sections: {type:[mongoose.Schema.Types.Mixed],default:undefined},
    menuLabel:String,menuOrder:{type:Number,default:0},parentSlug:String,showInMenu:{type:Boolean,default:true},seoTitle:String,seoDescription:String,externalUrl:String,
    cmsManaged:{type:Boolean,default:false},cmsDraft:{type:mongoose.Schema.Types.Mixed,select:false},cmsHistory:{type:[mongoose.Schema.Types.Mixed],select:false,default:[]},cmsVersion:{type:Number,default:0}, // Optional banner image / video / PDF link
    isPublished: { type: Boolean, default: false },
    membersOnly: { type: Boolean, default: false },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    updatedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  },
  { timestamps: true, optimisticConcurrency:true }
);

module.exports = mongoose.model('Page', pageSchema);