import { createElement } from 'react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import assert from 'node:assert/strict'
import { resolve } from 'node:path'
import { test } from 'node:test'
import { renderToStaticMarkup } from 'react-dom/server'
import { createServer } from 'vite'

test('DepartmentsPage shows write actions only for QUAN_TRI and HR', async t => {
  const root = resolve(import.meta.dirname, '..')
  const vite = await createServer({
    root,
    configFile: false,
    resolve: { alias: { '@': resolve(root, 'src') } },
    server: { middlewareMode: true, hmr: false, watch: null },
    optimizeDeps: { noDiscovery: true },
    plugins: [
      {
        name: 'omit-app-header',
        load(id) {
          if (id.endsWith('/components/layout/header.tsx'))
            return 'export function Header() { return null }'
        },
      },
    ],
  })
  t.after(() => vite.close())
  const { DepartmentsPage } = await vite.ssrLoadModule(
    '/src/features/departments/index.tsx'
  )
  const { useAuthStore } = await vite.ssrLoadModule('/src/stores/auth-store.ts')
  const client = new QueryClient({
    defaultOptions: { queries: { staleTime: Infinity } },
  })
  client.setQueryData(['departments', '', { pageIndex: 0, pageSize: 10 }], {
    items: [{ id: 1, code: 'IT', name: 'Kỹ thuật', description: null }],
    total: 1,
  })

  for (const role of ['QUAN_TRI', 'HR', 'MENTOR', 'THUC_TAP_SINH']) {
    // Server rendering reads the initial Zustand snapshot.
    useAuthStore.getInitialState().auth.user = {
      accountNo: '7',
      role: [role],
      exp: 2000000000,
    }
    const html = renderToStaticMarkup(
      createElement(
        QueryClientProvider,
        { client },
        createElement(DepartmentsPage)
      )
    )
    assert.match(html, /Kỹ thuật/)
    assert.match(html, /Tìm kiếm phòng ban/)
    for (const label of [
      'Thêm phòng ban',
      'Thao tác',
      'Sửa Kỹ thuật',
      'Xóa Kỹ thuật',
    ]) {
      assert.equal(
        html.includes(label),
        role === 'QUAN_TRI' || role === 'HR',
        `${role}: ${label}`
      )
    }
  }
})
