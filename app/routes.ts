import { type RouteConfig, index, route } from '@react-router/dev/routes'

export default [
  index('routes/redirect.tsx'),
  route('it', 'routes/home.tsx', { id: 'home-it' }),
  route('en', 'routes/home.tsx', { id: 'home-en' }),
  route('it/privacy', 'routes/privacy.tsx', { id: 'privacy-it' }),
  route('en/privacy', 'routes/privacy.tsx', { id: 'privacy-en' }),
  route('it/licenze', 'routes/licenses.tsx', { id: 'licenses-it' }),
  route('en/licenses', 'routes/licenses.tsx', { id: 'licenses-en' }),
  route(':lang/:slug', 'routes/tool.tsx'),
] satisfies RouteConfig
