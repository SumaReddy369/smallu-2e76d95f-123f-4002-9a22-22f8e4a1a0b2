import { OrgRole, Permission } from './roles';

describe('@smallu/data', () => {
  it('exports role and permission enums', () => {
    expect(OrgRole.OWNER).toBe('OWNER');
    expect(Permission.READ_TASK).toBe('READ_TASK');
  });
});
