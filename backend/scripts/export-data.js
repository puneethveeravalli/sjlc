const path = require('path');
const fs = require('fs/promises');
require('dotenv').config({ path: path.join(__dirname, '../.env') });
const mongoose = require('mongoose');
const connectDB = require('../src/config/db');
const Page = require('../src/models/Page');
const Department = require('../src/models/Department');

async function loadModel(name) {
  try {
    return require(`../src/models/${name}`);
  } catch {
    return null;
  }
}

async function exportData() {
  await connectDB();
  try {
    const Post = await loadModel('Post');
    const Event = await loadModel('Event');
    const Setting = (await loadModel('Setting')) || (await loadModel('SiteSetting'));

    const departments = await Department.find({}).lean();
    // Explicitly include cmsDraft if present, force isPublished: true
    const pages = await Page.find({}).select('+cmsDraft').lean();
    pages.forEach((p) => {
      p.isPublished = true;
    });

    const posts = Post ? await Post.find({}).lean() : [];
    const events = Event ? await Event.find({}).lean() : [];
    const settings = Setting ? await Setting.find({}).lean() : [];

    const outDir = path.join(__dirname, '../src/seeds');
    await fs.mkdir(outDir, { recursive: true });
    const outFile = path.join(outDir, 'data.json');

    await fs.writeFile(
      outFile,
      JSON.stringify({ departments, pages, posts, events, settings }, null, 2),
      'utf8'
    );

    console.log(
      `Exported to src/seeds/data.json: ${departments.length} departments, ${pages.length} pages, ${posts.length} posts, ${events.length} events, ${settings.length} settings.`
    );
  } finally {
    await mongoose.disconnect();
  }
}

exportData().catch((err) => {
  console.error('Export failed:', err.message);
  process.exit(1);
});