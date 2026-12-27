import { maskSecrets } from './mask-secrets';

describe('maskSecrets (what Redux DevTools is allowed to record)', () => {
  it('hides passwords and tokens, at any depth, and keeps the rest', () => {
    const action = {
      type: '[Auth] Register',
      registration: {
        name: 'Ana',
        password: 'correct-horse',
        passwordConfirmation: 'correct-horse',
      },
      session: { token: '1|abc', user: { id: 7 } },
    };

    expect(maskSecrets(action)).toEqual({
      type: '[Auth] Register',
      registration: { name: 'Ana', password: '***', passwordConfirmation: '***' },
      session: { token: '***', user: { id: 7 } },
    });
  });

  it('masks inside arrays and leaves null and primitives alone', () => {
    expect(maskSecrets([{ token: 'x' }, null, 3])).toEqual([{ token: '***' }, null, 3]);
  });

  it('does not change the original object', () => {
    const original = { token: '1|abc' };

    maskSecrets(original);

    expect(original.token).toBe('1|abc');
  });
});
