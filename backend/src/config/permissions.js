const PERMISSIONS = {
  // Church Department
  CHURCH_DASHBOARD_VIEW: 'church.dashboard.view',
  CHURCH_EVENTS_VIEW: 'church.events.view',
  CHURCH_EVENTS_ADD: 'church.events.add',
  CHURCH_EVENTS_EDIT: 'church.events.edit',
  CHURCH_EVENTS_DELETE: 'church.events.delete',
  CHURCH_EVENTS_PUBLISH: 'church.events.publish',
  CHURCH_SERMONS_VIEW: 'church.sermons.view',
  CHURCH_SERMONS_ADD: 'church.sermons.add',
  CHURCH_PRAYERS_VIEW: 'church.prayers.view',
  CHURCH_PRAYERS_MANAGE: 'church.prayers.manage',
  CHURCH_INFO_EDIT: 'church.info.edit',

  // Preschool Department
  PRESCHOOL_DASHBOARD_VIEW: 'preschool.dashboard.view',
  PRESCHOOL_EVENTS_VIEW: 'preschool.events.view',
  PRESCHOOL_EVENTS_ADD: 'preschool.events.add',
  PRESCHOOL_EVENTS_EDIT: 'preschool.events.edit',
  PRESCHOOL_EVENTS_DELETE: 'preschool.events.delete',
  PRESCHOOL_EVENTS_PUBLISH: 'preschool.events.publish',
  PRESCHOOL_NEWSLETTERS_VIEW: 'preschool.newsletters.view',
  PRESCHOOL_NEWSLETTERS_ADD: 'preschool.newsletters.add',
  PRESCHOOL_ADMISSIONS_VIEW: 'preschool.admissions.view',
  PRESCHOOL_ADMISSIONS_MANAGE: 'preschool.admissions.manage',
  PRESCHOOL_INFO_EDIT: 'preschool.info.edit',

  // Member Portal
  MEMBER_DASHBOARD_VIEW: 'member.dashboard.view',
  MEMBER_PROFILE_VIEW: 'member.profile.view',
  MEMBER_PROFILE_EDIT: 'member.profile.edit',
};

for (const dept of ['church','preschool']) {
  for (const [resource,actions] of Object.entries({posts:['view','add','edit','delete','publish'], forms:['view','manage'], info:['edit'], dashboard:['view']})) {
    for (const action of actions) PERMISSIONS[`${dept}_${resource}_${action}`.toUpperCase()] = `${dept}.${resource}.${action}`;
  }
}
for (const action of ['view','create','edit','delete','publish']) PERMISSIONS[`PAGES_${action.toUpperCase()}`] = `pages.${action}`;
module.exports = PERMISSIONS;