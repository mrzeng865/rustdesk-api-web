import request from '@/utils/request'

export function overview () {
  return request({
    url: '/stat/overview',
  })
}

export function trend (params) {
  return request({
    url: '/stat/trend',
    params,
  })
}

export function concurrency (params) {
  return request({
    url: '/stat/concurrency',
    params,
  })
}

export function rank (params) {
  return request({
    url: '/stat/rank',
    params,
  })
}

export function userRank (params) {
  return request({
    url: '/stat/user_rank',
    params,
  })
}
