import { index, route, type RouteConfig } from '@react-router/dev/routes'

export default [
  index('views/home.tsx'),
  route('/api/health', 'api/health.ts')
] satisfies RouteConfig
