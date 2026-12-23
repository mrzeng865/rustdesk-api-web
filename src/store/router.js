import { defineStore, acceptHMRUpdate } from 'pinia'
import { lastRoutes, asyncRoutes, router } from '@/router'

function filterRoute (routes, enableNames) {
  return routes.filter(route => {
    if (route.children && route.children.length) {
      return enableNames.includes(route.name) || route.children.some(r => enableNames.includes(r.name))
    } else {
      return enableNames.includes(route.name)
    }
  }).map(route => {
    if (route.children && route.children.length) {
      return {
        ...route,
        children: filterRoute(route.children, enableNames),
      }
    } else {
      return { ...route }
    }
  })
}

export const useRouteStore = defineStore({
  id: 'router',
  state: () => ({
    routes: [],
    activeRoute: '',
    loaded: 0,
    keepAlive: [],
    // 已经 addRoute 过的顶层路由名，退出/切换账号时要按名移除
    addedNames: [],
    catchAllAdded: false,
  }),
  actions: {
    // 清除上一次登录注册的所有动态路由。
    // 不清的话，管理员登录过的路由会残留在 router 里，
    // 换成普通用户登录（不刷新页面的 OIDC 流程）时仍能打开管理端页面。
    resetRoutes () {
      this.addedNames.forEach(name => {
        if (name && router.hasRoute(name)) {
          router.removeRoute(name)
        }
      })
      this.addedNames = []
      this.routes = []
      this.keepAlive = []
    },

    addRoutes (accessRouteNames) {
      this.resetRoutes()

      const names = Array.isArray(accessRouteNames) ? accessRouteNames : []
      if (names.includes('*')) {
        this.routes = asyncRoutes
      } else {
        this.routes = filterRoute(asyncRoutes, names)
      }

      this.routes.forEach(route => {
        router.addRoute(route)
        if (route.name) {
          this.addedNames.push(route.name)
        }
      })
      // 兜底路由没有 name，无法按名移除；它对所有登录态都需要，所以只注册一次
      if (!this.catchAllAdded) {
        lastRoutes.forEach(route => {
          router.addRoute(route)
        })
        this.catchAllAdded = true
      }
      this.addKeepAlive(this.routes)
    },
    addKeepAlive (route) {
      if (route instanceof Array) {
        route.forEach(r => {
          this.addKeepAlive(r)
        })
      } else if (route.children && route.children.length) {
        this.addKeepAlive(route.children)
      } else if (route.meta?.keepAlive && !this.keepAlive.includes(route.name)) {
        this.keepAlive.push(route.name)
      }
    },

  },
})

if (import.meta.hot) {
  import.meta.hot.accept(acceptHMRUpdate(useRouteStore, import.meta.hot))
}
