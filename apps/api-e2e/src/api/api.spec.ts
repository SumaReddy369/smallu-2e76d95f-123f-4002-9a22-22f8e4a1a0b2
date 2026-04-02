import axios from 'axios';

describe('API root', () => {
  it('returns service metadata', async () => {
    const res = await axios.get(`/`);

    expect(res.status).toBe(200);
    expect(res.data.status).toBe('ok');
    expect(res.data.service).toBe('Task Management API');
  });
});
