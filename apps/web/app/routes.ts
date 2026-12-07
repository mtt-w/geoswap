import {
  index,
  layout,
  prefix,
  route,
  type RouteConfig
} from '@react-router/dev/routes'

export default [
  index('views/home.tsx'),
  route('/login', 'views/login.tsx'),
  route('/signup', 'views/signup.tsx'),
  route('/forgot-password', 'views/forgotPassword.tsx'),
  route('/reset-password', 'views/resetPassword.tsx'),
  route('/privacy-policy', 'views/privacyPolicy.tsx'),
  route('/changelog', 'views/changelog.tsx'),
  route('/convert', 'views/publicConvert.tsx'),
  ...prefix('/app', [
    layout('views/appLayout.tsx', [
      index('views/appIndex.ts'),
      route('/convert', 'views/convert.tsx'),
      route('/history', 'views/history.tsx'),
      route('/account', 'views/account.tsx'),
      route('/preferences', 'views/preferences.tsx'),
      route('/bulk', 'views/bulk.tsx')
    ])
  ]),
  route('/api/health', 'api/health.ts'),
  route('/api/auth/*', 'api/auth.ts'),
  route('/api/convert/bulk', 'api/convert/bulk.ts'),
  route('/api/reverse-geocode', 'api/reverseGeocode.ts'),
  route('/api/reverse-geocode/preview', 'api/reverseGeocodePreview.ts')
] satisfies RouteConfig
