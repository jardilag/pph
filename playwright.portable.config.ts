import { defineConfig } from '@playwright/test'
import { pathToFileURL } from 'node:url'
import normal from './playwright.config'
export default defineConfig({
  ...normal,
  webServer: undefined,
  use: { ...normal.use, offline: true, baseURL: pathToFileURL('./demo/Convive.html').href },
})
