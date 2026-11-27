import { useEffect, useRef } from 'react';

const adGroupId = import.meta.env.DEV
  ? 'ait-ad-test-banner-id'
  : import.meta.env.VITE_TOSS_BANNER_AD_GROUP_ID?.trim();

/** 앱인토스 WebView에서만 표시되는 단일 배너 슬롯. */
export function TossBannerAd() {
  const targetRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!adGroupId || !targetRef.current) return;

    let disposed = false;
    let slot: { destroy: () => void } | undefined;

    void import('@apps-in-toss/web-framework')
      .then(({ TossAds }) => {
        if (disposed || !TossAds.initialize.isSupported() || !TossAds.attachBanner.isSupported()) return;

        TossAds.initialize({
          callbacks: {
            onInitialized: () => {
              if (disposed || !targetRef.current) return;
              slot = TossAds.attachBanner(adGroupId, targetRef.current, {
                theme: 'light',
                tone: 'grey',
                variant: 'expanded',
              });
            },
            onInitializationFailed: (error) => console.error('앱인토스 광고 초기화 실패', error),
          },
        });
      })
      .catch((error) => console.error('앱인토스 광고 SDK 로드 실패', error));

    return () => {
      disposed = true;
      slot?.destroy();
    };
  }, []);

  if (!adGroupId) return null;

  return (
    <aside aria-label="광고" className="-mx-4" style={{ width: 'calc(100% + 2rem)' }}>
      <div ref={targetRef} style={{ width: '100%', minHeight: 102 }} />
    </aside>
  );
}
