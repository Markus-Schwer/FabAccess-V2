import { render, waitFor } from '@testing-library/react';
import type { ReactNode } from 'react';
import { MemoryRouter } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import App from '../app';

/**
 * Mutable auth state so each test can decide whether the app shell sees an
 * authenticated user or not.
 */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const authState: { isInitialized: boolean; isAuthenticated: boolean; user: any } = {
  isInitialized: true,
  isAuthenticated: false,
  user: null,
};

jest.mock('../../hooks/useAuth', () => ({
  __esModule: true,
  useAuth: () => ({
    ...authState,
    hasPermission: (permission: string) =>
      authState.user?.systemPermissions?.[permission] === true,
  }),
  usePersistedAuth: () => undefined,
  useRefreshSession: () => undefined,
  useLogin: () => ({
    mutateAsync: jest.fn(),
    isPending: false,
    error: null,
  }),
}));

jest.mock(
  'virtual:pwa-register/react',
  () => ({
    __esModule: true,
    useRegisterSW: () => ({
      offlineReady: [false, jest.fn()],
      needRefresh: [false, jest.fn()],
      updateServiceWorker: jest.fn(),
    }),
  }),
  { virtual: true }
);

// react-markdown is ESM-only; Jest (CJS) cannot import it, and the route test
// does not exercise markdown rendering. Stub the components out.
jest.mock('react-markdown', () => ({
  __esModule: true,
  default: function ReactMarkdownStub(props: { children?: ReactNode }) {
    return props.children ?? null;
  },
}));
jest.mock('remark-gfm', () => ({
  __esModule: true,
  default: function remarkGfmStub() {
    return undefined;
  },
}));

// esp-web-tools ships only as a browser ESM module; stub the import out for Jest.
jest.mock('esp-web-tools', () => ({
  __esModule: true,
}));

// ESM-only helper used by the sidebar's issue-report link.
jest.mock('new-github-issue-url', () => ({
  __esModule: true,
  default: () => '',
}));

jest.mock('../../api', () => ({
  __esModule: true,
  default: jest.fn(),
  getBaseUrl: () => 'http://localhost:3000',
  filenameToUrl: (filename?: string) =>
    filename ? `http://localhost:3000/resources/images/${filename}` : undefined,
}));

const adminUser = {
  id: 1,
  username: 'admin',
  email: 'admin@example.com',
  systemPermissions: {
    canManageResources: true,
    canManageSystemConfiguration: true,
    canManageUsers: true,
  },
};

function createQueryClient() {
  return new QueryClient({
    defaultOptions: {
      queries: { retry: false },
      mutations: { retry: false },
    },
  });
}

function renderApp(initialPath: string) {
  return render(
    <QueryClientProvider client={createQueryClient()}>
      <MemoryRouter initialEntries={[initialPath]}>
        <App />
      </MemoryRouter>
    </QueryClientProvider>
  );
}

describe('App routes', () => {
  afterEach(() => {
    jest.clearAllMocks();
    authState.isAuthenticated = false;
    authState.user = null;
    authState.isInitialized = true;
    window.localStorage.clear();
  });

  it('shows the login screen for unauthenticated visitors on protected routes', async () => {
    renderApp('/resources');

    await waitFor(() => {
      expect(document.querySelector('[data-cy="login-form"]')).toBeTruthy();
    });
    expect(document.querySelector('[data-cy="resource-search-input"]')).toBeNull();
  });

  it('renders an authenticated route like /resources', async () => {
    authState.isAuthenticated = true;
    authState.user = adminUser;

    renderApp('/resources');

    await waitFor(() => {
      expect(document.querySelector('[data-cy="resource-search-input"]')).toBeTruthy();
    });
    expect(document.querySelector('[data-cy="login-form"]')).toBeNull();
  });

  it('redirects the root path to /resources', async () => {
    authState.isAuthenticated = true;
    authState.user = adminUser;

    renderApp('/');

    await waitFor(() => {
      expect(document.querySelector('[data-cy="resource-search-input"]')).toBeTruthy();
    });
  });
});
