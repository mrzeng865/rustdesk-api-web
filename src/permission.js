import { router, asyncRoutes } from '@/router'
import { useRouteStore } from '@/store/router'
import { useUserStore } from '@/store/user'
import { getToken } from '@/utils/auth'
import { pinia } from '@/store'
import NProgress from 'nprogress' // progress bar
import 'nprogress/nprogress.css'
import { useAppStore } from '@/store/app' // progress bar style
import { T } from '@/utils/i18n'

NProgress.configure({ showSpinner: false }) // NProgress Configuration

const whiteList = ['/login', '/register']
const routeStore = useRouteStore(pinia)
const appStore = useAppStore(pinia)
appStore.getAdminConfig()

// 管理员专属页面（统计面板、设备权限）。
// 后端接口本身有 AdminPrivilege 校验，这里是前端第二道闸：
// 即使路由因为切换账号残留被注册进来，普通用户也进不去。
const isAdminUser = (userStore) => Array.isArray(userStore.route_names) && userStore.route_names.includes('*')

// 从路由表里静态收集所有标记了 meta.admin 的完整路径。
// 路由没注册时 to.matched 是空的，只看 matched 拦不住直接输入地址的情况，
// 所以这里按路径再判一次，让普通用户访问 /Home 时回到自己的页面而不是空白 404。
const collectAdminPaths = (routes, parentPath = '') => {
  const paths = []
  routes.forEach(route => {
    const full = route.path.startsWith('/')
      ? route.path
      : `${parentPath.replace(/\/$/, '')}/${route.path}`
    if (route.meta?.admin) {
      paths.push(full)
    }
    if (route.children?.length) {
      paths.push(...collectAdminPaths(route.children, full))
    }
  })
  return paths
}
const adminPaths = collectAdminPaths(asyncRoutes)
const isAdminPath = (path) => adminPaths.some(p => p === path || path.startsWith(`${p}/`))

router.beforeEach(async (to, from, next) => {

  document.title = T(to.meta?.title) + ' - ' + appStore.setting.title
  NProgress.start()

  const token = getToken()
  if (!token) {
    //无token，跳转到登录
    if (whiteList.indexOf(to.path) !== -1) {
      next()
    } else {
      next(`/login?redirect=${to.path}`)
    }

  } else {
    //有token

    const userStore = useUserStore(pinia)

    if (!userStore.route_names.length) {
      const info = await userStore.info()
      if (!info) {
        userStore.logout()
        next(`/login?redirect=${to.path}`)
      } else {
        next({ ...to, replace: true })
      }
    }/* else if (to.path === '/404') {
      next({path: to.redirectedFrom?.fullPath, replace: true})
    }*/ else {
      // 需要管理员的页面，普通用户一律挡回自己的页面。
      // 用 name 跳 MyInfo 而不是 path:'/'：管理员路由残留时 '/' 会解析成统计面板，
      // 再被挡回 '/' 就会死循环；按 name 跳能稳定落到普通用户自己的页面。
      const needAdmin = to.matched.some(r => r.meta?.admin) || isAdminPath(to.path)
      if (needAdmin && !isAdminUser(userStore)) {
        next(router.hasRoute('MyInfo') ? { name: 'MyInfo', replace: true } : { path: '/login', replace: true })
        return
      }
      next()
    }
  }
})

router.afterEach(() => {
  NProgress.done()
})
