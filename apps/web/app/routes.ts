import { index, route, type RouteConfig } from '@react-router/dev/routes'

export default [
  index('views/home.tsx'),
  route('/privacy-policy', 'views/privacyPolicy.tsx'),
  route('/changelog', 'views/changelog.tsx'),
  route('/convert', 'views/publicConvert.tsx'),
  route('/bulk', 'views/bulk.tsx'),
  route('/api/health', 'api/health.ts')
] satisfies RouteConfig
