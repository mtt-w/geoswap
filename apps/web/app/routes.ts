import { index, route, type RouteConfig } from '@react-router/dev/routes'

export default [
  index('views/home.tsx'),
  route('/api/health', 'api/health.ts'),
  route('/api/auth/*', 'api/auth.ts')
] satisfies RouteConfig
