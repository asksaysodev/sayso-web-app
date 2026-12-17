import type { ReactNode } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { renderHook, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { useDownloadGithubRelease } from './useDownloadGithubRelease';

vi.mock('@/utils/reportApiError', () => ({ default: vi.fn() }));

const release = (tag: string, prefix: string) => ({
    tag_name: tag,
    assets: ['arm64-mac.dmg', 'x64-mac.dmg', 'x64-win.exe'].map(suffix => ({
        name: `${prefix}-${suffix}`,
        browser_download_url: `https://example.com/${tag}/${prefix}-${suffix}`,
    })),
});

const production = release('v1.4.3', 'Sayso-1.4.3');
const staging = release('v1.4.5-staging', 'Sayso-Beta-1.4.5');
const olderStaging = release('v1.4.4-staging', 'Sayso-Beta-1.4.4');

const mockFetch = (body: unknown) => {
    const fetchMock = vi.fn().mockResolvedValue({ ok: true, json: async () => body });
    vi.stubGlobal('fetch', fetchMock);
    return fetchMock;
};

const render = () => {
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    const wrapper = ({ children }: { children: ReactNode }) => (
        <QueryClientProvider client={client}>{children}</QueryClientProvider>
    );
    return renderHook(() => useDownloadGithubRelease(), { wrapper });
};

afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
});

describe('useDownloadGithubRelease', () => {
    it('uses the latest production release outside staging', async () => {
        vi.stubEnv('VITE_APP_ENV', '');
        const fetchMock = mockFetch(production);
        const { result } = render();

        await waitFor(() => expect(result.current.version).toBe('v1.4.3'));
        expect(fetchMock.mock.calls[0][0]).toMatch(/\/releases\/latest$/);
    });

    it('uses the newest staging release on staging, even when production is newer', async () => {
        vi.stubEnv('VITE_APP_ENV', 'staging');
        mockFetch([production, staging, olderStaging]);
        const { result } = render();

        await waitFor(() => expect(result.current.version).toBe('v1.4.5-staging'));
        expect(result.current.siliconUrl).toContain('Sayso-Beta-1.4.5-arm64-mac.dmg');
        expect(result.current.intelUrl).toContain('Sayso-Beta-1.4.5-x64-mac.dmg');
        expect(result.current.windowsUrl).toContain('Sayso-Beta-1.4.5-x64-win.exe');
    });

    it('offers nothing on staging when there is no staging release', async () => {
        vi.stubEnv('VITE_APP_ENV', 'staging');
        mockFetch([production]);
        const { result } = render();

        await waitFor(() => expect(result.current.isLoading).toBe(false));
        expect(result.current.siliconUrl).toBeNull();
        expect(result.current.version).toBeNull();
    });
});
