// app.config.js が、広告のオン・オフ（admob.json の adsEnabled）と EAS のビルドの種類に合わせて権限を外すかどうか

type Android = { package?: string; blockedPermissions?: string[] };
type Config = { name?: string; android?: Android; plugins: unknown[] };

const AD_PERMISSIONS = [
  'com.google.android.gms.permission.AD_ID',
  'android.permission.ACCESS_ADSERVICES_AD_ID',
  'android.permission.ACCESS_ADSERVICES_ATTRIBUTION',
  'android.permission.ACCESS_ADSERVICES_TOPICS',
];

const base = jest.requireActual<{ expo: Config }>('../../app.json').expo;

const SYSTEM_ALERT_WINDOW = 'android.permission.SYSTEM_ALERT_WINDOW';

const originalProfile = process.env.EAS_BUILD_PROFILE;
function setProfile(profile: string | undefined) {
  if (profile === undefined) delete process.env.EAS_BUILD_PROFILE;
  else process.env.EAS_BUILD_PROFILE = profile;
}
beforeEach(() => setProfile(undefined));
afterAll(() => setProfile(originalProfile));

function buildConfig(adsEnabled: boolean, config: Config = base): Config {
  let result: Config | undefined;
  jest.isolateModules(() => {
    jest.doMock('../constants/admob.json', () => ({
      ...jest.requireActual('../constants/admob.json'),
      adsEnabled,
    }));
    const build = jest.requireActual<(args: { config: Config }) => Config>('../../app.config.js');
    result = build({ config });
  });
  return result!;
}

describe('app.config.js の広告 ID の権限', () => {
  it('adsEnabled が false のとき、4つの権限を外す設定が入る（ほかの android の設定は変わらない）', () => {
    const { android } = buildConfig(false);
    expect(android).toEqual({ ...base.android, blockedPermissions: AD_PERMISSIONS });
    expect(android?.package).toBe('net.panetwork.kyounomichishirube');
  });

  it('adsEnabled が true のとき、外す設定は入らない', () => {
    const { android } = buildConfig(true);
    expect(android).toEqual(base.android);
    expect(android?.blockedPermissions ?? []).toEqual([]);
  });

  it('app.json に別の blockedPermissions があれば、オン・オフどちらでも残す', () => {
    const other = 'android.permission.RECORD_AUDIO';
    const config = { ...base, android: { ...base.android, blockedPermissions: [other] } };
    expect(buildConfig(false, config).android?.blockedPermissions).toEqual([other, ...AD_PERMISSIONS]);
    expect(buildConfig(true, config).android?.blockedPermissions).toEqual([other]);
  });

  it('AdMob のプラグインは、オン・オフどちらでも入る', () => {
    for (const adsEnabled of [false, true]) {
      const last = buildConfig(adsEnabled).plugins.at(-1) as [string, unknown];
      expect(last[0]).toBe('react-native-google-mobile-ads');
    }
  });
});

describe('app.config.js の SYSTEM_ALERT_WINDOW', () => {
  it('production では外す（広告オフなら広告 ID の4つの権限も一緒に外す）', () => {
    setProfile('production');
    expect(buildConfig(false).android).toEqual({
      ...base.android,
      blockedPermissions: [...AD_PERMISSIONS, SYSTEM_ALERT_WINDOW],
    });
  });

  it('production で広告オンなら、SYSTEM_ALERT_WINDOW だけを外す', () => {
    setProfile('production');
    expect(buildConfig(true).android).toEqual({
      ...base.android,
      blockedPermissions: [SYSTEM_ALERT_WINDOW],
    });
  });

  it.each(['development', 'preview', undefined])('%s では外さない', (profile) => {
    setProfile(profile);
    expect(buildConfig(false).android?.blockedPermissions).toEqual(AD_PERMISSIONS);
    expect(buildConfig(true).android).toEqual(base.android);
  });

  it('app.json で同じ権限を外していても、重ねて入れない', () => {
    setProfile('production');
    const config = { ...base, android: { ...base.android, blockedPermissions: [SYSTEM_ALERT_WINDOW] } };
    expect(buildConfig(true, config).android?.blockedPermissions).toEqual([SYSTEM_ALERT_WINDOW]);
  });
});
