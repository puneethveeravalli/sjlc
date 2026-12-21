const path = require('path');
const fs = require('fs');
const Department = require('./models/Department');
const User = require('./models/User');
const Page = require('./models/Page');
const { email } = require('./utils/http');

function loadModel(name) {
  try {
    return require(`./models/${name}`);
  } catch {
    return null;
  }
}

async function bootstrap() {
  // 1. Ensure Departments & Hardcoded Fallback Super Admin exist
  const adminEmail = email(process.env.ADMIN_EMAIL || 'admin@example.com');
  const adminPassword = process.env.ADMIN_PASSWORD || 'Admin@16090912';

  let adminDept;
  for (const [code, name] of [
    ['church', 'Church Department'],
    ['preschool', 'Preschool Department'],
    ['admin', 'Administration'],
  ]) {
    const d = await Department.findOneAndUpdate(
      { code },
      { $setOnInsert: { code, name, isActive: true } },
      { upsert: true, new: true, runValidators: true, setDefaultsOnInsert: true }
    );
    if (code === 'admin') adminDept = d;
  }

  let admin = await User.findOne({ email: adminEmail });
  if (!admin) {
    admin = await User.create({
      fullName: 'SJLC Super Admin',
      email: adminEmail,
      password: adminPassword,
      role: 'SUPER_ADMIN',
      department: adminDept._id,
      permissions: ['*'],
      assignedModules: ['*'],
    });
    console.log(`[bootstrap] Super Admin created: ${adminEmail}`);
  }

  // 2. Load exported seed data if src/seeds/data.json exists
  const dataPath = path.join(__dirname, 'seeds/data.json');
  if (fs.existsSync(dataPath)) {
    const data = JSON.parse(fs.readFileSync(dataPath, 'utf8'));

    // Seed Pages (upsert by slug, force isPublished: true if missing)
    const pageCount = await Page.countDocuments();
    if (pageCount === 0 && Array.isArray(data.pages) && data.pages.length > 0) {
      const preparedPages = data.pages.map((p) => {
        const copy = { ...p };
        delete copy._id;
        delete copy.__v;
        copy.isPublished = true;
        copy.createdBy = admin._id;
        copy.updatedBy = admin._id;
        return copy;
      });
      await Page.insertMany(preparedPages, { ordered: false });
      console.log(`[bootstrap] Seeded ${preparedPages.length} published pages.`);
    }

    // Seed Posts (Sermons, Blogs, Newsletters) if empty
    const Post = loadModel('Post');
    if (Post && (await Post.countDocuments()) === 0 && Array.isArray(data.posts) && data.posts.length > 0) {
      const preparedPosts = data.posts.map((p) => {
        const copy = { ...p };
        delete copy._id;
        delete copy.__v;
        return copy;
      });
      await Post.insertMany(preparedPosts, { ordered: false });
      console.log(`[bootstrap] Seeded ${preparedPosts.length} posts.`);
    }

    // Seed Events if empty
    const Event = loadModel('Event');
    if (Event && (await Event.countDocuments()) === 0 && Array.isArray(data.events) && data.events.length > 0) {
      const preparedEvents = data.events.map((e) => {
        const copy = { ...e };
        delete copy._id;
        delete copy.__v;
        return copy;
      });
      await Event.insertMany(preparedEvents, { ordered: false });
      console.log(`[bootstrap] Seeded ${preparedEvents.length} events.`);
    }

    // Seed Settings if empty
    const Setting = loadModel('Setting') || loadModel('SiteSetting');
    if (Setting && (await Setting.countDocuments()) === 0 && Array.isArray(data.settings) && data.settings.length > 0) {
      const preparedSettings = data.settings.map((s) => {
        const copy = { ...s };
        delete copy._id;
        delete copy.__v;
        return copy;
      });
      await Setting.insertMany(preparedSettings, { ordered: false });
      console.log(`[bootstrap] Seeded ${preparedSettings.length} settings.`);
    }
  }

  // 3. Ensure all existing pages are published by default
  const unpublished = await Page.updateMany(
    { isPublished: { $ne: true } },
    { $set: { isPublished: true } }
  );
  if (unpublished.modifiedCount > 0) {
    console.log(`[bootstrap] Published ${unpublished.modifiedCount} previously draft pages.`);
  }
}

module.exports = { bootstrap };