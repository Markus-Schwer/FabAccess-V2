import { TestSetup } from './test-setup';
import { SystemPermissions } from '@fabaccess/database-entities';

jest.setTimeout(180000);

const allPermissions: SystemPermissions = {
  canManageResources: true,
  canManageSystemConfiguration: true,
  canManageUsers: true,
};

describe('Core API flows (e2e)', () => {
  const testSetup = new TestSetup();
  let adminUsername: string;
  let adminPassword: string;
  let userUsername: string;
  let userPassword: string;
  let adminToken: string;
  let userToken: string;

  beforeAll(async () => {
    await testSetup.initApp();

    adminUsername = await testSetup.createUser('e2e-admin', allPermissions).then((user) => user.username);
    adminPassword = `password-for-${adminUsername}`;

    userUsername = await testSetup.createUser('e2e-user').then((user) => user.username);
    userPassword = `password-for-${userUsername}`;
  });

  afterAll(async () => {
    await testSetup.cleanupApp();
  });

  async function login(username: string, password: string): Promise<number> {
    const response = await testSetup.getRequest().post('/api/auth/session/local').send({ username, password });

    if (response.status === 201) {
      expect(response.body.authToken).toBeTruthy();
    }
    return response.status;
  }

  async function getAuthToken(username: string, password: string): Promise<string> {
    const response = await testSetup.getRequest().post('/api/auth/session/local').send({ username, password });

    // Nest returns 201 for @Post routes without @HttpCode(200)
    expect(response.status).toBe(201);
    return response.body.authToken as string;
  }

  it('logs in a user with local authentication and rejects wrong credentials', async () => {
    expect(await login(adminUsername, adminPassword)).toBe(201);
    expect(await login(adminUsername, 'wrong-password')).toBe(401);

    adminToken = await getAuthToken(adminUsername, adminPassword);
  });

  it('rejects unauthenticated requests to protected endpoints', async () => {
    const response = await testSetup.getRequest().get('/api/resources');

    expect(response.status).toBe(401);
  });

  it('lists resources for an authenticated user', async () => {
    userToken = userToken ?? (await getAuthToken(userUsername, userPassword));

    const response = await testSetup
      .getRequest()
      .get('/api/resources')
      .set('Authorization', `Bearer ${userToken}`);

    expect(response.status).toBe(200);
    expect(Array.isArray(response.body.data)).toBe(true);
  });

  it('creates a resource with the canManageResources permission', async () => {
    const response = await testSetup
      .getRequest()
      .post('/api/resources')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ name: 'E2E Test Resource' });

    expect(response.status).toBe(201);
    expect(response.body.name).toBe('E2E Test Resource');
    expect(response.body.id).toBeTruthy();

    const listResponse = await testSetup
      .getRequest()
      .get('/api/resources')
      .set('Authorization', `Bearer ${adminToken}`);

    const created = listResponse.body.data.find((resource: { id: number }) => resource.id === response.body.id);
    expect(created).toBeTruthy();
  });

  it('rejects resource creation for a user without the canManageResources permission', async () => {
    const response = await testSetup
      .getRequest()
      .post('/api/resources')
      .set('Authorization', `Bearer ${userToken}`)
      .send({ name: 'Forbidden Resource' });

    expect(response.status).toBe(403);
  });
});
