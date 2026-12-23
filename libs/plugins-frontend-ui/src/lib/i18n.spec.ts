import { act, renderHook, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { i18n, useTranslations } from './i18n';

describe('useTranslations', () => {
  afterEach(async () => {
    await i18n.changeLanguage('en');
  });

  it('adds resource bundles for all provided languages while mounted', async () => {
    const { result } = renderHook(() =>
      useTranslations('i18n-test-mount', {
        en: { greeting: 'Hello' },
        de: { greeting: 'Hallo' },
      })
    );

    await waitFor(() => {
      expect(i18n.hasResourceBundle('en', 'i18n-test-mount')).toBe(true);
      expect(i18n.hasResourceBundle('de', 'i18n-test-mount')).toBe(true);
      expect(result.current.t('greeting')).toBe('Hello');
    });
  });

  it('translates according to the active language', async () => {
    await i18n.changeLanguage('en');
    const { result } = renderHook(() =>
      useTranslations('i18n-test-language', {
        en: { greeting: 'Hello' },
        de: { greeting: 'Hallo' },
      })
    );

    await waitFor(() => {
      expect(result.current.t('greeting')).toBe('Hello');
    });

    await act(async () => {
      await i18n.changeLanguage('de');
    });

    expect(result.current.t('greeting')).toBe('Hallo');
  });

  it('removes the resource bundles when the component unmounts', async () => {
    const { unmount } = renderHook(() =>
      useTranslations('i18n-test-unmount', {
        en: { greeting: 'Hello' },
        de: { greeting: 'Hallo' },
      })
    );

    await waitFor(() => {
      expect(i18n.hasResourceBundle('en', 'i18n-test-unmount')).toBe(true);
    });

    unmount();

    expect(i18n.hasResourceBundle('en', 'i18n-test-unmount')).toBe(false);
    expect(i18n.hasResourceBundle('de', 'i18n-test-unmount')).toBe(false);
  });
});
