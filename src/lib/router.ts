import { createTypedRouter } from 'ts-file-router/react'
import type { routes } from '../pages/routes'

export const { Link, useNavigate, buildPath } = createTypedRouter<typeof routes>()
